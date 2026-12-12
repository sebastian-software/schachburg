import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
for (const mobile of [false, true]) {
  const browser = await (mobile ? webkit : chromium).launch({
    executablePath: mobile ? process.env.WEBKIT : process.env.CHROME,
  });
  try {
    const p = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1440, height: 900 },
      isMobile: mobile,
      hasTouch: mobile,
    });
    const errors = [];
    p.on("pageerror", (err) => {
      errors.push(err);
      console.log(String(err));
    });
    p.setDefaultTimeout(4500);
    await p.goto(process.env.GAME_URL || "http://127.0.0.1:4191/");
    const click = (s) => p.click(s);
    const move = async (s) => {
      for (const t of s.split(" ")) await click("[data-s=" + t + "]");
    };
    const shot = async (n) =>
      p.screenshot({ path: "/tmp/" + n + (mobile ? "m" : "d") + ".png" });
    await p.waitForSelector("#board button");
    console.log("shader fallback", await p.getAttribute("#sky", "class"));
    await shot("castle");
    await click("#style");
    await click("#matchDay");
    assert.equal(await p.locator(".kit").count(), 32);
    await shot("stadium");
    await click("#style");
    assert.deepEqual(
      (await p.locator("#sample div").allTextContents()).map((s) => s.trim()),
      ["Bauer", "Turm", "Springer", "Läufer", "Dame", "König"],
    );
    await shot("squad");
    await click("#doneStyle");
    await click("[data-s=f1]");
    assert.match(await p.innerText("#advice"), /Läufer/);
    await p.reload();
    await p.waitForSelector(".kit");
    await click("#new");
    await p.selectOption("#mode", "two");
    await click("#start");
    await move("e2 e4 d7 d5 e4 d5");
    await p.waitForTimeout(235);
    await shot("kick");
    await click("#style");
    await click("#friends");
    await click("#new");
    await click("#start");
    await click("#explore");
    assert.equal(await p.locator(".focusGoal").count(), 4);
    await shot("pals");
    await move("f2 f3");
    assert.equal(await p.locator("#moves span").count(), 0);
    await click("#retryMove");
    assert.equal(await p.locator("[data-s=f2] svg").count(), 1);
    for (const s of ["f2 f3", "e7 e5"]) {
      await move(s);
      await click("#confirmMove");
    }
    await move("g2 g4");
    assert.match(await p.innerText("#advice"), /Schachmatt/);
    await shot("warning");
    await click("#confirmMove");
    await click("#style");
    await p.uncheck("#effects");
    await click("#doneStyle");
    await p.reload();
    await p.waitForSelector("#board button");
    assert.equal(await p.getAttribute("body", "data-fx"), "off");
    assert.equal(await p.getAttribute("#explore", "aria-pressed"), "true");
    assert.deepEqual(errors, []);
    console.log(mobile ? "WebKit OK" : "Chromium OK");
  } finally {
    await browser.close();
  }
}
