// The build supplies files and version. Keep caches isolated from other
// projects on the same GitHub Pages origin.
const scope = self.registration.scope;
const prefix = "schachburg:" + scope + ":";
const name = prefix + version;
const assets = new Map(
  Object.entries(files).map(([path, hash]) => [
    new URL(path, scope).href,
    hash,
  ]),
);
const home = new URL("index.html", scope).href;
async function download(url) {
  const response = await fetch(url, {
    cache: "reload",
    integrity: assets.get(url),
    credentials: "omit",
    redirect: "error",
  });
  if (response.status !== 200) throw Error("Download failed: " + url);
  return response;
}
// Reuse unchanged assets on upgrades, including large audio and engine files.
// Recheck the bytes against the new build before promoting an old response.
async function reuse(cache, url) {
  const response = await cache.match(url);
  if (!response) return;
  const bytes = await response.clone().arrayBuffer();
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  if (
    "sha256-" + btoa(String.fromCharCode(...new Uint8Array(hash))) ===
    assets.get(url)
  )
    return response;
}
async function populate() {
  const cache = await caches.open(name);
  const old = await cache.keys();
  const stored = new Set(old.map((r) => r.url));
  const missing = [...assets.keys()].filter((url) => !stored.has(url));
  if (!missing.length) return true;
  const previous = (await caches.keys()).find(
    (key) => key.startsWith(prefix) && key !== name,
  );
  const source = previous && (await caches.open(previous));
  await Promise.all(
    missing.map(async (url) => {
      const verified = source && (await reuse(source, url));
      await cache.put(url, verified || (await download(url)));
    }),
  );
  return true;
}
// Only switch early on explicit request after the complete package is ready.
self.addEventListener("install", (event) => event.waitUntil(populate()));
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== name) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("message", (event) => {
  if (event.data === "version") event.ports[0].postMessage(release);
  if (event.data === "activate-update") event.waitUntil(self.skipWaiting());
  if (event.data === "claim") event.waitUntil(self.clients.claim());
  if (event.data === "check-offline")
    event.waitUntil(
      populate()
        .catch(() => false)
        .then((ok) => event.ports[0].postMessage(ok)),
    );
});

// Safari requests small byte ranges when probing and seeking through music.
// Cache only complete files and slice a fresh response for each range.
async function partial(response, range) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(range);
  if (!match || (!match[1] && !match[2])) return response;
  const bytes = await response.arrayBuffer();
  const size = bytes.byteLength;
  const start = match[1]
    ? Number(match[1])
    : Math.max(0, size - Number(match[2]));
  const end =
    match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  if (start > end)
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": "bytes */" + size },
    });
  return new Response(bytes.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": "audio/mpeg",
      "Accept-Ranges": "bytes",
      "Content-Length": String(end - start + 1),
      "Content-Range": `bytes ${start}-${end}/${size}`,
    },
  });
}
async function serve(request, key) {
  const cache = await caches.open(name);
  let response = await cache.match(key);
  if (!response) {
    response = await download(key);
    await cache.put(key, response.clone()).catch(() => {});
  }
  const range = request.headers.get("Range");
  if (range && key.endsWith(".mp3")) return partial(response, range);
  return response;
}
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (!url.href.startsWith(scope)) return;
  url.search = "";
  url.hash = "";
  const key = url.href === scope ? home : url.href;
  if (assets.has(key)) event.respondWith(serve(request, key));
});
