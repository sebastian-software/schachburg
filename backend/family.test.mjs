import { chromium, webkit } from "playwright";
import { PGlite } from "@electric-sql/pglite";
import { api } from "./api.ts";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
const db = new PGlite();
await db.exec(await readFile(new URL("./schema.sql", import.meta.url), "utf8"));
const url = process.env.GAME_URL || "http://127.0.0.1:4173/";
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
  await a.click("#profiles");
  await a.click("#edit");
  await a.selectOption("#goalElo", "1700");
  await a.click("#saveProfile");
  await a.click("#gear");
  await a.click("#designs");
  await a.click("#aurora");
  await a.click("#school");
  await a.click("#quickPractice");
  await a.click("[data-s=e2]");
  await a.click("[data-s=e4]");
  await a.click("#leave");
  await sync(a);
  await connect(b);
  assert.match(await b.innerText("#family"), /Fuchs.*Elo · +1/s);
  assert.match(await b.innerText("#family"), /Ziel 1700/);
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
  await b.click("#gameStatus");
  assert.match(await b.innerText(".eloPanel"), /1016/);
  assert.equal(await b.locator("#moves span").count(), 0);
  await b.click("#standingHistory");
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
  await close(b);
  // Delete a profile. The confirmation names it, the local game goes too.
  await b.click("#profiles");
  await b.locator(".member").filter({ hasText: "Tiger" }).click();
  const tigerGame = await b.evaluate(() => {
    const g = JSON.parse(localStorage["schachburg.family.v1"]).cloud;
    localStorage["schachburg.game." + g.active] = JSON.stringify({ moves: ["e4"] });
    return "schachburg.game." + g.active;
  });
  await b.click("#profiles");
  await b.click("#edit");
  await b.click("#removeProfile");
  assert.match(await b.innerText("#removeText"), /„Tiger“.*allen verbundenen Geräten/s);
  await b.click("#keepProfile");
  await b.click("#removeProfile");
  await b.click("#confirmRemove");
  assert.doesNotMatch(await b.innerText("#family"), /Tiger/);
  assert.equal(await b.evaluate((k) => localStorage[k], tigerGame), undefined);
  await close(b);
  await sync(b);
  await sync(a);
  await a.click("#profiles");
  assert.doesNotMatch(await a.innerText("#family"), /Tiger/);
  await close(a);
  // A newer app version wrote unknown values. Older clients keep syncing with defaults.
  const family = async (edit) => {
    const {
      rows: [row],
    } = await db.query("SELECT state FROM schachburg_families");
    edit(row.state);
    await db.query(
      "UPDATE schachburg_families SET state=$1, revision=revision+1",
      [JSON.stringify(row.state)],
    );
  };
  await family((state) => {
    Object.assign(state.profiles[0], { theme: "galaxy", avatar: 40, music: 1 });
    for (let i = state.profiles.length; i < 11; i++)
      state.profiles.push({
        id: i.toString(16).padStart(32, "0"),
        name: "Kind " + i,
        avatar: 1,
        elo: 1000,
        wins: 0,
        losses: 0,
        draws: 0,
        stars: [],
      });
  });
  await sync(a);
  await sync(b);
  // Both devices create the twelfth profile offline. The second one stays local.
  for (const [p, name] of [
    [a, "Anna"],
    [b, "Bo"],
  ]) {
    await p.context().setOffline(true);
    await p.click("#profiles");
    await create(p, name);
  }
  await a.context().setOffline(false);
  await sync(a);
  // The server rejects Bo, but the answer gets lost. The retry has no report.
  await b.evaluate(() => {
    const send = window.fetch;
    window.fetch = async (url, init) => {
      if (window.lost || !init?.body?.includes('"name":"Bo"'))
        return send(url, init);
      window.lost = true;
      await send(url, init);
      throw new TypeError("Load failed");
    };
  });
  await b.context().setOffline(false);
  // Bo was in use. After the retry the app falls back to the guest and opens
  // the menu to say why.
  await b.waitForFunction(
    () => {
      dispatchEvent(new Event("online"));
      return /nicht mehr in der Familie/.test(
        document.querySelector("dialog[open] #state")?.textContent,
      );
    },
    null,
    { polling: 500 },
  );
  assert.ok(await b.evaluate(() => window.lost));
  await close(b);
  await b.click("#profiles");
  assert.match(await b.innerText("#state"), /„Bo“ ist nicht in der Familie/);
  assert.match(await b.innerText("#family"), /Anna/);
  assert.doesNotMatch(await b.innerText("#family"), /Bo/);
  assert.ok(
    await b.evaluate(() =>
      JSON.parse(localStorage["schachburg.family.v1"]).local.profiles.some(
        (p) => p.name === "Bo",
      ),
    ),
  );
  await close(b);
  await sync(b);
  assert.deepEqual(errors, []);
  console.log(
    "Family profiles, local isolation, offline changes, rating, deletion, newer versions, full family, two devices OK",
  );
} finally {
  for (const browser of browsers) await browser.close();
  server.close();
  await db.close();
}
