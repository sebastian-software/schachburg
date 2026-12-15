import { webkit, chromium } from "playwright";
import assert from "node:assert/strict";
for (const engine of [webkit, chromium]) {
  const b = await engine.launch({
    executablePath: engine === webkit ? process.env.WEBKIT : process.env.CHROME,
  });
  try {
    const p = await b.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 393, height: 659 },
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
    });
    await p.addInitScript(() => {
      window.Audio = class extends Audio {
        constructor() {
          super();
          window.player = this;
          this.muted = true;
        }
      };
    });
    const errors = [];
    p.on("pageerror", (error) => errors.push(String(error)));
    p.setDefaultTimeout(9000);
    await p.goto(process.env.GAME_URL || "http://127.0.0.1:4191/");
    await p.click("#guest");
    await p.tap("#gear");
    assert.ok(await p.isChecked("#nativeMusic"));
    assert.equal(await p.evaluate(() => window.player.src), "");
    await p.tap("#startMusic");
    await p.waitForFunction(() => window.player.currentTime > 3);
    console.log(
      engine.name(),
      await p.evaluate(() => [
        window.player.currentSrc,
        window.player.duration,
      ]),
    );
    await p.evaluate(() => window.player.pause());
    await p.waitForFunction(
      () => document.querySelector("#startMusic").dataset.playing === "false",
    );
    await p.tap("#startMusic");
    await p.waitForFunction(() => !window.player.paused);
    await p.tap("#startMusic");
    await p.waitForFunction(() => window.player.paused);
    await p.tap("#startMusic");
    await p.tap("form button");
    await p.tap("#gear");
    await p.tap("#designs");
    await p.tap("#monkeys");
    await p.waitForFunction(
      () =>
        window.player.currentSrc.endsWith("jungle.ogg") &&
        window.player.currentTime > 0.4,
    );
    await p.tap("#sound");
    await p.waitForFunction(() => window.player.paused);
    await p.tap("#sound");
    await p.waitForFunction(() => !window.player.paused);
    await p.evaluate(
      () => (window.player.currentTime = window.player.duration - 0.4),
    );
    await p.waitForFunction(
      () => window.player.currentTime > 0 && window.player.currentTime < 2,
    );
    assert.deepEqual(errors, []);
    console.log("Media loop OK");
  } finally {
    await b.close();
  }
}
