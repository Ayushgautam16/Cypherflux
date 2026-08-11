# Portable FFmpeg (Windows)

Transcriva needs FFmpeg to convert uploaded MP4/M4A/MP3 files to WAV before Whisper runs.

> **Full setup guide:** [../../SETUP_GUIDE.md](../../SETUP_GUIDE.md) (Section 3 — FFmpeg)  
> **Company laptop doc:** [../../COMPANY_LAPTOP_SETUP.md](../../COMPANY_LAPTOP_SETUP.md)

---

## Project folder (already created)

Ye folder project me **pehle se ready hai** — tumhe sirf `.exe` files copy karni hain:

```
Transcriva/tools/ffmpeg/win64/
```

---

## Option A — Automatic (recommended for company laptop)

After `pip install -r Requirements.txt`, the **`imageio-ffmpeg`** package installs a bundled `ffmpeg.exe` from PyPI (`pypi.org`). No separate FFmpeg download needed.

Verify:

```powershell
python -c "from utils.ffmpeg_setup import configure_ffmpeg; configure_ffmpeg()"
```

---

## Option B — Carry binaries in repo (offline / USB)

Use this if you want FFmpeg inside the project folder before copying to company laptop.

### Wrong vs correct download

| File | Use? |
|------|------|
| `ffmpeg-8.1.2.tar` (source code) | **No** — needs compiling, no `.exe` |
| `ffmpeg-9.0-essentials_build.zip` | **Yes** — Windows `.exe` binaries |

### Download (Windows essentials build)

1. Go to https://www.gyan.dev/ffmpeg/builds/
2. Download **release essentials** zip (Windows 64-bit)  
   Example: `ffmpeg-9.0-essentials_build.zip`

Alternative: https://github.com/BtbN/FFmpeg-Builds/releases (win64 essentials zip)

### Extract and copy

1. Right-click zip → **Extract All…**
2. Open extracted folder → go to **`bin`** folder
3. Copy **only these 2 files**:

| From (inside zip) | To (project folder) |
|-------------------|---------------------|
| `bin/ffmpeg.exe` | `Transcriva/tools/ffmpeg/win64/ffmpeg.exe` |
| `bin/ffprobe.exe` | `Transcriva/tools/ffmpeg/win64/ffprobe.exe` |

> `ffplay.exe` is **not required**.

### Final structure

```
Transcriva/
  tools/
    ffmpeg/
      README.md          ← this file
      win64/
        ffmpeg.exe       ← paste here
        ffprobe.exe      ← paste here
```

### Verify

```powershell
cd path\to\Transcriva
.\tools\ffmpeg\win64\ffmpeg.exe -version
python -c "from utils.ffmpeg_setup import configure_ffmpeg; configure_ffmpeg()"
```

Expected output includes version info and:
```text
[INFO] FFmpeg ready: ...\tools\ffmpeg\win64\ffmpeg.exe
```

### Carry to company laptop

Copy entire `Transcriva` folder via Git or USB — FFmpeg travels with the project.

> Binaries ~80 MB. Many teams use USB instead of Git LFS.

---

## Option C — System FFmpeg

If IT installs FFmpeg globally:

```powershell
ffmpeg -version
```

Transcriva will auto-detect it on PATH.

---

## Priority order (built into app)

1. `.env` → `FFMPEG_PATH` / `FFPROBE_PATH`
2. `tools/ffmpeg/win64/` (portable in repo)
3. `imageio-ffmpeg` (pip bundled)
4. System PATH

**Code:** `utils/ffmpeg_setup.py`

---

## Override via `.env`

```env
FFMPEG_PATH=C:\path\to\ffmpeg.exe
FFPROBE_PATH=C:\path\to\ffprobe.exe
```
