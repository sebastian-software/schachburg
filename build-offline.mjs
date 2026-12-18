import { createHash } from "node:crypto";
import { copyFile, readFile, readdir, writeFile } from "node:fs/promises";
import { join, sep } from "node:path";

// Ship Schachburg's own licence texts next to Licenses.txt. The .txt name
// makes static hosts such as GitHub Pages serve them as readable text.
for (const name of ["LICENSE-MIT", "LICENSE-APACHE"])
  await copyFile(name, `dist/${name}.txt`);
// Download-only files stay in dist for the GPL and licence links, but the app
// never loads them: the network is embedded in the WASM engine, and every
// browser with a service worker reads the WOFF2 fonts.
const skip =
  /^(stockfish-source\.tar\.gz|Copying\.txt|Licenses\.txt|LICENSE-(MIT|APACHE)\.txt|.+\.nnue|.+\.woff)$/;
// Optional packs are cached on first use or via „Für offline laden“.
// Everything else forms the core package that a first visit stores.
const optional = {
  school: /^hugo-school-\d+\.bin$/,
  music: /^(?!hugo-)[^/]+\.ogg$/,
};

// Build after Vite so the precache includes the actual hashed bundles and fonts.
const files = {};
const packs = {};
for (const name of (
  await readdir("dist", { recursive: true, withFileTypes: true })
)
  .filter((entry) => entry.isFile())
  .map((entry) => join(entry.parentPath, entry.name))
  .sort()) {
  const relative = name.split(sep).slice(1).join("/");
  if (relative === "sw.js" || skip.test(relative)) continue;
  // Only link previews and install dialogs load these images.
  if (/^(preview|screenshot-)/.test(relative)) continue;
  const data = await readFile(name);
  files[relative] =
    "sha256-" + createHash("sha256").update(data).digest("base64");
  const pack = Object.keys(optional).find((key) =>
    optional[key].test(relative),
  );
  if (!pack) continue;
  packs[pack] ??= { size: 0, files: [] };
  packs[pack].size += data.length;
  packs[pack].files.push(relative);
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
// Preload the three WOFF2 fonts so first paint does not wait for the CSS to
// discover them. Keep the charset declaration first in the document.
const fonts = Object.keys(files).filter((path) =>
  /^assets\/(fredoka-latin-600|nunito-latin-[78]00)-normal-.+\.woff2$/.test(path),
);
if (fonts.length !== 3) throw Error("Expected 3 WOFF2 fonts: " + fonts);
// Add them after the CSP so it covers them, too.
const html = (await readFile("dist/index.html", "utf8"))
  .replace(
    /<meta charset="utf-8" \/>/,
    `$&\n    <meta name="app-version" content="${release}">`,
  )
  .replace(
    /<title>/,
    fonts
      .map(
        (path) =>
          `<link rel="preload" href="./${path}" as="font" type="font/woff2" crossorigin>\n    `,
      )
      .join("") + "$&",
  );
if (!html.includes('name="app-version"')) throw Error("app-version not injected");
if (!html.includes('rel="preload"')) throw Error("font preloads not injected");
await writeFile("dist/index.html", html);
files["index.html"] =
  "sha256-" + createHash("sha256").update(html).digest("base64");
const manifest = JSON.stringify(files);
const optionalManifest = JSON.stringify(packs);
const version = createHash("sha256")
  .update(worker)
  .update(manifest)
  .update(optionalManifest)
  .digest("hex")
  .slice(0, 20);
await writeFile(
  "dist/sw.js",
  `const version = "${version}", release = "${release}", files = ${manifest}, packs = ${optionalManifest};\n${worker}`,
);
