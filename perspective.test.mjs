import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";

for (const engine of [chromium, webkit]) {
  const browser = await engine.launch({
    executablePath: engine === chromium ? process.env.CHROME : process.env.WEBKIT,
    args: engine === chromium ? ["--enable-unsafe-swiftshader"] : [],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 810 } });
    p.setDefaultTimeout(15000);
    const errors = [];
    p.on("pageerror", e => { errors.push(e.message); console.error(e.message); });
    const url = process.env.GAME_URL || "http://127.0.0.1:4173/";
    await p.goto(url);
    await p.click("#guest");
    await p.click("#new");
    await p.selectOption("#mode","two");
    await p.click("#start");
    assert.equal(await p.isVisible("#tableView"), false);
    await p.click("#depthView");
    await p.waitForSelector("#tableView,dialog[open]");
    if (!await p.isVisible("#tableView")) {
      assert.match(await p.textContent("#title"), /3D nicht verfügbar/);
      assert.equal(await p.evaluate(() => !!document.createElement("canvas").getContext("webgl2")), false);
      console.log(engine.name(), "WebGL 2 unavailable, fallback OK");
      continue;
    }
    await p.screenshot({path:"/tmp/three-"+engine.name()+".png"});
    const tile = s => p.locator('[data-s="'+s+'"]');
    const play = async (from,to) => {
      await tile(from).click();
      await tile(to).click();
      await tile(to).locator(".piece").waitFor({state:"attached"});
      assert.equal(await tile(from).locator(".piece").count(),0);
    };
    // Keep the board colour fixed. The 3D pieces must change even when
    // all square IDs and the entire chess position are unchanged.
    const picture = () => p.locator("#tableView").screenshot();
    const classic = await picture();
    async function changeSet(set) {
      await p.click("#gear");
      await p.click("#designs");
      await p.selectOption("#pieces",set);
      await p.click("#doneStyle");
      assert.equal(await p.isVisible("#tableView"),true);
    }
    await changeSet("team");
    assert.ok(!classic.equals(await picture()),"football models replace the classic pieces");
    await play("e2","e4");
    await tile("d7").dragTo(tile("d5"));
    await tile("d5").locator(".piece.b").waitFor({state:"attached"});
    await changeSet("magic");
    await play("e4","d5");
    await p.click("#gear");
    await p.click("#flip");
    await changeSet("monkeys");
    await play("d8","d5");
    await p.click("#flatView");
    assert.equal(await p.isVisible("#tableView"), false);
    await tile("d5").locator(".piece.b").waitFor();
    await p.click("#depthView");
    await p.reload();
    await p.waitForSelector("#tableView");
    await p.click("#school");
    await p.click("#quickPractice");
    await p.waitForSelector("#leave");
    assert.equal(await p.isVisible("#tableView"), false);
    await p.click("#leave");
    await p.waitForSelector("#tableView");
    await p.setViewportSize({width:393,height:659});
    await p.waitForSelector("#tableView",{state:"detached"});
    assert.equal(await p.isVisible("#viewSwitch"),false);
    await p.setViewportSize({width:1152,height:630});
    await p.waitForSelector("#tableView");
    await play("a2","a4");
    assert.deepEqual(errors, []);
    console.log(engine.name(), "3D OK");
  } finally { await browser.close(); }
}
