import { EventEmitter } from "node:events";
import fs from "node:fs/promises";
import path from "node:path";
import { Cleanup } from "./lib/cleanup.js";

export class Cleanup extends EventEmitter {
  async findOldFiles(directory, threshold) {
    const entries = await fs.readdir(directory, {
      recursive: true,
      withFileTypes: true,
    });

    const files = entries.filter((entry) => entry.isFile());
    const oldFiles = [];
    const now = Date.now();

    for (const file of files) {
      const filePath = path.resolve(file.parentPath, file.name);
      const stats = await fs.stat(filePath);

      const fileAge = now - stats.mtime.getTime();
      const daysOld = fileAge / (1000 * 60 * 60 * 24);

      if (daysOld > threshold) {
        const fileData = {
          path: filePath,
          name: file.name,
          size: stats.size,
          mtime: stats.mtime,
          daysOld: Math.floor(daysOld),
        };

        oldFiles.push(fileData);

        this.emit("file-found", fileData);
      }
    }

    return oldFiles;
  }

  async cleanup(files, confirm = false) {
    let deletedCount = 0;
    let freedSpace = 0;
    const errors = [];

    if (confirm === true) {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];

        try {
          await fs.unlink(file.path);
        } catch (error) {
          errors.push({ path: file.path, error });
          continue;
        }

        deletedCount++;
        freedSpace += file.size;

        this.emit("file-deleted", {
          current: i + 1,
          total: files.length,
        });
      }
    }

    this.emit("cleanup-complete", {
      deletedCount,
      freedSpace,
      confirm,
      errors,
    });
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
        console.error(`Error deleting ${item.path}: ${item.error.message}`);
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