// Serves dist on GAME_URL (default http://127.0.0.1:4173/) and runs the
// browser suites one after another against it.
//   node e2e.mjs                    all suites
//   node e2e.mjs mobile.test.mjs    selected suites
//   node e2e.mjs --shard=2/3        every third suite, starting with the second
//   node e2e.mjs --retries=1        rerun a failed suite once and report it
//   node e2e.mjs --warmup           load the game once per browser first
//   node e2e.mjs serve              only serve dist until Ctrl+C
// For a GAME_URL outside this machine the suites run without a local server.
// Vite preview is no substitute: it sends stockfish-source.tar.gz with
// Content-Encoding gzip, which breaks the integrity check of the offline package.
import { createServer } from "node:http";
import { readFile, readdir, access } from "node:fs/promises";
import { extname, normalize } from "node:path";
import { spawn } from "node:child_process";
import { once } from "node:events";

const url = new URL(process.env.GAME_URL || "http://127.0.0.1:4173/");
const local = ["127.0.0.1", "localhost"].includes(url.hostname);
const args = process.argv.slice(2);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".json": "application/json",
  ".css": "text/css",
  ".wasm": "application/wasm",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ogg": "audio/ogg",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".gz": "application/gzip",
  ".webmanifest": "application/manifest+json",
};

async function serve() {
  await access("dist/index.html").catch(() => {
    throw Error("dist/index.html is missing. Run npm run build first.");
  });
  const server = createServer(async (req, res) => {
    try {
      // Serve dist under the path of GAME_URL, e.g. /schachburg/ like Pages.
      const full = decodeURIComponent(new URL(req.url, url).pathname);
      if (!full.startsWith(url.pathname)) throw Error("outside base");
      const path = "/" + full.slice(url.pathname.length);
      const file = path.endsWith("/") ? path + "index.html" : path;
      if (file.includes("\\") || file.split("/").includes(".."))
        throw Error("outside dist");
      const body = await readFile("dist" + file);
      res.writeHead(200, {
        "Content-Type": types[extname(file)] || "application/octet-stream",
        "Cache-Control": "no-cache",
      });
      res.end(req.method === "HEAD" ? undefined : body);
    } catch {
      res.writeHead(404).end();
    }
  });
  server.listen(Number(url.port || 80), url.hostname);
  await once(server, "listening");
  return server;
}

function run(file) {
  // offline.test.mjs needs its own server to simulate an update, so it runs
  // without GAME_URL and skips only its unreliable cache repair step.
  const env = { ...process.env, GAME_URL: url.href };
  if (normalize(file) === "offline.test.mjs" && local) {
    delete env.GAME_URL;
    env.SKIP_OFFLINE_REPAIR = "1";
  }
  const child = spawn(process.execPath, [file], { stdio: "inherit", env });
  return new Promise((resolve) => child.on("close", (code) => resolve(code === 0)));
}

if (args[0] === "serve") {
  await serve();
  console.log("Serving dist on " + url.href);
} else {
  const shard = args.find((a) => a.startsWith("--shard="));
  const retry = args.find((a) => a.startsWith("--retries="));
  const warmup = args.includes("--warmup");
  const retries = retry ? Number(retry.slice(10)) : 0;
  if (!(Number.isInteger(retries) && retries >= 0))
    throw Error("Use --retries=n with n >= 0, not " + retry);
  let files = args.filter((a) => a !== shard && a !== retry && a !== "--warmup");
  if (!files.length)
    files = [
      ...(await readdir(".")).filter((f) => f.endsWith(".test.mjs")).sort(),
      "test.mjs",
      "backend/family.test.mjs",
    ];
  if (shard) {
    const [, index, total] = (shard.match(/^--shard=(\d+)\/(\d+)$/) || []).map(Number);
    if (!(index >= 1 && index <= total))
      throw Error("Use --shard=i/n with 1 <= i <= n, not " + shard);
    files = files.filter((_, i) => i % total === index - 1);
  }
  const server = local ? await serve() : undefined;
  // A fresh CI machine needs a while for the first browser start, which would
  // otherwise eat the short click timeouts of whichever suite runs first.
  if (warmup) {
    const { chromium, webkit } = await import("playwright");
    for (const engine of [chromium, webkit]) {
      const browser = await engine.launch({
        executablePath: engine === webkit ? process.env.WEBKIT : process.env.CHROME,
      });
      const page = await browser.newPage();
      await page.goto(url.href);
      await page.waitForSelector("#guest", { timeout: 60000 });
      await browser.close();
    }
  }
  const failed = [],
    flaky = [];
  for (const file of files) {
    for (let attempt = 0; attempt <= retries; attempt++) {
      const start = Date.now();
      const ok = await run(file);
      const result = ok ? "PASS " : attempt < retries ? "RETRY " : "FAIL ";
      console.log(result + file + " " + Math.round((Date.now() - start) / 1000) + "s");
      if (ok && attempt) flaky.push(file);
      if (ok) break;
      if (attempt === retries) failed.push(file);
    }
  }
  if (flaky.length) console.log("Passed only after a retry: " + flaky.join(", "));
  server?.closeAllConnections();
  server?.close();
  if (failed.length) {
    console.error("Failed: " + failed.join(", "));
    process.exitCode = 1;
  }
}
