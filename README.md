# File Organizer

A Node.js CLI application for scanning directories, finding duplicate files, organizing files by category, and removing old files.

## Requirements

- Node.js 24
- npm

## Installation

Clone the repository:

```bash
git clone https://github.com/cshevchukod/file-organizer.git
cd file-organizer
```

The application uses built-in Node.js modules.
No additional dependencies are required.

## Usage

### Scan

Recursively scans a directory and displays file statistics, including total size, file types, file age, the three largest files, and the oldest file.

```bash
npm run scan -- /path/to/directory
```

### Duplicates

Finds duplicate files using SHA-256 hashes and calculates wasted disk space. Uses streams to read files.

```bash
npm run duplicates -- /path/to/directory
```

### Organize

Copies files into six categories: Documents, Images, Archives, Code, Videos, and Other.

Original files are preserved. Files with identical names are renamed automatically. Files of 10 MB or larger are copied using streams.

```bash
npm run organize -- /source/directory --output /target/directory
```

### Cleanup

Finds files older than the specified number of days.

Preview files without deleting them:

```bash
npm run cleanup -- /path/to/directory --older-than 90
```

Delete files:

```bash
npm run cleanup -- /path/to/directory --older-than 90 --confirm
```

**Warning:** Deleted files cannot be restored by the application.

### Command Arguments

- `directory` — path to the directory containing files.
- `--output <directory>` — destination directory for organized files. It must be outside the source directory.
- `--older-than <days>` — file age threshold in days, based on the last modification date. Must be a positive integer.
- `--confirm` — enables actual file deletion. Without this flag, cleanup runs in dry run mode.

## Technologies

- Node.js
- ES Modules
- EventEmitter
- File System API
- Streams
- SHA-256
- Async/await

## Project Structure

- `file-organizer.js` — application entry point
- `lib/scanner.js` — directory scanning
- `lib/duplicates.js` — duplicate file detection
- `lib/organizer.js` — file organization
- `lib/cleanup.js` — old file removal
- `package.json` — project configuration
- `.gitignore` — Git ignored files
- `README.md` — project documentation
