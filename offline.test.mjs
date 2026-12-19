import { chromium, webkit } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { createHash } from "node:crypto";
import { once } from "node:events";
import assert from "node:assert/strict";
const types = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".wasm": "application/wasm",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".ogg": "audio/ogg",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
};
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch({
    executablePath: engine === webkit ? process.env.WEBKIT : process.env.CHROME,
  });
  let stopped = false,
    upgrade = false,
    corrupt = false,
    missing = false,
    legacy = "";
  // Worker downloads revalidate and carry "Cache-Control: max-age=0".
  const downloads = [];
  const html = await readFile("dist/index.html", "utf8");
  const next = html.replace(
    /name="app-version" content="[^"]+"/,
    'name="app-version" content="next"',
  );
  const hash = (value) => createHash("sha256").update(value).digest("base64");
  const worker = (await readFile("dist/sw.js", "utf8"))
    .replace(
      /const version = "[^"]+", release = "[^"]+"/,
      'const version = "second", release = "next"',
    )
    .replace(hash(html), hash(next));
  const server = createServer(async (req, res) => {
    if (stopped) {
      console.log("network miss", req.url);
      res.destroy();
      return;
    }
    const file =
      req.url.split("?")[0].replace(/^\/schachburg\//, "") || "index.html";
    if (req.headers["cache-control"] === "max-age=0" && file !== "sw.js")
      downloads.push(file);
    if (legacy && file === "sw.js") {
      res
        .writeHead(200, { "Content-Type": "application/javascript" })
        .end(legacy);
      return;
    }
    if (
      !/^(assets\/)?[a-zA-Z0-9._-]+$/.test(file) ||
      (missing && file === "hugo-map.ogg")
    ) {
      res.writeHead(404).end();
      return;
    }
    try {
      const body =
        upgrade && file === "sw.js"
          ? worker
          : upgrade && file === "index.html"
            ? next
            : corrupt && file === "hugo-map.ogg"
              ? "broken"
              : await readFile("dist/" + file);
      res
        .writeHead(200, {
          "Content-Type": types[extname(file)] || "application/octet-stream",
          "Cache-Control": "no-store",
        })
        .end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  try {
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const url =
      process.env.GAME_URL ||
      "http://127.0.0.1:" + server.address().port + "/schachburg/";
    const ctx = await browser.newContext({
      hasTouch: true,
      isMobile: true,
      viewport: { width: 393, height: 659 },
    });
    ctx.setDefaultTimeout(14000);
    const errors = [];
    ctx.on("page", (p) => {
      p.on("pageerror", (e) => {
        errors.push(String(e));
        console.log(String(e));
      });
      p.on("console", (m) => {
        if (m.type() === "error") console.log(m.text().slice(0, 200));
      });
    });
    await ctx.addInitScript(() => {
      window.Audio = class extends Audio {
        constructor() {
          super();
          window.player = this;
          this.muted = true;
        }
      };
      window.Worker = class extends Worker {
        constructor(...a) {
          super(...a);
          this.addEventListener("message", (e) => {
            if (e.data.startsWith("bestmove")) window.bot = true;
          });
        }
      };
    });
    let p = await ctx.newPage();
    await p.goto(url);
    await p.click("#guest");
    await p.click("#gear");
    await p.waitForFunction(
      () =>
        document.querySelector("#offlineState")?.textContent ===
        "Offline bereit",
    );
    console.log(engine.name(), "ready");
    // Legal links open outside the installed app instead of replacing it.
    const legal = [
      ["Impressum", "https://sebastian-software.de/imprint"],
      ["Datenschutz", "https://sebastian-software.de/privacy"],
    ];
    const links = (page, scope) =>
      page.$$eval(`${scope} a[href^="https://sebastian-software.de/"]`, (all) =>
        all.map((a) => [a.textContent, a.href, a.target, a.rel]),
      );
    const expected = legal.map(([text, href]) => [text, href, "_blank", "noopener"]);
    assert.deepEqual(await links(p, "dialog"), expected);
    // Without JavaScript the fallback panel and the 404 page show them too.
    const plain = await browser.newContext({ javaScriptEnabled: false });
    const page = await plain.newPage();
    await page.goto(url);
    assert.deepEqual(await links(page, "body > noscript .panel"), expected);
    await page.goto(new URL("404.html", url).href);
    assert.deepEqual(await links(page, "main .legal"), expected);
    await plain.close();
    const has = (paths) =>
      p.evaluate(
        (paths) =>
          Promise.all(paths.map(async (path) => !!(await caches.match(path)))),
        paths,
      );
    // Only this test's own server sees the worker's requests.
    if (!process.env.GAME_URL) assert.ok(downloads.includes("hugo-coach.bin"));
    // The first visit stores only the core package.
    assert.deepEqual(
      await has([
        "./hugo-coach.bin",
        "./hugo-map.ogg",
        "./stockfish-19-lite-single.wasm",
        "./hugo-school-0.bin",
        "./lake.ogg",
        "./nn-61e7af4bb97d.nnue",
        "./stockfish-source.tar.gz",
        "./Licenses.txt",
        "./LICENSE-MIT.txt",
        "./LICENSE-APACHE.txt",
      ]),
      [true, true, true, false, false, false, false, false, false, false],
    );
    // The licence and source links in the settings point at shipped files.
    const shipped = await p.$$eval('dialog small a[href^="./"]', (all) =>
      all.map((a) => a.href),
    );
    assert.equal(shipped.length, 6);
    for (const href of shipped)
      assert.equal((await p.request.head(href)).status(), 200, href);
    const pack = (name) =>
      p.waitForFunction(
        (name) =>
          [...document.querySelectorAll("#offlinePacks small")]
            .map((e) => e.textContent)
            .some((text) => text.startsWith(name)),
        name,
      );
    await pack("Hugos Stimme in der Schule · lädt beim ersten Gebrauch");
    // Optional files are stored on first use.
    await p.evaluate(() =>
      fetch("./hugo-school-6.bin").then((r) => r.arrayBuffer()),
    );
    assert.deepEqual(await has(["./hugo-school-6.bin"]), [true]);
    const music = async () => {
      await p.click("#offlinePacks [data-pack=music]");
      await pack("Musik über Geräteplayer · Offline bereit");
      assert.deepEqual(await has(["./lake.ogg", "./wood.ogg"]), [true, true]);
    };
    // Locally the music pack loads later, while an update is waiting.
    if (process.env.GAME_URL) await music();
    console.log("core package and optional packs OK");
    await p.waitForSelector("#updateApp");
    const version = await p.innerText("#appVersion");
    assert.match(version, /^Version [a-f0-9]+$/);
    await p.click("#updateApp");
    await p.waitForFunction(() =>
      document
        .querySelector("#updateStatus")
        .textContent.includes("aktuelle Version"),
    );
    if (!process.env.GAME_URL) {
      await p.click("form button");
      await p.click("#new");
      await p.selectOption("#mode", "two");
      await p.click("#start");
      await p.tap("[data-s=e2]");
      await p.tap("[data-s=e4]");
      await p.click("#gear");
      upgrade = true;
      await p.click("#updateApp");
      await p.waitForFunction(() =>
        document
          .querySelector("#updateStatus")
          .textContent.includes("next bereit"),
      );
      assert.equal(await p.innerText("#appVersion"), version);
      assert.ok(await p.locator("#gear.hasUpdate").count());
      await music();
      await ctx.setOffline(true);
      await Promise.all([p.waitForEvent("load"), p.click("#updateApp")]);
      await p.click("#gear");
      await p.waitForSelector("#updateApp");
      assert.equal(await p.innerText("#appVersion"), "Version next");
      // The update keeps the stored music and the school bank used before.
      assert.deepEqual(
        await has(["./moss.ogg", "./hugo-school-6.bin", "./hugo-school-0.bin"]),
        [true, true, false],
      );
      assert.equal(await p.locator("#moves span").count(), 1);
      await p.click("#updateApp");
      assert.match(await p.innerText("#updateStatus"), /Offline/);
      console.log("Offline update with saved game OK");
      await p.click("form button");
      await p.click("#new");
      await p.selectOption("#mode", "sf");
      await p.click("#start");
    }
    stopped = true;
    await ctx.setOffline(true);
    await p.close();
    p = await ctx.newPage();
    await p.goto(url);
    await p.click("#guest");
    await p.waitForSelector("#board button");
    await p.click("#gear");
    await p.waitForFunction(
      () =>
        document.querySelector("#offlineState")?.textContent ===
        "Offline bereit",
    );
    console.log("cold start");
    const range = await p.evaluate(() =>
      Promise.all(
        ["bytes=0-1", "bytes=-3", "bytes=999999999-"].map(async (Range) => {
          const r = await fetch("./wood.ogg", { headers: { Range } });
          const size = (await r.arrayBuffer()).byteLength;
          return [r.status, size, r.headers.get("Content-Range")];
        }),
      ),
    );
    const total = Number(range[0][2].split("/")[1]);
    assert.deepEqual(range, [
      [206, 2, `bytes 0-1/${total}`],
      [206, 3, `bytes ${total - 3}-${total - 1}/${total}`],
      [416, 0, `bytes */${total}`],
    ]);
    await p.check("#nativeMusic");
    await p.click("#startMusic");
    await p.waitForFunction(() => window.player.currentTime > 0.3);
    await p.click("form button");
    for (const theme of ["jungle", "stadium", "lake", "moss"]) {
      await p.click("#gear");
      await p.click("#designs");
      await p.selectOption("#theme", theme);
      await p.click("#doneStyle");
      await p.waitForFunction(
        (theme) =>
          window.player.currentSrc.endsWith(theme + ".ogg") &&
          window.player.currentTime > 0.15,
        theme,
      );
    }
    console.log("five tracks");
    await p.click("#sound");
    await p.click("#hint");
    await p.click("#unrate");
    await p.waitForSelector(".suggest");
    assert.ok(
      await p.evaluate(
        () => document.querySelector("#lesson img").naturalWidth > 0,
      ),
    );
    await p.evaluate(() => (window.bot = false));
    await p.tap("[data-s=e2]");
    await p.tap("[data-s=e4]");
    await p.waitForFunction(
      () => window.bot && document.querySelectorAll("#moves span").length === 2,
    );
    console.log("Stockfish and Hugo");
    await p.click("#school");
    await p.click("#quickPractice");
    await p.click("#clue");
    await p.waitForSelector(".arrows");
    await p.click("#leave");
    await p.click("#new");
    await p.selectOption("#mode", "two");
    await p.click("#start");
    for (const square of "f2 f3 e7 e5 g2 g4 d8 h4".split(" "))
      await p.tap("[data-s=" + square + "]");
    await p.click("#reviewGame");
    await p.waitForSelector("#pick");
    assert.match(await p.innerText(".speech"), /matt/i);
    assert.deepEqual(errors, []);
    console.log(engine.name(), "offline review OK");
    // A file missing from the core package is reported while offline and
    // restored with "Erneut laden" once the network is back.
    await p.click("#leave");
    await p.evaluate(async () => {
      const key = (await caches.keys()).find((k) =>
        k.startsWith("schachburg:"),
      );
      await (await caches.open(key)).delete("./hugo-map.ogg");
    });
    await p.click("#gear");
    await p.waitForSelector("#offlineRetry");
    stopped = false;
    await ctx.setOffline(false);
    // Going online starts a check by itself. Playwright may reconnect the
    // service worker a moment after the page, so that check can still fail;
    // then the family presses "Erneut laden", here at most a few times.
    const repair = async () => {
      for (let attempt = 1; ; attempt++) {
        await p.waitForFunction(
          () =>
            navigator.onLine &&
            document.querySelector("#offlineState").textContent !==
              "Offline-Paket wird vorbereitet …",
        );
        if ((await p.textContent("#offlineState")) === "Offline bereit")
          return attempt - 1;
        assert.ok(attempt <= 5, "Erneut laden did not repair the package");
        await p.waitForTimeout(250 * attempt);
        await p.click("#offlineRetry");
      }
    };
    await repair();
    const repaired = () =>
      p.evaluate(async () => !!(await caches.match("./hugo-map.ogg")));
    assert.ok(await repaired());
    console.log("Repair OK");
    // Old workers and broken downloads need this test's own server.
    if (!process.env.GAME_URL) {
      // With the file still missing on the server, only "Erneut laden"
      // can repair the package after the download is back.
      missing = true;
      await p.click("form button");
      await p.evaluate(async () => {
        const key = (await caches.keys()).find((k) =>
          k.startsWith("schachburg:"),
        );
        await (await caches.open(key)).delete("./hugo-map.ogg");
      });
      await p.click("#gear");
      await p.waitForSelector("#offlineRetry");
      missing = false;
      assert.ok((await repair()) >= 1);
      assert.ok(await repaired());
      console.log("Erneut laden OK");

      // A worker from before optional packs stored every file. Its update
      // keeps everything offline and reuses the files instead of downloading.
      const paths = Object.keys(
        JSON.parse(
          /files = (\{.*?\}), packs/.exec(
            await readFile("dist/sw.js", "utf8"),
          )[1],
        ),
      );
      legacy = `const files = ${JSON.stringify(paths)};
        self.addEventListener("install", (e) => e.waitUntil(caches
          .open("schachburg:" + registration.scope + ":old")
          .then((cache) => cache.addAll(files))));
        self.addEventListener("activate", (e) => e.waitUntil(clients.claim()));
        self.addEventListener("message", (e) =>
          e.ports[0]?.postMessage(e.data === "version" ? "old" : true));`;
      const old = await browser.newContext();
      let q = await old.newPage();
      await q.goto(url);
      await q.click("#guest");
      await q.waitForFunction(
        async (count) =>
          navigator.serviceWorker.controller &&
          (await caches.keys()).length === 1 &&
          (await (await caches.open((await caches.keys())[0])).keys())
            .length === count,
        paths.length,
      );
      legacy = "";
      downloads.length = 0;
      await q.click("#gear");
      await q.click("#updateApp");
      await q.waitForFunction(() =>
        document.querySelector("#updateStatus").textContent.includes("bereit"),
      );
      await Promise.all([q.waitForEvent("load"), q.click("#updateApp")]);
      await q.click("#gear");
      await q.waitForFunction(
        () =>
          document.querySelector("#offlinePacks")?.textContent ===
          "Hugos Stimme in der Schule · Offline bereit" +
            "Musik über Geräteplayer · Offline bereit",
      );
      assert.deepEqual(
        downloads.filter((file) => /school|\.ogg|wasm/.test(file)),
        [],
      );
      assert.deepEqual(
        (await q.evaluate(() => caches.keys())).map((key) => key.slice(-7)),
        [":second"],
      );
      await old.close();
      console.log("Upgrade from full package OK");

      // A failed install leaves no partial cache behind.
      const broken = await browser.newContext();
      q = await broken.newPage();
      corrupt = true;
      await q.goto(url);
      await q.click("#guest");
      await q.click("#gear");
      await q.waitForFunction(
        () =>
          document.querySelector("#offlineState").textContent ===
          "Offline-Paket unvollständig",
      );
      assert.deepEqual(await q.evaluate(() => caches.keys()), []);
      corrupt = false;
      await q.click("#offlineRetry");
      await q.waitForFunction(
        () =>
          document.querySelector("#offlineState").textContent ===
          "Offline bereit",
      );
      await broken.close();
      console.log("Failed install cleanup OK");
    }
  } finally {
    server.close();
    await browser.close();
  }
}
