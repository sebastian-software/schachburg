import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { variations } from "./strength.js";
for (const mobile of [false, true]) {
  const browser = await (mobile ? webkit : chromium).launch({
    executablePath: mobile ? process.env.WEBKIT : process.env.CHROME,
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: mobile,
      hasTouch: mobile,
    });
    p.setDefaultTimeout(12000);
    await p.addInitScript(() => {
      window.infos = [];
      window.Worker = class extends Worker {
        constructor(...a) {
          super(...a);
          this.addEventListener("message", (e) => {
            if (e.data.startsWith("info depth")) window.infos.push(e.data);
          });
        }
      };
    });
    await p.goto(process.env.GAME_URL || "http://127.0.0.1:4191/");
    await p.click("#guest");
    await p.click("#new");
    await p.click("#guest");
    for (const [mode, label] of [
      ["relaxed", "≈ 850"],
      ["equal", "≈ 1000"],
      ["challenge", "≈ 1150"],
      ["sf", "≈ 850"],
    ]) {
      await p.selectOption("#mode", mode);
      assert.equal(await p.innerText("#strength output"), label);
      assert.equal(await p.isVisible("#strength input"), mode === "sf");
    }
    await p.fill("#strength input", "400");
    await p.selectOption("#side", "b");
    await p.click("#start");
    await p.waitForSelector("#moves span", { state: "attached" });
    const infos = await p.evaluate(() => window.infos);
    const v = variations();
    infos.forEach((i) => v.add(i));
    console.log(mobile, infos.at(-1), v.moves().length);
    assert.ok(v.moves().length >= 10);
    assert.match(await p.innerText("#top"), /400/);
    await p.evaluate(() => {
      localStorage["schachburg.game.guest"] = JSON.stringify({
        prefs: { level: "850", mode: "relaxed", human: "w", flip: false },
        moves: ["f3", "e5", "g4", "Qh4#"],
      });
    });
    await p.reload();
    await p.click("#school");
    await p.click("#personal");
    assert.match(await p.innerText("#suggested"), /König schützen/);
    await p.click("#suggested");
    assert.match(await p.textContent("#pick option:checked"), /König schützen/);
    await p.click("#forward");
    await p.click("#leave");
    await p.click("#new");
    await p.click("#guest");
    await p.click("#start");
    await p.reload();
    await p.click("#school");
    await p.click("#personal");
    assert.match(await p.innerText("#guideWelcome"), /1 von 1/);
    await p.click("#suggested");
    await p.click("[data-s=g2]");
    await p.click("[data-s=g3]");
    await p.click("#personal");
    assert.match(await p.innerText(".guideHead"), /1 \/ 85/);
    await p.click('[data-chapter="8"]');
    await p.click("#tryChapter");
    await p.click("[data-s=e5]");
    await p.click("[data-s=d6]");
    assert.match(await p.innerText(".speech p"), /en passant/);
    await p.click("#leave");
    await p.evaluate(() => {
      localStorage["schachburg.game.guest"] = JSON.stringify({
        prefs: { level: "850", mode: "relaxed", human: "b", flip: true },
        moves: ["f3", "e5", "g4"],
      });
    });
    await p.reload();
    await p.click("[data-s=d8]");
    await p.click("[data-s=h4]");
    await p.click("#again");
    await p.click("#guest");
    assert.equal(await p.innerText("#strength output"), "≈ 859");
  } finally {
    await browser.close();
  }
}
