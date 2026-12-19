import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { updateRating } from "./backend/model.js";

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
        : { width: 1152, height: 630 },
    });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (err) => errors.push(err));
    await p.goto(process.env.GAME_URL || "http://127.0.0.1:4173/");
    await p.click("#guest");
    await p.click("#profiles");
    await p.click("#profileRating");
    assert.match(await p.innerText(".eloPanel"), /1000 Elo.*ersten/s);
    const restore = async (data) => {
      await p.evaluate(
        (game) =>
          localStorage.setItem("schachburg.game.guest", JSON.stringify(game)),
        data,
      );
      await p.reload();
    };
    const game = {
      prefs: { level: "medium", human: "b", flip: true },
      moves: ["f3", "e5", "g4"],
      guestElo: 1000,
    };
    // Black can mate on H4. The evaluation is from the player's side,
    // even with White at the bottom, and viewing it does not unrate the game.
    await restore({ ...game, prefs: { ...game.prefs, flip: false } });
    await p.waitForFunction(() => document.querySelector("#balance")?.textContent === "Du führst",
      null, { timeout: 20000 });
    await p.click("#gameStatus");
    assert.match(await p.innerText("#evaluation"), /Schwarz kann mattsetzen/);
    assert.deepEqual(await p.locator(".eloPanel .row b").allTextContents(), ["+16", "0", "-16"]);
    await p.click("form button");
    assert.equal(await p.evaluate(() => JSON.parse(localStorage["schachburg.game.guest"]).training), false);
    for (const training of [true, false]) {
      await restore({ ...game, training });
      assert.equal(await p.locator("#training").isVisible(), training);
      if (training)
        assert.equal(await p.innerText("#training"), "Training · ohne Elo");
      await p.click("[data-s=d8]");
      await p.click("[data-s=h4]");
      await p.waitForSelector("#again");
      await p.reload();
      await p.click("#gameStatus");
      await p.click("#standingHistory");
      assert.equal(
        await p.innerText("#eloValue"),
        training ? "1000 Elo" : "1016 Elo",
      );
      assert.equal(
        await p.locator(".eloGames > div").count(),
        training ? 0 : 1,
      );
      await p.click("form button");
    }
    // "Nicht mehr fragen" skips the notice; a take-back then shows training.
    await restore(game);
    await p.click("#undo");
    await p.waitForSelector("dialog[open] #quietUnrated");
    assert.match(await p.innerText("dialog"), /Mit Zurücknehmen zählt/);
    await p.click("#quietUnrated");
    await p.click("#keepRated");
    assert.ok(await p.locator("#training").isHidden());
    await p.click("#undo");
    await p.waitForSelector("#training:not([hidden])");
    assert.equal(await p.locator("dialog[open]").count(), 0);
    const player = { elo: 1000 };
    for (let i = 0; i < 50; i++)
      updateRating(player, {
        score: [1, 0, 1, 1, 0, 0.5, 0, 1][i % 8],
        opponent: 1000 + i * 3,
        time: Math.floor(Date.now() / 1000) - (49 - i) * 86400,
      });
    await restore({ guestElo: player.elo, guestHistory: player.eloHistory });
    await p.click("#profiles");
    await p.click("#profileRating");
    assert.equal(await p.locator(".eloGames > div").count(), 50);
    assert.equal(await p.locator(".eloPanel circle").count(), 51);
    assert(
      await p
        .locator("#options")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    await p.screenshot({ path: "/tmp/elo-" + engine.name() + ".png" });
    await p.click("#eloBack");
    await p.waitForSelector("#family");
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      "guest rating, training exclusion, reload and 50 results OK",
    );
  } finally {
    await browser.close();
  }
}
