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
  // Only link previews and install dialogs load these images.
  if (/^(preview|screenshot-)/.test(relative)) continue;
  files[relative] =
    "sha256-" +
    createHash("sha256")
      .update(await readFile(name))
      .digest("base64");
}
const worker = await readFile("offline-worker.js", "utf8");
// Stamp the page before computing its final integrity hash. A waiting
// worker must never change the version displayed by an already open page.
const release =
  process.env.GITHUB_SHA?.slice(0, 7) ||
  createHash("sha256")
    .update(worker)
    .update(JSON.stringify(files))
    .digest("hex")
    .slice(0, 8);
// Keep the charset declaration first in the document.
const html = (await readFile("dist/index.html", "utf8")).replace(
  /<meta charset="utf-8" \/>/,
  `$&\n    <meta name="app-version" content="${release}">`,
);
if (!html.includes('name="app-version"')) throw Error("app-version not injected");
await writeFile("dist/index.html", html);
files["index.html"] =
  "sha256-" + createHash("sha256").update(html).digest("base64");
const manifest = JSON.stringify(files);
const version = createHash("sha256")
  .update(worker)
  .update(manifest)
  .digest("hex")
  .slice(0, 20);
await writeFile(
  "dist/sw.js",
  `const version = "${version}", release = "${release}", files = ${manifest};\n${worker}`,
);
