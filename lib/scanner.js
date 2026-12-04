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
    
    let processed = 0;

    let totalSize = 0;
    const byType = new Map();

    const fileAge = {
      last7Days: 0,
      last30Days: 0,
      olderThan90Days: 0,
    };

    const now = Date.now();
    
    const fileList = [];

    for (const file of files) {
      const filePath = path.join(file.parentPath, file.name);
      const stats = await fs.stat(filePath);
      const extension = path.extname(file.name).toLowerCase() || "(other)";

      totalSize += stats.size;

      const daysOld = (now - stats.mtime.getTime()) / (1000 * 60 * 60 * 24);

      if (daysOld <= 7) {
        fileAge.last7Days++;
      }

      if (daysOld <= 30) {
        fileAge.last30Days++;
      }

      if (daysOld > 90) {
        fileAge.olderThan90Days++;
      }

      if (!byType.has(extension)) {
        byType.set(extension, {
          count: 0,
          totalSize: 0,
        });
      }

      const typeStats = byType.get(extension);
      typeStats.count++;
      typeStats.totalSize += stats.size;

      fileList.push({
        path: filePath,
        name: file.name,
        size: stats.size,
        mtime: stats.mtime,
        daysOld: Math.floor(daysOld),
      });
      
      processed++;

      this.emit("file-found", {
        path: filePath,
        size: stats.size,
        mtime: stats.mtime,
        current: processed,
        total: files.length,
      });
    }

    const largestFiles = [...fileList]
      .sort((a, b) => b.size - a.size)
      .slice(0, 3);

    const oldestFile = [...fileList].sort((a, b) => a.mtime - b.mtime)[0];
    
    this.emit("scan-complete", {
      totalFiles: files.length,
      totalSize,
      byType,
      fileAge,
      largestFiles,
      oldestFile,
    });
  }
}
