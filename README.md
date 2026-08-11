# Transcriva AI 🎬

**Transcriva AI** is a state-of-the-art, 100% private and offline AI meeting intelligence platform. It transcribes audio and video meetings locally using OpenAI Whisper, generates executive summaries and titles with Ollama, automatically parses action items into a persistent SQLite Task Manager, and provides an interactive RAG (Retrieval-Augmented Generation) chat assistant to query your meeting transcripts.

Powered by a sleek **dark premium static frontend**, **Local Ollama (`llama3.2:1b`)**, **Chroma Vector DB**, and **PyTorch + OpenAI Whisper**, Transcriva AI runs **100% locally on your computer with ZERO external API calls, ZERO cloud subscription fees, and total data privacy**.

![Status](https://img.shields.io/badge/Status-Active-success) ![Python](https://img.shields.io/badge/Python-3.10--3.14-blue) ![Execution](https://img.shields.io/badge/Execution-100%25%20Local-purple) ![License](https://img.shields.io/badge/License-MIT-green)

> **Company laptop / portable setup:** See **[SETUP_GUIDE.md](SETUP_GUIDE.md)** (Hindi + English) and **[COMPANY_LAPTOP_SETUP.md](COMPANY_LAPTOP_SETUP.md)** (compliance).  
> **Recommended config:** Ollama + English + Upload/Local file. FFmpeg auto via `imageio-ffmpeg` — no separate install.

---

## ✨ Key Features

- **📊 Modern Premium Dashboard**: Sleek static HTML/CSS/JS interface featuring Light ☀️ / Dark 🌙 theme mode, premium dashboard cards, role-based navigation, and a meeting-analysis workspace.
- **🔒 100% Local & Offline**: Zero cloud API keys required. All processing runs on your local machine with complete security and zero corporate proxy dependency.
- **🎙️ Local Speech-to-Text**: High-accuracy transcription powered by OpenAI Whisper (`tiny`, `base`, `small`, `medium`).
- **🧠 Local LLM Intelligence**: Powered by **Ollama** (`llama3.2:1b`) for ultra-fast meeting title generation, executive summaries, action items, key decisions, and open questions.
- **📌 SQLite Task Manager**: Automatically parses meeting action items into an interactive Task Management workspace with Team Lead assignee allocation, status tracking (`Pending`, `In Progress`, `Completed`), deadline pickers, and task deletion.
- **💬 Interactive RAG Meeting Chat**: Conversational RAG workspace powered by local ChromaDB and HuggingFace embeddings (`all-MiniLM-L6-v2`) to answer any question about your meetings.
- **📁 Multi-Source Input**: Process YouTube video URLs, local audio/video files (`.mp3, .wav, .m4a, .mp4`), or direct file uploads.

---

## 🛠️ Prerequisites

1. **Python 3.10 to 3.14** (3.12 recommended; 3.13+ needs `audioop-lts` — auto in Requirements.txt)
2. **FFmpeg** — auto via `pip install` (`imageio-ffmpeg`). **Optional offline:** download `ffmpeg-X.X-essentials_build.zip` (not `.tar` source) → copy `bin/ffmpeg.exe` + `bin/ffprobe.exe` to `tools/ffmpeg/win64/` ([detail](tools/ffmpeg/README.md))
3. **Ollama** (installed from [ollama.com](https://ollama.com))

## 📦 Install on Another Laptop (Git / USB)

**Full guide:** [SETUP_GUIDE.md](SETUP_GUIDE.md)

**Quick (company laptop):**
```powershell
cd Transcriva
.\scripts\setup_company_laptop.ps1
python server.py
```

**Manual steps:**
1. Install Python 3.10–3.14 and Ollama
2. Clone or copy the `Transcriva` folder
3. `pip install -r Requirements.txt`
4. Copy `.env.example` → `.env` (keep `LLM_PROVIDER=ollama`)
5. `ollama pull llama3.2:1b`
6. `python server.py` → open `http://127.0.0.1:8000`
7. In UI: **Language = english**, **Input = Upload or Local file** (avoid YouTube)

---

## 🚀 Quick Start Guide

### 1. Install Ollama & Pull Model
Install [Ollama](https://ollama.com) and pull the lightweight `llama3.2:1b` model:
```bash
ollama pull llama3.2:1b
```

### 2. Install Python Dependencies
```bash
pip install -r Requirements.txt
```

Verify portable FFmpeg (no system install needed):
```bash
python -c "from utils.ffmpeg_setup import configure_ffmpeg; configure_ffmpeg()"
```

> **Optional (NVIDIA GPU Acceleration)**:
> To enable GPU acceleration for 10x-20x faster Whisper transcription, install CUDA-enabled PyTorch:
> ```bash
> pip install torch torchaudio --index-url https://download.pytorch.org/whl/cu121 --force-reinstall
> ```

### 3. Configure Environment
Copy [.env.example](Transcriva/.env.example) to [.env](file:///c:/Users/ayush/OneDrive/Desktop/tech%20m%20trnascriva/Transcriva/.env) and keep the default Ollama settings:
```env
LLM_PROVIDER=ollama
OLLAMA_MODEL=llama3.2:1b
WHISPER_MODEL=small
OLLAMA_NUM_GPU=0
```

### 4. Run the App

**Full app (Frontend + Backend — recommended):**
```bash
python server.py
```
Open: `http://127.0.0.1:8000`

**Sirf frontend (UI preview, no API):**
```bash
python -m http.server 5500
```
Open: `http://127.0.0.1:5500` — login/analysis kaam nahi karega.

**Ollama (alag terminal, LLM ke liye):**
```bash
ollama serve
ollama pull llama3.2:1b
```

See [SETUP_GUIDE.md](SETUP_GUIDE.md) Section 12 for full frontend/backend commands.

Demo login accounts:
- Admin: `ayush@transcriva.ai` / `admin123`
- Member: `maria@transcriva.ai` / `member123`

The meeting analysis page supports YouTube URLs, local file paths, and browser file uploads.

The meeting-analysis pipeline remains in the Python core modules and CLI entry point. The HTML/CSS/JS layer is only the presentation shell.

---

## ✅ Whitelist-Safe Run Checklist

If you want to keep the default Ollama-based flow and stay within the approved domains, use this setup:

1. Set `LLM_PROVIDER=ollama` in `.env`.
2. Keep `OLLAMA_MODEL=llama3.2:1b` or another Ollama model already approved for your environment.
3. Keep `WHISPER_MODEL=small` unless you already have a local Whisper checkpoint available.
4. Use `ollama.com` / `registry.ollama.ai` only for Ollama installation and model pull.
5. Install Python packages only from `pypi.org` / `files.pythonhosted.org`.
6. If you use audio transcription, allow `openaipublic.azureedge.net` for Whisper model download.
7. If you use embeddings, allow `huggingface.co` / `hf.co` for `sentence-transformers` model retrieval.
8. If you use YouTube input, allow `youtube.com`, `youtu.be`, and `*.googlevideo.com`.

Avoid switching `LLM_PROVIDER` to `mistral`, because that path is not part of your approved whitelist.

---

## 📂 Project Structure

```
Transcriva/
├── server.py               # Stdlib backend + static file server + API endpoints
├── index.html              # Static frontend shell
├── styles.css              # Transcriva design system
├── app.js                  # Frontend controller and API integration
├── main.py                 # CLI pipeline entry point
├── tasks.db                # SQLite database for persistent Task Management
├── core/
│   ├── transcriber.py      # Local OpenAI Whisper STT engine
│   ├── summarizer.py       # Meeting summarization module (Local Ollama)
│   ├── extractor.py        # Action items, key decisions & questions extractor
│   ├── rag_engine.py       # RAG context retriever & Q&A pipeline
│   ├── vector_store.py     # ChromaDB & HuggingFace embedding manager
│   └── task_manager.py     # SQLite task database CRUD & auto-sync engine
├── utils/
│   ├── audio_processor.py  # Audio download, slicing & conversion utilities
│   └── ffmpeg_setup.py     # Portable FFmpeg (imageio-ffmpeg / tools/ffmpeg/win64/)
├── scripts/
│   └── setup_company_laptop.ps1  # One-click company laptop setup
├── tools/
│   └── ffmpeg/             # Optional portable ffmpeg.exe + ffprobe.exe
├── SETUP_GUIDE.md          # Complete setup (Hindi + English)
├── COMPANY_LAPTOP_SETUP.md # ISG compliance one-pager
├── Requirements.txt        # Full Python dependency list (Python 3.10–3.14)
├── .env                    # Environment configuration
└── README.md               # Project documentation
```

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for details.
