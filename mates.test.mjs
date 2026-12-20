import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import tasks from "./mates.json" with { type: "json" };
import { names } from "./analysis.js";

for (const engine of [webkit, chromium]) {
  const mobile = engine === webkit;
  const browser = await engine.launch({executablePath: mobile ? process.env.WEBKIT : process.env.CHROME});
  try {
    const p = await browser.newPage({isMobile:mobile, hasTouch:mobile,
      viewport: mobile ? {width:393, height:659} : {width:1152, height:630}});
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", e => { errors.push(e.message); console.error(e.message); });
    const tap = s => mobile ? p.tap(s) : p.click(s);
    async function move(lan) {
      await tap("[data-s=" + lan.slice(0,2) + "]");
      await tap("[data-s=" + lan.slice(2,4) + "]");
      if (lan[4]) await tap("[data-m=" + lan + "]");
    }
    const position = () => p.locator("#board button").evaluateAll(buttons =>
      Object.fromEntries(buttons.map(b => [b.dataset.s, b.getAttribute("aria-label").split(", ")[1]])));
    await p.goto(process.env.GAME_URL || "http://127.0.0.1:4173/");
    await tap("#guest");
    await tap("#new");
    await p.selectOption("#mode", "two");
    await tap("#start");
    await move("e2e4");
    const actual = await position();
    await tap("#school");
    await tap("#mateStart");
    await p.waitForSelector("#nextMate");
    await p.screenshot({path:"/tmp/mate-"+engine.name()+".png"});
    for (const n of [3,2,1]) {
      await p.selectOption("#pick", String(n));
      const initial = await position();
      const task = tasks.find(t => t.n === n && new Chess(t.fen).board().flat().filter(Boolean)
        .every(m => initial[m.square] === (m.color === "w" ? "weiße" : "schwarze") + (m.type === "q" ? " " : "r ") + names[m.type])
        && Object.values(initial).filter(s => s !== "leer").length === new Chess(t.fen).board().flat().filter(Boolean).length);
      assert.ok(task);
      await move(Object.keys(task.bad)[0]);
      await p.waitForSelector('#clue:text-is("Zug ändern")');
      await tap("#clue");
      assert.deepEqual(await position(), initial);
      let node = task;
      for (let i=0; i<n; i++) {
        await tap("#clue");
        await tap("#clue");
        await p.waitForSelector("#board .arrows");
        const lan = Object.keys(node.good)[0];
        await move(lan);
        await p.waitForSelector(i === n-1 ? '#clue:text-is("Gelöst!")' : "#clue:enabled");
        if (i < n-1) {
          const squares = await p.locator("#board button.last").evaluateAll(bs => bs.map(b => b.dataset.s));
          const reply = Object.keys(node.good[lan]).find(r => squares.includes(r.slice(0,2)) && squares.includes(r.slice(2,4)));
          node = node.good[lan][reply];
          assert.ok(node);
        }
      }
      assert.match(await p.innerText(".speech p"), /Schachmatt/);
      await tap("#restartMate");
      assert.deepEqual(await position(), initial);
      await tap("#nextMate");
      assert.notDeepEqual(await position(), initial);
    }
    await tap("#leave");
    assert.deepEqual(await position(), actual);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}
