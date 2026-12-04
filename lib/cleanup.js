import { EventEmitter } from "node:events";
import fs from "node:fs/promises";
import path from "node:path";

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
