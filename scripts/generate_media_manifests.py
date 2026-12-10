#!/usr/bin/env python3
"""Generate static JSON manifests for CASA media folders."""
import json
from pathlib import Path
from urllib.parse import quote

OWNER = "varmoraj"
REPO = "Casa"
BRANCH = "main"
FOLDERS = {
    "media": {".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"},
    "videos": {".mp4", ".webm", ".ogg", ".mov", ".m4v"},
    "inspiration-media": {".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"},
    "inspiration-videos": {".mp4", ".webm", ".ogg", ".mov", ".m4v"},
}

for folder, extensions in FOLDERS.items():
    directory = Path(folder)
    files = []
    if directory.exists():
        for path in sorted(directory.iterdir(), key=lambda p: p.name.lower()):
            if path.is_file() and path.suffix.lower() in extensions:
                files.append({
                    "name": path.name,
                    "url": f"https://raw.githubusercontent.com/{OWNER}/{REPO}/{BRANCH}/{folder}/{quote(path.name)}",
                })
    output = Path("data") / f"{folder}-manifest.json"
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps({"version": 1, "folder": folder, "files": files}, ensure_ascii=False, indent=2) + "\\n", encoding="utf-8")
    print(f"{folder}: {len(files)} files -> {output}")
