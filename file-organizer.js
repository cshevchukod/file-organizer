import { Scanner } from "./lib/scanner.js";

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
    console.log(data.path, data.size);
  });

  scanner.on("scan-complete", (data) => {
    console.log("\nScan Results:");
    console.log(`Total files: ${data.totalFiles}`);
    console.log(`Total size: ${data.totalSize} bytes`);

    console.log("\nBy File Type:");

    for (const [extension, stats] of data.byType) {
      console.log(
        `${extension}: ${stats.count} files, ${stats.totalSize} bytes`,
      );
    }

    console.log("\nFile Age:");
    console.log(`Last 7 days: ${data.fileAge.last7Days} files`);
    console.log(`Last 30 days: ${data.fileAge.last30Days} files`);
    console.log(`Older than 90: ${data.fileAge.olderThan90Days} files`);
    console.log("\nLargest files:");

    data.largestFiles.forEach((file, index) => {
      console.log(`${index + 1}. ${file.name} - ${file.size} bytes`);
    });

    if (data.oldestFile) {
      console.log(
        `\nOldest file: ${data.oldestFile.name} (modified ${data.oldestFile.daysOld} days ago)`,
      );
    }
  });

  await scanner.scan(directory);
}
