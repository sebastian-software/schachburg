import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";

for (const engine of [webkit, chromium]) {
  const mobile = engine === webkit;
  const browser = await engine.launch({executablePath: mobile ? process.env.WEBKIT : process.env.CHROME});
  try {
    const p = await browser.newPage({isMobile:mobile, hasTouch:mobile,
      viewport:mobile ? {width:393, height:659} : {width:1160, height:640}});
    await p.addInitScript(() => {
      window.Audio = class extends Audio {
        constructor() { super(); this.muted = true; window.player = this; }
      };
    });
    const tap = id => mobile ? p.tap(id) : p.click(id);
    const playing = () => p.waitForFunction(() => window.player?.currentTime > .1 &&
      !window.player.paused && window.player.duration > 10);
    await p.goto(process.env.GAME_URL || "http://127.0.0.1:4173/");
    await tap("#guest");
    await tap("#gear");
    await p.waitForFunction(() => document.querySelector("#offlineState").textContent === "Offline bereit");
    // Hugo's school voice is an optional pack that loads on request.
    await tap("#offlinePacks [data-pack=school]");
    await p.waitForFunction(() => document.querySelector("#offlinePacks").textContent.includes("Schule · Offline bereit"));
    await tap("form button");
    await p.context().setOffline(true);
    p.setDefaultTimeout(7500);
    await tap("#school");
    await tap("#quickPractice");
    await p.waitForSelector("#leave");
    assert.ok(await p.evaluate(() => ["#frame","#personal","#why","#leave"].every(s => {
      const r = document.querySelector(s).getBoundingClientRect();
      return r.top >= 0 && r.bottom <= innerHeight;
    })));
    await tap("#why");
    await playing();
    await tap("#listenStrategy");
    assert.ok(await p.evaluate(() => window.player.paused));
    await tap("#listenStrategy");
    await playing();
    await tap("form button");
    await p.waitForFunction(() => window.player.paused);
    await tap("#personal");
    await tap("#academy");
    await p.locator("[data-chapter]:visible").first().click();
    await tap("#listenStrategy");
    await playing();
    await tap("#tryChapter");
    await p.waitForFunction(() => window.player.paused);
    await tap("#why");
    await playing();
    console.log(engine.name(), "offline playback, replay, stop and academy", await p.evaluate(() => window.player.duration));
  } finally { await browser.close(); }
}
