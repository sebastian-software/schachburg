import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";

for (const engine of [webkit, chromium]) {
  const browser = await engine.launch({ executablePath: engine === webkit ? process.env.WEBKIT : process.env.CHROME });
  try {
    const p = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width: 393, height: 659 } });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", e => errors.push(e.message));
    const turned = color => p.locator(`#board .piece.${color} > g[transform="rotate(180 50 50)"]`).count();
    await p.goto(process.env.GAME_URL || "http://127.0.0.1:4173/");
    for (const name of ["Emil", "Mia"]) {
      await p.tap("#addPlayer");
      await p.fill("#nickname", name);
      await p.tap("#saveProfile");
      await p.waitForSelector("#welcome", { state: "hidden" });
      if (name === "Emil") {
        await p.tap("#new");
        await p.tap("#switchPlayer");
      }
    }
    await p.selectOption("#mode", "two");
    assert.equal(await p.textContent(".whoPlays b"), "Weiß · Mia");
    assert.deepEqual(await p.locator("#partner option").allTextContents(), ["Gast", "Emil"]);
    await p.selectOption("#partner", { label: "Emil" });
    assert.equal(await p.isChecked("#tabletop"), true);
    await p.tap("#start");
    await p.waitForSelector("#gameSetup", { state: "hidden" });
    assert.equal(await turned("b"), 16);
    assert.equal(await turned("w"), 0);
    assert.equal(await p.textContent("#turn"), "Mia am Zug");
    for (const selector of ["#frame", "[data-s=e4]", "[data-s=e7]"])
      assert.equal(await p.locator(selector).evaluate(el => getComputedStyle(el).touchAction), "none");
    if (engine === chromium) {
      // Make the page scrollable so a missed grab really can move the board.
      const css = await p.addStyleTag({ content: "html { overflow-y:auto!important } body { min-height:200vh!important }" });
      const session = await p.context().newCDPSession(p);
      const touch = (type, ...touchPoints) => session.send("Input.dispatchTouchEvent", { type, touchPoints });
      for (const square of ["e4", "e7"]) {
        const { x, y, width, height } = await p.locator(`[data-s=${square}]`).boundingBox();
        const point = dy => ({ x: x + width / 2, y: y + height / 2 + dy });
        await touch("touchStart", point(0));
        for (const dy of [-10, -30, -60]) await touch("touchMove", point(dy));
        await touch("touchEnd");
        assert.equal(await p.evaluate(() => scrollY), 0);
      }
      await css.evaluate(el => el.remove());
    }
    await p.tap("[data-s=e2]");
    await p.tap("[data-s=e4]");
    await p.waitForSelector("[data-s=e4] .piece.w");
    await p.reload();
    await p.waitForSelector("[data-s=e4] .piece.w");
    assert.equal(await p.textContent("#turn"), "Emil am Zug");
    assert.equal(await turned("b"), 16);
    await p.dragAndDrop("[data-s=e7]", "[data-s=e5]");
    await p.waitForSelector("[data-s=e5] .piece.b");
    await p.tap("#gear");
    await p.tap("#flip");
    assert.equal(await turned("w"), 16);
    assert.equal(await turned("b"), 0);
    await p.tap("#gear");
    await p.uncheck("#tabletop");
    await p.keyboard.press("Escape");
    assert.equal(await turned("w"), 0);
    await p.tap("#new");
    assert.equal(await p.isChecked("#tabletop"), false);
    await p.selectOption("#mode", "sf");
    assert.equal(await p.isVisible("#pairOptions"), false);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
