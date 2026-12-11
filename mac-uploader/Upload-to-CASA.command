#!/bin/bash
# CASA Inspiration Uploader for macOS.
# Direct GitHub API uploader: never clones, initializes, or creates a local CASA repository.
# Reads original media in ~/Downloads/casawebdata and streams each file to GitHub.

set -euo pipefail

SOURCE_DIR="$HOME/Downloads/casawebdata"
REPO="varmoraj/Casa"
BATCH_SIZE=10
MAX_BYTES=50000000

echo ""
echo "========================================"
echo "     CASA DIRECT INSPIRATION UPLOADER"
echo "========================================"
echo ""
echo "DIRECT API MODE: no local CASA repository/folder will be created."
echo "No git clone, git init, or local repository copy is used."
echo "Only reads original files inside: $SOURCE_DIR"
echo ""

if [ ! -d "$SOURCE_DIR" ]; then
  echo "Folder not found: $SOURCE_DIR"
  read -r -p "Press Return to close..."
  exit 1
fi

for cmd in gh jq base64 shasum awk grep; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Required command not found: $cmd"
    read -r -p "Press Return to close..."
    exit 1
  fi
done

if ! gh auth status >/dev/null 2>&1; then
  echo "Please sign in first: gh auth login"
  read -r -p "Press Return to close..."
  exit 1
fi

files=()
while IFS= read -r -d '' file; do
  files+=("$file")
done < <(find "$SOURCE_DIR" -maxdepth 1 -type f \( \
  -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' -o -iname '*.webp' -o -iname '*.gif' -o -iname '*.avif' -o \
  -iname '*.mp4' -o -iname '*.mov' -o -iname '*.webm' -o -iname '*.ogg' \
  \) -print0)

if [ "${#files[@]}" -eq 0 ]; then
  echo "No supported photo or video files found."
  read -r -p "Press Return to close..."
  exit 0
fi

echo "Found ${#files[@]} media files."
echo "They will be uploaded in batches of $BATCH_SIZE directly to GitHub."
echo "Duplicate detection uses content SHA, not filenames."
echo "Exact same content is skipped even if its filename changes."
echo "Same filename with different content is uploaded under a safe new name."
echo "Files over 50 MB will be skipped."
echo "No local repository clone, folder, or duplicate media copy will be created."
echo "The uploader only reads source files and sends them directly to GitHub."
echo ""
read -r -p "Start uploading to CASA Inspiration? (y/N): " answer
case "$answer" in
  y|Y|yes|YES) ;;
  *) echo "Upload cancelled."; read -r -p "Press Return to close..."; exit 0 ;;
esac

uploaded=0
skipped=0
batch_count=0
tree_entries='[]'
batch_files=()
total="${#files[@]}"

get_remote_files() {
  local dir="$1"
  gh api --paginate "repos/$REPO/contents/$dir?ref=main" --jq '.[] | [.name,.sha] | @tsv' 2>/dev/null || true
}

remote_images="$(get_remote_files inspiration-media)"
remote_videos="$(get_remote_files inspiration-videos)"
remote_names="$(printf '%s\n%s\n' "$remote_images" "$remote_videos" | awk -F '\t' 'NF >= 2 {print $1}')"
remote_hashes="$(printf '%s\n%s\n' "$remote_images" "$remote_videos" | awk -F '\t' 'NF >= 2 {print $2}')"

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
  if [ "$size" -gt "$MAX_BYTES" ]; then
    echo "SKIP (>50 MB): $name"
    skipped=$((skipped + 1))
    continue
  fi

  # GitHub blob SHA fingerprints file content, independently of filename.
  local_blob_sha="$( { printf 'blob %s\0' "$size"; cat "$file"; } | shasum -a 1 | awk '{print $1}')"
  if printf '%s\n' "$remote_hashes" | grep -Fqx -- "$local_blob_sha"; then
    echo "Exact duplicate content already exists on GitHub, skipping: $name"
    skipped=$((skipped + 1))
    continue
  fi

  # Same filename with different content: preserve both using a free filename.
  original_name="$name"
  suffix=2
  while printf '%s\n' "$remote_names" | grep -Fqx -- "$name"; do
    if [[ "$original_name" == *.* ]]; then
      name="\${original_name%.*}_upload\${suffix}.\${original_name##*.}"
    else
      name="\${original_name}_upload\${suffix}"
    fi
    suffix=$((suffix + 1))
  done
  if [ "$name" != "$original_name" ]; then
    echo "Filename already used for different content; uploading as: $name"
  fi

  echo "Preparing upload: $name"
  encoded="$(base64 < "$file" | tr -d '\r\n')"
  blob_payload="$(jq -n --arg content "$encoded" '{content:$content,encoding:"base64"}')"
  blob_sha="$(printf '%s' "$blob_payload" | gh api --input - "repos/$REPO/git/blobs" --jq .sha)"
  tree_entries="$(jq --arg path "$target_dir/$name" --arg sha "$blob_sha" '. + [{path:$path,mode:"100644",type:"blob",sha:$sha}]' <<< "$tree_entries")"
  batch_files+=("$name")
  batch_count=$((batch_count + 1))
  uploaded=$((uploaded + 1))
  remote_names="$(printf '%s\n%s' "$remote_names" "$name")"
  remote_hashes="$(printf '%s\n%s' "$remote_hashes" "$local_blob_sha")"
  echo "[$uploaded/$total] Ready: $name"

  if [ "$batch_count" -eq "$BATCH_SIZE" ]; then
    echo "Creating GitHub commit for batch of $batch_count..."
    parent_sha="$(gh api "repos/$REPO/git/ref/heads/main" --jq .object.sha)"
    base_tree="$(gh api "repos/$REPO/git/commits/$parent_sha" --jq .tree.sha)"
    tree_payload="$(jq -n --arg base_tree "$base_tree" --argjson tree "$tree_entries" '{base_tree:$base_tree,tree:$tree}')"
    tree_sha="$(printf '%s' "$tree_payload" | gh api --input - "repos/$REPO/git/trees" --jq .sha)"
    commit_payload="$(jq -n --arg message "Add CASA inspiration media batch" --arg tree "$tree_sha" --arg parent "$parent_sha" '{message:$message,tree:$tree,parents:[$parent]}')"
    commit_sha="$(printf '%s' "$commit_payload" | gh api --input - "repos/$REPO/git/commits" --jq .sha)"
    gh api --method PATCH "repos/$REPO/git/refs/heads/main" -f sha="$commit_sha" -F force=false >/dev/null
    echo "Batch committed and pushed: ${batch_files[*]}"
    tree_entries='[]'
    batch_files=()
    batch_count=0
    sleep 2
  fi
done

if [ "$batch_count" -gt 0 ]; then
  echo "Creating GitHub commit for final batch of $batch_count..."
  parent_sha="$(gh api "repos/$REPO/git/ref/heads/main" --jq .object.sha)"
  base_tree="$(gh api "repos/$REPO/git/commits/$parent_sha" --jq .tree.sha)"
  tree_payload="$(jq -n --arg base_tree "$base_tree" --argjson tree "$tree_entries" '{base_tree:$base_tree,tree:$tree}')"
  tree_sha="$(printf '%s' "$tree_payload" | gh api --input - "repos/$REPO/git/trees" --jq .sha)"
  commit_payload="$(jq -n --arg message "Add CASA inspiration media batch" --arg tree "$tree_sha" --arg parent "$parent_sha" '{message:$message,tree:$tree,parents:[$parent]}')"
  commit_sha="$(printf '%s' "$commit_payload" | gh api --input - "repos/$REPO/git/commits" --jq .sha)"
  gh api --method PATCH "repos/$REPO/git/refs/heads/main" -f sha="$commit_sha" -F force=false >/dev/null
  echo "Final batch committed and pushed: ${batch_files[*]}"
fi

echo ""
echo "Upload complete. New files uploaded: $uploaded"
echo "Skipped: $skipped"
echo "Original files remain untouched in $SOURCE_DIR."
echo "No CASA repository folder was created on this Mac."
echo "GitHub Actions will handle numbering, manifests, thumbnails and AI categorization."
echo "Website: https://varmoraj.github.io/Casa/inspiration.html"
echo ""
read -r -p "Press Return to close..."
