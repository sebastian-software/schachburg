import { webkit, chromium } from "playwright";
import assert from "node:assert/strict";
for (const engine of [webkit, chromium]) {
  const b = await engine.launch({
    executablePath: engine === webkit ? process.env.WEBKIT : process.env.CHROME,
  });
  try {
    const p = await b.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 393, height: 659 },
    });
    p.setDefaultTimeout(4000);
    const url = process.env.GAME_URL || "http://127.0.0.1:4173/";
    await p.goto(url);
    await p.click("#guest");
    await p.waitForSelector("#board button");
    await p.evaluate(() => document.fonts.ready);
    const tap = (s) => p.tap(s);
    const checkTargets = async (label) => {
      const small = await p.evaluate(() => {
        const dialog = document.querySelector("dialog[open]");
        const targets = dialog
          ? dialog.querySelectorAll("button, select, summary, input[type=range], label:has(input[type=checkbox],input[type=radio])")
          : document.querySelectorAll("button:not(#board button), select");
        return Array.from(targets).flatMap(el => {
          const {width, height} = el.getBoundingClientRect();
          return width && (width < 44 || height < 44)
            ? [[el.id || el.className || el.tagName, width, height]] : [];
        });
      });
      assert.deepEqual(small, [], label);
    };
    const check = async (label) => {
      await checkTargets(label);
      const result = await p.evaluate(() => {
        const outside = [
          ...document.querySelectorAll(
            "header,main button,main select,#board,aside,.speech,#lesson",
          ),
        ]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return (
              r.width &&
              (r.bottom > innerHeight + 1 ||
                r.top < 0 ||
                r.right > innerWidth + 1 ||
                r.left < 0)
            );
          })
          .map((el) => el.id || el.className);
        return {
          width: innerWidth,
          height: innerHeight,
          scroll: document.documentElement.scrollHeight - innerHeight,
          board: Math.round(
            document.querySelector("#board").getBoundingClientRect().width,
          ),
          outside,
        };
      });
      console.log(label, result);
      if (engine === webkit)
        await p.screenshot({ path: "/tmp/mob-" + label + ".png" });
      if (result.outside.length || result.scroll > 1 || result.board < 190)
        failures.push(label);
    };
    const failures = [];
    for (const [width, height] of [
      [393, 659],
      [393, 852],
      [375, 635],
      [320, 568],
      [852, 393],
      [667, 320],
      [390, 700],
    ]) {
      await p.setViewportSize({ width, height });
      await check("game" + height);
    }
    for (const [width, height, min] of [[852, 393, 43], [667, 375, 40], [320, 568, 35]]) {
      await p.setViewportSize({ width, height });
      const square = (await p.locator("#board button").first().boundingBox()).width;
      assert.ok(square >= min, `${width}x${height} square ${square}`);
    }
    // Large system text: the header keeps all buttons and Hugo's area scrolls.
    await p.addStyleTag({ content: ":root.big {font-size:32px}" });
    await p.evaluate(() => document.documentElement.classList.add("big"));
    for (const [width, height] of [[390, 844], [844, 390], [320, 568]]) {
      await p.setViewportSize({ width, height });
      await checkTargets("text" + width);
      const outside = await p.evaluate(() =>
        [...document.querySelectorAll("header button, #board, #coach, .controls button, #new, #gameStatus")]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.bottom > innerHeight + 1 || r.top < 0 || r.right > innerWidth + 1 || r.left < 0;
          })
          .map((el) => el.id || el.className)
          .concat(document.documentElement.scrollHeight > innerHeight + 1 ? ["scroll"] : []),
      );
      assert.deepEqual(outside, [], "text" + width);
      // The longest assist label must wrap inside Hugo's panel.
      const wide = await p.evaluate(() => {
        const label = document.querySelector("#hint").lastChild;
        const text = label.textContent;
        label.textContent = "Tipp ausblenden";
        const coach = document.querySelector("#coach");
        const over = coach.scrollWidth > coach.clientWidth + 1;
        label.textContent = text;
        return over;
      });
      assert.equal(wide, false, "assist fits at " + width);
      await p.locator("#hint").scrollIntoViewIfNeeded();
      const reachable = await p.evaluate(() => {
        const hint = document.querySelector("#hint").getBoundingClientRect();
        const coach = document.querySelector("#coach").getBoundingClientRect();
        const middle = hint.top + hint.height / 2;
        return middle > coach.top && middle < coach.bottom;
      });
      assert.ok(reachable, "hint reachable at " + width);
    }
    await p.evaluate(() => document.documentElement.classList.remove("big"));
    await p.setViewportSize({ width: 393, height: 852 });
    await p.addStyleTag({ content: ":root.sim {--top:59px;--bottom:34px}" });
    await p.evaluate(() => document.documentElement.classList.add("sim"));
    await check("standalone");
    await p.evaluate(() => document.documentElement.classList.remove("sim"));
    await p.setViewportSize({ width: 393, height: 659 });
    assert.equal(await p.locator("header h1, button.level").count(), 0);
    assert.equal(await p.locator("nav button:visible").count(), 4);
    assert.ok((await p.locator("#board button").first().boundingBox()).width >= 44);
    await tap("#new");
    for (const [width, height] of [[320,568],[393,659],[667,320]]) {
      await p.setViewportSize({width,height});
      for (const id of ["#manual", "#start"]) {
        const r = await p.locator(id).boundingBox();
        if (id === "#start") assert.ok(r.y >= 0 && r.y + r.height <= height);
        assert.ok(r.height >= 44 && r.width >= 44);
      }
    }
    await p.setViewportSize({width:393, height:659});
    await tap("form button");
    await tap("#school");
    await tap("#topicStart");
    await tap("#backToLearning");
    assert.ok(await p.isVisible("#journeyStart"));
    await tap("form button");
    await tap("#gameStatus");
    assert.match(await p.innerText("#evaluation"), /denselben Figuren/);
    assert.match(await p.innerText(".eloPanel"), /Sieg.*Remis.*Niederlage/s);
    await tap("form button");
    for (const id of ["new", "designs", "profiles"]) {
      if (id === "designs") await tap("#gear");
      await tap("#" + id);
      await checkTargets(id);
      if (id === "new") assert.ok(await p.isVisible("#switchPlayer"));
      await tap("form button");
    }
    await tap("#history");
    await tap("form button");
    await tap("#lesson .readMore");
    await tap("form button");
    await tap("#explore");
    await tap("[data-s=e2]");
    await tap("[data-s=e4]");
    await check("plan");
    await tap("#retryMove");
    await tap("#school");
    await tap("#quickPractice");
    await p.waitForSelector("#leave");
    for (const [width, height] of [
      [393, 659],
      [393, 852],
      [320, 568],
      [852, 393],
    ]) {
      await p.setViewportSize({ width, height });
      await check("school" + height);
    }
    await tap(".speech .readMore");
    await tap("form button");
    await tap("#leave");
    await p.setViewportSize({ width: 393, height: 659 });
    await tap("#gear");
    await check("gear");
    await p.locator("#options summary").click();
    await p.locator("#options a").last().scrollIntoViewIfNeeded();
    assert.ok(await p.locator("#options").evaluate((el) => el.scrollTop > 0));
    await tap("form button");
    await p.evaluate(() => {
      localStorage["schachburg.game.guest"] = JSON.stringify({
        prefs: { level: "850", mode: "relaxed", human: "w", flip: false },
        moves: ["f3", "e5", "g4", "Qh4#"],
      });
    });
    await p.reload();
    await tap("#school");
    await tap("#reviewStart");
    await p.waitForSelector("#personal");
    for (const [width, height] of [
      [393, 659],
      [320, 568],
      [852, 393],
      [667, 320],
    ]) {
      await p.setViewportSize({ width, height });
      await check("review" + height);
    }
    assert.deepEqual(failures, []);
  } finally {
    await b.close();
  }
}
