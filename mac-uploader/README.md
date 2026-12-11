# CASA Inspiration Uploader (macOS)

This uploader sends photos and videos from:

`~/Downloads/casawebdata`

to the CASA GitHub repository:
- Photos: `inspiration-media/`
- Videos: `inspiration-videos/`

It creates a Git commit for every 10 new files, then pushes the commits together. GitHub Actions then handles serial numbering, manifests, video thumbnails, and AI categorization.

## One-time setup

1. Install GitHub CLI from https://cli.github.com/
2. Open Terminal and run:
   `gh auth login`
3. Choose GitHub.com, HTTPS, and complete browser sign-in.
4. Ensure the folder `~/Downloads/casawebdata` exists and put your inspiration photos/videos inside.
5. Download `Upload-to-CASA.command` from this folder in the CASA repository to your Mac (for example, Downloads).
6. In Terminal, run:
   `chmod +x ~/Downloads/Upload-to-CASA.command`
   (Change the path if you saved it somewhere else.)

## Every upload

Double-click `Upload-to-CASA.command`, review the number of files found, and type `y` to confirm. It checks for duplicates, uploads in batches of 10, and leaves all original files in `casawebdata`.

Supported images: JPG, JPEG, PNG, WEBP, GIF, AVIF  
Supported videos: MP4, MOV, WEBM, OGG

Files larger than 100 MB are skipped because of GitHub's standard file-size limit. If a filename already exists with different contents, the uploader adds a short hash to the new filename rather than overwriting the existing file.

## Important

- This script uses your local GitHub CLI sign-in; it does not contain or ask for a GitHub token.
- The Mac must have internet access.
- Do not put unrelated files in `casawebdata`.
- Original source files are never deleted.
