import { Scanner } from "./lib/scanner.js";
import { DuplicateFinder } from "./lib/duplicates.js";
import { Organizer } from "./lib/organizer.js";
import path from "node:path";
import { Cleanup } from "./lib/cleanup.js";

function formatSize(bytes) {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  } else if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  } else {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }
}

function drawProgressBar(current, total, width = 20) {
  const percentage = total === 0 ? 1 : current / total;
  const filled = Math.round(percentage * width);
  const bar = "█".repeat(filled) + "░".repeat(width - filled);

  return `${bar} ${current}/${total}`;
}

function formatFileError(error, filePath) {
  if (error.code === "ENOENT") {
    return `File or directory not found: ${error.path || filePath}`;
  } else if (error.code === "EACCES") {
    return `Permission denied: ${error.path || filePath}`;
  } else {
    return `Unexpected error: ${error.message}`;
  }
}

const command = process.argv[2];
const directory = process.argv[3];

if (!command || !directory) {
  console.error("Error: Command and directory are required.");
  process.exit(1);
}

const commands = ["scan", "duplicates", "organize", "cleanup"];

if (!commands.includes(command)) {
  console.error(`Error: Unknown command: ${command}`);
  process.exit(1);
}

if (command === "scan") {
  const scanner = new Scanner();

  scanner.on("scan-start", (data) => {
    console.log(`Scanning: ${data.directory}`);
  });

  scanner.on("file-found", (data) => {
    process.stdout.write(
      `\rProcessing... ${drawProgressBar(data.current, data.total)} files`,
    );
  });

  scanner.on("scan-complete", (data) => {
    console.log("\n\nScan Results:");
    console.log(`Total files: ${data.totalFiles}`);
    console.log(`Total size: ${formatSize(data.totalSize)}`);

    console.log("\nBy File Type:");

    for (const [extension, stats] of data.byType) {
      console.log(
        `${extension}: ${stats.count} files, ${formatSize(stats.totalSize)}`,
      );
    }

    console.log("\nFile Age:");
    console.log(`Last 7 days: ${data.fileAge.last7Days} files`);
    console.log(`Last 30 days: ${data.fileAge.last30Days} files`);
    console.log(`Older than 90: ${data.fileAge.olderThan90Days} files`);

    console.log("\nLargest files:");

    data.largestFiles.forEach((file, index) => {
      console.log(`${index + 1}. ${file.name} - ${formatSize(file.size)}`);
    });

    if (data.oldestFile) {
      console.log(
        `\nOldest file: ${data.oldestFile.name} (modified ${data.oldestFile.daysOld} days ago)`,
      );
    }
  });

  try {
    await scanner.scan(directory);
  } catch (error) {
    if (error.code === "ENOENT") {
      console.error(
        `Error: File or directory not found: ${error.path || directory}`,
      );
    } else if (error.code === "EACCES") {
      console.error(`Error: Permission denied: ${error.path || directory}`);
    } else {
      console.error(`Error: Unexpected error: ${error.message}`);
    }

    process.exit(1);
  }
}

if (command === "duplicates") {
  const duplicateFinder = new DuplicateFinder();

  console.log(`Searching for duplicates in: ${directory}`);

  duplicateFinder.on("file-processed", (data) => {
    process.stdout.write(
      `\rCalculating hashes... ${drawProgressBar(data.current, data.total)} files`,
    );
  });

  duplicateFinder.on("duplicates-found", (data) => {
    console.log(
      `\n\nFound ${data.duplicates.length} duplicate groups (${formatSize(data.totalWastedSpace)} wasted):`,
    );

    data.duplicates.forEach((group, index) => {
      console.log("\n------------------------------");
      console.log(
        `Group ${index + 1} (${group.filePaths.length} copies, ${formatSize(group.size)} each):`,
      );
      console.log(`SHA-256: ${group.hash}`);

      for (const filePath of group.filePaths) {
        console.log(`  ${filePath}`);
      }

      console.log(`Wasted space: ${formatSize(group.wastedSpace)}`);
    });

    console.log("\n------------------------------");
    console.log(`Total wasted space: ${formatSize(data.totalWastedSpace)}`);
  });

  try {
    await duplicateFinder.findDuplicates(directory);
  } catch (error) {
    if (error.code === "ENOENT") {
      console.error(
        `Error: File or directory not found: ${error.path || directory}`,
      );
    } else if (error.code === "EACCES") {
      console.error(`Error: Permission denied: ${error.path || directory}`);
    } else {
      console.error(`Error: Unexpected error: ${error.message}`);
    }

    process.exit(1);
  }
}

if (command === "organize") {
  const outputDirectory = process.argv[5];

  if (
    process.argv[4] !== "--output" ||
    !outputDirectory ||
    outputDirectory.startsWith("--")
  ) {
    console.error(
      "Error: Output directory is required. Use --output <directory>",
    );
    process.exit(1);
  }

  const relativePath = path.relative(directory, outputDirectory);

  if (
    relativePath === "" ||
    (relativePath !== ".." &&
      !relativePath.startsWith(".." + path.sep) &&
      !path.isAbsolute(relativePath))
  ) {
    console.error(
      "Error: Output directory must be outside the source directory.",
    );
    process.exit(1);
  }

  const organizer = new Organizer();

  console.log(`Organizing: ${directory}`);
  console.log(`Target: ${outputDirectory}`);

  organizer.on("copy-complete", (data) => {
    process.stdout.write(
      `\rCopying files... ${drawProgressBar(data.current, data.total)}`,
    );
  });

  organizer.on("copy-error", (data) => {
    console.error(
      `\nError copying ${data.sourcePath}: ${formatFileError(data.error, data.sourcePath)}`,
    );
  });

  try {
    const result = await organizer.organize(directory, outputDirectory);

    if (result.failed === 0) {
      console.log("\n\nOrganization complete!");
    } else {
      console.log(`\n\nOrganization finished with ${result.failed} errors.`);
      process.exitCode = 1;
    }

    console.log("\nSummary:");

    for (const [category, count] of Object.entries(result.summary)) {
      console.log(
        `${category}: ${count} files -> ${path.join(outputDirectory, category)}`,
      );
    }

    console.log(
      `\nTotal copied: ${result.totalCopied} files (${formatSize(result.totalSize)})`,
    );
  } catch (error) {
    if (error.code === "ENOENT") {
      console.error(
        `Error: File or directory not found: ${error.path || directory}`,
      );
    } else if (error.code === "EACCES") {
      console.error(`Error: Permission denied: ${error.path || directory}`);
    } else {
      console.error(`Error: Unexpected error: ${error.message}`);
    }

    process.exit(1);
  }
}

if (command === "cleanup") {
  const threshold = Number(process.argv[5]);
  const confirm = process.argv[6] === "--confirm";

  if (
    process.argv[4] !== "--older-than" ||
    !Number.isInteger(threshold) ||
    threshold <= 0 ||
    (process.argv.length > 6 && !confirm) ||
    process.argv.length > 7
  ) {
    console.error("Error: Use --older-than <days> [--confirm]");
    process.exit(1);
  }

  const cleanup = new Cleanup();

  console.log(`Cleanup: ${directory}`);
  console.log(`Looking for files older than ${threshold} days...`);

  let totalSize = 0;

  cleanup.on("file-found", (file) => {
    totalSize += file.size;
  });

  cleanup.on("file-deleted", (data) => {
    process.stdout.write(
      `\rDeleting... ${drawProgressBar(data.current, data.total)}`,
    );
  });

  cleanup.on("cleanup-complete", (data) => {
    if (!data.confirm) {
      console.log("\nDRY RUN MODE: No files were deleted.");
      console.log("To actually delete these files, run with --confirm flag.");
    } else {
      console.log("\n\nCleanup complete!");
      console.log(
        `Deleted: ${data.deletedCount} files (${formatSize(data.freedSpace)} freed)`,
      );

      for (const item of data.errors) {
        console.error(
          `Error deleting ${item.path}: ${formatFileError(item.error, item.path)}`,
        );
      }

      if (data.errors.length > 0) {
        process.exitCode = 1;
      }
    }
  });

  try {
    const oldFiles = await cleanup.findOldFiles(directory, threshold);

    console.log(`\nFound ${oldFiles.length} files to delete:`);

    for (const file of oldFiles) {
      console.log(`\n${file.path}`);
      console.log(`  Size: ${formatSize(file.size)}`);
      console.log(
        `  Modified: ${file.daysOld} days ago (${file.mtime.toISOString().slice(0, 10)})`,
      );
    }

    console.log(`\nTotal: ${oldFiles.length} files (${formatSize(totalSize)})`);

    if (confirm && oldFiles.length > 0) {
      console.log(
        `\nDELETING ${oldFiles.length} files. This action cannot be undone!`,
      );
    }

    await cleanup.cleanup(oldFiles, confirm);
  } catch (error) {
    if (error.code === "ENOENT") {
      console.error(
        `Error: File or directory not found: ${error.path || directory}`,
      );
    } else if (error.code === "EACCES") {
      console.error(`Error: Permission denied: ${error.path || directory}`);
    } else {
      console.error(`Error: Unexpected error: ${error.message}`);
    }

    process.exit(1);
  }
}