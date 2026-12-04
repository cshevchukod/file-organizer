import { EventEmitter } from "node:events";
import fs from "node:fs/promises";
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
}
