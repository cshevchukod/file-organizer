# File Organizer

A Node.js CLI application for scanning directories, finding duplicate files, organizing files by category, and removing old files.

## Requirements

- Node.js 24
- npm

## Usage

### Scan

Recursively scans a directory and displays file statistics, including total size, file types, file age, the three largest files, and the oldest file.

`npm run scan -- /path/to/directory`# File Organizer



A Node.js CLI application for scanning directories, finding duplicate files, organizing files by category, and removing old files.



## Requirements



- Node.js 24

- npm



## Usage



### Scan



Recursively scans a directory and displays file statistics, including total size, file types, file age, the three largest files, and the oldest file.



`npm run scan -- /path/to/directory`



### Duplicates



Finds duplicate files using SHA-256 hashes and calculates wasted disk space.



`npm run duplicates -- /path/to/directory`



### Organize



Copies files into six categories: Documents, Images, Archives, Code, Videos, and Other.



Original files are preserved. Files with identical names are renamed automatically.



`npm run organize -- /source/directory --output /target/directory`



### Cleanup



Finds files older than the specified number of days.



Preview files without deleting them:



`npm run cleanup -- /path/to/directory --older-than 90`



Delete files:



`npm run cleanup -- /path/to/directory --older-than 90 --confirm`



**Warning:** Deleted files cannot be restored by the application.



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

- `README.md` — project documentation# File Organizer

A Node.js CLI application for scanning directories, finding duplicate files, organizing files by category, and removing old files.



## Requirements



- Node.js 24

- npm



## Usage



### Scan



Recursively scans a directory and displays file statistics, including total size, file types, file age, the three largest files, and the oldest file.



`npm run scan -- /path/to/directory`



### Duplicates



Finds duplicate files using SHA-256 hashes and calculates wasted disk space.



`npm run duplicates -- /path/to/directory`



### Organize



Copies files into six categories: Documents, Images, Archives, Code, Videos, and Other.



Original files are preserved. Files with identical names are renamed automatically.



`npm run organize -- /source/directory --output /target/directory`



### Cleanup



Finds files older than the specified number of days.



Preview files without deleting them:



`npm run cleanup -- /path/to/directory --older-than 90`



Delete files:



`npm run cleanup -- /path/to/directory --older-than 90 --confirm`



**Warning:** Deleted files cannot be restored by the application.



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

### Duplicates

Finds duplicate files using SHA-256 hashes and calculates wasted disk space.

`npm run duplicates -- /path/to/directory`

### Organize

Copies files into six categories: Documents, Images, Archives, Code, Videos, and Other.

Original files are preserved. Files with identical names are renamed automatically.

`npm run organize -- /source/directory --output /target/directory`

### Cleanup

Finds files older than the specified number of days.

Preview files without deleting them:

`npm run cleanup -- /path/to/directory --older-than 90`

Delete files:

`npm run cleanup -- /path/to/directory --older-than 90 --confirm`

**Warning:** Deleted files cannot be restored by the application.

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
