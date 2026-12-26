import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { defaults, fresh } from "./backend/model.js";

const url = process.env.GAME_URL || "http://127.0.0.1:4173/";
const family = "schachburg.family.v1";
const stored = (p, k) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), k);
async function open(context) {
  const p = await context.newPage();
  p.setDefaultTimeout(5000);
  p.on("pageerror", (e) => console.error(e.message));
  await p.route("https://sync.invalid/**", (r) => r.abort());
  await p.goto(url);
  await p.waitForSelector("#board button");
  if (await p.isVisible("#welcome")) {
    await p.click("#players button");
    await p.waitForSelector("#welcome", { state: "hidden" });
  }
  return p;
}

for (const engine of [webkit, chromium]) {
  const browser = await engine.launch({
    executablePath: engine === webkit ? process.env.WEBKIT : process.env.CHROME,
  });
  try {
    // An idle tab must not overwrite a newer game when another tab changes a profile.
    let context = await browser.newContext();
    await context.addInitScript(() => {
      if (!localStorage.getItem("schachburg.game.guest"))
        localStorage.setItem(
          "schachburg.game.guest",
          JSON.stringify({ moves: [], prefs: { tutor: true, level: "two" } }),
        );
    });
    const a = await open(context);
    const b = await open(context);
    await a.bringToFront();
    await a.click("[data-s=e2]");
    await a.click("[data-s=e4]");
    await a.click("#sound");
    await b.waitForFunction(() => document.querySelector("#moves").textContent.includes("e4"));
    await a.waitForTimeout(300);
    assert.deepEqual((await stored(a, "schachburg.game.guest")).moves, ["e4"]);
    assert.equal((await stored(a, family)).guest.sound, !defaults.sound);

    // A click must neither be lost nor revert what another tab stored a moment earlier.
    await a.evaluate(() => {
      const k = "schachburg.family.v1";
      const data = JSON.parse(localStorage.getItem(k));
      data.guest.effects = false;
      data.guest.stars.push(0);
      localStorage.setItem(k, JSON.stringify(data));
    });
    await a.click("#sound");
    await a.waitForFunction(() => document.body.dataset.fx === "off");
    const { guest } = await stored(a, family);
    assert.equal(guest.sound, defaults.sound);
    assert.equal(guest.effects, false);
    assert.deepEqual(guest.stars, [0]);
    await context.close();

    // A tab that has not yet seen another tab's queued event must not reuse its number.
    const p = fresh("a".repeat(32), "Ada", 1);
    context = await browser.newContext();
    await context.addInitScript(({ p, guest }) => {
      if (!localStorage.getItem("schachburg.family.v1"))
        localStorage.setItem(
          "schachburg.family.v1",
          JSON.stringify({
            local: { profiles: [], active: null },
            cloud: {
              profiles: [p],
              active: p.id,
              server: "https://sync.invalid",
              device: "d".repeat(32),
              events: [],
              seq: 0,
              token: "t",
              family: "f",
            },
            guest,
          }),
        );
    }, { p, guest: { ...defaults, stars: [] } });
    const c = await open(context);
    await c.evaluate((p) => {
      const k = "schachburg.family.v1";
      const data = JSON.parse(localStorage.getItem(k));
      data.cloud.profiles[0].stars.push(0);
      data.cloud.events.push({ kind: "star", lesson: 0, id: p.id, seq: ++data.cloud.seq });
      localStorage.setItem(k, JSON.stringify(data));
    }, p);
    await c.click("#profiles");
    await c.click("#edit");
    await c.fill("#nickname", "Anna");
    await c.click("#saveProfile");
    const { cloud } = await stored(c, family);
    assert.deepEqual(cloud.events.map((e) => [e.seq, e.kind]), [[1, "star"], [2, "edit"]]);
    assert.equal(cloud.seq, 2);
    assert.deepEqual(cloud.profiles[0].stars, [0]);
    assert.equal(cloud.profiles[0].name, "Anna");

    // Once another tab disconnected, this tab must not bring back the old connection.
    await c.evaluate(() => {
      const k = "schachburg.family.v1";
      const data = JSON.parse(localStorage.getItem(k));
      data.cloud = null;
      localStorage.setItem(k, JSON.stringify(data));
    });
    await c.click("#sound");
    await c.waitForFunction(() => document.querySelector("#profiles b").textContent === "Profile");
    assert.equal((await stored(c, family)).cloud, null);
    assert.ok(await stored(c, "schachburg.game." + p.id));
    await context.close();

    // Seeded once per context; later loads skip the welcome screen.
    const ada = fresh("a".repeat(32), "Ada", 1);
    const adaGame = "schachburg.game." + ada.id;
    const seeded = async (extra = {}) => {
      const context = await browser.newContext({ serviceWorkers: "block" });
      await context.addInitScript((storage) => {
        sessionStorage.setItem("schachburg.lastChoice", String(Date.now()));
        if (localStorage.getItem("seeded")) return;
        localStorage.setItem("seeded", "1");
        for (const [k, v] of Object.entries(storage)) localStorage.setItem(k, JSON.stringify(v));
      }, {
        [family]: { local: { profiles: [ada], active: ada.id }, cloud: null, guest: { ...defaults, stars: [] } },
        ...extra,
      });
      return context;
    };
    const page = async (context) => {
      const p = await context.newPage();
      p.setDefaultTimeout(5000);
      p.on("pageerror", (e) => console.error(e.message));
      await p.goto(url);
      await p.waitForSelector("#board button");
      return p;
    };
    const wipe = () => {
      for (const k of Object.keys(localStorage)) if (k.startsWith("schachburg")) localStorage.removeItem(k);
    };
    const wins = (p) => stored(p, family).then((d) => d.local.profiles[0]?.wins);

    // A result counts once per game, even when a second window reaches the same end.
    const nearMate = { id: "game-1", moves: ["e4", "e5", "Bc4", "Nc6", "Qh5", "Nf6"], prefs: { tutor: true, level: "easy", mode: "relaxed", human: "w" } };
    context = await seeded({ [adaGame]: nearMate });
    let one = await page(context), two;
    const mate = async () => {
      await one.click("[data-s=h5]");
      await one.click("[data-s=f7]");
      await one.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).result, adaGame);
    };
    await mate();
    assert.equal(await wins(one), 1);
    assert.deepEqual(await stored(one, "schachburg.recorded"), ["game-1"]);
    await one.evaluate(([k, g]) => localStorage.setItem(k, JSON.stringify(g)), [adaGame, nearMate]);
    await one.reload();
    await one.waitForSelector("#board button");
    await mate();
    assert.equal(await wins(one), 1);
    assert.match((await stored(one, adaGame)).result, /anderen Fenster/);
    await context.close();
    // The latest family state can reach storage just before mate, ahead of
    // the storage event. Only this win belongs in the result's points change.
    context = await seeded({ [adaGame]: nearMate });
    one = await page(context);
    await one.evaluate((key) => {
      const data = JSON.parse(localStorage.getItem(key));
      Object.assign(data.local.profiles[0], {
        elo: 984, losses: 1, eloHistory: [[1, 1000, 984, 1000, 0]],
      });
      localStorage.setItem(key, JSON.stringify(data));
    }, family);
    await mate();
    const updated = (await stored(one, family)).local.profiles[0];
    assert.deepEqual(updated.eloHistory.at(-1).slice(1), [984, 987, 600, 1]);
    assert.match((await stored(one, adaGame)).result, /987 \(\+3\)/);
    // Keep an open history in step with the profile when another tab saves.
    await one.click("#afterRating");
    two = await page(context);
    await two.evaluate((key) => {
      const data = JSON.parse(localStorage.getItem(key));
      const profile = data.local.profiles[0];
      profile.elo = 1003;
      profile.wins++;
      profile.eloHistory.push([2, 987, 1003, 987, 1]);
      localStorage.setItem(key, JSON.stringify(data));
    }, family);
    await one.waitForSelector('#eloValue:text-is("1003 Elo")');
    assert.match(await one.innerText(".eloGames > div:first-child"), /\+16.*987 → 1003/s);
    await context.close();
    // A game from before ids gets one at once, so a second window shows it with the same id.
    context = await seeded({ [adaGame]: { moves: ["e4", "e5"], prefs: { tutor: true, level: "easy", mode: "relaxed", human: "w" } } });
    one = await page(context);
    const legacy = (await stored(one, adaGame)).id;
    assert.equal(typeof legacy, "string");
    assert.deepEqual((await stored(one, adaGame)).moves, ["e4", "e5"]);
    two = await page(context);
    await two.click("[data-s=g1]");
    await two.click("[data-s=f3]");
    await one.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).moves.length > 2, adaGame);
    assert.equal((await stored(one, adaGame)).id, legacy);
    await context.close();
    // The guest rating lives in the game. A window that loses the claim keeps the winner's rating.
    context = await seeded({ "schachburg.game.guest": nearMate });
    one = await page(context);
    await one.click("#profiles");
    await one.click(".member:last-child");
    await one.evaluate(() => {
      const k = "schachburg.game.guest";
      localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)), guestElo: 1009, guestHistory: [[1, 1000, 1009, 600, 1]] }));
      localStorage.setItem("schachburg.recorded", JSON.stringify(["game-1"]));
    });
    await one.click("[data-s=h5]");
    await one.click("[data-s=f7]");
    await one.waitForFunction(() => JSON.parse(localStorage.getItem("schachburg.game.guest")).result);
    assert.equal((await stored(one, "schachburg.game.guest")).guestElo, 1009);
    await context.close();

    // The unrated notice closes when another tab replaces the game, so its choice cannot hit the new one.
    context = await seeded({ [adaGame]: { id: "game-2", moves: [], prefs: { tutor: true, level: "easy", mode: "relaxed", human: "w" } } });
    one = await page(context);
    two = await page(context);
    await one.bringToFront();
    await one.waitForTimeout(300);
    await one.click("#hint");
    await one.waitForSelector("#unrate");
    await two.evaluate((k) => localStorage.setItem(k, JSON.stringify({ id: "game-3", moves: [], prefs: { tutor: true, level: "easy", mode: "relaxed", human: "w" } })), adaGame);
    await one.waitForSelector("#unrate", { state: "hidden" });
    assert.equal(await one.isVisible("#training"), false);
    await context.close();

    // A reset of local data stays a reset: no open tab writes the old profiles back.
    context = await seeded({ [adaGame]: { id: "game-4", moves: ["e4"] } });
    one = await page(context);
    await one.evaluate(wipe);
    await Promise.all([one.waitForEvent("load"), one.click("#sound")]);
    await one.waitForSelector("#board button");
    assert.deepEqual((await stored(one, family)).local.profiles, []);
    assert.equal(await stored(one, adaGame), null);
    await context.close();
    context = await seeded();
    one = await page(context);
    two = await page(context);
    await Promise.all([one.waitForEvent("load"), two.evaluate(() => {
      // As the reset of the start failure screen does.
      for (const k of Object.keys(localStorage)) if (k.startsWith("schachburg")) localStorage.removeItem(k);
      location.reload();
    })]);
    await one.waitForSelector("#board button");
    await one.click("#sound");
    await one.waitForTimeout(300);
    assert.deepEqual((await stored(one, family)).local.profiles, []);
    await context.close();
    console.log(engine.name(), "tabs keep newer games and queued events OK");
  } finally {
    await browser.close();
  }
}
