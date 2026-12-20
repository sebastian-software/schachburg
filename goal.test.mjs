import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";

for (const engine of [webkit, chromium]) {
  const mobile = engine === webkit;
  const browser = await engine.launch({ executablePath: mobile ? process.env.WEBKIT : process.env.CHROME });
  try {
    const p = await browser.newPage({ isMobile: mobile, hasTouch: mobile,
      viewport: mobile ? {width:393, height:659} : {width:1152, height:630} });
    p.setDefaultTimeout(7000);
    const errors = [];
    p.on("pageerror", e => { errors.push(e.message); console.error(e.message); });
    const move = async (from, to) => {
      await p.click(`[data-s=${from}]`);
      await p.click(`[data-s=${to}]`);
    };
    await p.goto(process.env.GAME_URL || "http://127.0.0.1:4173/");
    await p.click("#addPlayer");
    await p.fill("#nickname", "Mia");
    await p.selectOption("#goalElo", "1700");
    await p.click("#saveProfile");
    await p.click("#new");
    await p.click("#timed");
    assert.equal(await p.isVisible("#goalOptions"), false);
    await p.click("#learn");
    await p.selectOption("#mode", "two");
    assert.equal(await p.isVisible("#goalOptions"), false);
    await p.selectOption("#mode", "medium");
    assert.ok(await p.isVisible("#goalOptions"));
    assert.ok(await p.isChecked("#goalTraining"));
    await p.click("#start");
    assert.match(await p.textContent("#training"), /1700/);
    const key = await p.evaluate(() => Object.keys(localStorage).find(k => /^schachburg\.game\.[a-f0-9]{32}$/.test(k)));
    const saved = () => p.evaluate(k => JSON.parse(localStorage[k]), key);
    assert.ok((await saved()).training);
    await p.evaluate(k => {
      const game = JSON.parse(localStorage[k]);
      game.moves = ["f3", "e5"];
      localStorage[k] = JSON.stringify(game);
    }, key);
    await p.reload();
    await move("g2", "g4");
    await p.waitForSelector("#coach.risk", {timeout:30000});
    await p.screenshot({path:"/tmp/goal-"+engine.name()+".png"});
    assert.match(await p.innerText("#advice"), /Matt.*H4/s);
    assert.deepEqual((await saved()).moves, ["f3", "e5"]);
    assert.ok(await p.isVisible("#board .arrows"));
    await p.click("#compareMove");
    assert.ok(await p.isVisible("[data-s=g2] .piece"));
    assert.match(await p.innerText("#advice"), /Probier/);
    assert.ok(!await p.isVisible("#confirmMove"));
    await p.click("#retryMove");
    await move("e2", "e4");
    await p.waitForFunction(k => JSON.parse(localStorage[k]).moves.length >= 3, key, { timeout: 20000 });
    assert.equal((await saved()).moves[2], "e4");
    // Black can miss a mate and still opt to play the original move.
    await p.evaluate(k => {
      const game = JSON.parse(localStorage[k]);
      game.moves = ["f3", "e5", "g4"];
      game.prefs.human = "b";
      game.prefs.flip = true;
      localStorage[k] = JSON.stringify(game);
    }, key);
    await p.reload();
    await move("b8", "c6");
    await p.waitForSelector("#coach.risk", { timeout: 20000 });
    assert.match(await p.innerText("#advice"), /mattsetzen/);
    await p.click("#compareMove");
    assert.match(await p.innerText("#advice"), /H4/);
    await p.click("#compareMove");
    await p.click("#confirmMove");
    assert.equal((await saved()).moves[3], "Nc6");
    await p.click("#profiles");
    await p.click("#edit");
    assert.equal(await p.inputValue("#goalElo"), "1700");
    await p.selectOption("#goalElo", "0");
    await p.click("#saveProfile");
    await p.click("#new");
    assert.equal(await p.isVisible("#goalOptions"), false);
    await p.click("#start");
    assert.equal((await saved()).training, false);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}
