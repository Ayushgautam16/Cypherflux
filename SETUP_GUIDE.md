# Transcriva — Complete Setup Guide (Company Laptop + Portable)

**Ye document project folder me sab kuch ek jagah explain karta hai:**  
Python version, Ollama + English + Upload setup, portable FFmpeg, Git se laptop par le jana, approved URLs, aur troubleshooting.

**Related files in this folder:**
| File | Purpose |
|------|---------|
| `SETUP_GUIDE.md` | Ye file — poora setup guide (Hindi + English) |
| `COMPANY_LAPTOP_SETUP.md` | ISG/compliance focused one-pager for IT review |
| `tools/ffmpeg/README.md` | FFmpeg portable options detail |
| `scripts/setup_company_laptop.ps1` | One-click setup script |
| `.env.example` | Safe default config (Ollama + Whisper) |
| `Requirements.txt` | Python dependencies (3.10–3.14) |

---

## 1. Recommended Use (Company Laptop)

Tum mostly ye config use karoge:

| Setting | Value |
|---------|-------|
| LLM | **Ollama** (local) |
| Language | **english** (local Whisper) |
| Input | **Upload Audio/Video** ya **Local File Path** |
| YouTube | **Mat use karo** (extra domains) |
| Hinglish/Sarvam | **Mat use karo** unless IT approves `api.sarvam.ai` |
| Mistral cloud | **Kabhi mat enable karo** (`api.mistral.ai` not approved) |

### `.env` (copy from `.env.example`)

```env
LLM_PROVIDER=ollama
OLLAMA_MODEL=llama3.2:1b
WHISPER_MODEL=small
OLLAMA_NUM_GPU=0
```

---

## 2. Python Version Support

| Version | Status |
|---------|--------|
| Python 3.10 – 3.12 | Fully supported (3.12 recommended for production) |
| Python 3.13 – 3.14 | Supported — extra package auto-installs |

**Python 3.13+ par extra dependency:**
```txt
audioop-lts>=0.2.1; python_version>='3.13'
```
Python ne `audioop` module hata diya; `pydub` ke liye ye package chahiye.

**Tested:** Python 3.14.3/3.14.6 par torch, whisper, chromadb, langchain sab install ho jata hai.

---

## 3. FFmpeg — Portable Jugaad (No Separate Install)

Transcriva uploaded MP4/M4A/MP3 ko WAV me convert karta hai (Whisper ke liye).  
**Alag FFmpeg installer ki zaroorat nahi** agar neeche wale options use karo.

### Option A — Automatic (Recommended)

`Requirements.txt` me `imageio-ffmpeg` hai. `pip install` par FFmpeg PyPI se auto aata hai.

```powershell
pip install -r Requirements.txt
python -c "from utils.ffmpeg_setup import configure_ffmpeg; configure_ffmpeg()"
```

Expected output:
```text
[INFO] FFmpeg ready: ...\imageio_ffmpeg\binaries\ffmpeg-win-x86_64-v7.1.exe
```

### Option B — Repo ke saath carry karo (Offline / USB)

Project me folder **pehle se bana hua hai** — tumhe sirf 2 `.exe` files copy karni hain:

```
Transcriva/tools/ffmpeg/win64/    ← ye folder already exists
```

#### Galat vs Sahi download

| Download | Sahi? | Kyon |
|----------|-------|------|
| `ffmpeg-8.1.2.tar` / source code | **Nahi** | Compile karna padta hai; `.exe` nahi milta |
| `ffmpeg-X.X-essentials_build.zip` | **Haan** | Windows ready `.exe` binaries |

#### Step-by-step (Windows essentials build)

**Step 1 — Download karo**

Ye zip file download karo (Windows 64-bit **essentials** build):

- https://www.gyan.dev/ffmpeg/builds/ → **release essentials** (zip)  
  Example name: `ffmpeg-9.0-essentials_build.zip`
- Ya: https://github.com/BtbN/FFmpeg-Builds/releases → win64 essentials zip

> **Mat download karo:** `.tar` source code, Linux builds, ya full build (zaroorat se zyada bada).

**Step 2 — Extract karo**

- Zip par right-click → **Extract All…**
- Extract ke baad folder kuch aisa dikhega:
  ```
  ffmpeg-9.0-essentials_build/
    bin/
      ffmpeg.exe      ← chahiye
      ffprobe.exe     ← chahiye
      ffplay.exe      ← optional, zaroorat nahi
    doc/
    presets/
  ```

**Step 3 — Sirf 2 files copy karo**

`bin` folder se ye 2 files copy karo:

```
From: Downloads\ffmpeg-9.0-essentials_build\bin\
To:   Transcriva\tools\ffmpeg\win64\
```

- `ffmpeg.exe`
- `ffprobe.exe`

**Step 4 — Final folder structure**

```
Transcriva/
  tools/
    ffmpeg/
      README.md
      win64/
        ffmpeg.exe      ← tumne yahan paste kiya
        ffprobe.exe     ← tumne yahan paste kiya
```

**Step 5 — Verify karo**

```powershell
cd path\to\Transcriva
.\tools\ffmpeg\win64\ffmpeg.exe -version
python -c "from utils.ffmpeg_setup import configure_ffmpeg; configure_ffmpeg()"
```

Expected:
```text
ffmpeg version 9.0 ...
[INFO] FFmpeg ready: ...\tools\ffmpeg\win64\ffmpeg.exe
```

**Step 6 — Company laptop par le jao**

Poora `Transcriva` folder Git clone ya USB se copy karo — FFmpeg saath chalega.

> Binaries ~80 MB hain — zyada log USB se copy karte hain, Git LFS optional.

### Option C — System FFmpeg

Agar IT ne globally install kiya ho:
```powershell
ffmpeg -version
```
App auto-detect karegi.

### Priority order (code me built-in)

1. `.env` → `FFMPEG_PATH` / `FFPROBE_PATH`
2. `tools/ffmpeg/win64/` (bundled in repo)
3. `imageio-ffmpeg` (pip bundled)
4. System PATH

**Code file:** `utils/ffmpeg_setup.py`

---

## 4. Git Repo se Company Laptop par Le Jana

### Step 1 — Repo clone / copy

```powershell
git clone <your-github-repo-url>
cd Transcriva
```

Ya USB se poora folder copy karo.

### Step 2 — One-click setup

```powershell
.\scripts\setup_company_laptop.ps1
```

Ye script:
- `.venv` banata hai
- `pip install -r Requirements.txt` chalata hai
- `.env` banata hai (agar nahi hai)
- FFmpeg verify karta hai
- `ollama pull llama3.2:1b` try karta hai

### Step 3 — Manual setup (alternative)

```powershell
cd Transcriva
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r Requirements.txt
copy .env.example .env
python -c "from utils.ffmpeg_setup import configure_ffmpeg; configure_ffmpeg()"
ollama pull llama3.2:1b
python server.py
```

### Step 4 — Browser me kholo

```
http://127.0.0.1:8000
```

### Step 5 — UI settings

- **Language:** english
- **Input:** Upload Audio/Video **ya** Local File Path
- YouTube URL mat daalo

---

## 5. Prerequisites Checklist

| Item | Required? | Notes |
|------|-----------|-------|
| Python 3.10–3.14 | Yes | Company-approved installer |
| FFmpeg | Auto | via `imageio-ffmpeg` or `tools/ffmpeg/win64/` |
| Ollama | Yes | Install from `ollama.com` (approved) |
| Node.js / npm | No | Static frontend, no build step |
| Cloud API keys | No | Ollama-only setup |
| Separate FFmpeg installer | No | Portable jugaad built-in |

---

## 6. Approved URL Whitelist (ISG CESP Level 1)

### Safe / approved domains

| Domain | Kab use hota hai |
|--------|------------------|
| `pypi.org`, `files.pythonhosted.org` | `pip install` |
| `openaipublic.azureedge.net` | Whisper model (first run only) |
| `huggingface.co`, `hf.co` | RAG embedding model (first run only) |
| `registry.ollama.ai`, `ollama.com` | Ollama install + model pull |
| `fonts.googleapis.com`, `fonts.gstatic.com` | Web UI fonts |
| `127.0.0.1:8000` | App server (always local) |
| `download.pytorch.org` | Optional GPU PyTorch |

### Avoid (default setup me)

| Domain / Feature | Kyon |
|------------------|------|
| `api.mistral.ai` | Not whitelisted |
| `translate.google.com` | Not whitelisted |
| YouTube URL input | Extra yt-dlp CDN domains |
| `LLM_PROVIDER=mistral` | Cloud LLM — avoid |
| Hinglish + Sarvam | Only if `api.sarvam.ai` approved |

---

## 7. First Run — Kya Download Hoga (One-Time)

Pehli baar meeting analyze karoge tab ye downloads honge:

1. **Whisper `small` model** → `openaipublic.azureedge.net`
2. **Embedding model** (`all-MiniLM-L6-v2`) → `huggingface.co`
3. **Ollama model** → `registry.ollama.ai` (via `ollama pull`)

Uske baad app **offline** chal sakti hai (Ollama locally running hona chahiye).

---

## 8. Demo Login Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | ayush@transcriva.ai | admin123 |
| Member | maria@transcriva.ai | member123 |
| Member | rahul@transcriva.ai | member123 |
| Member | anujha@transcriva.ai | member123 |

---

## 9. Project Folder Structure (Important Files)

```
Transcriva/
├── server.py                      # Backend + static server (python server.py)
├── index.html, app.js, styles.css # Frontend
├── main.py                        # CLI pipeline
├── Requirements.txt               # Python deps (3.10–3.14)
├── .env.example                   # Safe defaults
├── SETUP_GUIDE.md                 # Ye file
├── COMPANY_LAPTOP_SETUP.md        # Compliance doc for IT
├── scripts/
│   └── setup_company_laptop.ps1   # One-click setup
├── tools/
│   └── ffmpeg/
│       ├── README.md              # FFmpeg detail
│       └── win64/                 # ffmpeg.exe + ffprobe.exe yahan paste karo (folder ready hai)
├── utils/
│   ├── ffmpeg_setup.py            # Portable FFmpeg config
│   └── audio_processor.py         # Upload → WAV conversion
└── core/                          # Whisper, Ollama, RAG, tasks
```

---

## 10. Troubleshooting

| Problem | Solution |
|---------|----------|
| FFmpeg error | `python -c "from utils.ffmpeg_setup import configure_ffmpeg; configure_ffmpeg()"`. Fail ho to `ffmpeg-9.0-essentials_build.zip` (NOT `.tar` source) download karo → `bin\ffmpeg.exe` + `bin\ffprobe.exe` copy karo `tools/ffmpeg/win64/` me |
| Whisper load fail | `pip install torch openai-whisper`; allow `openaipublic.azureedge.net` |
| Ollama error | Ollama app chalu karo; `ollama pull llama3.2:1b` |
| RAG chat fail (first time) | Allow `huggingface.co` |
| pydub / audioop error (Python 3.13+) | `pip install audioop-lts` |
| pip blocked | IT se `pypi.org` access request karo |
| Save/Assign not working | Server restart: `python server.py`; browser hard refresh `Ctrl+Shift+R` |

---

## 11. Optional Environment Variables

```env
# FFmpeg override (optional)
# FFMPEG_PATH=C:\path\to\ffmpeg.exe
# FFPROBE_PATH=C:\path\to\ffprobe.exe

# Disable ChromaDB telemetry (optional)
# Run in PowerShell before server start:
# $env:ANONYMIZED_TELEMETRY="False"
```

---

---

## 12. Frontend / Backend Alag-Alag Chalu Karna

> **Note:** Is project me frontend static files hain (`index.html`, `app.js`, `styles.css`) aur backend Python API (`server.py`).  
> **Recommended:** dono ek saath → `python server.py` (port `8000`).

Pehle virtual environment activate karo (har terminal me):

```powershell
cd path\to\Transcriva
.\.venv\Scripts\Activate.ps1
```

### Option 1 — Poora app (Frontend + Backend) — Recommended

Ek hi command se UI + API dono chalte hain:

```powershell
python server.py
```

Browser:
```
http://127.0.0.1:8000
```

Different port:
```powershell
python server.py --port 8080
```

---

### Option 2 — Sirf Frontend (UI preview only)

Static files serve karo — **login, tasks, meeting analysis API kaam nahi karega** (backend off hai):

```powershell
python -m http.server 5500
```

Browser:
```
http://127.0.0.1:5500
```

Ya seedha file kholo (limited — kuch browser features block ho sakte hain):
```powershell
start index.html
```

> Frontend-only mode sirf UI/design dekhne ke liye. Real use ke liye backend chalu karna zaroori hai.

---

### Option 3 — Sirf Backend (API server)

Backend start karo (ye frontend files bhi serve karta hai same port par):

```powershell
python server.py
```

API base URL:
```
http://127.0.0.1:8000/api/
```

Examples:
- `POST /api/login`
- `GET /api/tasks`
- `POST /api/analyze`

Agar tum **sirf API test** karna chahte ho bina browser UI ke, backend terminal me ye chalao:

```powershell
python server.py
```

Phir Postman/curl se `http://127.0.0.1:8000/api/...` hit karo.

---

### Option 4 — Do alag terminals (dev workflow)

**Terminal 1 — Backend (API + full app server):**
```powershell
cd path\to\Transcriva
.\.venv\Scripts\Activate.ps1
python server.py
```

**Terminal 2 — Ollama (LLM ke liye, alag process):**
```powershell
ollama serve
```
> Agar Ollama desktop app already chalu hai to ye step skip karo.

**Terminal 3 — Sirf frontend static server (optional, UI-only preview):**
```powershell
cd path\to\Transcriva
python -m http.server 5500
```

| Terminal | Command | URL | Kya chalega |
|----------|---------|-----|-------------|
| 1 | `python server.py` | `http://127.0.0.1:8000` | Frontend + Backend (use this) |
| 2 | `ollama serve` | local | LLM summaries/tasks/chat |
| 3 (optional) | `python -m http.server 5500` | `http://127.0.0.1:5500` | Sirf static UI preview |

---

## 13. Quick Commands Cheat Sheet

```powershell
# Setup (one time)
.\scripts\setup_company_laptop.ps1

# Full app — Frontend + Backend (recommended)
python server.py

# Sirf frontend static preview (no API)
python -m http.server 5500

# Backend/API server (same as full app)
python server.py

# Ollama LLM (separate terminal)
ollama serve
ollama pull llama3.2:1b

# Verify FFmpeg
python -c "from utils.ffmpeg_setup import configure_ffmpeg; configure_ffmpeg()"

# Browser open
start http://127.0.0.1:8000
```

---

**Document version:** 1.2  
**Last updated:** 11-Aug-2026  
**Maintained in:** `Transcriva/SETUP_GUIDE.md`
