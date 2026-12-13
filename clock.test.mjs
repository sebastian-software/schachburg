import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
for (const engine of [webkit, chromium]) {
  const mobile = engine === webkit;
  const browser = await engine.launch({
    executablePath: mobile ? process.env.WEBKIT : process.env.CHROME,
  });
  try {
    const p = await browser.newPage({
      isMobile: mobile,
      hasTouch: mobile,
      viewport: mobile
        ? { width: 393, height: 659 }
        : { width: 1400, height: 950 },
    });
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(String(e));
    });
    p.setDefaultTimeout(5000);
    await p.addInitScript(() => {
      const now = performance.now.bind(performance);
      window.offset = 0;
      performance.now = () => now() + window.offset;
    });
    await p.goto(process.env.GAME_URL || "http://127.0.0.1:4211/");
    await p.click("#guest");
    const click = (id) => (mobile ? p.tap(id) : p.click(id));
    const step = (ms) => p.evaluate((n) => (window.offset += n), ms);
    const move = async (from, to) => {
      await click("[data-s=" + from + "]");
      await click("[data-s=" + to + "]");
    };
    await click("#new");
    await p.click("#guest");
    await p.selectOption("#mode", "two");
    await click("#timed");
    await p.selectOption("#timeControl", "3+2");
    await p.screenshot({ path: "/tmp/clockSetup" + engine.name() + ".png" });
    await click("#start");
    await p.waitForSelector("#clockWhite.running");
    assert.equal(await p.isVisible("#lesson"), false);
    assert.equal(await p.isVisible("#assist"), false);
    assert.equal(await p.locator("#tutor").count(), 0);
    await p.screenshot({ path: "/tmp/clockGame" + engine.name() + ".png" });
    await step(12000);
    await move("e2", "e4");
    await p.waitForSelector("#clockBlack.running");
    const white = await p.innerText("#clockWhite strong");
    assert.match(white, /^02:4[78-9]|02:50/);
    await click("#gear");
    const black = await p.innerText("#clockBlack strong");
    await step(60000);
    await click("form button");
    await p.waitForSelector("#clockBlack.running");
    assert.equal(await p.innerText("#clockBlack strong"), black);
    await click("#school");
    await step(60000);
    await click("#leave");
    await p.waitForSelector("#clockBlack.running");
    assert.equal(await p.innerText("#clockWhite strong"), white);
    if (mobile) {
      for (const [width, height] of [
        [320, 568],
        [667, 320],
        [393, 852],
        [393, 659],
      ]) {
        await p.setViewportSize({ width, height });
        await p.screenshot({ path: "/tmp/clock" + height + ".png" });
        assert.equal(
          await p.evaluate(
            () =>
              document.documentElement.scrollHeight <= innerHeight + 1 &&
              document.querySelector("#clock").getBoundingClientRect().bottom <=
                document.querySelector("#coach").getBoundingClientRect()
                  .bottom +
                  1,
          ),
          true,
        );
      }
    }
    await move("e7", "e5");
    await p.reload();
    await p.waitForSelector("#clockWhite.running");
    await click("#undo");
    await p.waitForSelector("#clockBlack.running");
    await step(200000);
    await p.waitForSelector("#again");
    assert.match(
      await p.innerText("#options"),
      /Zeit abgelaufen! Weiß gewinnt/,
    );
    await p.reload();
    await p.waitForSelector("#clockBlack.low");
    assert.equal(await p.innerText("#clockBlack strong"), "00:00");
    assert.equal(await p.locator(".clockFace.running").count(), 0);
    await click("#new");
    await p.click("#guest");
    await click("#learn");
    await click("#start");
    await p.waitForSelector("#lesson");
    assert.equal(await p.isVisible("#clock"), false);
    await click("#new");
    await p.click("#guest");
    await click("#timed");
    await p.selectOption("#timeControl", "1+0");
    await click("#start");
    await step(61000);
    await p.waitForSelector("#again");
    assert.equal(await p.locator("#reviewGame").count(), 0);
    await click("form button");
    await click("#school");
    await p.waitForSelector("#pick");
    await click("#leave");
    await click("#new");
    await p.click("#guest");
    await p.selectOption("#mode", "easy");
    await click("#start");
    await move("e2", "e4");
    await p.waitForSelector("#clockBlack.running");
    await click("#gear");
    await p.waitForTimeout(1000);
    assert.equal(await p.locator("#moves span").count(), 1);
    await click("form button");
    await p.waitForSelector("#clockWhite.running");
    assert.equal(await p.locator("#moves span").count(), 2);
    assert.deepEqual(errors, []);
    console.log(engine.name(), "clock OK");
  } finally {
    await browser.close();
  }
}
