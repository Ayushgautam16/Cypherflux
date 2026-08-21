import sqlite3
import os
import re
from datetime import datetime
from pathlib import Path

DB_PATH = str(Path(__file__).resolve().parent.parent / "tasks.db")

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_task_db():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            session_title TEXT NOT NULL DEFAULT 'Direct Task',
            task_description TEXT NOT NULL,
            assigned_to TEXT DEFAULT 'Unassigned',
            deadline TEXT DEFAULT 'Not specified',
            status TEXT DEFAULT 'Pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    # Handle existing DBs that may be missing columns — add them if absent
    existing_cols = [row[1] for row in cursor.execute("PRAGMA table_info(tasks)").fetchall()]
    migrations = [
        ("session_title", "ALTER TABLE tasks ADD COLUMN session_title TEXT NOT NULL DEFAULT 'Direct Task'"),
        ("task_description", "ALTER TABLE tasks ADD COLUMN task_description TEXT NOT NULL DEFAULT 'Task'"),
        ("assigned_to", "ALTER TABLE tasks ADD COLUMN assigned_to TEXT DEFAULT 'Unassigned'"),
        ("deadline", "ALTER TABLE tasks ADD COLUMN deadline TEXT DEFAULT 'Not specified'"),
        ("status", "ALTER TABLE tasks ADD COLUMN status TEXT DEFAULT 'Pending'"),
        ("title", "ALTER TABLE tasks ADD COLUMN title TEXT"),
        ("description", "ALTER TABLE tasks ADD COLUMN description TEXT"),
        ("assigned_by", "ALTER TABLE tasks ADD COLUMN assigned_by TEXT DEFAULT 'Admin'"),
        ("meeting_title", "ALTER TABLE tasks ADD COLUMN meeting_title TEXT DEFAULT 'Direct Task'"),
        ("due_date", "ALTER TABLE tasks ADD COLUMN due_date TEXT DEFAULT 'Not specified'"),
        ("priority", "ALTER TABLE tasks ADD COLUMN priority TEXT DEFAULT 'Medium'"),
    ]
    for col_name, ddl in migrations:
        if col_name not in existing_cols:
            cursor.execute(ddl)
    cursor.execute(
        """
        UPDATE tasks SET title = COALESCE(NULLIF(title, ''), task_description, 'Untitled Task')
        WHERE title IS NULL OR title = ''
        """
    )
    cursor.execute(
        """
        UPDATE tasks SET description = COALESCE(NULLIF(description, ''), task_description, title, 'Task')
        WHERE description IS NULL OR description = ''
        """
    )
    cursor.execute(
        """
        UPDATE tasks SET meeting_title = COALESCE(NULLIF(meeting_title, ''), session_title, 'Direct Task')
        WHERE meeting_title IS NULL OR meeting_title = ''
        """
    )
    cursor.execute(
        """
        UPDATE tasks SET due_date = COALESCE(NULLIF(due_date, ''), deadline, 'Not specified')
        WHERE due_date IS NULL OR due_date = ''
        """
    )
    conn.commit()
    conn.close()

def add_task(session_title: str, task_description: str, assigned_to: str = "Unassigned", deadline: str = "Not specified", status: str = "Pending"):
    init_task_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO tasks (session_title, task_description, assigned_to, deadline, status)
        VALUES (?, ?, ?, ?, ?)
    """, (session_title, task_description, assigned_to, deadline, status))
    conn.commit()
    task_id = cursor.lastrowid
    conn.close()
    return task_id

def parse_and_sync_action_items(action_items_text: str, session_title: str):
    """
    Parses structured action items from LLM text and saves them as tasks in SQLite database.
    Format expected:
    1. Task description
    - Person 1: Name
    - Deadline: Not specified
    """
    init_task_db()
    if not action_items_text or "No action items found" in action_items_text:
        return 0

    lines = action_items_text.split('\n')
    current_task = None
    current_person = "Unassigned"
    current_deadline = "Not specified"
    saved_count = 0

    for line in lines:
        line_str = line.strip()
        if not line_str:
            continue

        # Match numbered list item e.g. "1. Prepare presentation slides"
        if re.match(r'^\d+\.', line_str):
            # Save previous task if exists
            if current_task:
                add_task(session_title, current_task, current_person, current_deadline, "Pending")
                saved_count += 1
            
            current_task = re.sub(r'^\d+\.\s*', '', line_str)
            current_person = "Unassigned"
            current_deadline = "Not specified"

        elif line_str.startswith('- Person') or line_str.startswith('Person'):
            parts = line_str.split(':', 1)
            if len(parts) > 1:
                current_person = parts[1].strip()

        elif line_str.startswith('- Deadline') or line_str.startswith('Deadline'):
            parts = line_str.split(':', 1)
            if len(parts) > 1:
                current_deadline = parts[1].strip()

    # Save last item
    if current_task:
        add_task(session_title, current_task, current_person, current_deadline, "Pending")
        saved_count += 1

    return saved_count

def get_all_tasks(session_title: str = None):
    init_task_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    if session_title:
        cursor.execute("SELECT * FROM tasks WHERE session_title = ? ORDER BY id DESC", (session_title,))
    else:
        cursor.execute("SELECT * FROM tasks ORDER BY id DESC")
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]

def update_task_status(task_id: int, new_status: str):
    init_task_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE tasks SET status = ? WHERE id = ?", (new_status, task_id))
    conn.commit()
    conn.close()

def update_task_assignee(task_id: int, new_assignee: str):
    init_task_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE tasks SET assigned_to = ? WHERE id = ?", (new_assignee, task_id))
    conn.commit()
    conn.close()

def update_task_deadline(task_id: int, new_deadline: str):
    init_task_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE tasks SET deadline = ? WHERE id = ?", (new_deadline, task_id))
    conn.commit()
    conn.close()

def delete_task(task_id: int):
    init_task_db()
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
    conn.commit()
    conn.close()
