# Transcriva — Company Laptop Setup Guide

**Purpose:** Run Transcriva on a corporate laptop using only ISG CESP Level 1 approved network destinations.  
**Audience:** Developer, IT/ISG, Compliance Manager (final validation).  
**Project:** Transcriva Meeting Intelligence Platform  
**Approval reference:** ISG CESP Level 1 — Aditya Anurag (08-Aug-2026)

> **Full developer guide (Hindi + English):** [SETUP_GUIDE.md](SETUP_GUIDE.md)  
> **Portable FFmpeg detail:** [tools/ffmpeg/README.md](tools/ffmpeg/README.md)  
> **One-click setup script:** [scripts/setup_company_laptop.ps1](scripts/setup_company_laptop.ps1)

---

## 1. Executive Summary

Transcriva is a **local-first** meeting analysis application. After initial setup and model downloads, core processing (transcription, summarization, task extraction, RAG chat) runs on **`127.0.0.1`** with **no cloud API** when configured as documented below.

| Item | Required? |
|------|-----------|
| Python 3.10–3.14 | Yes |
| FFmpeg | **Auto via pip** (`imageio-ffmpeg`) or portable in `tools/ffmpeg/win64/` |
| Ollama (local LLM) | Yes |
| Node.js / npm | **No** |
| Cloud API keys (Mistral/OpenAI) | **No** (do not enable) |

---

## 2. Approved URL Whitelist (Provided)

The following destinations were approved for this project:

### Python packages
- `pypi.org`
- `files.pythonhosted.org`

### AI model repositories
- `huggingface.co`
- `hf.co`
- `openaipublic.azureedge.net`
- `raw.githubusercontent.com`
- `registry.ollama.ai`
- `ollama.com`

### GPU / frameworks (optional)
- `download.pytorch.org`

### External APIs & UI assets
- `api.sarvam.ai`
- `fonts.googleapis.com`
- `fonts.gstatic.com`

### Media processing (optional)
- `youtube.com`
- `youtu.be`
- `*.googlevideo.com`

> **Note:** Final validation approval from the compliance manager is still required per ISG comments.

---

## 3. What Transcriva Uses (Mapped to Whitelist)

| Feature | When internet is used | Approved domain |
|---------|------------------------|-----------------|
| Install Python deps | `pip install -r Requirements.txt` | `pypi.org`, `files.pythonhosted.org` |
| Whisper STT (first run) | Model download once | `openaipublic.azureedge.net` |
| RAG embeddings (first run) | `all-MiniLM-L6-v2` download once | `huggingface.co`, `hf.co` |
| LLM (summary, tasks, chat) | `ollama pull` once; then local | `registry.ollama.ai`, `ollama.com` |
| Web UI fonts | Page load in browser | `fonts.googleapis.com`, `fonts.gstatic.com` |
| App server | Always local | `127.0.0.1:8000` (no external call) |
| Hinglish via Sarvam | Only if enabled in `.env` | `api.sarvam.ai` |
| YouTube input | Only if user pastes YouTube URL | See Section 6 |

---

## 4. Recommended Corporate-Safe Configuration

Use this configuration unless compliance explicitly approves additional options.

### `.env` file (copy from `.env.example`)

```env
LLM_PROVIDER=ollama
OLLAMA_MODEL=llama3.2:1b
WHISPER_MODEL=small
OLLAMA_NUM_GPU=0
```

### Do NOT set (unless separately approved)

```env
# MISTRAL_API_KEY=...        # Uses api.mistral.ai — NOT on whitelist
# LLM_PROVIDER=mistral       # Cloud LLM — NOT on whitelist
```

### Application settings (in UI)

| Setting | Corporate-safe value |
|---------|---------------------|
| Language | **english** (local Whisper) |
| Input source | **Upload Audio/Video** or **Local File Path** |
| YouTube URL | **Avoid** (see Section 6) |
| Hinglish + Sarvam | Optional — only if `api.sarvam.ai` use is approved |

### Optional: disable ChromaDB telemetry

```powershell
$env:ANONYMIZED_TELEMETRY="False"
```

---

## 5. Step-by-Step Installation

### Prerequisites (request IT approval if needed)

1. **Python 3.10–3.14** — company-approved installer  
2. **FFmpeg** — **no separate install needed** if `pip install -r Requirements.txt` succeeds (`imageio-ffmpeg` bundles it from PyPI).  
   **Optional offline carry:** download `ffmpeg-X.X-essentials_build.zip` (NOT `.tar` source) → extract → copy `bin/ffmpeg.exe` + `bin/ffprobe.exe` to `tools/ffmpeg/win64/` (folder already exists). See [tools/ffmpeg/README.md](tools/ffmpeg/README.md).  
3. **Ollama** — install from `https://ollama.com` (approved)

### Quick setup (recommended)

```powershell
cd path\to\Transcriva
.\scripts\setup_company_laptop.ps1
python server.py
```

### Manual setup

```powershell
# Navigate to project folder
cd path\to\Transcriva

# Create virtual environment (recommended)
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# Install dependencies (pypi.org / files.pythonhosted.org only)
pip install -r Requirements.txt

# Verify bundled FFmpeg
python -c "from utils.ffmpeg_setup import configure_ffmpeg; configure_ffmpeg()"

# Pull local LLM model (one-time; registry.ollama.ai)
ollama pull llama3.2:1b

# Configure environment
copy .env.example .env
# Edit .env — keep LLM_PROVIDER=ollama (see Section 4)

# Start application (local only)
python server.py
```

### Open in browser

```
http://127.0.0.1:8000
```

### Demo login (local demo accounts — no external auth)

| Role | Email | Password |
|------|-------|----------|
| Admin | ayush@transcriva.ai | admin123 |
| Member | maria@transcriva.ai | member123 |

---

## 6. Features to Avoid on Corporate Laptop (Unless Extra Approval)

| Feature | Risk | Recommendation |
|---------|------|----------------|
| **Mistral cloud LLM** | Calls `api.mistral.ai` (not whitelisted) | Keep `LLM_PROVIDER=ollama` |
| **YouTube URL input** | `yt-dlp` may contact additional Google domains beyond `*.googlevideo.com` | Use file upload or local path only |
| **`deep-translator` package** | Listed in `Requirements.txt` but unused; would use Google Translate if enabled in code | No action needed at runtime; optional: remove from requirements in future cleanup |
| **GPU PyTorch reinstall** | Uses `download.pytorch.org` (approved) but requires NVIDIA drivers | Optional; CPU mode works with default pip install |

---

## 7. First-Run Network Activity Checklist

Use this when demonstrating compliance to IT/ISG:

- [ ] `pip install` completes using PyPI only  
- [ ] `ollama pull llama3.2:1b` succeeds via `registry.ollama.ai`  
- [ ] First meeting analysis downloads Whisper weights from `openaipublic.azureedge.net`  
- [ ] First RAG chat downloads embedding model from `huggingface.co`  
- [ ] UI loads fonts from `fonts.googleapis.com` / `fonts.gstatic.com`  
- [ ] All API calls during normal use go to `127.0.0.1:8000` only  
- [ ] No `MISTRAL_API_KEY` in `.env`  
- [ ] Language set to **english** unless Sarvam path is approved  

After models are cached locally, the app can run **offline** for analysis and chat (Ollama must remain running locally).

---

## 8. Python 3.13 / 3.14 Notes

- Supported per `Requirements.txt` (Python 3.10–3.14).
- Python 3.13+ requires `audioop-lts` (auto-installed) because stdlib `audioop` was removed.
- Tested on Python 3.14.x with torch 2.13, whisper, chromadb, langchain.
- Production recommendation remains **Python 3.12** for widest package maturity.

---

## 9. Carry Project via Git / USB

1. Clone repo or copy entire `Transcriva` folder to company laptop.
2. Run `.\scripts\setup_company_laptop.ps1` OR follow Section 5 manual steps.
3. Optional offline FFmpeg: download `ffmpeg-9.0-essentials_build.zip` → extract → copy `bin/ffmpeg.exe` + `bin/ffprobe.exe` into `tools/ffmpeg/win64/` (folder already in repo). Do **not** use `.tar` source builds. See [tools/ffmpeg/README.md](tools/ffmpeg/README.md).
4. In UI always use: **english** + **Upload/Local file** (not YouTube).

---

## 10. Data Privacy Notes

- Meeting audio/video uploaded via UI is processed locally.  
- Transcripts, summaries, and tasks are stored in local SQLite (`tasks.db`) and local vector store (`vector_db/`).  
- No meeting content is sent to external LLM APIs when `LLM_PROVIDER=ollama`.  
- Temporary uploads may be stored under `downloads/` during processing and cleaned after analysis.

---

## 11. Troubleshooting

| Issue | Action |
|-------|--------|
| Whisper fails to load | Ensure `torch` and `openai-whisper` installed; allow `openaipublic.azureedge.net` on first run |
| Ollama connection error | Run `ollama serve` or ensure Ollama app is running; verify `ollama pull llama3.2:1b` |
| RAG chat fails on first use | Allow `huggingface.co` for embedding model download |
| FFmpeg errors | Run `python -c "from utils.ffmpeg_setup import configure_ffmpeg; configure_ffmpeg()"`. If it fails: download **essentials zip** (e.g. `ffmpeg-9.0-essentials_build.zip`, not `.tar` source) → copy `bin/ffmpeg.exe` + `bin/ffprobe.exe` to `tools/ffmpeg/win64/`. See [tools/ffmpeg/README.md](tools/ffmpeg/README.md) |
| pip blocked by proxy | Request PyPI access for `pypi.org` and `files.pythonhosted.org` |

---

## 12. Compliance Sign-Off Checklist

For compliance manager final validation:

- [ ] Approved URL whitelist verified against actual runtime behavior  
- [ ] FFmpeg works via `imageio-ffmpeg` (pip) or portable `tools/ffmpeg/win64/`  
- [ ] `.env` reviewed — Ollama-only, no Mistral key  
- [ ] Input method confirmed (upload/local file vs YouTube)  
- [ ] Business justification documented for any optional paths (Sarvam, YouTube, GPU)  
- [ ] User trained on local-data handling and demo account usage  

---

## 13. Quick Reference — Approved vs Not Approved

| Approved for default setup | Not approved / avoid |
|----------------------------|----------------------|
| pypi.org | api.mistral.ai |
| files.pythonhosted.org | translate.google.com |
| huggingface.co / hf.co | Mistral cloud API |
| openaipublic.azureedge.net | Unlisted yt-dlp CDN domains |
| registry.ollama.ai / ollama.com | — |
| fonts.googleapis.com / fonts.gstatic.com | — |
| 127.0.0.1 (local server) | — |
| api.sarvam.ai (optional Hinglish only) | — |

---

**Document version:** 1.3  
**Last updated:** 11-Aug-2026  
**Maintained in:** `Transcriva/COMPANY_LAPTOP_SETUP.md`  
**See also:** `Transcriva/SETUP_GUIDE.md`
