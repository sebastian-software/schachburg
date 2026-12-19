import { readFileSync } from "node:fs";
import { planSpeech } from "./speech-plan.js";
const index = JSON.parse(readFileSync("voice-index.json"));
const bank = readFileSync("public/hugo-coach.bin");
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
    p.on("pageerror", (e) => errors.push(String(e)));
    p.setDefaultTimeout(12000);
    await p.addInitScript(() => {
      window.commentary = [];
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        this.muted = true;
        if (this.src.startsWith("blob:")) window.commentary.push(this);
        return play.call(this);
      };
      // Keep each clip's Blob: the CSP blocks fetching blob URLs, and the
      // narrator revokes them as soon as a clip ends.
      window.blobs = new Map();
      const create = URL.createObjectURL;
      URL.createObjectURL = (blob) => {
        const url = create(blob);
        window.blobs.set(url, blob);
        return url;
      };
      const later = window.setTimeout.bind(window);
      window.setTimeout = (fn, ms, ...a) =>
        later(fn, ms === 45000 ? 1000 : ms, ...a);
    });
    await p.goto(process.env.GAME_URL || "http://127.0.0.1:4173/");
    await p.click("#guest");
    const click = (id) => (mobile ? p.tap(id) : p.click(id));
    const count = () => p.evaluate(() => window.commentary.length);
    const turn = async (...moves) => {
      for (const move of moves)
        for (const sq of move.match(/../g)) await click("[data-s=" + sq + "]");
    };
    await click("#new");
    await p.selectOption("#mode", "two");
    await click("#extras summary");
    await p.selectOption("#matchCommentary", "tips");
    await click("#start");
    await turn("e2e4", "e7e5");
    assert.match(await p.innerText("#advice"), /Springer oder Läufer/);
    await turn("g1f3", "b8c6");
    assert.doesNotMatch(await p.innerText("#advice"), /Springer oder Läufer/);
    assert.equal(await count(), 0);
    await click("#new");
    await click("#timed");
    await click("#extras summary");
    await p.selectOption("#matchCommentary", "highlights");
    await click("#start");
    await p.waitForSelector("#clockWhite.running");
    await p.waitForTimeout(1400);
    assert.equal(await count(), 0);
    await turn("f2f3", "e7e5", "g2g4");
    assert.equal(await count(), 0);
    await turn("d8h4");
    await p.waitForFunction(() => window.commentary[0]?.currentTime > 0.1);
    await click("#again");
    await click("#learn");
    await click("#extras summary");
    await p.selectOption("#matchCommentary", "both");
    await click("#start");
    await p.waitForFunction(() => window.commentary.length === 2);
    await p.waitForTimeout(1300);
    assert.equal(await count(), 2);
    await click("#gear");
    await p.selectOption("#speechMode", "off");
    await click("form button");
    await turn("f2f3", "e7e5", "g2g4", "d8h4");
    await p.waitForSelector("#again");
    assert.equal(await count(), 2);
    // Replay the same mating move on either side of the board. Verify the
    // audio bytes, not just the end-of-game message or playback count.
    for (const human of ["w", "b"]) {
      await p.evaluate(human => localStorage.setItem("schachburg.game.guest", JSON.stringify({
        prefs: { human, level: "medium", flip: human === "w", commentate: true },
        moves: ["f3", "e5", "g4"],
      })), human);
      await p.reload();
      if (human === "b") await turn("d8h4");
      await p.waitForSelector("#again");
      const text = await p.innerText("#options p:first-child");
      assert.match(text, human === "w" ? /Kopf hoch/ : /Du hast gewonnen/);
      await p.waitForFunction(() => window.commentary.length === 1);
      const played = await p.evaluate(async () => {
        const blob = window.blobs.get(window.commentary[0].src);
        return Array.from(new Uint8Array(await blob.arrayBuffer()));
      });
      const [[a, b]] = planSpeech(text, index);
      assert.ok(bank.subarray(a, b).equals(Buffer.from(played)));
    }
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      "clock commentary without hints, idle prompt, mute OK",
    );
  } finally {
    await browser.close();
  }
}
