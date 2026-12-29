"""Validate the player files, then zip from the root without a wrapper directory."""
import hashlib
import re
import subprocess
import sys
import zipfile
from pathlib import Path

work, release = map(Path, sys.argv[1:])
audit = Path(__file__).resolve().parents[2] / ".codex/minitool-zip-builder/scripts/audit_artifact.py"
allowed = {".html", ".js", ".css", ".svg", ".webp", ".png", ".json"}
blocked = r"""(?ix)
  \b(?:localStorage|sessionStorage|indexedDB|XMLHttpRequest|WebSocket|EventSource|
  RTCPeerConnection|WebAssembly|SharedArrayBuffer|DeviceMotionEvent|DeviceOrientationEvent|
  requestFullscreen|webkitRequestFullscreen|Worker|SharedWorker|Accelerometer|Gyroscope|Magnetometer)\b
  | \b(?:fetch|eval|prompt|window\.open|new\s+Function|document\.execCommand|import)\s*\(
  | navigator\.(?:clipboard|geolocation|bluetooth|usb|hid|serial|connection|credentials|locks|getBattery|storage|serviceWorker|mediaDevices|wakeLock)
  | <(?:base|iframe|object|form)\b|javascript:|target=.(_blank)|\s(?:onclick|onload|onerror)\s*=
  | (?:href=|src=|url\()\s*['"]?(?:https?:|//)
"""

def check(path):
    if audit.is_file():
        subprocess.run([sys.executable, "-X", "utf8", str(audit), str(path)],check=True)
    else:
        print("External platform audit script unavailable; bundled static and ZIP checks only.", flush=True)

def inspect(folder):
    entries = {f.relative_to(folder).as_posix() for f in folder.rglob("*") if f.is_file()}
    assert [f for f in entries if f.endswith(".html")] == ["index.html"]
    assert all(Path(f).suffix in allowed for f in entries)
    text = "\n".join((folder/f).read_text("utf8") for f in sorted(entries) if f.endswith((".js",".css",".html",".svg")))
    found = re.search(blocked, text)
    if found:
        raise ValueError(text[found.start()-65:found.end()+65])
    assert not re.search(r"base64,|<script\b(?![^>]*\bsrc=)|type=.module", text, re.I)
    literal = set(re.findall(r"assets/[\w./-]+\.(?:webp|svg|png)", text))
    assert literal <= entries, sorted(literal-entries)
    assert all(k in entries for k in ("game.css","game.js","boot.js"))
    print(f"Static checks passed. {len(literal)} literal image paths. No embedded Base64.",flush=True)
    check(folder)

for name in ("minitool","offline"):
    folder = work / name
    if name == "minitool":
        inspect(folder)
    filename = f"traveler-{name}.zip"
    target = work / filename
    with zipfile.ZipFile(target,"w",zipfile.ZIP_DEFLATED,compresslevel=9) as archive:
        for file in sorted(folder.rglob("*")):
            if file.is_file():
                entry = zipfile.ZipInfo(file.relative_to(folder).as_posix())
                archive.writestr(entry,file.read_bytes(),zipfile.ZIP_DEFLATED,compresslevel=9)
    with zipfile.ZipFile(target) as archive:
        assert archive.testzip() is None and "index.html" in archive.namelist()
        if name == "minitool":
            # Official H5 ZIP preflight limits (MiB), even without external CLI.
            count = len(archive.infolist())
            expanded = sum(item.file_size for item in archive.infolist())
            size = target.stat().st_size
            print(f"Mini-tool ZIP preflight: {size} compressed bytes, {expanded} expanded bytes, {count} entries.")
            if not (0 < size <= 10*1024**2 and expanded <= 30*1024**2 and count <= 2000):
                raise ValueError("Mini-tool ZIP exceeds platform package limits; not released.")
    if name == "minitool":
        check(target)
    data = target.read_bytes()
    (release/filename).write_bytes(data)
    print(filename, len(data), hashlib.sha256(data).hexdigest())
