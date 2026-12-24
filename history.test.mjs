import { chromium, webkit } from "playwright";
import { Chess } from "chess.js";
import assert from "node:assert/strict";

const game = new Chess();
for (let i = 0; i < 80; i++) {
  const moves = game.moves();
  game.move(moves[(17 * i + 3) % moves.length]);
}
assert(!game.isGameOver());
for (const engine of [webkit, chromium]) {
  const browser = await engine.launch({
    executablePath: engine === webkit ? process.env.WEBKIT : process.env.CHROME,
  });
  try {
    const p = await browser.newPage();
    p.setDefaultTimeout(5000);
    await p.addInitScript((moves) => {
      localStorage.setItem(
        "schachburg.game.guest",
        JSON.stringify({
          moves,
          prefs: { tutor: true, level: "two" },
        }),
      );
    }, game.history());
    for (const [width, height] of [
      [1920, 1080],
      [1440, 900],
      [1280, 800],
      [1280, 460],
      [1366, 768],
      [1280, 720],
      [900, 710],
      [1280, 680],
      [1152, 630],
      [1280, 480],
      [1024, 600],
      [1280, 540],
    ]) {
      await p.setViewportSize({ width, height });
      await p.goto(process.env.GAME_URL || "http://127.0.0.1:4173/");
      await p.waitForSelector("#board button");
      if (await p.isVisible("#guest")) await p.click("#guest");
      await p.evaluate(() => document.fonts.ready);
      assert.equal(await p.locator("#moves span").count(), 80);
      const button = await p.locator("#new").boundingBox();
      console.log(engine.name(), width, height, button.y + button.height);
      assert(button.y + button.height + 4 <= height);
      assert.ok(await p.isHidden("#bottom"));
      const status = await p.locator("#gameStatus").boundingBox();
      assert(status.y >= 0 && status.y + status.height <= height && status.height >= 44);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollHeight <= innerHeight,
        ),
      );
      if (width >= 1120) {
        const rect = (selector) => p.locator(selector).boundingBox();
        const frame = await rect("#frame");
        const menu = await rect("header");
        const top = await rect("#top");
        assert(frame.height >= height * 0.85);
        assert(frame.y >= 0 && frame.y + frame.height <= height);
        assert(menu.x + menu.width < frame.x);
        assert(frame.x + frame.width < button.x);
        assert(
          top.y + top.height <= menu.y && menu.y + menu.height <= height,
        );
      }
      assert.ok(await p.isHidden("#moves"));
      if (width === 1366) await p.screenshot({path:"/tmp/compact-"+engine.name()+".png"});
      await p.click("#history");
      if (width === 1366) await p.screenshot({path:"/tmp/compact-list-"+engine.name()+".png"});
      const list = p.locator("#moveScroll");
      assert.ok(await list.isVisible());
      assert.equal(await p.locator(".historyList span").count(), 80);
      assert.equal(await p.textContent("#notation b:last-of-type"), "40.");
      assert(await list.evaluate(el =>
        el.scrollTop > 0 && el.scrollHeight - el.scrollTop - el.clientHeight < 2));
      await list.evaluate(el => (el.scrollTop = 0));
      await p.keyboard.press("Escape");
      assert.ok(await p.isHidden("#moves"));
      assert.deepEqual(await p.locator("#new").boundingBox(), button);
      await p.click("#new");
      await p.waitForSelector("#start");
    }
  } finally {
    await browser.close();
  }
}
