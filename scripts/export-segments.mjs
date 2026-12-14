// On Windows the static exporter writes nested route segments with path
// separators. The client requests dot-joined filenames on every platform.
// Retain the originals and only add missing aliases inside the export.
import { copyFileSync, existsSync, readdirSync } from "node:fs";
import { join, sep } from "node:path";

if (process.platform === "win32") {
  for (const file of readdirSync("out", { recursive: true })) {
    const parts = file.split(sep);
    const start = parts.findIndex(part => part.startsWith("__next."));
    if (start < 0 || start === parts.length - 1 || !file.endsWith(".txt")) continue;
    const alias = join("out", ...parts.slice(0, start), parts.slice(start).join("."));
    if (!existsSync(alias)) copyFileSync(join("out", file), alias);
  }
}
