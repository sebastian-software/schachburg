import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { planSpeech } from "./speech-plan.js";

const index = JSON.parse(readFileSync("voice-index.json"));
const [[from, to]] = planSpeech("Vorsicht, da droht Matt!", index);

for (const engine of [chromium, webkit]) {
  const mobile = engine === webkit;
  const browser = await engine.launch({executablePath: mobile ? process.env.WEBKIT : process.env.CHROME});
  try {
    const page = await browser.newPage({
      isMobile: mobile, hasTouch: mobile, reducedMotion: "reduce",
      viewport: mobile ? { width: 375, height: 667 } : { width: 1240, height: 800 },
    });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.setDefaultTimeout(15000);
    await page.addInitScript(() => {
      sessionStorage.setItem("schachburg.lastChoice", String(Date.now()));
      if (!localStorage["schachburg.game.guest"]) {
        localStorage["schachburg.family.v1"] = JSON.stringify({guest:{sound:true, effects:false}});
        localStorage["schachburg.game.guest"] = JSON.stringify({
          guestElo: 820, moves: ["f3", "e5"], prefs: { tutor:true, human:"w", level:"easy" },
        });
      }
      const blobs = new Map(), create = URL.createObjectURL;
      URL.createObjectURL = blob => {
        const url = create(blob);
        blobs.set(url, blob.size);
        return url;
      };
      window.clips = [];
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        this.muted = true;
        window.clips.push(blobs.get(this.src) ?? this.src.split("/").pop());
        return play.call(this);
      };
    });
    const click = s => mobile ? page.tap(s) : page.click(s);
    const pushPawn = async () => {
      await click("[data-s=g2]");
      await click("[data-s=g4]");
    };
    const saved = () => page.evaluate(() => JSON.parse(localStorage["schachburg.game.guest"]));
    await page.goto(process.env.GAME_URL || "http://127.0.0.1:4173/");
    await click("#gear");
    await page.selectOption("#speechMode", "pause");
    assert.match(await page.innerText("#speechModeInfo"), /ersten Stopp.*ohne Elo/);
    await click("dialog form button");
    assert.equal((await saved()).training, false);
    await pushPawn();
    await page.waitForSelector("#decision.paused");
    assert.match(await page.innerText("#advice"), /Vorsicht, da droht Matt/);
    assert.ok(await page.isVisible("#board .arrows"));
    await page.waitForFunction(size => window.clips.includes(size), to - from);
    await page.waitForFunction(() => window.clips.includes("hugo-again.ogg"));
    assert.deepEqual((await saved()).moves, ["f3", "e5"]);
    assert.equal((await saved()).training, true);
    assert.equal((await saved()).guestElo, 820);
    for (const id of ["retryMove", "pauseHint", "confirmMove"]) {
      const rect = await page.locator("#" + id).boundingBox();
      assert.ok(rect.height >= 44 && rect.y + rect.height <= page.viewportSize().height, id);
    }
    await click("#lesson .readMore");
    await page.waitForFunction(size => window.clips.filter(c => c === size).length === 2, to - from);
    await click("#retryMove");
    assert.ok(await page.isVisible("[data-s=g2] .piece"));
    assert.equal(await page.isVisible("#decision"), false);
    await pushPawn();
    await click("#pauseHint");
    await page.waitForSelector("#hint[aria-pressed=true]");
    assert.deepEqual((await saved()).moves, ["f3", "e5"]);
    assert.ok(await page.isVisible("#board .arrows"));
    await click("#sound");
    const count = await page.evaluate(() => window.clips.length);
    await pushPawn();
    await click("#confirmMove");
    await page.waitForFunction(() => JSON.parse(localStorage["schachburg.game.guest"]).moves.length === 4);
    assert.equal((await saved()).moves[2], "g4");
    assert.equal((await saved()).guestElo, 820);
    assert.equal(await page.evaluate(() => window.clips.length), count);
    await page.reload();
    await click("#new");
    await click("#extras summary");
    assert.equal(await page.inputValue("#matchCommentary"), "pause");
    await page.selectOption("#matchCommentary", "short");
    await click("#start");
    assert.equal((await saved()).prefs.callouts, "short");
    assert.equal((await saved()).training, false);
    // The same risky move in voice-only mode is played immediately.
    await page.evaluate(() => {
      const state = JSON.parse(localStorage["schachburg.game.guest"]);
      state.moves = ["f3", "e5"];
      state.prefs.human = "w";
      localStorage["schachburg.game.guest"] = JSON.stringify(state);
    });
    await page.reload();
    await click("#sound[aria-pressed=false]");
    await pushPawn();
    await page.waitForFunction(size => window.clips.includes(size), to - from);
    assert.equal(await page.isVisible("#decision"), false);
    assert.equal((await saved()).moves[2], "g4");
    assert.equal((await saved()).training, false);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
