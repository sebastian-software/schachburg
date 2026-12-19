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
    p.setDefaultTimeout(5000);
    p.on("pageerror", console.error);
    p.on("console", (m) => {
      if (m.type() === "error") console.error(m.text());
    });
    await p.goto(process.env.GAME_URL || "http://127.0.0.1:4173/");
    await p.click("#guest");
    await p.waitForTimeout(500);
    await p.screenshot({
      path: mobile ? "/tmp/mobile.png" : "/tmp/desktop.png",
    });
    const click = (s) => p.click(s);
    const move = async (s) => {
      for (const t of s.split(" ")) await click('[data-s="' + t + '"]');
    };
    assert.equal(await p.locator("#board button").count(), 64);
    assert.ok(await p.locator("#training").isHidden());
    await click("#hint");
    await p.waitForSelector("dialog[open] #unrate");
    assert.match(await p.innerText("dialog"), /Mit Tipp zählt die Partie nicht für deine Elo/);
    await click("#keepRated");
    assert.equal(await p.locator(".suggest").count(), 0);
    await click("#hint");
    await click("#unrate");
    await p.waitForSelector(".suggest");
    assert.equal(await p.innerText("#training"), "Training · ohne Elo");
    const coordinates = async () =>
      (await p.locator("#board .file").evaluateAll((files) =>
        files.map((f) => f.dataset.c))).join("");
    assert.equal(await coordinates(), "ABCDEFGH");
    assert.equal(await p.locator("#advice mark").count(), 2);
    assert.equal(await p.locator(".coachSquare").count(), 2);
    assert.match(
      await p.innerText("#advice"),
      /von [A-H][1-8] nach [A-H][1-8]/,
    );
    await p.waitForSelector("#board .arrows");
    await p.screenshot({
      path: mobile ? "/tmp/hintWeb.png" : "/tmp/hintDesk.png",
    });
    await click("#gear");
    await click("#flip");
    assert.equal(await coordinates(), "HGFEDCBA");
    await click("#gear");
    await click("#flip");
    await click("#hint");
    assert.equal(await p.locator(".coachSquare, #board .arrows").count(), 0);
    if (mobile) await move("e2 e4");
    else await p.dragAndDrop("[data-s=e2]", "[data-s=e4]");
    await p.waitForSelector("#moves span:nth-child(3)", { state: "attached" });
    await p.reload();
    await p.waitForSelector("#moves span:nth-child(3)", { state: "attached" });
    await click("#undo");
    await click("#new");
    await p.selectOption("#mode", "sf");
    await p.selectOption("#side", "b");
    await click("#start");
    await p.waitForSelector("#moves span", { state: "attached" });
    assert.match(await p.innerText("#turn"), /Du am Zug/);
    assert.equal(await p.getAttribute("#turn", "data-side"), "b");
    await p.waitForFunction(() => /Gleichauf|Du führst|Im Rückstand/.test(document.querySelector("#balance").textContent));
    await click("#new");
    await p.selectOption("#mode", "two");
    await click("#start");
    await move("f2 f3 e7 e5 g2 g4 d8 h4");
    await p.waitForSelector("dialog[open]");
    assert.match(await p.innerText("dialog"), /Schachmatt/);
    await click("#reviewGame");
    await p.waitForSelector("#pick");
    console.log(await p.innerText("#study"));
    assert.match(await p.locator("#pick option:checked").innerText(), /G2/);
    await click('[data-branch="consequence"]');
    await click("#forward");
    assert.match(await p.innerText(".speech"), /Matt/);
    await p.screenshot({
      path: mobile ? "/tmp/reviewSmall.png" : "/tmp/review.png",
    });
    await click('[data-branch="line"]');
    await click("#clue");
    await p.waitForSelector(".arrows");
    await click("#forward");
    console.log(await p.innerText(".speech"));
    await click("#switch");
    assert.match(await p.innerText("#switch"), /Schwarz/);
    await click("#classes");
    await p.selectOption("#pick", "2");
    await move("d5 b4");
    assert.match(await p.innerText(".speech"), /B4/);
    await move("d5 c7");
    await p.waitForSelector(".arrows");
    await p.screenshot({
      path: mobile ? "/tmp/forkSmall.png" : "/tmp/fork.png",
    });
    await click("#forward");
    await move("c7 a8");
    assert.match(await p.innerText(".speech"), /Den Turm hast du!/);
    await click("#leave");
    assert.match(await p.innerText("#advice"), /Schachmatt/);
    await p.reload();
    await click("#school");
    await click("#reviewStart");
    await p.waitForSelector("#pick");
    await click("#classes");
    assert.match(await p.innerText("#study strong"), /1 \/ 5/);
    console.log(mobile ? "mobile OK" : "desktop OK");
  } finally {
    await browser.close();
  }
}
