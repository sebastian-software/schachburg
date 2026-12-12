import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join, sep } from "node:path";

// Build after Vite so the precache includes the actual hashed bundles and fonts.
const files = {};
for (const name of (
  await readdir("dist", { recursive: true, withFileTypes: true })
)
  .filter((entry) => entry.isFile())
  .map((entry) => join(entry.parentPath, entry.name))
  .sort()) {
  const relative = name.split(sep).slice(1).join("/");
  if (relative === "sw.js") continue;
  files[relative] =
    "sha256-" +
    createHash("sha256")
      .update(await readFile(name))
      .digest("base64");
}
const worker = await readFile("offline-worker.js", "utf8");
const manifest = JSON.stringify(files);
const version = createHash("sha256")
  .update(worker)
  .update(manifest)
  .digest("hex")
  .slice(0, 20);
await writeFile(
  "dist/sw.js",
  `const version = "${version}", files = ${manifest};\n${worker}`,
);
