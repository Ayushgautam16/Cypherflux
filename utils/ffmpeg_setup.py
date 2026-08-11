"""Configure FFmpeg for pydub — portable repo bundle or PyPI fallback."""

from __future__ import annotations

import os
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOOLS_FFMPEG = ROOT / "tools" / "ffmpeg" / "win64"

_CONFIGURED = False


def _candidate_paths() -> list[tuple[Path, Path | None]]:
    """Return (ffmpeg, ffprobe) candidates in priority order."""
    candidates: list[tuple[Path, Path | None]] = []

    env_ffmpeg = os.getenv("FFMPEG_PATH", "").strip()
    env_ffprobe = os.getenv("FFPROBE_PATH", "").strip()
    if env_ffmpeg:
        ff = Path(env_ffmpeg)
        fp = Path(env_ffprobe) if env_ffprobe else ff.with_name("ffprobe.exe")
        candidates.append((ff, fp if fp.exists() else None))

    bundled_ffmpeg = TOOLS_FFMPEG / "ffmpeg.exe"
    bundled_ffprobe = TOOLS_FFMPEG / "ffprobe.exe"
    if bundled_ffmpeg.exists():
        candidates.append(
            (bundled_ffmpeg, bundled_ffprobe if bundled_ffprobe.exists() else None)
        )

    try:
        import imageio_ffmpeg

        pip_ffmpeg = Path(imageio_ffmpeg.get_ffmpeg_exe())
        if pip_ffmpeg.exists():
            candidates.append((pip_ffmpeg, None))
    except Exception:
        pass

    system_ffmpeg = shutil.which("ffmpeg")
    if system_ffmpeg:
        system_ffprobe = shutil.which("ffprobe")
        candidates.append(
            (Path(system_ffmpeg), Path(system_ffprobe) if system_ffprobe else None)
        )

    return candidates


def _verify(exe: Path) -> bool:
    try:
        subprocess.run(
            [str(exe), "-version"],
            capture_output=True,
            check=True,
            timeout=15,
        )
        return True
    except Exception:
        return False


def resolve_ffmpeg() -> tuple[Path, Path | None]:
    for ffmpeg, ffprobe in _candidate_paths():
        if _verify(ffmpeg):
            if ffprobe and not _verify(ffprobe):
                ffprobe = None
            return ffmpeg, ffprobe
    raise RuntimeError(
        "FFmpeg not found. Options:\n"
        "  1) pip install imageio-ffmpeg  (auto-bundled via PyPI)\n"
        "  2) Copy ffmpeg.exe + ffprobe.exe to tools/ffmpeg/win64/\n"
        "  3) Install FFmpeg on system PATH\n"
        "  4) Set FFMPEG_PATH in .env"
    )


def configure_ffmpeg() -> Path:
    """Point pydub at FFmpeg. Safe to call multiple times."""
    global _CONFIGURED
    ffmpeg, ffprobe = resolve_ffmpeg()

    tools_dir = str(TOOLS_FFMPEG if TOOLS_FFMPEG.exists() else ffmpeg.parent)
    path_entries = os.environ.get("PATH", "").split(os.pathsep)
    if tools_dir not in path_entries:
        os.environ["PATH"] = tools_dir + os.pathsep + os.environ.get("PATH", "")

    from pydub import AudioSegment

    AudioSegment.converter = str(ffmpeg)
    if ffprobe:
        AudioSegment.ffprobe = str(ffprobe)
    else:
        # pydub prefers ffprobe for metadata; ffmpeg often works for decode-only paths.
        AudioSegment.ffprobe = str(ffmpeg)

    _CONFIGURED = True
    print(f"[INFO] FFmpeg ready: {ffmpeg}")
    return ffmpeg
