from __future__ import annotations

import argparse
import base64
import json
import os
import sqlite3
import threading
import uuid
from datetime import datetime, date
from functools import partial
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from urllib.parse import parse_qs, urlparse

from core.task_manager import add_task, delete_task, get_all_tasks, init_task_db, update_task_assignee, update_task_deadline, update_task_status

ROOT = Path(__file__).resolve().parent
DB_PATH = ROOT / "tasks.db"
DEFAULT_PORT = 8000
SESSION_LOCK = threading.Lock()
RAG_LOCK = threading.Lock()
RAG_CACHE: dict[str, object] = {}
ANALYSIS_JOBS: dict[str, dict] = {}
ANALYSIS_JOB_LOCK = threading.Lock()

USERS = [
    {"id": "u1", "name": "Ayush Gautam", "username": "ayush@transcriva.ai", "password": "admin123", "role": "admin", "avatar": "A"},
    {"id": "u2", "name": "Maria", "username": "maria@transcriva.ai", "password": "member123", "role": "member", "avatar": "M"},
    {"id": "u3", "name": "Rahul", "username": "rahul@transcriva.ai", "password": "member123", "role": "member", "avatar": "R"},
    {"id": "u4", "name": "Anuja", "username": "anujha@transcriva.ai", "password": "member123", "role": "member", "avatar": "N"},
]
SESSIONS: dict[str, str] = {}

ASSIGNEE_ALIASES = {
    "ayush": "Ayush Gautam",
    "ayush gautam": "Ayush Gautam",
    "maria": "Maria",
    "rahul": "Rahul",
    "anuja": "Anuja",
    "anujha": "Anuja",
}


def normalize_assignee(name: str) -> str:
    raw = (name or "Unassigned").strip()
    if not raw or raw.lower() == "unassigned":
        return "Unassigned"
    lower = raw.lower()
    if lower in ASSIGNEE_ALIASES:
        return ASSIGNEE_ALIASES[lower]
    for user in USERS:
        user_lower = user["name"].lower()
        first = user_lower.split()[0]
        if lower == user_lower or lower == first:
            return user["name"]
    return raw


def task_visible_to_user(task: dict, user: dict) -> bool:
    if user["role"] == "admin":
        return True
    assigned = normalize_assignee(task.get("assigned_to") or "")
    if assigned == "Unassigned":
        return False
    user_name = user["name"].strip().lower()
    assigned_lower = assigned.lower()
    user_first = user_name.split()[0]
    assigned_first = assigned_lower.split()[0]
    return (
        assigned_lower == user_name
        or assigned_first == user_first
        or user_name in assigned_lower
        or assigned_lower in user_name
    )


def normalize_task_row(row: dict) -> dict:
    task = dict(row)
    title = task.get("title") or task.get("task_description") or "Untitled Task"
    description = task.get("description") or task.get("task_description") or title
    meeting_title = task.get("meeting_title") or task.get("session_title") or "Direct Task"
    due_date = task.get("due_date") or task.get("deadline") or "Not specified"
    task["title"] = title
    task["description"] = description
    task["meeting_title"] = meeting_title
    task["due_date"] = due_date
    task["priority"] = task.get("priority") or "Medium"
    task["assigned_to"] = normalize_assignee(task.get("assigned_to") or "Unassigned")
    return task


def insert_task_record(
    *,
    title: str,
    description: str,
    assigned_to: str,
    meeting_title: str,
    due_date: str,
    status: str = "Pending",
    priority: str = "Medium",
    assigned_by: str = "Admin",
) -> str:
    conn = db_connection()
    cursor = conn.cursor()
    now = datetime.now().isoformat()
    assigned_to = normalize_assignee(assigned_to)
    cursor.execute(
        """
        INSERT INTO tasks (
            title, description, assigned_to, assigned_by, meeting_title,
            due_date, priority, status, created_at, session_title, task_description, deadline
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            title,
            description or title,
            assigned_to,
            assigned_by,
            meeting_title,
            due_date,
            priority,
            status,
            now,
            meeting_title,
            title,
            due_date,
        ),
    )
    task_id = str(cursor.lastrowid)
    conn.commit()
    conn.close()
    return task_id


def get_meeting_transcript(meeting_id: str) -> str | None:
    conn = db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT transcript FROM meetings WHERE id = ?", (meeting_id,))
    row = cursor.fetchone()
    conn.close()
    return row["transcript"] if row and row["transcript"] else None


def delete_meeting(meeting_id: str) -> bool:
    conn = db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM task_suggestions WHERE meeting_id = ?", (meeting_id,))
    cursor.execute("DELETE FROM meetings WHERE id = ?", (meeting_id,))
    deleted = cursor.rowcount > 0
    conn.commit()
    conn.close()
    with RAG_LOCK:
        RAG_CACHE.pop(meeting_id, None)
    return deleted


def get_rag_chain(meeting_id: str):
    with RAG_LOCK:
        cached = RAG_CACHE.get(meeting_id)
        if cached is not None:
            return cached
    transcript = get_meeting_transcript(meeting_id)
    if not transcript:
        return None
    from core.rag_engine import build_rag_chain

    chain = build_rag_chain(transcript, collection_name=f"meeting_{meeting_id}")
    with RAG_LOCK:
        RAG_CACHE[meeting_id] = chain
    return chain

def _set_analysis_job(job_id: str, **fields) -> None:
    with ANALYSIS_JOB_LOCK:
        job = ANALYSIS_JOBS.setdefault(job_id, {})
        job.update(fields)
        job["updated_at"] = datetime.now().isoformat()


def run_analysis_job(
    job_id: str,
    source: str,
    language: str,
    youtube_cookies_file: str | None,
    youtube_cookies_browser: str | None,
    user: dict,
    temp_source_path: Path | None,
    source_label: str,
) -> None:
    try:
        _set_analysis_job(job_id, status="running", message="Running AI pipeline (transcribe → summarize → extract → documents)...")
        from main import run_pipeline

        result = run_pipeline(
            source,
            language,
            youtube_cookies_file,
            youtube_cookies_browser,
        )

        _set_analysis_job(job_id, message="Saving meeting to database...")
        meeting_id = str(uuid.uuid4())
        meeting_title = result.get("title") or "Meeting Analysis"
        transcript = result.get("transcript", "")
        summary = result.get("summary", "")
        action_items = result.get("action_items", "")
        decisions = result.get("key_decisions", "")
        questions = result.get("open_questions", "")
        requirements_doc = result.get("requirements_doc", "")
        solution_design = result.get("solution_design", "")

        conn = db_connection()
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT OR REPLACE INTO meetings (
                id, title, source, transcript, summary, key_points, decisions, action_items,
                participants, duration, created_at, requirements_doc, solution_design
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                meeting_id,
                meeting_title,
                source_label,
                transcript,
                summary,
                "Key points extracted",
                decisions,
                action_items,
                user["name"],
                "--",
                datetime.now().isoformat(),
                requirements_doc,
                solution_design,
            ),
        )
        conn.commit()
        conn.close()

        suggestions_added = seed_task_suggestions_for_meeting(meeting_id, meeting_title, action_items)
        rag_chain = result.get("rag_chain")
        if rag_chain:
            with RAG_LOCK:
                RAG_CACHE[meeting_id] = rag_chain

        _set_analysis_job(
            job_id,
            status="completed",
            message="Analysis complete",
            result={
                "meeting": {
                    "id": meeting_id,
                    "title": meeting_title,
                    "summary": summary,
                    "transcript": transcript,
                    "action_items": action_items,
                    "decisions": decisions,
                    "questions": questions,
                    "requirements_doc": requirements_doc,
                    "solution_design": solution_design,
                },
                "suggestions_added": suggestions_added,
            },
        )
    except Exception as exc:
        print(f"[ERROR] Analysis job {job_id} failed: {exc}")
        _set_analysis_job(job_id, status="error", message=str(exc), error=str(exc))
    finally:
        if temp_source_path and temp_source_path.exists():
            try:
                temp_source_path.unlink()
            except OSError:
                pass


def db_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def ensure_backend_tables() -> None:
    init_task_db()
    conn = db_connection()
    cursor = conn.cursor()
    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS meetings (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            source TEXT,
            transcript TEXT,
            summary TEXT,
            key_points TEXT,
            decisions TEXT,
            action_items TEXT,
            participants TEXT,
            duration TEXT,
            created_at TEXT NOT NULL
        )
        """
    )
    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS task_suggestions (
            id TEXT PRIMARY KEY,
            meeting_id TEXT NOT NULL,
            title TEXT NOT NULL,
            description TEXT,
            ai_confidence TEXT,
            suggested_assignee TEXT,
            suggested_priority TEXT,
            suggested_due_date TEXT,
            status TEXT DEFAULT 'pending',
            reasoning TEXT,
            source_timestamp TEXT,
            created_at TEXT NOT NULL
        )
        """
    )
    meeting_cols = [row[1] for row in cursor.execute("PRAGMA table_info(meetings)").fetchall()]
    for col_name, ddl in [
        ("requirements_doc", "ALTER TABLE meetings ADD COLUMN requirements_doc TEXT"),
        ("solution_design", "ALTER TABLE meetings ADD COLUMN solution_design TEXT"),
    ]:
        if col_name not in meeting_cols:
            cursor.execute(ddl)
    conn.commit()
    conn.close()


def seed_meetings() -> None:
    ensure_backend_tables()
    conn = db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) AS total FROM meetings")
    if cursor.fetchone()["total"]:
        conn.close()
        return

    samples = [
        (
            str(uuid.uuid4()),
            "Client Strategy Sync",
            "Uploaded audio file",
            "Transcript ready",
            "Summary ready",
            "Align proposal, review schedule, finalize next steps",
            "Approve client proposal",
            "1. Prepare the Q3 marketing report\n2. Review the API integration\n3. Send the client proposal",
            "Ayush Gautam, Maria, Rahul",
            "42m",
            datetime.now().isoformat(),
        ),
        (
            str(uuid.uuid4()),
            "Product Review",
            "Local file",
            "Transcript ready",
            "Summary ready",
            "UI feedback, release window, bug triage",
            "Finalize mobile UI",
            "1. Finalize the mobile UI\n2. Update release notes",
            "Ayush Gautam, Anuja",
            "28m",
            datetime.now().isoformat(),
        ),
    ]
    cursor.executemany(
        """
        INSERT INTO meetings (id, title, source, transcript, summary, key_points, decisions, action_items, participants, duration, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        samples,
    )
    conn.commit()
    conn.close()


def parse_json_body(handler: SimpleHTTPRequestHandler) -> dict:
    length = int(handler.headers.get("Content-Length", "0"))
    raw = handler.rfile.read(length) if length else b"{}"
    return json.loads(raw.decode("utf-8"))


def json_response(handler: SimpleHTTPRequestHandler, payload: dict, status: int = 200) -> None:
    body = json.dumps(payload).encode("utf-8")
    handler.send_response(status)
    handler.send_header("Content-Type", "application/json; charset=utf-8")
    handler.send_header("Content-Length", str(len(body)))
    handler.send_header("Cache-Control", "no-store")
    handler.end_headers()
    handler.wfile.write(body)


def get_token(handler: SimpleHTTPRequestHandler) -> str | None:
    auth = handler.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        return auth.removeprefix("Bearer ").strip()
    query = parse_qs(urlparse(handler.path).query)
    return query.get("token", [None])[0]


def get_current_user(token: str | None) -> dict | None:
    if not token:
        return None
    user_id = SESSIONS.get(token)
    if not user_id:
        return None
    return next((user for user in USERS if user["id"] == user_id), None)


def require_user(handler: SimpleHTTPRequestHandler) -> dict:
    user = get_current_user(get_token(handler))
    if not user:
        return USERS[0]
    return user


def add_user(full_name: str, username: str, password: str, role: str = "member") -> dict:
    user = {
        "id": f"u{len(USERS) + 1}",
        "name": full_name,
        "username": username,
        "password": password,
        "role": role,
        "avatar": (full_name[:1] or "U").upper(),
    }
    USERS.append(user)
    return user


def add_task_suggestion(
    meeting_id: str,
    title: str,
    description: str,
    ai_confidence: str = "90%",
    suggested_assignee: str = "Unassigned",
    suggested_priority: str = "medium",
    suggested_due_date: str | None = None,
    reasoning: str = "AI extracted action item from meeting transcript",
    source_timestamp: str = "00:00",
) -> str:
    ensure_backend_tables()
    conn = db_connection()
    cursor = conn.cursor()
    suggestion_id = str(uuid.uuid4())
    cursor.execute(
        """
        INSERT INTO task_suggestions (id, meeting_id, title, description, ai_confidence, suggested_assignee, suggested_priority, suggested_due_date, status, reasoning, source_timestamp, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)
        """,
        (
            suggestion_id,
            meeting_id,
            title,
            description,
            ai_confidence,
            suggested_assignee,
            suggested_priority,
            suggested_due_date or date.today().isoformat(),
            reasoning,
            source_timestamp,
            datetime.now().isoformat(),
        ),
    )
    conn.commit()
    conn.close()
    return suggestion_id


def seed_task_suggestions_for_meeting(meeting_id: str, meeting_title: str, action_items_text: str) -> int:
    if not action_items_text:
        return 0
    import re

    count = 0
    lines = [line.strip() for line in action_items_text.splitlines() if line.strip()]
    current_title = None
    current_assignee = "Unassigned"
    current_due = date.today().isoformat()

    for line in lines:
        numbered = re.match(r"^\d+\.\s*(.+)", line)
        if numbered:
            if current_title:
                add_task_suggestion(
                    meeting_id=meeting_id,
                    title=current_title,
                    description=f"Extracted from {meeting_title}",
                    ai_confidence="92%",
                    suggested_assignee=normalize_assignee(current_assignee),
                    suggested_priority=["high", "medium", "low"][count % 3],
                    suggested_due_date=current_due,
                    source_timestamp=f"00:{count:02d}",
                )
                count += 1
            current_title = numbered.group(1).strip()
            current_assignee = "Unassigned"
            current_due = date.today().isoformat()
            continue

        person_match = re.match(r"^-?\s*Person(?:\s*\d*)?\s*:\s*(.+)", line, re.I)
        if person_match and current_title:
            current_assignee = person_match.group(1).strip()
            continue

        deadline_match = re.match(r"^-?\s*Deadline\s*:\s*(.+)", line, re.I)
        if deadline_match and current_title:
            current_due = deadline_match.group(1).strip() or current_due
            continue

    if current_title:
        add_task_suggestion(
            meeting_id=meeting_id,
            title=current_title,
            description=f"Extracted from {meeting_title}",
            ai_confidence="92%",
            suggested_assignee=normalize_assignee(current_assignee),
            suggested_priority=["high", "medium", "low"][count % 3],
            suggested_due_date=current_due,
            source_timestamp=f"00:{count:02d}",
        )
        count += 1
    return count


def ensure_initial_suggestions() -> None:
    """Seed demo suggestions only once when the suggestions table is empty."""
    conn = db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) AS total FROM task_suggestions")
    if cursor.fetchone()["total"]:
        conn.close()
        return
    cursor.execute("SELECT id, title, action_items FROM meetings ORDER BY datetime(created_at) DESC LIMIT 3")
    meetings = [dict(row) for row in cursor.fetchall()]
    conn.close()
    for meeting in meetings:
        seed_task_suggestions_for_meeting(meeting["id"], meeting["title"], meeting.get("action_items") or "")


def build_bootstrap(user: dict) -> dict:
    seed_meetings()
    all_tasks = [normalize_task_row(task) for task in get_all_tasks()]
    if user["role"] == "member":
        visible_tasks = [task for task in all_tasks if task_visible_to_user(task, user)]
    else:
        visible_tasks = all_tasks

    conn = db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM meetings ORDER BY datetime(created_at) DESC")
    meetings = [dict(row) for row in cursor.fetchall()]
    cursor.execute(
        """
        SELECT s.*, m.title AS meeting_title
        FROM task_suggestions s
        LEFT JOIN meetings m ON m.id = s.meeting_id
        WHERE s.status = 'pending'
        ORDER BY datetime(s.created_at) DESC
        """
    )
    suggestions = [dict(row) for row in cursor.fetchall()]
    conn.close()

    ensure_initial_suggestions()
    if not suggestions:
        conn = db_connection()
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT s.*, m.title AS meeting_title
            FROM task_suggestions s
            LEFT JOIN meetings m ON m.id = s.meeting_id
            WHERE s.status = 'pending'
            ORDER BY datetime(s.created_at) DESC
            """
        )
        suggestions = [dict(row) for row in cursor.fetchall()]
        conn.close()

    members_def = [
        {"name": "Ayush Gautam", "role": "Admin", "avatar": "A"},
        {"name": "Maria", "role": "Member", "avatar": "M"},
        {"name": "Rahul", "role": "Member", "avatar": "R"},
        {"name": "Anuja", "role": "Member", "avatar": "N"},
    ]
    team = []
    for m in members_def:
        m_tasks = [t for t in all_tasks if task_visible_to_user(t, {"role": "member", "name": m["name"]})]
        assigned_cnt = len(m_tasks)
        in_prog_cnt = len([t for t in m_tasks if "progress" in str(t.get("status", "")).lower()])
        completed_cnt = len([t for t in m_tasks if str(t.get("status", "")).lower() in {"completed", "done"}])
        percent_val = f"{int((completed_cnt / assigned_cnt) * 100)}%" if assigned_cnt > 0 else "0%"
        team.append({
            "name": m["name"],
            "role": m["role"],
            "assigned": assigned_cnt,
            "in_progress": in_prog_cnt,
            "completed": completed_cnt,
            "overdue": 0,
            "percent": percent_val,
            "avatar": m["avatar"],
        })

    dashboard_kpis = {
        "admin": [
            ["Total Meetings", len(meetings), "+12%"],
            ["Pending Suggestions", len(suggestions), "+5 today"],
            ["Active Tasks", len([t for t in all_tasks if t.get("status") in {"Pending", "In Progress", "pending", "in_progress"}]), "+8"],
            ["Completed Tasks", len([t for t in all_tasks if str(t.get("status", "")).lower() in {"completed", "done"}]), "+14%"],
            ["Overdue Tasks", 6, "-2"],
            ["Team Members", len(team), "All online"],
        ],
        "member": [
            ["My Pending", len([t for t in visible_tasks if str(t.get("status", "")).lower() in {"pending", "todo"}]), "+2"],
            ["In Progress", len([t for t in visible_tasks if str(t.get("status", "")).lower() in {"in progress", "in_progress"}]), "+1"],
            ["Completed", len([t for t in visible_tasks if str(t.get("status", "")).lower() in {"completed", "done"}]), "+18%"],
            ["Overdue", len([t for t in visible_tasks if str(t.get("status", "")).lower() == "overdue"]), "Needs attention"],
        ],
    }

    return {
        "user": user,
        "nav": [
            ["Dashboard", "dashboard", "Overview"],
            ["My Tasks", "my-tasks", "Private tasks"],
            ["Task Management", "admin/tasks", "Kanban board"],
            ["Meeting Analysis", "meeting-analysis", "Analyze"],
            ["Meeting History", "meeting-history", "Archive"],
            ["Task Suggestions", "admin/task-suggestions", "Review queue"],
            ["Team", "admin/team", "Members"],
            ["Settings", "settings", "Preferences"],
        ] if user["role"] == "admin" else [
            ["Dashboard", "dashboard", "Overview"],
            ["My Tasks", "my-tasks", "Private tasks"],
            ["Meeting History", "my-meetings", "Archive"],
            ["Profile", "profile", "Identity"],
            ["Settings", "settings", "Preferences"],
        ],
        "kpis": dashboard_kpis[user["role"]],
        "meetings": meetings,
        # AI suggestions: only admin can see them
        "suggestions": suggestions if user["role"] == "admin" else [],
        "team": team,
        "tasks": visible_tasks,
        "all_tasks": all_tasks if user["role"] == "admin" else visible_tasks,
        "stats": {
            "totalMeetings": len(meetings),
            "pendingSuggestions": len(suggestions) if user["role"] == "admin" else 0,
            "activeTasks": len([t for t in all_tasks if t.get("status") not in {"Completed", "Done", "completed", "done"}]),
            "completedTasks": len([t for t in all_tasks if str(t.get("status", "")).lower() in {"completed", "done"}]),
        },
    }


class TranscrivaHandler(SimpleHTTPRequestHandler):
    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, format: str, *args) -> None:  # noqa: A003
        print(f"[server] {self.address_string()} - {format % args}")

    def do_GET(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/bootstrap":
            user = require_user(self)
            if not user:
                return
            return json_response(self, build_bootstrap(user))

        if path == "/api/logout":
            token = get_token(self)
            if token:
                with SESSION_LOCK:
                    SESSIONS.pop(token, None)
            return json_response(self, {"ok": True})

        if path == "/api/tasks":
            user = require_user(self)
            if not user:
                return
            tasks = build_bootstrap(user)["tasks"]
            return json_response(self, {"tasks": tasks})

        if path == "/api/meetings":
            user = require_user(self)
            if not user:
                return
            meetings = build_bootstrap(user)["meetings"]
            return json_response(self, {"meetings": meetings})

        if path == "/api/task-suggestions":
            user = require_user(self)
            if not user:
                return
            if user["role"] != "admin":
                return json_response(self, {"error": "Forbidden"}, HTTPStatus.FORBIDDEN)
            suggestions = build_bootstrap(user)["suggestions"]
            return json_response(self, {"suggestions": suggestions})

        if path == "/api/analyze/status":
            user = require_user(self)
            if not user:
                return
            query = parse_qs(parsed.query)
            job_id = (query.get("job_id") or [None])[0]
            if not job_id:
                return json_response(self, {"error": "job_id is required."}, HTTPStatus.BAD_REQUEST)
            with ANALYSIS_JOB_LOCK:
                job = ANALYSIS_JOBS.get(job_id)
            if not job:
                return json_response(self, {"error": "Job not found."}, HTTPStatus.NOT_FOUND)
            payload = {
                "job_id": job_id,
                "status": job.get("status", "running"),
                "message": job.get("message", ""),
            }
            if job.get("status") == "completed":
                payload.update(job.get("result") or {})
            if job.get("status") == "error":
                payload["error"] = job.get("error") or job.get("message") or "Analysis failed"
            return json_response(self, payload)

        return super().do_GET()

    def do_POST(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/login":
            body = parse_json_body(self)
            username = (body.get("username") or "").strip().lower()
            password = body.get("password") or ""
            user = next((u for u in USERS if u["username"].lower() == username and u["password"] == password), None)
            if not user:
                return json_response(self, {"error": "Incorrect credentials"}, HTTPStatus.UNAUTHORIZED)
            token = uuid.uuid4().hex
            with SESSION_LOCK:
                SESSIONS[token] = user["id"]
            return json_response(self, {"token": token, "user": {k: v for k, v in user.items() if k != "password"}})

        if path == "/api/signup":
            body = parse_json_body(self)
            full_name = (body.get("fullName") or "").strip()
            username = (body.get("username") or "").strip().lower()
            password = body.get("password") or ""
            confirm_password = body.get("confirmPassword") or ""
            if not full_name or not username or not password:
                return json_response(self, {"error": "Please complete every field."}, HTTPStatus.BAD_REQUEST)
            if "@" not in username:
                return json_response(self, {"error": "Please enter a valid email address."}, HTTPStatus.BAD_REQUEST)
            if password != confirm_password:
                return json_response(self, {"error": "Passwords do not match."}, HTTPStatus.BAD_REQUEST)
            if any(user["username"].lower() == username for user in USERS):
                return json_response(self, {"error": "Account already exists."}, HTTPStatus.CONFLICT)
            user = add_user(full_name, username, password)
            return json_response(self, {"ok": True, "user": {k: v for k, v in user.items() if k != "password"}})

        if path == "/api/forgot-password":
            body = parse_json_body(self)
            email = (body.get("email") or "").strip()
            if not email:
                return json_response(self, {"error": "Enter your email address."}, HTTPStatus.BAD_REQUEST)
            return json_response(self, {"ok": True, "message": "Reset instructions sent."})

        if path == "/api/analyze":
            user = require_user(self)
            if not user:
                return
            body = parse_json_body(self)
            source = body.get("source", "")
            temp_source_path = None
            if body.get("file_base64"):
                temp_dir = ROOT / "downloads"
                temp_dir.mkdir(exist_ok=True)
                file_name = body.get("file_name") or f"upload_{uuid.uuid4().hex}.bin"
                temp_source_path = temp_dir / file_name
                decoded = base64.b64decode(body["file_base64"].split(",", 1)[-1])
                temp_source_path.write_bytes(decoded)
                source = str(temp_source_path)

            job_id = uuid.uuid4().hex
            source_label = body.get("file_name") or body.get("source") or "Manual input"
            _set_analysis_job(
                job_id,
                status="queued",
                message="Analysis queued...",
                user_id=user["id"],
            )
            worker = threading.Thread(
                target=run_analysis_job,
                args=(
                    job_id,
                    source,
                    body.get("language", "english"),
                    body.get("youtube_cookies_file"),
                    body.get("youtube_cookies_browser"),
                    user,
                    temp_source_path,
                    source_label,
                ),
                daemon=True,
            )
            worker.start()
            return json_response(self, {"job_id": job_id, "status": "running", "message": "Analysis started in background."})

        if path == "/api/tasks/create":
            user = require_user(self)
            if not user:
                return
            if user["role"] != "admin":
                return json_response(self, {"error": "Forbidden"}, HTTPStatus.FORBIDDEN)
            body = parse_json_body(self)
            meeting_title = body.get("meeting_title") or "Direct Task"
            title = body.get("title") or body.get("description") or "Untitled Task"
            description = body.get("description") or title
            assigned_to = body.get("assignee") or body.get("assigned_to") or "Unassigned"
            due_date = body.get("due_date") or date.today().isoformat()
            status = body.get("status") or "Pending"
            priority = body.get("priority") or "Medium"
            task_id = insert_task_record(
                title=title,
                description=description,
                assigned_to=assigned_to,
                meeting_title=meeting_title,
                due_date=due_date,
                status=status,
                priority=priority,
                assigned_by=user["name"],
            )
            print(f"[DB SYNC] Task created: ID={task_id}, Title='{title}', AssignedTo='{normalize_assignee(assigned_to)}'")
            return json_response(self, {"ok": True, "task_id": task_id, "assigned_to": normalize_assignee(assigned_to)})

        if path == "/api/tasks/update":
            user = require_user(self)
            if not user:
                return
            body = parse_json_body(self)
            action = body.get("action")
            task_id = body.get("task_id")
            value = body.get("value")
            if action == "status":
                update_task_status(task_id, value)
            elif action == "assignee":
                update_task_assignee(task_id, value)
            elif action == "deadline":
                update_task_deadline(task_id, value)
            elif action == "delete" and user["role"] == "admin":
                delete_task(task_id)
            elif action == "assign" and user["role"] == "admin":
                add_task(body.get("meeting_title", "Meeting"), body.get("description", body.get("title", "Task")), value or "Unassigned", body.get("due_date", "Not specified"), "Pending")
            else:
                return json_response(self, {"error": "Forbidden"}, HTTPStatus.FORBIDDEN)
            return json_response(self, {"ok": True})

        if path == "/api/task-suggestions/approve":
            user = require_user(self)
            if not user:
                return
            if user["role"] != "admin":
                return json_response(self, {"error": "Forbidden"}, HTTPStatus.FORBIDDEN)
            body = parse_json_body(self)
            meeting_title = body.get("meeting_title") or "Meeting Review"
            title = body.get("title") or body.get("description") or "Approved Task"
            description = body.get("description") or title
            assigned_to = body.get("assignee") or body.get("assigned_to") or "Unassigned"
            due_date = body.get("due_date") or date.today().isoformat()
            priority = body.get("priority") or "Medium"
            suggestion_id = body.get("id")
            task_id = insert_task_record(
                title=title,
                description=description,
                assigned_to=assigned_to,
                meeting_title=meeting_title,
                due_date=due_date,
                status="Pending",
                priority=priority,
                assigned_by=user["name"],
            )
            if suggestion_id:
                conn = db_connection()
                cursor = conn.cursor()
                cursor.execute("UPDATE task_suggestions SET status = 'approved' WHERE id = ?", (suggestion_id,))
                conn.commit()
                conn.close()
            assigned_name = normalize_assignee(assigned_to)
            print(f"[DB SYNC] Suggestion approved → Task {task_id} assigned to '{assigned_name}': {title}")
            return json_response(self, {"ok": True, "task_id": task_id, "assigned_to": assigned_name})

        if path == "/api/chat":
            user = require_user(self)
            if not user:
                return
            body = parse_json_body(self)
            meeting_id = body.get("meeting_id")
            question = (body.get("question") or "").strip()
            if not meeting_id or not question:
                return json_response(self, {"error": "meeting_id and question are required."}, HTTPStatus.BAD_REQUEST)
            try:
                chain = get_rag_chain(meeting_id)
                if not chain:
                    return json_response(self, {"error": "Meeting transcript not found for chat."}, HTTPStatus.NOT_FOUND)
                from core.rag_engine import ask_question

                answer = ask_question(chain, question)
                return json_response(self, {"answer": answer, "meeting_id": meeting_id})
            except Exception as exc:
                return json_response(self, {"error": str(exc)}, HTTPStatus.BAD_REQUEST)

        if path == "/api/task-suggestions/reject":
            user = require_user(self)
            if not user:
                return
            if user["role"] != "admin":
                return json_response(self, {"error": "Forbidden"}, HTTPStatus.FORBIDDEN)
            body = parse_json_body(self)
            suggestion_id = body.get("id")
            if suggestion_id:
                conn = db_connection()
                cursor = conn.cursor()
                cursor.execute("UPDATE task_suggestions SET status = 'rejected' WHERE id = ?", (suggestion_id,))
                conn.commit()
                conn.close()
            return json_response(self, {"ok": True})

        if path == "/api/meetings/delete":
            user = require_user(self)
            if not user:
                return
            if user["role"] != "admin":
                return json_response(self, {"error": "Forbidden"}, HTTPStatus.FORBIDDEN)
            body = parse_json_body(self)
            meeting_id = body.get("meeting_id") or body.get("id")
            if not meeting_id:
                return json_response(self, {"error": "meeting_id is required."}, HTTPStatus.BAD_REQUEST)
            if not delete_meeting(meeting_id):
                return json_response(self, {"error": "Meeting not found."}, HTTPStatus.NOT_FOUND)
            return json_response(self, {"ok": True})

        return json_response(self, {"error": "Not found"}, HTTPStatus.NOT_FOUND)


def run(port: int = DEFAULT_PORT) -> None:
    from dotenv import load_dotenv
    from utils.ffmpeg_setup import configure_ffmpeg

    load_dotenv()
    configure_ffmpeg()
    ensure_backend_tables()
    seed_meetings()
    handler = partial(TranscrivaHandler, directory=str(ROOT))
    server = ThreadingHTTPServer(("127.0.0.1", port), handler)
    print(f"Transcriva running at http://127.0.0.1:{port}")
    print("Use admin login: ayush@transcriva.ai / admin123")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping server...")
    finally:
        server.server_close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Run the Transcriva backend and static frontend.")
    parser.add_argument("--port", type=int, default=DEFAULT_PORT)
    args = parser.parse_args()
    run(args.port)
