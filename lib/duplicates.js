import crypto from "node:crypto";
import fs from "node:fs";
import fsPromises from "node:fs/promises";
import path from "node:path";
import { EventEmitter } from "node:events";

function calculateHash(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash("sha256");
    const stream = fs.createReadStream(filePath);

    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("end", () => resolve(hash.digest("hex")));
    stream.on("error", reject);
  });
}

export class DuplicateFinder extends EventEmitter {
  async findDuplicates(directory) {
    const entries = await fsPromises.readdir(directory, {
      recursive: true,
      withFileTypes: true,
    });

    const files = entries.filter((entry) => entry.isFile());
    const hashes = new Map();

    let processed = 0;

    for (const file of files) {
      const filePath = path.resolve(file.parentPath, file.name);
      const hash = await calculateHash(filePath);

      if (!hashes.has(hash)) {
        hashes.set(hash, []);
      }

      hashes.get(hash).push(filePath);

      processed++;

      this.emit("file-processed", {
        current: processed,
        total: files.length,
      });
    }

    const duplicates = new Map();

    for (const [hash, filePaths] of hashes) {
      if (filePaths.length > 1) {
        duplicates.set(hash, filePaths);
      }
    }

    this.emit("duplicates-found", duplicates);
  }
}
