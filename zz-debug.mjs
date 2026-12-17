// Temporary CI diagnostic for test.mjs line 35. Remove before merging.
import { chromium } from "playwright";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
p.on("console", (m) => console.log("console", m.type(), m.text().slice(0, 200)));
p.on("pageerror", (e) => console.log("pageerror", String(e)));
await p.goto(process.env.GAME_URL || "http://127.0.0.1:4173/");
await p.click("#guest");
await p.waitForTimeout(500);
const dump = async (label) =>
  console.log(label, JSON.stringify(await p.evaluate(() => {
    const board = document.querySelector("#board");
    return {
      buttons: board.querySelectorAll("button").length,
      files: [...board.querySelectorAll(".file")].map((e) => e.textContent),
      smalls: board.querySelectorAll("small").length,
      cls: board.className,
      lastButton: board.querySelector("button[data-s=h1]")?.outerHTML.slice(0, 300),
      children: [...board.children].slice(0, 3).map((e) => e.tagName + "." + e.className),
      dialog: document.querySelector("dialog[open]")?.id,
    };
  })));
await dump("before hint");
await p.click("#hint");
await p.waitForSelector(".suggest");
await dump("after hint");
await p.screenshot({ path: "/tmp/zz-after-hint.png" });
await p.waitForTimeout(2000);
await dump("2s later");
await b.close();
