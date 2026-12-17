// The build supplies files, packs and version. Keep caches isolated from
// other projects on the same GitHub Pages origin.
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
// Optional packs load on first use or on request. The core package holds the
// app shell, the engine, the coach voice and the clips of the Lernreise.
const optional = new Map(
  Object.entries(packs).map(([pack, { size, files }]) => [
    pack,
    { size, urls: files.map((path) => new URL(path, scope).href) },
  ]),
);
const lazy = [...optional.values()].flatMap(({ urls }) => urls);
// Store the app shell and engine first so an early first game already runs
// from the cache.
const rank = (url) =>
  url === home || url.includes("/assets/")
    ? 0
    : url.includes("/stockfish-")
      ? 1
      : 2;
const core = [...assets.keys()]
  .filter((url) => !lazy.includes(url))
  .sort((a, b) => rank(a) - rank(b));
async function download(url) {
  // Revalidate instead of bypassing the HTTP cache: files the page has just
  // loaded are not transferred twice, and the integrity check stays.
  const response = await fetch(url, {
    cache: "no-cache",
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
async function previous() {
  const keys = (await caches.keys()).filter(
    (key) => key.startsWith(prefix) && key !== name,
  );
  return Promise.all(keys.reverse().map((key) => caches.open(key)));
}
async function stored(cache) {
  return new Set((await cache.keys()).map((request) => request.url));
}
// Download a few files at a time instead of everything at once, and stop
// early when one fails.
async function each(list, task, limit = 4) {
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, list.length) }, async () => {
      while (next < list.length) {
        try {
          await task(list[next++]);
        } catch (error) {
          next = list.length;
          throw error;
        }
      }
    }),
  );
}
async function fill(cache, urls, load = true) {
  const have = await stored(cache);
  const missing = urls.filter((url) => !have.has(url));
  if (!missing.length) return;
  const sources = await previous();
  await each(missing, async (url) => {
    let response;
    for (const source of sources)
      if ((response = await reuse(source, url))) break;
    if (!response && load) response = await download(url);
    if (response) await cache.put(url, response);
  });
}
// Each cache remembers the packs the family stored for offline use, so an
// update keeps them complete even when a pack gains or changes files.
const meta = new URL("offline-packs.json", scope).href;
async function wanted(cache, old = false) {
  const response = await cache.match(meta);
  const have = await stored(cache);
  // Workers from before optional packs stored every file.
  if (!response && old && have.size) return [...optional.keys()];
  const packs = response ? await response.json().catch(() => []) : [];
  // A pack completed through first use counts as stored, too.
  for (const [pack, { urls }] of optional)
    if (urls.every((url) => have.has(url))) packs.push(pack);
  return packs;
}
// Serialize changes so concurrent pack downloads do not lose each other.
let saving = Promise.resolve();
function remember(cache, packs) {
  saving = saving
    .catch(() => {})
    .then(async () => {
      const response = await cache.match(meta);
      const list = response ? await response.json().catch(() => []) : [];
      const known = [...new Set([...list, ...packs])].filter((pack) =>
        optional.has(pack),
      );
      await cache.put(meta, new Response(JSON.stringify(known)));
    });
  return saving;
}
const urlsOf = (packs) =>
  [...new Set(packs)].flatMap((pack) => optional.get(pack)?.urls ?? []);
async function install() {
  const cache = await caches.open(name);
  const sources = await previous();
  const keep = (await Promise.all(sources.map((c) => wanted(c, true)))).flat();
  await remember(cache, keep);
  await fill(cache, core);
  // Carry over unchanged optional files, then complete stored packs as far as
  // possible. The offline check finishes them later, so a full device or a
  // flaky connection never blocks an update of the core package.
  await fill(cache, lazy, false).catch(() => {});
  await fill(cache, urlsOf(keep)).catch(() => {});
}
async function status() {
  const have = await stored(await caches.open(name));
  return Object.fromEntries(
    [...optional].map(([pack, { size, urls }]) => [
      pack,
      {
        size,
        total: urls.length,
        cached: urls.filter((url) => have.has(url)).length,
      },
    ]),
  );
}
// Only switch early on explicit request after the core package is ready.
// A failed install removes its partial cache instead of leaving it behind.
self.addEventListener("install", (event) =>
  event.waitUntil(
    install().catch(async (error) => {
      await caches.delete(name);
      throw error;
    }),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      // Keep packs and files stored through the previous worker while this
      // one was waiting.
      try {
        const cache = await caches.open(name);
        const sources = await previous();
        const keep = await Promise.all(sources.map((c) => wanted(c, true)));
        await remember(cache, keep.flat());
        await fill(cache, lazy, false);
      } catch {}
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== name) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("message", (event) => {
  const reply = (value) => event.ports[0].postMessage(value);
  if (event.data === "version") reply(release);
  if (event.data === "activate-update") event.waitUntil(self.skipWaiting());
  if (event.data === "claim") event.waitUntil(self.clients.claim());
  if (event.data === "check-offline")
    event.waitUntil(
      caches.open(name).then(async (cache) => {
        reply(
          await fill(cache, core).then(
            () => true,
            () => false,
          ),
        );
        // Complete stored packs afterwards, e.g. files new in this version.
        await fill(cache, urlsOf(await wanted(cache))).catch(() => {});
        // Let open settings show the repaired packs.
        for (const client of await self.clients.matchAll())
          client.postMessage("offline-packs");
      }),
    );
  if (event.data === "offline-packs") event.waitUntil(status().then(reply));
  const pack = optional.get(event.data?.pack);
  if (pack)
    event.waitUntil(
      caches
        .open(name)
        .then(async (cache) => {
          await fill(cache, pack.urls);
          await remember(cache, [event.data.pack]);
        })
        .then(
          () => true,
          () => false,
        )
        .then(async (ok) => reply({ ok, packs: await status() })),
    );
});

// Safari requests small byte ranges when probing and seeking through music.
// Cache only complete files and slice a fresh response for each range. A Blob
// slice avoids copying the whole track into memory for every request.
async function partial(response, range) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(range);
  if (!match || (!match[1] && !match[2])) return response;
  const bytes = await response.blob();
  const size = bytes.size;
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
      "Content-Type": "audio/ogg",
      "Accept-Ranges": "bytes",
      "Content-Length": String(end - start + 1),
      "Content-Range": `bytes ${start}-${end}/${size}`,
    },
  });
}
// Several range requests for one track share a single download.
const loading = new Map();
async function serve(request, key) {
  const cache = await caches.open(name);
  let response = await cache.match(key);
  if (!response) {
    if (!loading.has(key))
      loading.set(
        key,
        download(key)
          .then(async (fresh) => {
            await cache.put(key, fresh.clone()).catch(() => {});
            // Record a pack completed through first use, so updates keep it.
            for (const [pack, { urls }] of optional)
              if (urls.includes(key)) {
                const have = await stored(cache);
                if (urls.every((url) => have.has(url)))
                  await remember(cache, [pack]).catch(() => {});
                for (const client of await self.clients.matchAll())
                  client.postMessage("offline-packs");
              }
            return fresh;
          })
          .finally(() => loading.delete(key)),
      );
    response = (await loading.get(key)).clone();
  }
  const range = request.headers.get("Range");
  if (range && key.endsWith(".ogg")) return partial(response, range);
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
