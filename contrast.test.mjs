// Text in the player picker and the profile dialogs keeps WCAG AA contrast
// (axe color-contrast) in every theme, including the highlighted current
// profile. Only the open dialog is checked; the page behind it is blurred.
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const axe = await readFile(
  createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
  "utf8",
);
const themes = ["wood", "lake", "moss", "stadium", "jungle", "aurora"];
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch({
    executablePath: engine === webkit ? process.env.WEBKIT : process.env.CHROME,
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 1280, height: 800 },
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(process.env.GAME_URL || "http://127.0.0.1:4173/");
    await p.waitForSelector("#guest");
    // Evaluated instead of a script tag, which the page's CSP would block.
    await p.evaluate(axe);
    const audit = async (page) => {
      const found = await p.evaluate(async () => {
        const { violations } = await axe.run("dialog[open]", {
          runOnly: ["color-contrast"],
        });
        return violations.flatMap((v) =>
          v.nodes.map((n) => n.target.join(" ") + ": " + n.any[0]?.message),
        );
      });
      assert.deepEqual(found, [], page);
    };
    await p.click("#addPlayer");
    await p.fill("#nickname", "Emil");
    await p.click("#saveProfile");
    await p.waitForSelector("#welcome", { state: "hidden" });
    for (const theme of themes) {
      await p.click("#gear");
      await p.click("#designs");
      await p.selectOption("#theme", theme);
      await p.click("#doneStyle");
      await p.waitForSelector("dialog:not(#welcome)", { state: "hidden" });
      await p.click("#gear");
      await p.click("#manage");
      await p.waitForSelector('#family .member[aria-pressed="true"] small');
      await audit(theme + " profile list");
      await p.click("#create");
      await p.waitForSelector("#nickname");
      await audit(theme + " new profile");
      await p.click("#cancelEdit");
      await p.click("#edit");
      await p.waitForSelector("#nickname");
      await audit(theme + " edit profile");
      await p.click("#cancelEdit");
      await p.click("#profileRating");
      await p.waitForSelector("#eloValue");
      await audit(theme + " rating");
      await p.keyboard.press("Escape");
      await p.waitForSelector("dialog:not(#welcome)", { state: "hidden" });
      await p.click("#new");
      await p.click("#switchPlayer");
      await p.waitForSelector("#welcome .playerChoice");
      await audit(theme + " player picker");
      await p.click("#cancelWelcome");
      await p.waitForSelector("dialog[open]", { state: "detached" });
    }
    assert.deepEqual(errors, []);
    console.log(engine.name(), "player and profile dialog contrast OK");
  } finally {
    await browser.close();
  }
}
