import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
for (const engine of [webkit, chromium]) {
  const mobile = engine === webkit;
  const b = await engine.launch({
    executablePath: mobile ? process.env.WEBKIT : process.env.CHROME,
  });
  try {
    const p = await b.newPage({
      isMobile: mobile,
      hasTouch: mobile,
      viewport: mobile
        ? { width: 393, height: 659 }
        : { width: 1400, height: 900 },
    });
    p.setDefaultTimeout(30000);
    const errors = [];
    p.on("pageerror", (err) => {
      errors.push(err);
      console.error(String(err));
    });
    await p.addInitScript(() => {
      window.Audio = class extends Audio {
        constructor() {
          super();
          this.muted = true;
          window.lastAudio = this;
        }
      };
    });
    const url = process.env.GAME_URL || "http://127.0.0.1:4173/";
    await p.goto(url);
    await p.click("#guest");
    const click = (s) => (mobile ? p.tap(s) : p.click(s));
    const move = async (lan) => {
      for (const t of lan.match(/../g)) await click("[data-s=" + t + "]");
    };
    const shot = async (n) =>
      p.screenshot({ path: "/tmp/kid-" + n + engine.name() + ".png" });
    await click("#gear");
    await p.waitForFunction(
      () =>
        document.querySelector("#offlineState").textContent ===
        "Offline bereit",
    );
    await click("form button");
    await p.context().setOffline(true);
    await p.reload();
    await shot("home");
    await click("#gear");
    await p.selectOption("#speechMode", "tips");
    await click("form button");
    await click("#hint");
    await click("#unrate");
    await p.waitForFunction(
      () =>
        window.lastAudio?.currentSrc.startsWith("blob:") &&
        window.lastAudio.currentTime > 0.1 &&
        window.lastAudio.duration > 2,
    );
    const previous = await p.evaluate(() => window.lastAudio.currentSrc);
    await move("d2");
    await move("e2");
    assert.equal(await p.evaluate(() => window.lastAudio.currentSrc), previous);
    await click("#hint");
    await click("#gear");
    await p.selectOption("#speechMode", "off");
    assert.ok(await p.evaluate(() => window.lastAudio.paused));
    await click("form button");

    await click("#school");
    await click("#journeyStart");
    await p.waitForFunction(
      () =>
        window.lastAudio.currentSrc.includes("hugo-spot.") &&
        window.lastAudio.currentTime > 0.2,
    );
    await shot("first");
    // Hugo's task is the button's name and is announced through one lasting live region.
    assert.equal(await p.getAttribute("#repeat", "aria-label"), null);
    const told = await p.innerText("#repeat span");
    assert.equal(
      await p.evaluate(() => document.querySelector("#hugoLive").textContent),
      told,
    );
    assert.match(await p.innerText("#continue"), /Überspringen/);
    assert.equal(await p.innerText("#leave"), "Zur Partie");
    if (mobile) {
      for (const [width, height] of [
        [320, 568],
        [852, 393],
        [393, 659],
      ]) {
        await p.setViewportSize({ width, height });
        assert.ok(
          await p.evaluate(
            () =>
              document.documentElement.scrollHeight <= innerHeight + 1 &&
              document.querySelector("#continue").getBoundingClientRect()
                .bottom <= innerHeight,
          ),
        );
      }
    }

    await move("a3");
    await p.waitForSelector(".arrows");
    await move("d2");
    await shot("star");
    await click("#continue");
    const chapter = async (k) => {
      await click("#map");
      await click("[data-skill='" + k + "']");
    };
    await chapter(1);
    await move("d3d4");
    await p.waitForSelector("[data-s=d4] .piece.b");
    await p.waitForSelector("[data-s=d3] .piece.w");
    await move("d3c3");
    await p.waitForSelector(".won");
    await chapter(2);
    await move("a2a4");
    await p.waitForSelector("#map:enabled");
    await move("a4d4");
    await p.waitForSelector(".won");
    await chapter(4);
    await move("d5c7");
    await shot("double");
    await p.waitForSelector("#map:enabled");
    await move("c7a8");
    await p.waitForSelector(".won");
    await shot("fork");
    await click("#map");
    await shot("map");
    await click('[data-bonus="2"]');
    await shot("banana");
    for (const lan of ["b1c3", "c3d5", "d5f6"]) {
      await p.waitForSelector("#map:enabled");
      await move(lan);
    }
    await p.waitForSelector(".won");
    await click("#map");
    await click("[data-bonus='0']");
    await move("a3e3");
    await p.waitForSelector(".won");
    await click("#map");
    await click("[data-bonus='1']");
    await move("c3g7");
    await p.waitForSelector(".won");
    // Repainting the panel keeps keyboard focus on the pressed button.
    await p.focus("#helpKid");
    await p.keyboard.press("Enter");
    await p.waitForSelector("#continue.skip");
    assert.equal(await p.evaluate(() => document.activeElement.id), "helpKid");
    await click("#leave");
    assert.equal(await p.locator("#board .piece").count(), 32);
    await p.reload();
    await click("#school");
    await click("#journeyStart");
    assert.match(await p.innerText(".earned"), /4 \/ 30/);
    await click("#speak");
    assert.equal(await p.getAttribute("#speak", "aria-pressed"), "false");
    assert.deepEqual(errors, []);
    console.log(engine.name(), "offline voice, retry, stars and bonus OK");
  } finally {
    await b.close();
  }
}
