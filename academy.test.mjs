import { chromium, webkit } from "playwright";
import { chapters } from "./practice.js";
import assert from "node:assert/strict";
import { academy } from "./academy.js";

for (const engine of [webkit, chromium]) {
  const mobile = engine === webkit;
  const b = await engine.launch({executablePath: mobile ? process.env.WEBKIT : process.env.CHROME});
  try {
    const p = await b.newPage({isMobile:mobile, hasTouch:mobile,
      viewport:mobile ? {width:393, height:750} : {width:1280, height:720}});
    const errors = [];
    p.on("pageerror", e => { console.error(e); errors.push(e); });
    p.setDefaultTimeout(7500);
    const tap = id => mobile ? p.tap(id) : p.click(id);
    await p.goto(process.env.GAME_URL || "http://127.0.0.1:4173/");
    await tap("#guest");
    await tap("#school");
    await tap("#topicStart");
    await tap("#academy");
    for (const [j, key] of ["boden", "twoWings", "counter", "lucena", "rookOnly"].entries()) {
      const c = academy.find(c => c.key === "academy-" + key);
      await p.selectOption("#course", String(j));
      assert.equal(await p.locator("[data-chapter]:visible").count(), 10);
      if (j === 1) await p.screenshot({path:"/tmp/academy-"+engine.name()+".png"});
      await p.locator("[data-chapter]").filter({hasText:c.title}).click();
      assert.equal(await p.locator(".patternBoard span").count(), 64);
      if (j === 3) await p.screenshot({path:"/tmp/lucena-"+engine.name()+".png"});
      await tap("#tryChapter");
      assert.equal(await p.locator("#board button").first().getAttribute("data-s"),
        c.fen.includes(" b ") ? "h1" : "a8");
      for (const [i, lan] of c.line.entries()) {
        if (i % 2) await tap("#forward");
        else {
          await tap("[data-s="+lan.slice(0,2)+"]");
          await tap("[data-s="+lan.slice(2,4)+"]");
          if (lan.length === 5) await tap('[data-m="'+lan+'"]');
        }
        assert.ok(await p.isVisible("#board .arrows"));
        if (j === 1 && i === 0) await p.screenshot({path:"/tmp/plan-"+engine.name()+".png"});
      }
      assert.ok(await p.isVisible("#personal svg"));
      await tap("#personal");
      assert.equal(await p.inputValue("#course"), String(j));
    }
    await p.reload();
    await tap("#school");
    await tap("#topicStart");
    assert.ok((await p.innerText(".guideHead")).includes("5 / " + chapters.length + " gelöst"));
    assert.deepEqual(errors, []);
    console.log(engine.name(), "five courses, side, promotion, progress OK");
  } finally { await b.close(); }
}
