import { Scanner } from "./lib/scanner.js";
import { DuplicateFinder } from "./lib/duplicates.js";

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
