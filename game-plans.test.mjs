import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";

for (const engine of [chromium, webkit]) {
  const mobile = engine === webkit;
  const browser = await engine.launch({executablePath: mobile ? process.env.WEBKIT : process.env.CHROME});
  try {
    const page = await browser.newPage({
      isMobile: mobile, hasTouch: mobile, reducedMotion: "reduce",
      viewport: mobile ? { width: 375, height: 667 } : { width: 1240, height: 800 },
    });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.setDefaultTimeout(15000);
    await page.addInitScript(() => {
      sessionStorage.setItem("schachburg.lastChoice", String(Date.now()));
      if (!localStorage["schachburg.game.guest"]) {
        localStorage["schachburg.family.v1"] = JSON.stringify({guest:{sound:false, effects:false}});
        localStorage["schachburg.game.guest"] = JSON.stringify({
          guestElo: 820, moves: ["e4", "e5", "Qh5", "Nf6"],
          prefs: { tutor:true, human:"w", level:"easy" },
        });
      }
    });
    const click = s => mobile ? page.tap(s) : page.click(s);
    const move = async lan => {
      await click("[data-s=" + lan.slice(0, 2) + "]");
      await click("[data-s=" + lan.slice(2) + "]");
    };
    const saved = () => page.evaluate(() => JSON.parse(localStorage["schachburg.game.guest"]));
    await page.goto(process.env.GAME_URL || "http://127.0.0.1:4173/");
    await page.waitForSelector("#lesson.guided");
    const before = await saved();
    assert.match(await page.innerText("#advice"), /Dame auf H5/);
    assert.ok(await page.isVisible("[data-s=f6].focusGoal"));
    assert.ok(await page.isVisible("[data-s=h5].coachSquare"));
    assert.equal(await page.locator("#board .arrows").count(), 0);
    await click("#lesson .readMore");
    assert.match(await page.innerText("#options"), /Springer auf F6 greift H5 an/);
    await click("#practicePlan");
    await page.waitForSelector("#pick");
    assert.equal(await page.inputValue("#pick"), "escape");
    await move("e4f3");
    assert.match(await page.innerText("#bottom"), /Geschafft/);
    await click("#leave");
    const after = await saved();
    for (const field of ["moves", "id", "guestElo", "training", "result", "practiceRecord"])
      assert.deepEqual(after[field], before[field]);
    assert.deepEqual(after.solvedPlans, ["escape"]);
    assert.ok(await page.isVisible("#lesson.guided"));
    await click("#school");
    await click("#planStart");
    assert.match(await page.innerText("#course1"), /1\/3/);
    await page.selectOption("#guidance", "off");
    await click("#course2");
    await page.waitForSelector("#nextPlan");
    assert.ok(await page.evaluate(() => ["#frame","#pick","#leave","#clue","#nextPlan","#planVoice"].every(s => {
      const r = document.querySelector(s).getBoundingClientRect();
      return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth;
    })));
    await move("c3d5");
    assert.ok(await page.isVisible("#board .arrows"));
    assert.match(await page.innerText(".speech p"), /Schwarz dich schlagen/);
    await click("#clue");
    await move("c3b5");
    await click("#nextPlan");
    assert.equal(await page.inputValue("#pick"), "fork");
    await click("#clue");
    assert.ok(await page.isVisible("[data-s=d5].coachSquare"));
    await click("#clue");
    assert.ok(await page.isVisible("#board .arrows"));
    await move("d5e7");
    assert.match(await page.innerText("#bottom"), /Mit Hilfe/);
    assert.deepEqual((await saved()).solvedPlans.sort(), ["escape","take"]);
    await page.selectOption("#pick", "castle");
    assert.equal(await page.locator("#board button").first().getAttribute("data-s"), "h1");
    await move("e8g8");
    await click("#leave");
    await page.reload();
    await page.waitForSelector("#school");
    assert.equal(await page.locator("#lesson.guided").count(), 0);
    assert.deepEqual((await saved()).solvedPlans.sort(), ["castle","escape","take"]);
    assert.deepEqual((await saved()).moves, before.moves);
    await click("#gear");
    assert.equal(await page.inputValue("#guidance"), "off");
    await page.selectOption("#guidance", "on");
    await click("dialog form button");
    await page.waitForSelector("#lesson.guided");
    assert.deepEqual(errors, []);
    console.log(engine.name(), "opening a related example, progress, hints and returning to play OK");
  } finally { await browser.close(); }
}
