import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { fresh } from "./backend/model.js";

const url = process.env.GAME_URL || "http://127.0.0.1:4173/";
const server = new URL(url).origin;
const key = "schachburg.family.v1";
const id = (n) => String(n).repeat(32);
const ana = { ...fresh(id(1), "Ana", 2), wins: 3 };
const ben = fresh(id(2), "Ben", 5);
const guest = { effects: true, explore: false, theme: "wood", pieces: "ink", sound: true, tutor: true, stars: [] };
const cloud = (extra) => ({
  server, device: id(9), events: [], seq: 0, token: "t".repeat(43), family: "fam",
  profiles: [ana, ben], active: ana.id, ...extra,
});

for (const engine of [webkit, chromium]) {
  const browser = await engine.launch({
    executablePath: engine === webkit ? process.env.WEBKIT : process.env.CHROME,
  });
  try {
    const open = async (storage, { skipWelcome = true, routes } = {}) => {
      const context = await browser.newContext({ serviceWorkers: "block" });
      await context.addInitScript(([storage, skip]) => {
        if (skip) sessionStorage.setItem("schachburg.lastChoice", String(Date.now()));
        if (localStorage.getItem("seeded")) return;
        localStorage.clear();
        localStorage.setItem("seeded", "1");
        for (const [k, v] of Object.entries(storage)) localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
      }, [storage, skipWelcome]);
      // A startup crash on demand, to check the way out.
      await context.addInitScript(() => {
        if ((localStorage.getItem("schachburg.family.v1") || "").includes("boom"))
        {
          // Open the welcome dialog first, then fail, as a crash late in the start would.
          const open = HTMLDialogElement.prototype.showModal;
          HTMLDialogElement.prototype.showModal = function () { open.call(this); throw Error("boom"); };
        }
      });
      if (routes) await context.route(server + "/v1/**", routes);
      const p = await context.newPage();
      p.setDefaultTimeout(5000);
      p.errors = [];
      p.on("pageerror", (e) => p.errors.push(e.message));
      await p.goto(url);
      return p;
    };

    // Damaged data no longer leaves an empty page.
    let p = await open({ [key]: {} }, { skipWelcome: false });
    await p.waitForSelector("#guest");
    assert.deepEqual(p.errors, []);
    await p.context().close();

    p = await open({ [key]: { local: { profiles: [{ ...ana, avatar: 99, theme: "nope", extra: 1 }, "x"], active: ana.id }, guest: null } });
    await p.waitForFunction(() => document.querySelector("#profiles b").textContent === "Ana");
    assert.equal(await p.evaluate(() => document.body.dataset.theme), "wood");
    await p.click("#profiles");
    assert.equal(await p.locator(".member").count(), 2);
    assert.match(await p.textContent(".member"), /Ana.*3 Siege/);
    assert.deepEqual(p.errors, []);
    await p.context().close();

    // Old data from before profiles is checked too.
    p = await open({ schachburg: { prefs: { theme: "moss", sound: "laut" } }, "schachburg-solved": { 1: 2 } }, { skipWelcome: false });
    await p.waitForSelector("#guest");
    const migrated = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)).guest, key);
    assert.deepEqual([migrated.theme, migrated.sound, migrated.stars], ["moss", true, []]);
    assert.deepEqual(p.errors, []);
    await p.context().close();

    // A failing start shows a friendly screen with a confirmed reset.
    p = await open({ [key]: { boom: 1 }, "schachburg.game.guest": { moves: ["e4"] }, other: "keep" }, { skipWelcome: false });
    await p.waitForSelector("#failure");
    assert.match(await p.textContent("#failure"), /Etwas ist schiefgelaufen/);
    p.once("dialog", (d) => d.dismiss());
    await p.click("#failureReset");
    assert.ok(await p.evaluate(() => localStorage.getItem("schachburg.game.guest")));
    p.once("dialog", (d) => d.accept());
    await p.click("#failureReset");
    await p.waitForSelector("#guest");
    assert.equal(await p.isVisible("#failure"), false);
    assert.equal(await p.evaluate(() => localStorage.getItem("other")), "keep");
    assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem("schachburg.game.guest")).moves), []);
    await p.context().close();

    // A profile that disappears on the server must not overwrite the guest game.
    const guestGame = JSON.stringify({ moves: ["d4"], training: true });
    p = await open(
      { [key]: { local: { profiles: [], active: null }, cloud: cloud(), guest }, "schachburg.game.guest": guestGame, ["schachburg.game." + ana.id]: { moves: ["e4", "e5"] } },
      { routes: (r) => r.fulfill({ json: { profiles: [ben], ack: 0, family: "fam" } }) },
    );
    await p.waitForSelector("#family");
    assert.match(await p.textContent("#state"), /nicht mehr in der Familie/);
    assert.equal(await p.textContent("#profiles b"), "Profile");
    assert.match(await p.textContent("#moves"), /d4/);
    assert.equal(await p.evaluate(() => localStorage.getItem("schachburg.game.guest")).then((s) => JSON.parse(s).moves[0]), "d4");
    assert.deepEqual(p.errors, []);
    await p.context().close();

    // A damaged connection keeps the family access instead of dropping it.
    p = await open({ [key]: { local: { profiles: [], active: null }, cloud: { ...cloud(), seq: "x", events: null }, guest } },
      { routes: (r) => r.fulfill({ json: { profiles: [ana, ben], ack: 0, family: "fam" } }) });
    await p.waitForFunction(() => document.querySelector("#profiles b").textContent === "Ana");
    // Without a trustworthy counter the app continues as a new device, so the server cannot skip changes.
    const repaired = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)).cloud, key);
    assert.notEqual(repaired.device, id(9));
    assert.deepEqual([repaired.seq, repaired.events, repaired.token], [0, [], "t".repeat(43)]);
    assert.deepEqual(p.errors, []);
    await p.context().close();
    // With changes still queued, the device and counter survive, so the server can skip a retried result.
    let sent;
    const queued = { kind: "result", id: ana.id, score: 1, opponent: 1000, time: 1, seq: 7 };
    p = await open({ [key]: { local: { profiles: [], active: null }, cloud: { ...cloud(), seq: "x", events: [queued] }, guest } },
      { routes: (r) => { sent = r.request().postDataJSON(); r.fulfill({ json: { profiles: [ana, ben], ack: 7, family: "fam" } }); } });
    await p.waitForFunction(() => JSON.parse(localStorage.getItem("schachburg.family.v1")).cloud.events.length === 0);
    assert.deepEqual([sent.device, sent.events[0].seq], [id(9), 7]);
    assert.equal(await p.evaluate((k) => JSON.parse(localStorage.getItem(k)).cloud.seq, key), 7);
    await p.context().close();

    // Sync problems show a warning dot and a readable message.
    for (const [routes, text] of [
      [(r) => r.fulfill({ status: 401, body: "" }), /Zugang ungültig.*Zuletzt abgeglichen/],
      [(r) => r.fulfill({ status: 200, contentType: "application/json", body: "null" }), /Ungültige Serverantwort/],
      [(r) => r.fulfill({ status: 200, contentType: "application/json", body: "<html>" }), /Ungültige Serverantwort/],
    ]) {
      p = await open({ [key]: { local: { profiles: [], active: null }, cloud: cloud(), guest }, "schachburg.synced": String(Date.now() - 86400000) }, { routes });
      await p.waitForSelector("#profiles.hasWarning");
      assert.match(await p.getAttribute("#profiles", "aria-label"), /Abgleich gestört/);
      await p.click("#profiles");
      assert.match(await p.textContent("#state"), text);
      assert.deepEqual(p.errors, []);
      await p.context().close();
    }
    p = await open({ [key]: { local: { profiles: [], active: null }, cloud: cloud(), guest } }, { routes: (r) => r.fulfill({ json: { profiles: [ana, ben], ack: 0, family: "fam" } }) });
    await p.click("#profiles");
    await p.waitForFunction(() => document.querySelector("#state")?.textContent.startsWith("Abgeglichen"));
    assert.equal(await p.isVisible("#profiles.hasWarning"), false);
    // A plain sync must not rewrite the shared record, or idle tabs would save stale games.
    assert.equal(await p.evaluate((k) => "synced" in JSON.parse(localStorage.getItem(k)).cloud, key), false);
    assert.ok(await p.evaluate(() => localStorage.getItem("schachburg.synced")));
    await p.context().close();

    // Another device fills the family while the form is open: say so instead of doing nothing.
    const eleven = Array.from({ length: 11 }, (_, i) => fresh(i.toString(16).padStart(2, "0").repeat(16), "Kind " + i, i));
    let family = eleven;
    p = await open(
      { [key]: { local: { profiles: [], active: null }, cloud: cloud({ profiles: eleven, active: null }), guest } },
      { routes: (r) => r.fulfill({ json: { profiles: family, ack: 0, family: "fam" } }) },
    );
    await p.click("#profiles");
    await p.click("#create");
    await p.fill("#nickname", "Kind 0");
    await p.click("#saveProfile");
    assert.equal(await p.getAttribute("#nickname", "aria-invalid"), "true");
    assert.ok(await p.evaluate(() => document.activeElement.id === "nickname"));
    assert.equal(await p.getAttribute("#notice", "role"), "alert");
    family = [...eleven, fresh(id("c"), "Zwölf", 11)];
    await Promise.all([p.waitForResponse(server + "/v1/sync"), p.evaluate(() => dispatchEvent(new Event("online")))]);
    await p.fill("#nickname", "Dreizehn");
    assert.equal(await p.getAttribute("#nickname", "aria-invalid"), null);
    await p.click("#saveProfile");
    await p.waitForFunction(() => /Familie ist schon voll/.test(document.querySelector("#notice").textContent));
    assert.deepEqual(p.errors, []);
    await p.context().close();

    // A profile the full family rejected joins twelve local ones and stays after a reload.
    const twelve = Array.from({ length: 12 }, (_, i) => fresh((i + 32).toString(16).padStart(32, "0"), "Lokal " + i, i));
    const neu = fresh(id("e"), "Neu", 3);
    p = await open(
      { [key]: { local: { profiles: twelve, active: null }, guest,
        cloud: cloud({ profiles: [...eleven, neu], active: neu.id, seq: 1, events: [{ kind: "add", id: neu.id, profile: neu, seq: 1 }] }) } },
      { routes: (r) => r.fulfill({ json: { profiles: [...eleven, fresh(id("c"), "Zwölf", 11)], ack: 1, family: "fam", rejected: [{ seq: 1, reason: "full" }] } }) },
    );
    const locals = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)).local.profiles.map((x) => x.name), key);
    await p.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).local.profiles.length === 13, key);
    await p.reload();
    await p.click("#profiles");
    await p.click(".member");
    // Choosing a player stores the family again.
    await p.waitForFunction(([k, first]) => JSON.parse(localStorage.getItem(k)).cloud.active === first, [key, eleven[0].id]);
    assert.deepEqual(await locals(), [...twelve.map((x) => x.name), "Neu"]);
    assert.deepEqual(p.errors, []);
    await p.context().close();

    // Queue repair keeps the numbers growing, so the server does not drop a change as a repeat.
    p = await open(
      { [key]: { local: { profiles: [], active: null }, guest, cloud: cloud({ seq: 4, events: [
        { kind: "star", id: ana.id, lesson: 0, seq: 5 },
        { kind: "star", id: ana.id, lesson: 1, seq: 5 },
      ] }) } },
      { routes: (r) => r.abort() },
    );
    await p.waitForFunction(() => document.querySelector("#profiles b").textContent === "Ana");
    await p.click("#sound");
    await p.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).cloud.events.length === 3, key);
    const queue = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)).cloud, key);
    assert.deepEqual([queue.events.map((e) => e.seq), queue.seq, queue.device], [[5, 6, 7], 7, id(9)]);
    assert.deepEqual(p.errors, []);
    await p.context().close();
    // A damaged number keeps the device and the other numbers, so results the server already counted are skipped on retry.
    const star = { kind: "star", id: ana.id, lesson: 1, seq: "x" };
    for (const [seq, events, expected] of [
      [7, [queued, star], [7, 8]],
      [9, [queued, star, { ...queued, seq: 9 }], [7, 8, 9]],
      [9, [star, queued], [6, 7]],
      ["x", [queued, star, { ...queued, seq: 9 }], [7, 8, 9]],
    ]) {
      p = await open(
        { [key]: { local: { profiles: [], active: null }, guest, cloud: cloud({ seq, events }) } },
        { routes: (r) => { sent = r.request().postDataJSON(); r.fulfill({ json: { profiles: [ana, ben], ack: expected.at(-1), family: "fam" } }); } },
      );
      await p.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).cloud.events.length === 0, key);
      assert.deepEqual([sent.device, sent.events.map((e) => e.seq)], [id(9), expected]);
      await p.context().close();
    }

    // Disconnecting asks again when another tab queued changes after the dialog opened.
    p = await open({ [key]: { local: { profiles: [], active: null }, cloud: cloud(), guest } }, { routes: (r) => r.abort() });
    await p.click("#profiles");
    await p.click("#connection");
    await p.evaluate(([k, ana]) => {
      const data = JSON.parse(localStorage.getItem(k));
      data.cloud.events.push({ kind: "star", id: ana, lesson: 2, seq: ++data.cloud.seq });
      localStorage.setItem(k, JSON.stringify(data));
    }, [key, ana.id]);
    let asked = "";
    p.once("dialog", (d) => {
      asked = d.message();
      d.dismiss();
    });
    await p.click("#disconnect");
    assert.match(asked, /verwerfen/);
    assert.equal(await p.evaluate((k) => JSON.parse(localStorage.getItem(k)).cloud?.events.length, key), 1);
    assert.deepEqual(p.errors, []);
    await p.context().close();
    console.log(engine.name(), "damaged data, startup failure, vanished profile, sync warnings and full family OK");
  } finally {
    await browser.close();
  }
}
