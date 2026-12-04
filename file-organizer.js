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
  });

  await scanner.scan(directory);
}
