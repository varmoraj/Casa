# CASA Inspiration Uploader (macOS)

The uploader reads files from `~/Downloads/casawebdata` and uploads directly to GitHub using the GitHub API.

**It does not clone or download the CASA repository to your Mac.** It does not make a second local copy of your photos/videos. It creates GitHub commits in batches of 10 files.

Destinations:
- Photos: `inspiration-media/`
- Videos: `inspiration-videos/`

## One-time setup

1. Install GitHub CLI: https://cli.github.com/
2. Sign in using `gh auth login` and choose GitHub.com, browser login, HTTPS.
3. Install jq if it is not already available: `brew install jq`
4. Create `~/Downloads/casawebdata` and put inspiration photos/videos directly inside it.
5. Download `Upload-to-CASA.command` to Downloads.
6. Run in Terminal: `chmod +x ~/Downloads/Upload-to-CASA.command`

## Every upload

Double-click `Upload-to-CASA.command` or run it from Terminal. Review the file count and type `y` to confirm.

Supported images: JPG, JPEG, PNG, WEBP, GIF, AVIF  
Supported videos: MP4, MOV, WEBM, OGG

Files over 50 MB are skipped. If a filename already exists in the destination folder on GitHub, it is skipped rather than overwritten. The script does not delete or move original files.

## Privacy and storage

- Uses your local GitHub CLI authentication; no token is embedded in the script.
- No local CASA repository clone is created.
- No local media duplicate is created by the uploader.
- GitHub receives the files you explicitly approve for upload.
- GitHub Actions handles serial numbering, manifest refresh, video thumbnails, and AI categorization after upload.
