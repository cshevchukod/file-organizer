import { EventEmitter } from "node:events";
import fs from "node:fs/promises";
import { createReadStream, createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import path from "node:path";

const categories = {
  Documents: [".pdf", ".docx", ".doc", ".txt", ".md", ".xlsx", ".pptx"],
  Images: [".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp", ".bmp"],
  Archives: [".zip", ".rar", ".tar", ".gz", ".7z"],
  Code: [".js", ".py", ".java", ".cpp", ".html", ".css", ".json"],
  Videos: [".mp4", ".avi", ".mkv", ".mov", ".webm"],
  Other: [],
};

export class Organizer extends EventEmitter {
  getCategory(filePath) {
    const extension = path.extname(filePath).toLowerCase();

    for (const [category, extensions] of Object.entries(categories)) {
      if (extensions.includes(extension)) {
        return category;
      }
    }

    return "Other";
  }

  async createFolders(outputDirectory) {
    for (const category of Object.keys(categories)) {
      await fs.mkdir(path.join(outputDirectory, category), {
        recursive: true,
      });
    }
  }

  async getUniquePath(directory, fileName) {
    const extension = path.extname(fileName);
    const name = path.basename(fileName, extension);

    let targetPath = path.join(directory, fileName);
    let counter = 1;

    while (true) {
      try {
        await fs.access(targetPath);

        targetPath = path.join(directory, `${name}(${counter})${extension}`);

        counter++;
      } catch (error) {
        if (error.code === "ENOENT") {
          return targetPath;
        }

        throw error;
      }
    }
  }

  async copyFile(sourcePath, targetPath, size) {
    if (size < 10 * 1024 * 1024) {
      await fs.copyFile(sourcePath, targetPath);
    } else {
      await pipeline(
        createReadStream(sourcePath),
        createWriteStream(targetPath),
      );
    }
  }

  async organize(directory, outputDirectory) {
    const entries = await fs.readdir(directory, {
      recursive: true,
      withFileTypes: true,
    });

    const files = entries.filter((entry) => entry.isFile());

    await this.createFolders(outputDirectory);

    const summary = {};

    for (const category of Object.keys(categories)) {
      summary[category] = 0;
    }

    let totalCopied = 0;
    let totalSize = 0;
    let processed = 0;
    let failed = 0;

    for (const file of files) {
      const sourcePath = path.join(file.parentPath, file.name);

      processed++;

      try {
        const stats = await fs.stat(sourcePath);
        const category = this.getCategory(sourcePath);

        const targetPath = await this.getUniquePath(
          path.join(outputDirectory, category),
          file.name,
        );

        this.emit("copy-start", {
          sourcePath,
          targetPath,
        });

        await this.copyFile(sourcePath, targetPath, stats.size);

        summary[category]++;
        totalCopied++;
        totalSize += stats.size;

        this.emit("copy-complete", {
          current: processed,
          total: files.length,
        });
      } catch (error) {
        failed++;

        this.emit("copy-error", {
          sourcePath,
          error,
          current: processed,
          total: files.length,
        });
      }
    }

    return {
      summary,
      totalCopied,
      totalSize,
      failed,
    };
  }
}
