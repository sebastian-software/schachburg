import { chromium, webkit } from "playwright";
import { PGlite } from "@electric-sql/pglite";
import { api } from "./api.ts";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
const db = new PGlite();
await db.exec(await readFile(new URL("./schema.sql", import.meta.url), "utf8"));
const url = process.env.GAME_URL || "http://127.0.0.1:4191/";
const code = randomBytes(24).toString("hex");
const server = api({
  families: { test: code },
  origins: [new URL(url).origin],
  query: (sql, args) => db.query(sql, args),
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const host = "http://127.0.0.1:" + server.address().port;
const browsers = [],
  errors = [],
  messages = [];
async function device(mobile) {
  const browser = await (mobile ? webkit : chromium).launch({
    executablePath: mobile ? process.env.WEBKIT : process.env.CHROME,
  });
  browsers.push(browser);
  const p = await browser.newPage({
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1400, height: 950 },
    isMobile: mobile,
    hasTouch: mobile,
  });
  p.setDefaultTimeout(5000);
  p.on("pageerror", (err) => {
    errors.push(err);
    console.error(err);
  });
  p.on("request", (req) => {
    if (req.url().startsWith(host) && req.postData())
      messages.push(req.postData());
  });
  await p.goto(url);
  await p.click("#guest");
  await p.waitForSelector("#board button");
  return p;
}
async function create(p, name) {
  await p.click("#create");
  await p.fill("#nickname", name);
  await p.click("#saveProfile");
}
async function connect(p) {
  await p.click("#profiles");
  await p.click("#connection");
  await p.fill("#server", host);
  await p.fill("#code", code);
  await p.click("#connect");
  await p.waitForSelector("#family");
}
const close = (p) => p.click("dialog form button");
async function sync(p) {
  await p.click("#profiles");
  await p.click("#connection");
  await p.click("#sync");
  await p.waitForSelector("#sync:enabled");
  await p.waitForSelector('#state:text-is("Abgeglichen")');
  await close(p);
}
try {
  const a = await device(false),
    b = await device(true);
  await a.click("#profiles");
  await create(a, "Lokal");
  await a.click("#sound");
  assert.equal(messages.length, 0);
  await connect(a);
  assert.doesNotMatch(await a.innerText("#family"), /Lokal/);
  await create(a, "Fuchs");
  await a.click("#style");
  await a.click("#aurora");
  await a.click("#school");
  await a.click("[data-s=e2]");
  await a.click("[data-s=e4]");
  await a.click("#leave");
  await sync(a);
  await connect(b);
  assert.match(await b.innerText("#family"), /Fuchs.*Elo · +1/s);
  assert.equal(await b.getAttribute("body", "data-theme"), "aurora");
  assert.equal(await b.getAttribute("body", "data-pieces"), "magic");
  await create(b, "Tiger");
  await sync(b);
  await b.click("#profiles");
  await b.screenshot({ path: "/tmp/family-mobile.png" });
  await b.locator(".member").filter({ hasText: "Fuchs" }).click();
  await a.context().setOffline(true);
  await a.click("#sound");
  await a.waitForTimeout(1000);
  await a.context().setOffline(false);
  await sync(a);
  await sync(b);
  assert.equal(await b.getAttribute("#sound", "aria-pressed"), "false");
  // Restore a local position one move before mate and finish it with Black.
  await a.evaluate(() => {
    const g = JSON.parse(localStorage["schachburg.family.v1"]).cloud;
    localStorage["schachburg.game." + g.active] = JSON.stringify({
      prefs: { level: "medium", human: "b", flip: true },
      moves: ["f3", "e5", "g4"],
    });
  });
  await a.reload();
  await a.click("[data-s=d8]");
  await a.click("[data-s=h4]");
  await a.waitForSelector("#reviewGame");
  assert.match(await a.innerText("dialog"), /1016/);
  await close(a);
  await sync(a);
  await sync(b);
  assert.match(await b.innerText("#bottom"), /1016/);
  assert.equal(await b.locator("#moves span").count(), 0);
  await b.click(".myElo");
  assert.equal(await b.innerText("#eloValue"), "1016 Elo");
  assert.equal(await b.locator(".eloGames > div").count(), 1);
  assert.match(await b.innerText(".eloGames"), /Sieg.*Gegner 1000.*\+16/s);
  await b.screenshot({ path: "/tmp/elo-mobile.png" });
  await close(b);
  await a.reload();
  await a.click("#profiles");
  await a.screenshot({ path: "/tmp/family-desktop.png" });
  assert.match(await a.innerText("#family"), /1016/);
  assert.equal(await a.locator(".member").count(), 3);
  await a.click("#connection");
  await a.click("#disconnect");
  assert.match(await a.innerText("#family"), /Lokal/);
  assert.doesNotMatch(await a.innerText("#family"), /Fuchs/);
  assert.ok(
    messages.every(
      (s) => !s.includes("moves") && !s.includes("Lokal") && !s.includes(code),
    ),
  );
  await close(a);
  await connect(a);
  await a.click("#connection");
  await a.click("#import");
  await a.click("#copy");
  await sync(a);
  await sync(b);
  await b.click("#profiles");
  assert.match(await b.innerText("#family"), /Lokal/);
  assert.deepEqual(errors, []);
  console.log(
    "Family profiles, local isolation, offline changes, rating, two devices OK",
  );
} finally {
  for (const browser of browsers) await browser.close();
  server.close();
  await db.close();
}
