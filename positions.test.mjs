import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";

for (const engine of [webkit, chromium]) {
  const mobile = engine === webkit;
  const browser = await engine.launch({executablePath: mobile ? process.env.WEBKIT : process.env.CHROME});
  try {
    const p = await browser.newPage({isMobile:mobile, hasTouch:mobile,
      viewport: mobile ? {width:393, height:659} : {width:1152, height:630}});
    p.setDefaultTimeout(7500);
    const errors = [];
    p.on("pageerror", e => { errors.push(e.message); console.error(e.message); });
    const tap = s => mobile ? p.tap(s) : p.click(s);
    async function move(from, to) {
      await tap("[data-s=" + from + "]");
      await tap("[data-s=" + to + "]");
      if (await p.locator("[data-m]").first().isVisible()) await tap("[data-m$=" + ((await p.innerText(".speech p")).includes("(Turm)") ? "r" : "q") + "]");
    }
    await p.goto(process.env.GAME_URL || "http://127.0.0.1:4173/");
    await tap("#guest");
    await p.waitForFunction(() => sessionStorage.getItem("schachburg.lastChoice"));
    // A previous incident and a second missed defence in an ongoing game.
    await p.evaluate(() => {
      localStorage["schachburg.game.guest"] = JSON.stringify({
        prefs: {level:"medium", human:"w"}, moves:["f3","e5"],
        practiceRecord:{games:[["defend"]]}, training:true,
      });
    });
    await p.reload();
    await move("g2","g4");
    await p.waitForSelector("#school.recommended");
    await p.waitForSelector("#afterPractice");
    await tap("form button");
    await tap("#school");
    assert.match(await p.innerText("#practiceTip"), /König schützen.*In 2/s);
    await p.screenshot({path:"/tmp/learn-"+engine.name()+".png"});
    await tap("#practiceTip");
    await p.waitForSelector("#pick");
    assert.match(await p.innerText("#pick option:checked"), /König schützen/);
    await move("g2","g3");
    await tap("#leave");
    assert.equal(await p.isVisible("#school.recommended"), false);
    await p.reload();
    await tap("#school");
    assert.equal(await p.isVisible("#practiceTip"), false);
    await tap("#scenarioStart");
    await p.waitForSelector("#nextPosition");
    await p.screenshot({path:"/tmp/position-"+engine.name()+".png"});
    const hinted = async () => {
      await tap("#clue");
      await tap("#clue");
      await p.waitForSelector("#board .arrows", {timeout:30000});
      const [from,to] = await p.locator(".speech mark").allTextContents();
      await move(from.toLowerCase(),to.toLowerCase());
      await p.waitForSelector('#bottom span:last-child:not(:text("Einen Moment"))', {timeout:30000});
    };
    for (const kind of ["material","survive","draw","win"]) {
      await p.selectOption("#pick", kind);
      if (kind === "win") {
        // Find the rook underpromotion. The only legal answer leaves a mate in one.
        for (let i=0; i<12 && !await p.isVisible("[data-s=a7] .piece.b, [data-s=a2] .piece.w"); i++)
          await tap("#nextPosition");
        const white = await p.isVisible("[data-s=c7] .piece.w");
        await hinted();
        await p.waitForSelector("#backPosition:enabled");
        await tap("#backPosition");
        assert.ok(await p.isDisabled("#backPosition"));
        await hinted();
        await move(white ? "c8" : "c1", white ? "a8" : "a1");
        assert.equal(await p.innerText("#clue"), "Gelöst!");
        continue;
      }
      for (let i=0; i<5 && await p.innerText("#clue") !== "Gelöst!"; i++) await hinted();
      assert.equal(await p.innerText("#clue"), "Gelöst!");
      await tap("#restartPosition");
      assert.ok(await p.isDisabled("#backPosition"));
    }
    await tap("#leave");
    assert.ok(await p.isVisible("[data-s=h4] .piece.b"));
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}
