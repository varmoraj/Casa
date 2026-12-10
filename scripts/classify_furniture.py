#!/usr/bin/env python3
"""Incrementally classify CASA collection photos with Gemini's free-tier vision model."""
import base64, hashlib, json, mimetypes, os, pathlib, time, urllib.error, urllib.request

ROOT = pathlib.Path(".")
MEDIA = ROOT / "media"
OUTPUT = ROOT / "data" / "furniture-categories.json"
API_KEY = os.environ.get("GEMINI_API_KEY", "")
MODEL = "gemini-3.5-flash-lite"
SUPPORTED = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"}
CATEGORIES = [
    "Beds", "Sofas", "Tables", "Chairs", "Wardrobes",
    "TV Units", "Cabinets & Storage", "Dining Furniture",
    "Office Furniture", "Bedroom Furniture", "Living Room Furniture", "Other"
]
PROMPT = """You are classifying product photographs for CASA, a premium furniture brand.
Inspect the image and return ONLY valid JSON in this exact shape:
{"categories":["Sofas","Tables"]}
Choose every category clearly visible and relevant. Multi-label is required: if one photo contains a sofa, table and chairs, include all three.
Allowed categories only:
""" + ", ".join(CATEGORIES) + """
Use specific furniture types first. Add room categories only when the furniture is clearly styled for that room. Use Other only when no listed furniture category fits. Do not infer unseen items. Return an empty categories array only if the image is not furniture/interior related."""

def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()

def call_gemini(path):
    mime = mimetypes.guess_type(path.name)[0] or "image/jpeg"
    encoded = base64.b64encode(path.read_bytes()).decode("ascii")
    payload = {
        "contents": [{"parts": [
            {"text": PROMPT},
            {"inline_data": {"mime_type": mime, "data": encoded}}
        ]}],
        "generationConfig": {"responseMimeType": "application/json"}
    }
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent?key={API_KEY}"
    request = urllib.request.Request(url, data=json.dumps(payload).encode(), headers={"Content-Type": "application/json"}, method="POST")
    for attempt in range(5):
        try:
            with urllib.request.urlopen(request, timeout=90) as response:
                result = json.loads(response.read().decode())
            text = result["candidates"][0]["content"]["parts"][0]["text"]
            parsed = json.loads(text)
            labels = parsed.get("categories", [])
            return sorted({x for x in labels if x in CATEGORIES})
        except urllib.error.HTTPError as error:
            detail = error.read().decode(errors="replace")[:1200]
            if error.code in (429, 500, 502, 503, 504) and attempt < 4:
                wait = 20 * (attempt + 1)
                print(f"Rate limit reached; waiting {wait}s")
                time.sleep(wait)
                continue
            raise RuntimeError(f"Gemini API error {error.code}: {detail}") from error
    raise RuntimeError("Gemini request failed after retries")

def classify_folder(folder, output):
    output.parent.mkdir(parents=True, exist_ok=True)
    old = {"images": {}}
    if output.exists():
        try:
            old = json.loads(output.read_text(encoding="utf-8"))
        except Exception:
            print(f"Existing category JSON was unreadable: {output}")
    previous = old.get("images", {})
    current = {}
    files = sorted((p for p in folder.iterdir() if p.is_file() and p.suffix.lower() in SUPPORTED),
                   key=lambda p: p.name.lower()) if folder.exists() else []
    changed = 0
    for index, path in enumerate(files, 1):
        sha = digest(path)
        cached = previous.get(path.name, {})
        if cached.get("sha256") == sha and isinstance(cached.get("categories"), list):
            current[path.name] = cached
            continue
        print(f"[{index}/{len(files)}] Classifying {folder}/{path.name}")
        labels = call_gemini(path)
        current[path.name] = {"sha256": sha, "categories": labels}
        changed += 1
        time.sleep(6.5)
    removed = sorted(set(previous) - set(current))
    if removed:
        print(f"Removed {len(removed)} stale entries from {output}")
    data = {"model": MODEL, "categories": CATEGORIES, "images": current}
    output.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{folder}: saved {len(current)} labels; newly classified {changed}.")

def main():
    if not API_KEY:
        raise SystemExit("GEMINI_API_KEY secret is missing. Add it in GitHub repository Actions secrets.")
    jobs = [
        (ROOT / "media", ROOT / "data" / "furniture-categories.json"),
        (ROOT / "inspiration-media", ROOT / "data" / "inspiration-categories.json"),
        (ROOT / "inspiration-video-thumbnails", ROOT / "data" / "inspiration-video-categories.json"),
    ]
    for folder, output in jobs:
        classify_folder(folder, output)

if __name__ == "__main__":
    main()
