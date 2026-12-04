import { EventEmitter } from "node:events";
import fs from "node:fs/promises";
import path from "node:path";

export class Scanner extends EventEmitter {
  async scan(directory) {
    this.emit("scan-start", { directory });

    const entries = await fs.readdir(directory, {
      recursive: true,
      withFileTypes: true,
    });

    const files = entries.filter((entry) => entry.isFile());

    let totalSize = 0;
    const byType = new Map();

    for (const file of files) {
      const filePath = path.join(file.parentPath, file.name);
      const stats = await fs.stat(filePath);
      const extension = path.extname(file.name).toLowerCase() || "(other)";

      totalSize += stats.size;

      if (!byType.has(extension)) {
        byType.set(extension, {
          count: 0,
          totalSize: 0,
        });
      }

      const typeStats = byType.get(extension);
      typeStats.count++;
      typeStats.totalSize += stats.size;

      this.emit("file-found", {
        path: filePath,
        size: stats.size,
        mtime: stats.mtime,
      });
    }

    this.emit("scan-complete", {
      totalFiles: files.length,
      totalSize,
      byType,
    });
  }
}
