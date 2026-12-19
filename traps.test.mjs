import { chromium, webkit } from "playwright";
import { chapters } from "./practice.js";
import assert from "node:assert/strict";
import { traps } from "./traps.js";

for (const engine of [webkit, chromium]) {
  const b = await engine.launch({
    executablePath: engine === webkit ? process.env.WEBKIT : process.env.CHROME,
  });
  try {
    const p = await b.newPage({
      isMobile: true, hasTouch: true, viewport: {width:393, height:852},
    });
    p.setDefaultTimeout(4500);
    const errors = [];
    p.on("pageerror", e => errors.push(e));
    const tap = id => p.tap(id);
    const move = async lan => {
      await tap("[data-s=" + lan.slice(0,2) + "]");
      await tap("[data-s=" + lan.slice(2) + "]");
    };
    const play = async line => {
      for (const [i,lan] of line.entries()) {
        if (i % 2) await tap("#forward");
        else await move(lan);
      }
    };
    const shot = async name => {
      if (engine === webkit) await p.screenshot({path:"/tmp/schach-" + name + ".png"});
    };
    await p.goto(process.env.GAME_URL || "http://127.0.0.1:4173/");
    await p.click("#guest");
    await p.addStyleTag({content:":root.sim {--top:59px;--bottom:34px}"});
    await p.evaluate(() => document.documentElement.classList.add("sim"));
    await tap("#school");
    await tap("#quickPractice");
    await p.waitForSelector("#leave");
    await p.evaluate(() => document.fonts.ready);
    await shot("school");
    const header = async () => {
      const data = await p.evaluate(() => {
        const rect = s => document.querySelector(s).getBoundingClientRect();
        const top = rect("#top"), style = getComputedStyle(document.querySelector("#top"));
        return {
          fixed:style.position, color:style.backgroundColor,
          full:top.left === 0 && top.right === innerWidth && top.top === 0,
          clear:[".schoolName","#leave"].every(s =>
            rect(s).top >= 59 && rect(s).bottom <= top.bottom),
          above:top.bottom <= rect("#frame").top,
          covered:document.elementFromPoint(innerWidth/2, 4)?.id,
          scroll:document.documentElement.scrollHeight - innerHeight,
        };
      });
      assert.deepEqual(data,{fixed:"fixed",color:"rgb(7, 31, 64)",full:true,
        clear:true,above:true,covered:"top",scroll:0});
    };
    await header();
    await tap("#personal");
    await tap("#traps");
    await shot("list");
    assert.equal(await p.locator("[data-chapter]:visible").count(),6);
    for (const c of traps.filter(c=>c.failure)) {
      const attack = traps.find(a=>a.key === c.partner);
      await p.locator("[data-chapter]").filter({hasText:c.title}).tap();
      await tap("#tryChapter");
      await header();
      await shot(c.key);
      await tap("#showTrap");
      assert.match(await p.innerText("#bottom"), /Falle/);
      await tap("#prev");
      assert.equal(await p.locator("#showTrap").count(), 1);
      await move(c.failure.line[0]);
      assert.match(await p.innerText("#bottom"),/Falle/);
      for(let i=1;i<c.failure.line.length;i++) await tap("#forward");
      assert.equal(await p.innerText("#forward"),"Abwehren");
      assert.equal(await p.locator("#board .check").count(),1);
      await tap("#forward");
      await play(c.line);
      assert.ok(await p.isVisible("#personal svg"));
      const first = await p.locator("#board button").first().getAttribute("data-s");
      await tap("#otherSide");
      assert.notEqual(await p.locator("#board button").first().getAttribute("data-s"),first);
      await play(attack.line);
      assert.ok(await p.isVisible("#personal svg"));
      await tap("#personal");
    }
    assert.ok((await p.innerText(".guideHead")).includes("6 / " + chapters.length + " gelöst"));
    await tap("dialog form button");
    await tap("#leave");
    assert.equal(await p.locator("#moves span").count(),0);
    await tap("#school");
    await tap("#journeyStart");
    await p.waitForSelector(".juniorPanel");
    await header();
    await tap("#leave");
    assert.deepEqual(errors,[]);
    console.log(engine.name(),"OK");
  } finally { await b.close(); }
}
