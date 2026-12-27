import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";

for (const mobile of [true, false]) {
  const browser = await (mobile ? webkit : chromium).launch({
    executablePath: mobile ? process.env.WEBKIT : process.env.CHROME,
  });
  try {
    const page = await browser.newPage({
      isMobile: mobile, hasTouch: mobile,
      viewport: mobile ? { width: 393, height: 659 } : { width: 1280, height: 720 },
    });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", e => errors.push(e));
    const click = selector => page.click(selector);
    const move = async lan => {
      await click("[data-s=" + lan.slice(0, 2) + "]");
      await click("[data-s=" + lan.slice(2) + "]");
    };
    await page.goto(process.env.GAME_URL || "http://127.0.0.1:4173/");
    await page.click("#guest");
    await click("#school");
    await click("#topicStart");
    await click("#patterns");
    await page.screenshot({path: "/tmp/guide-patterns-" + mobile + ".png"});
    await page.locator("[data-chapter]").filter({hasText:"kurze Hörner"}).click();
    assert.equal(await page.locator(".patternBoard .piece").count(), 6);
    await page.screenshot({path: "/tmp/guide-bull-" + mobile + ".png"});
    await click("#tryChapter");
    for (const [i, lan] of ["e2e4","d2d4","b1c3","g1f3","f1c4","c1f4"].entries()) {
      if (i) await click("#forward");
      await move(lan);
    }
    assert.equal(await page.locator("#board .patternGoal").count(), 6);
    await page.screenshot({path: "/tmp/guide-goal-" + mobile + ".png"});
    await click("#personal");
    await click("#openings");
    assert.equal(await page.locator("[data-chapter]:visible").count(), 13);
    await page.screenshot({path: "/tmp/guide-openings-" + mobile + ".png"});
    // Back from a chapter, the overview shows its section again and keyboard
    // focus returns to the chapter.
    const italian = page.locator("[data-chapter]").filter({hasText:"Italienische Partie"});
    await italian.focus();
    await page.keyboard.press("Enter");
    assert.match(await page.innerText(".openingStory"), /Greco/);
    await page.focus(".variation summary");
    await page.keyboard.press("Enter");
    assert.match(await page.innerText(".variation"), /Fegatello-Angriff/);
    assert.match(await page.innerText(".variation .notation"), /6\. Sxf7/);
    assert.equal(await page.locator(".variation .diagramFocus:visible").count(), 3);
    assert.equal(await page.innerText("#tryChapter"), "Italienische Partie üben");
    await page.focus("#contents");
    await page.keyboard.press("Enter");
    assert.ok(await italian.evaluate(b => b === document.activeElement));
    assert.equal(await page.locator("[data-chapter]:visible").count(), 13);
    for (const [title, moves] of [
      ["Evans-Gambit", ["e2e4", "g1f3", "f1c4", "b2b4", "c2c3", "d2d4"]],
      ["Egg-Gambit", ["e2e4", "g2g4", "e4d5", "b1c3"]],
      ["Jerome-Gambit", ["e2e4", "g1f3", "f1c4", "c4f7", "f3e5", "d1h5", "h5c5"]],
      ["Alien-Gambit", ["e2e4", "d2d4", "b1c3", "c3e4", "e4g5", "g5f7", "g1f3", "f3e5", "e5g4", "d1g4"]],
      ["Elefantengambit", ["e7e5", "d7d5", "f8d6", "e5e4"]],
      ["Italienische Partie", ["e2e4", "g1f3", "f1c4", "e1g1"]],
      ["Sizilianische Verteidigung", ["c7c5", "d7d6", "c5d4"]],
    ]) {
      await page.locator("[data-chapter]").filter({hasText:title}).click();
      if (title === "Alien-Gambit") {
        assert.match(await page.innerText(".openingStory"), /Witty Alien/);
        assert.match(await page.innerText(".guidePage"), /7\. … e6/);
        await click(".openingMoves summary");
        assert.match(await page.innerText(".openingMoves .notation"), /6\. Sxf7 Kxf7 7\. Sf3 Lg4 8\. Se5\+/);
        await click(".transcript summary");
        assert.match(await page.innerText(".transcript"), /Springer G5/);
      }
      await click("#tryChapter");
      if (title === "Alien-Gambit") {
        await click("#why");
        assert.match(await page.innerText(".openingStory"), /Witty Alien/);
        assert.ok(await page.locator(".transcript p").first().isVisible());
        await click("dialog form button");
      }
      assert.equal(await page.locator("#board button").first().getAttribute("data-s"),
        /^(Sizilianische|Elefantengambit)/.test(title) ? "h1" : "a8");
      for (const [i, lan] of moves.entries()) {
        if (i) await click("#forward");
        await move(lan);
        assert.match(await page.innerText(".speech p"), /Gut gesehen/);
        if (lan === "g5f7") assert.match(await page.innerText(".speech p"), /D8 und H8/);
        if (lan === "f3e5" && title === "Alien-Gambit") {
          assert.match(await page.innerText(".speech p"), /Schach und Gabel/);
          await page.screenshot({path: "/tmp/alien-fork-" + mobile + ".png"});
        }
      }
      await click("#personal");
      assert.ok(await page.locator("[data-chapter]").filter({hasText:title}).locator("span svg").isVisible());
    }
    await click("dialog form button");
    await click("#leave");
    await page.evaluate(() => {
      localStorage["schachburg.game.guest"] = JSON.stringify({
        prefs: { level: "two" }, moves: ["e4", "e5", "Nf3", "Nc6", "Bb5"],
      });
    });
    await page.reload();
    await click("#history");
    assert.equal(await page.innerText(".historyList strong"), "Spanische Partie");
    assert.deepEqual(errors, []);
    console.log(mobile ? "WebKit OK" : "Chromium OK");
  } finally {
    await browser.close();
  }
}
