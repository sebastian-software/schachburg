import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";

for (const mobile of [false, true]) {
  const browser = await (mobile ? webkit : chromium).launch({
    executablePath: mobile ? process.env.WEBKIT : process.env.CHROME,
  });
  try {
    const p = await browser.newPage({
      viewport: mobile ? { width: 393, height: 659 } : { width: 1152, height: 640 },
      isMobile: mobile, hasTouch: mobile,
    });
    const errors = [];
    p.on("pageerror", e => errors.push(e.message));
    p.setDefaultTimeout(15000);
    await p.addInitScript(() => {
      window.commands = [];
      window.Worker = class extends Worker {
        postMessage(data, ...args) {
          window.commands.push(data);
          super.postMessage(data, ...args);
        }
      };
    });
    const saved = () => p.evaluate(() => JSON.parse(localStorage["schachburg.game.guest"]));
    const wait = n => p.waitForFunction(count =>
      JSON.parse(localStorage["schachburg.game.guest"]).moves.length >= count, n);
    async function move(from, to, count) {
      await p.click("[data-s=" + from + "]");
      await p.click("[data-s=" + to + "]");
      await wait(count);
    }
    await p.goto(process.env.GAME_URL || "http://127.0.0.1:4173/");
    await p.click("#guest");
    await p.click("#new");
    await p.selectOption("#mode", "two");
    assert.ok(await p.isHidden("#playStyle"));
    await p.selectOption("#mode", "hunter");
    assert.ok(await p.isHidden("#playStyle"));
    await p.selectOption("#side", "b");
    await p.click("#start");
    await wait(1);
    await p.click("#gameStatus");
    assert.match(await p.innerText("#positionInfo"), /Mattjäger/);
    assert.equal(await p.locator(".eloPanel").count(), 0);
    await p.click("form button");
    await move("e7", "e5", 3);
    await move("b8", "c6", 5);
    await move("g7", "g6", 7);
    await move("d7", "d6", 9);
    assert.equal((await saved()).moves.at(-1), "Qxf7#");
    assert.match((await saved()).result, /Elo unverändert/);
    await p.click("#again");
    await p.selectOption("#mode", "sf");
    await p.click("#manual");
    await p.fill("#strength input", "1250");
    await p.selectOption("#playStyle", "wild");
    await p.selectOption("#side", "w");
    await p.click("#start");
    await move("e2", "e4", 2);
    await move("g1", "f3", 4);
    assert.ok(["f5", "d5"].includes((await saved()).moves.at(-1)));
    await move("b1", "c3", 6);
    assert.equal((await saved()).prefs.level, "1250");
    assert.equal((await saved()).prefs.playStyle, "wild");
    assert.ok(await p.evaluate(() => commands.includes("setoption name MultiPV value 32")));
    assert.deepEqual(errors, []);
    console.log(mobile ? "WebKit" : "Chromium", (await saved()).moves);
  } finally {
    await browser.close();
  }
}
