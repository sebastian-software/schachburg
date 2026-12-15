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
    upgrade = false;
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
    if (!/^(assets\/)?[a-zA-Z0-9._-]+$/.test(file)) {
      res.writeHead(404).end();
      return;
    }
    try {
      const body =
        upgrade && file === "sw.js"
          ? worker
          : upgrade && file === "index.html"
            ? next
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
      await p.click("#guest");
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
      await ctx.setOffline(true);
      await Promise.all([p.waitForEvent("load"), p.click("#updateApp")]);
      await p.click("#gear");
      await p.waitForSelector("#updateApp");
      assert.equal(await p.innerText("#appVersion"), "Version next");
      assert.equal(await p.locator("#moves span").count(), 1);
      await p.click("#updateApp");
      assert.match(await p.innerText("#updateStatus"), /Offline/);
      console.log("Offline update with saved game OK");
      await p.click("form button");
      await p.click("#new");
      await p.click("#guest");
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
    const range = await p.evaluate(async () => {
      const r = await fetch("./wood.ogg", { headers: { Range: "bytes=0-1" } });
      return [r.status, (await r.arrayBuffer()).byteLength];
    });
    assert.deepEqual(range, [206, 2]);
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
    await p.click("#clue");
    await p.waitForSelector(".arrows");
    await p.click("#leave");
    await p.click("#new");
    await p.click("#guest");
    await p.selectOption("#mode", "two");
    await p.click("#start");
    for (const square of "f2 f3 e7 e5 g2 g4 d8 h4".split(" "))
      await p.tap("[data-s=" + square + "]");
    await p.click("#reviewGame");
    await p.waitForSelector("#pick");
    assert.match(await p.innerText(".speech"), /matt/i);
    assert.deepEqual(errors, []);
    console.log(engine.name(), "offline review OK");
    if (!process.env.GAME_URL) {
      await p.click("#leave");
      await p.evaluate(async () => {
        const key = (await caches.keys()).find((k) =>
          k.startsWith("schachburg:"),
        );
        await (await caches.open(key)).delete("./lake.ogg");
      });
      await p.click("#gear");
      await p.waitForSelector("#offlineRetry");
      stopped = false;
      await ctx.setOffline(false);
      await p.waitForFunction(
        () =>
          document.querySelector("#offlineState").textContent ===
          "Offline bereit",
      );
      assert.ok(
        await p.evaluate(async () => !!(await caches.match("./lake.ogg"))),
      );
      console.log("Repair OK");
    }
  } finally {
    server.close();
    await browser.close();
  }
}
