# Transcriva — one-shot setup for company laptop (Ollama + English + Upload/Local)
# Run from project root:  .\scripts\setup_company_laptop.ps1

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $Root

Write-Host "`n=== Transcriva Company Laptop Setup ===" -ForegroundColor Cyan

# 1. Virtual environment
if (-not (Test-Path ".venv\Scripts\python.exe")) {
    Write-Host "Creating virtual environment..."
    python -m venv .venv
}
& .\.venv\Scripts\Activate.ps1

# 2. Python dependencies (PyPI only)
Write-Host "Installing Python packages..."
pip install --upgrade pip
pip install -r Requirements.txt

# 3. Environment file
if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "Created .env from .env.example (Ollama + English defaults)"
}

# 4. Verify FFmpeg (bundled via imageio-ffmpeg or tools/ffmpeg/win64/)
Write-Host "Checking FFmpeg..."
python -c "from utils.ffmpeg_setup import configure_ffmpeg; configure_ffmpeg()"

# 5. Ollama model (requires Ollama installed separately)
Write-Host "`nPulling Ollama model (one-time, needs registry.ollama.ai)..."
try {
    ollama pull llama3.2:1b
} catch {
    Write-Host "WARN: Could not pull Ollama model. Install Ollama from https://ollama.com first." -ForegroundColor Yellow
}

Write-Host "`n=== Setup complete ===" -ForegroundColor Green
Write-Host "Start app:  python server.py"
Write-Host "Open:       http://127.0.0.1:8000"
Write-Host "Use:        Language = english, Input = Upload Audio/Video or Local File Path`n"
