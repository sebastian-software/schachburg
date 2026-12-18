import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";

for (const engine of [webkit, chromium]) {
  const mobile = engine === webkit;
  const browser = await engine.launch({ executablePath: mobile ? process.env.WEBKIT : process.env.CHROME });
  try {
    const p = await browser.newPage({ isMobile: mobile, hasTouch: mobile,
      viewport: mobile ? {width:393, height:659} : {width:1280, height:720} });
    p.setDefaultTimeout(4000);
    const errors = [];
    p.on("pageerror", e => { errors.push(e.message); console.error(e.message); });
    const click = s => mobile ? p.tap(s) : p.click(s);
    const url = process.env.GAME_URL || "http://127.0.0.1:4173/";
    // Escape may close the picker without a cancelable event; the game must still resume.
    const fresh = await browser.newPage();
    await fresh.goto(url);
    await fresh.waitForSelector("#guest");
    await fresh.keyboard.press("Escape");
    await fresh.waitForTimeout(200);
    if (!(await fresh.isVisible("#welcome")))
      assert.ok(await fresh.evaluate(() => sessionStorage.getItem("schachburg.lastChoice")));
    await fresh.close();
    // A key pressed right after choosing must not reopen the picker, even
    // before Chromium has fired the picker's close event.
    const quick = await browser.newPage();
    await quick.goto(url);
    await quick.click("#guest");
    await quick.keyboard.press("Tab");
    assert.equal(await quick.isVisible("#welcome"), false);
    await quick.close();
    await p.goto(url);
    await p.waitForSelector("#guest");
    await p.screenshot({path:"/tmp/start-"+engine.name()+".png"});
    await click("#addPlayer");
    await click("#cancelEdit");
    await click("#addPlayer");
    await p.fill("#nickname", "Emil");
    await click('[data-avatar="4"]');
    await click("#saveProfile");
    await p.waitForSelector("#welcome", {state:"hidden"});
    assert.equal(await p.textContent("#profiles b"), "Emil");
    await click("#new");
    assert.equal(await p.textContent(".whoPlays b"), "Emil");
    await click("#switchPlayer");
    await click("#addPlayer");
    await p.fill("#nickname", "Mia");
    await click("#saveProfile");
    assert.equal(await p.textContent(".whoPlays b"), "Mia");
    await p.selectOption("#mode", "two");
    await click("#timed");
    await click("#start");
    await click("[data-s=e2]");
    await click("[data-s=e4]");
    await p.waitForSelector("#clockBlack.running");
    await p.reload();
    await p.waitForSelector("#clockBlack.running");
    const away = minutes => p.evaluate(n => {
      const now = Date.now();
      Date.now = () => now + n * 60000;
      window.dispatchEvent(new Event("pageshow"));
    }, minutes);
    await away(29);
    assert.equal(await p.isVisible("#welcome"), false);
    await away(1);
    await p.waitForSelector("#welcome");
    assert.equal(await p.isVisible("#clockBlack.running"), false);
    await p.screenshot({path:"/tmp/family-"+engine.name()+".png"});
    await click('.playerChoice:has-text("Mia")');
    await p.waitForSelector("#clockBlack.running");
    assert.match(await p.textContent("#moves"), /e4/);
    await click("#new");
    await click("#switchPlayer");
    await click("#cancelWelcome");
    await p.waitForSelector("#clockBlack.running");
    await click("#new");
    await click("#switchPlayer");
    await click('.playerChoice:has-text("Emil")');
    await p.waitForSelector("#mode");
    assert.equal(await p.textContent(".whoPlays b"), "Emil");
    assert.equal(await p.textContent("#profiles b"), "Emil");
    await p.selectOption("#mode", "easy");
    await p.selectOption("#side", "b");
    await click("#learn");
    await click("#start");
    // The engine waits while the next game is being set up.
    await click("#new");
    const before = await p.locator("#moves span").count();
    await p.waitForTimeout(900);
    assert.equal(await p.locator("#moves span").count(), before);
    await click("form button");
    await p.waitForSelector("#moves span", {state:"attached"});
    assert.equal(await p.locator("#moves span").count(), 1);
    // After a long pause the first board tap opens the picker and is replayed afterwards.
    await p.evaluate(() => { const now = Date.now(); Date.now = () => now + 31 * 60000; });
    await click("[data-s=e7]");
    await p.waitForSelector("#welcome");
    await click('.playerChoice:has-text("Emil")');
    await p.waitForSelector("#board .selected[data-s=e7]");
    await click("[data-s=e5]");
    await p.waitForFunction(() => document.querySelectorAll("#moves span").length >= 2);
    assert.deepEqual(errors, []);
    console.log(engine.name(), "player selection, idle, clock, profile switch OK");
  } finally { await browser.close(); }
}
