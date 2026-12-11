#!/bin/bash
# CASA Inspiration Uploader for macOS
# Double-click this file to upload files from ~/Downloads/casawebdata.

set -euo pipefail

SOURCE_DIR="$HOME/Downloads/casawebdata"
REPO_DIR="$HOME/CASA-uploader-repo"
REPO="varmoraj/Casa"
BATCH_SIZE=10

echo ""
echo "========================================"
echo "        CASA INSPIRATION UPLOADER"
echo "========================================"
echo ""

if [ ! -d "$SOURCE_DIR" ]; then
  echo "Folder not found: $SOURCE_DIR"
  echo "Please create Downloads/casawebdata and put your inspiration photos/videos inside."
  read -r -p "Press Return to close..."
  exit 1
fi

if ! command -v git >/dev/null 2>&1; then
  echo "Git is required. Install Xcode Command Line Tools by running: xcode-select --install"
  read -r -p "Press Return to close..."
  exit 1
fi

if ! command -v gh >/dev/null 2>&1; then
  echo "GitHub CLI (gh) is required."
  echo "Install it from https://cli.github.com/ then run: gh auth login"
  read -r -p "Press Return to close..."
  exit 1
fi

if ! gh auth status >/dev/null 2>&1; then
  echo "Please sign in to GitHub first by running: gh auth login"
  read -r -p "Press Return to close..."
  exit 1
fi

if [ ! -d "$REPO_DIR/.git" ]; then
  echo "Downloading CASA repository for the first time..."
  gh repo clone "$REPO" "$REPO_DIR"
else
  echo "Updating local CASA repository..."
  git -C "$REPO_DIR" pull --rebase origin main
fi

git -C "$REPO_DIR" config user.name >/dev/null 2>&1 || git -C "$REPO_DIR" config user.name "CASA Uploader"
git -C "$REPO_DIR" config user.email >/dev/null 2>&1 || git -C "$REPO_DIR" config user.email "102030526+varmoraj@users.noreply.github.com"

shopt -s nullglob
files=()
while IFS= read -r -d '' file; do
  files+=("$file")
done < <(find "$SOURCE_DIR" -maxdepth 1 -type f \( \
  -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' -o -iname '*.webp' -o -iname '*.gif' -o -iname '*.avif' -o \
  -iname '*.mp4' -o -iname '*.mov' -o -iname '*.webm' -o -iname '*.ogg' \
  \) -print0 | sort -z)

if [ "${#files[@]}" -eq 0 ]; then
  echo "No supported photo or video files found in $SOURCE_DIR"
  read -r -p "Press Return to close..."
  exit 0
fi

echo "Found ${#files[@]} media files."
echo "Files will be committed in groups of $BATCH_SIZE and pushed together."
echo "Nothing will be deleted from your Downloads folder."
echo ""
read -r -p "Start uploading to CASA Inspiration? (y/N): " answer
case "$answer" in
  y|Y|yes|YES) ;;
  *) echo "Upload cancelled."; read -r -p "Press Return to close..."; exit 0 ;;
esac

uploaded=0
skipped=0
pending=0
batch=0
total="${#files[@]}"

for file in "${files[@]}"; do
  name="$(basename "$file")"
  ext="${name##*.}"
  lower_ext="$(printf '%s' "$ext" | tr '[:upper:]' '[:lower:]')"

  case "$lower_ext" in
    jpg|jpeg|png|webp|gif|avif) target_dir="inspiration-media" ;;
    mp4|mov|webm|ogg) target_dir="inspiration-videos" ;;
    *) continue ;;
  esac

  size=$(stat -f%z "$file")
  if [ "$size" -gt 100000000 ]; then
    echo "SKIP (>100 MB GitHub file limit): $name"
    skipped=$((skipped + 1))
    continue
  fi

  destination="$REPO_DIR/$target_dir/$name"

  if [ -f "$destination" ]; then
    if cmp -s "$file" "$destination"; then
      echo "Already uploaded, skipping: $name"
      skipped=$((skipped + 1))
      continue
    fi
    checksum="$(shasum -a 256 "$file" | awk '{print substr($1,1,8)}')"
    stem="${name%.*}"
    destination="$REPO_DIR/$target_dir/${stem}_${checksum}.$ext"
    if [ -f "$destination" ] && cmp -s "$file" "$destination"; then
      echo "Already uploaded, skipping: $(basename "$destination")"
      skipped=$((skipped + 1))
      continue
    fi
  fi

  cp "$file" "$destination"
  git -C "$REPO_DIR" add -- "$target_dir/$(basename "$destination")"
  uploaded=$((uploaded + 1))
  pending=$((pending + 1))
  batch=$((batch + 1))
  echo "[$uploaded/$total] Added: $target_dir/$(basename "$destination")"

  if [ "$batch" -eq "$BATCH_SIZE" ]; then
    git -C "$REPO_DIR" commit -m "Add CASA inspiration media batch"
    batch=0
    pending=0
    echo "--- Batch committed ---"
  fi
done

if [ "$batch" -gt 0 ]; then
  git -C "$REPO_DIR" commit -m "Add CASA inspiration media batch"
fi

if [ "$uploaded" -gt 0 ]; then
  echo ""
  echo "Pushing media to GitHub..."
  git -C "$REPO_DIR" push origin main
  echo ""
  echo "SUCCESS: $uploaded file(s) uploaded."
  echo "GitHub Actions will now number files, generate video thumbnails,"
  echo "refresh manifests, and run AI categorization."
else
  echo "No new files needed uploading."
fi

echo ""
echo "Skipped: $skipped"
echo "Source files remain safely in Downloads/casawebdata."
echo "Website: https://varmoraj.github.io/Casa/inspiration.html"
echo ""
read -r -p "Press Return to close..."
