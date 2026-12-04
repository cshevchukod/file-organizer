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

    for (const file of files) {
      const filePath = path.join(file.parentPath, file.name);
      const stats = await fs.stat(filePath);

      this.emit("file-found", {
        path: filePath,
        size: stats.size,
        mtime: stats.mtime,
      });
    }

    this.emit("scan-complete", {
      totalFiles: files.length,
    });
  }
}
