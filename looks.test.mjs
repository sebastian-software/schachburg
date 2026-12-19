import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
for (const mobile of [false, true]) {
  const browser = await (mobile ? webkit : chromium).launch({
    executablePath: mobile ? process.env.WEBKIT : process.env.CHROME,
  });
  try {
    const p = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1440, height: 900 },
      isMobile: mobile,
      hasTouch: mobile,
    });
    const errors = [];
    p.on("pageerror", (err) => {
      errors.push(err);
      console.log(String(err));
    });
    p.setDefaultTimeout(4500);
    await p.goto(process.env.GAME_URL || "http://127.0.0.1:4173/");
    await p.click("#guest");
    const click = (s) => p.click(s);
    const move = async (s) => {
      for (const t of s.split(" ")) await click("[data-s=" + t + "]");
    };
    const shot = async (n) =>
      p.screenshot({ path: "/tmp/" + n + (mobile ? "m" : "d") + ".png" });
    await p.waitForSelector("#board button");
    console.log("shader fallback", await p.getAttribute("#sky", "class"));
    if (mobile) {
      // Landscape phones frame a near full-height board in every theme.
      await p.setViewportSize({ width: 844, height: 390 });
      for (const theme of ["wood", "stadium", "jungle"]) {
        await click("#gear");
        await click("#designs");
        await p.selectOption("#theme", theme);
        await click("#doneStyle");
        const fit = await p.evaluate(() => {
          const frame = document.querySelector("#frame").getBoundingClientRect();
          const labels = [...document.querySelectorAll("#board small")].map(
            (label) => label.getBoundingClientRect(),
          );
          return {
            square: document.querySelector("#board button").getBoundingClientRect().width,
            inside: frame.top >= 0 && frame.bottom <= innerHeight + 1,
            labels: labels.every(
              (l) => l.left >= frame.left - 1 && l.bottom <= frame.bottom + 1,
            ),
          };
        });
        assert.ok(fit.square >= 42 && fit.inside && fit.labels, theme + JSON.stringify(fit));
        await shot("landscape-" + theme);
      }
      await click("#gear");
      await click("#designs");
      await p.selectOption("#theme", "wood");
      await click("#doneStyle");
      await p.setViewportSize({ width: 390, height: 844 });
    }
    const checkLongPress = async (selector, guarded = true) => {
      const result = await p
        .locator(selector)
        .first()
        .evaluate((el) => {
          const style = getComputedStyle(el);
          return {
            blocked: ["contextmenu", "selectstart", "dragstart"].map(
              (type) =>
                !el.dispatchEvent(
                  new Event(type, { bubbles: true, cancelable: true }),
                ),
            ),
            selection: style.userSelect || style.webkitUserSelect,
            callout: style.getPropertyValue("-webkit-touch-callout"),
          };
        });
      assert.deepEqual(result.blocked, [guarded, guarded, guarded]);
      if (guarded) {
        assert.equal(result.selection, "none");
        if (result.callout) assert.equal(result.callout, "none");
      }
    };
    await checkLongPress("[data-s=e2]");
    await checkLongPress("#board small");
    await checkLongPress("#advice", false);
    if (!mobile) {
      const focused = () =>
        p.evaluate(() => [
          document.activeElement.getAttribute("aria-label"),
          document.querySelectorAll('#board [tabindex="0"]').length,
        ]);
      await p.focus("[data-s=a1]");
      for (const key of ["End", "Home", "ArrowRight", "ArrowRight", "ArrowRight", "ArrowRight", "ArrowUp"])
        await p.keyboard.press(key);
      await p.keyboard.press("Enter");
      assert.deepEqual(await focused(), ["E2, weißer Bauer, ausgewählt", 1]);
      await p.keyboard.press("ArrowUp");
      await p.keyboard.press("ArrowUp");
      assert.deepEqual(await focused(), ["E4, leer, möglicher Zug", 1]);
      await p.keyboard.press("Escape");
      assert.deepEqual(await focused(), ["E4, leer", 1]);
    }
    // A new page in an open dialog starts on its heading, and going back
    // returns to the control that opened the page.
    const active = () =>
      p.evaluate(() => [
        document.activeElement.id,
        document.querySelector("#title").textContent,
      ]);
    const press = async (selector) => {
      await p.focus(selector);
      await p.keyboard.press("Enter");
    };
    await press("#gear");
    await press("#designs");
    assert.deepEqual(await active(), ["title", "Brett und Figuren"]);
    await p.keyboard.press("Escape");
    await press("#gear");
    await press("#manage");
    assert.deepEqual(await active(), ["title", "Wer spielt?"]);
    await press("#create");
    assert.deepEqual(await active(), ["title", "Neues Profil"]);
    await press("#cancelEdit");
    assert.deepEqual(await active(), ["create", "Wer spielt?"]);
    await p.keyboard.press("Escape");
    await p.waitForSelector("dialog:not(#welcome)", { state: "hidden" });
    await shot("castle");
    // Animations behind an open dialog rest, so the browser need not blur
    // the page again for every frame, and run again on every way out.
    const firefly = () =>
      p.evaluate(() => document.querySelector(".firefly").getAnimations()[0]?.playState);
    const closed = () => p.waitForSelector("dialog:not(#welcome)", { state: "hidden" });
    await click("#gear");
    await click("#designs");
    await p.selectOption("#theme", "jungle");
    assert.equal(await firefly(), "paused");
    await click("#doneStyle");
    await closed();
    assert.equal(await firefly(), "running");
    await click("#gear");
    await click("#manage");
    assert.equal(await firefly(), "paused");
    await p.keyboard.press("Escape");
    await closed();
    assert.equal(await firefly(), "running");
    await click("#gear");
    await click("dialog[open] form button");
    await closed();
    assert.equal(await firefly(), "running");
    // Like the sky, they rest while nobody touches the device.
    const still = await browser.newPage({ viewport: p.viewportSize() });
    await still.clock.install();
    await still.goto(process.env.GAME_URL || "http://127.0.0.1:4173/");
    await still.click("#guest");
    await still.click("#gear");
    await still.click("#designs");
    await still.selectOption("#theme", "jungle");
    await still.click("#doneStyle");
    const glow = () =>
      still.evaluate(() => document.querySelector(".firefly").getAnimations()[0]?.playState);
    assert.equal(await glow(), "running");
    // Input postpones the rest: 45 s after the last touch, not after loading.
    await still.clock.fastForward(30000);
    await still.mouse.move(10, 10);
    await still.clock.fastForward(20000);
    assert.equal(await glow(), "running");
    await still.clock.fastForward(26000);
    assert.equal(await glow(), "paused");
    await still.mouse.move(20, 20);
    assert.equal(await glow(), "running");
    await still.close();
    await click("#gear");
    await click("#designs");
    await p.selectOption("#theme", "wood");
    await click("#doneStyle");
    await closed();
    await click("#gear");
    await click("#designs");
    await shot("teams");
    await click("#aurora");
    await p.reload();
    await p.waitForSelector("#board .magic");
    for (const side of ["w", "b"])
      assert.equal(await p.locator("#board .magic." + side).count(), 16);
    await click("#gear");
    await click("#designs");
    assert.match(await p.innerText("#sample"), /Meerjungfrau/);
    await click("#festival");
    await shot("festival");
    assert.equal(await p.locator("#board .festival.w").count(), 16);
    assert.equal(await p.locator("#board .festival.b").count(), 16);
    await p.reload();
    await p.waitForSelector("#board .festival");
    await click("#gear");
    await click("#designs");
    assert.equal(await p.inputValue("#pieces"), "festival");
    await click("#standard");
    assert.equal(await p.locator("#board .staunton").count(), 32);
    const radii = await p.locator("#board > button").evaluateAll(squares =>
      [0, 7, 56, 63].map((n, i) => getComputedStyle(squares[n])[
        ["borderTopLeftRadius", "borderTopRightRadius", "borderBottomLeftRadius", "borderBottomRightRadius"][i]
      ]));
    assert.deepEqual(radii, ["8%", "8%", "8%", "8%"]);
    await shot("standard");
    if (mobile) {
      await p.addStyleTag({ content: ":root.sim {--top:59px;--bottom:34px}" });
      await p.evaluate(() => document.documentElement.classList.add("sim"));
      await shot("mossHeader");
      const edge = await p.evaluate(() => {
        const bar = document.querySelector("header");
        const style = getComputedStyle(bar);
        const box = bar.getBoundingClientRect();
        return {
          position: style.position,
          color: style.backgroundColor,
          fullWidth: box.left === 0 && box.right === innerWidth,
          top: box.top,
          bottom: box.bottom,
          coversStatusBar: document.elementFromPoint(innerWidth / 2, 4) === bar,
          below:
            document.querySelector("#top").getBoundingClientRect().top >=
            box.bottom,
        };
      });
      assert.deepEqual(edge, {
        position: "fixed",
        color: "rgb(7, 31, 64)",
        fullWidth: true,
        top: 0,
        bottom: 111,
        coversStatusBar: true,
        below: true,
      });
      await p.evaluate(() => document.documentElement.classList.remove("sim"));
    }
    await click("#gear");
    await shot("settings");
    await click("#designs");
    await click("#matchDay");
    assert.equal(await p.locator(".kit").count(), 32);
    await shot("stadium");
    await click("#gear");
    await click("#designs");
    assert.deepEqual(
      (await p.locator("#sample .demo").allTextContents()).map((s) => s.trim()),
      ["Bauer", "Turm", "Springer", "Läufer", "Dame", "König"],
    );
    await checkLongPress("#sample .piece");
    await shot("squad");
    const animating = async (selector) =>
      p
        .locator(selector)
        .first()
        .evaluate((el) => el.getAnimations().length > 0);
    for (const [type, part] of [
      ["r", "net"],
      ["n", "horse"],
      ["b", "boot"],
      ["k", "playerPart"],
    ]) {
      await click("#sample [data-role=" + type + "]");
      assert.ok(
        await animating("#sample [data-role=" + type + "] ." + part),
        part,
      );
    }
    await click("#doneStyle");
    await click("[data-s=f1]");
    assert.match(await p.innerText("#advice"), /Läufer/);
    await p.reload();
    await p.waitForSelector(".kit");
    await click("#new");
    await p.selectOption("#mode", "two");
    await click("#start");
    await checkLongPress("[data-s=e2] .piece");
    if (mobile) {
      await p.tap("[data-s=e2]");
      await p.tap("[data-s=e4]");
    } else await p.dragAndDrop("[data-s=e2]", "[data-s=e4]");
    await p.waitForSelector("[data-s=e4] .piece");
    await move("d7 d5 e4 d5");
    await p.waitForTimeout(235);
    await shot("kick");
    await click("#gear");
    await click("#designs");
    await click("#monkeys");
    await p.reload();
    await p.waitForSelector("#board .animal");
    assert.equal(await p.locator("#board .animal").count(), 31);
    await click("#new");
    await click("#start");
    assert.equal(await p.locator("#board .gorilla").count(), 2);
    assert.equal(await p.locator("#board .snake").count(), 4);
    await shot("jungle");
    for (const order of ["ABCDEFGH", "HGFEDCBA"]) {
      const rail = await p.locator("#board .file").evaluateAll((letters) =>
        letters.map((letter) => {
          const field = letter.parentElement.getBoundingClientRect();
          const box = letter.getBoundingClientRect();
          const seam = getComputedStyle(letter, "::after");
          return {
            file: letter.dataset.c,
            offset: box.left + box.width / 2 - field.left - field.width / 2,
            joint:
              seam.content === "none"
                ? null
                : box.right -
                  parseFloat(seam.right) -
                  parseFloat(seam.width) / 2 -
                  field.right,
          };
        }),
      );
      assert.equal(rail.map((item) => item.file).join(""), order);
      rail.forEach(({ offset, joint }, i) => {
        assert.ok(Math.abs(offset) < 0.1);
        if (i === 7) assert.equal(joint, null);
        else assert.ok(joint !== null && Math.abs(joint) < 0.1);
      });
      await click("#gear");
      await click("#flip");
    }
    await click("#gear");
    await click("#designs");
    assert.match(await p.innerText("#sample"), /Gorilla/);
    assert.match(await p.innerText("#sample"), /Schlange/);
    await shot("animals");
    const skies = new Set();
    for (const theme of ["wood", "lake", "moss", "stadium", "aurora", "jungle"]) {
      await p.selectOption("#theme", theme);
      skies.add(
        await p
          .locator("#night")
          .evaluate((el) => getComputedStyle(el).backgroundImage),
      );
    }
    assert.equal(skies.size, 6);
    for (const [type, part] of [
      ["r", "trunk"],
      ["n", "ears"],
      ["b", "tongue"],
      ["k", "leftFist"],
      ["k", "crown"],
      ["p", "eyes"],
      ["q", "flower"],
    ]) {
      await click("#sample [data-role=" + type + "]");
      assert.ok(
        await animating("#sample [data-role=" + type + "] ." + part),
        part,
      );
    }
    await click("#doneStyle");
    await p.waitForFunction(
      () =>
        document.querySelector("#board").getAnimations({ subtree: true })
          .length > 0,
    );
    await move("e2");
    assert.ok(await animating("[data-s=e2] .head"));
    await move("e4");
    assert.ok(await animating("[data-s=e4] .head"));
    await p.emulateMedia({ reducedMotion: "reduce" });
    await move("e7");
    assert.equal(await animating("[data-s=e7] .head"), false);
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await click("#gear");
    await click("#designs");
    await click("#standard");
    await click("#new");
    await click("#start");
    await click("#explore");
    assert.equal(await p.locator(".focusGoal").count(), 4);
    await shot("standard-guide");
    await move("f2 f3");
    assert.equal(await p.locator("#moves span").count(), 0);
    await click("#retryMove");
    assert.equal(await p.locator("[data-s=f2] svg").count(), 1);
    for (const s of ["f2 f3", "e7 e5"]) {
      await move(s);
      await click("#confirmMove");
    }
    await move("g2 g4");
    assert.match(await p.innerText("#advice"), /D8 nach H4 wäre matt/);
    await shot("warning");
    await click("#confirmMove");
    await click("#gear");
    await click("#designs");
    await p.uncheck("#effects");
    await p.selectOption("#pieces", "monkeys");
    await click("#sample [data-role=k]");
    assert.equal(await animating("#sample .crown"), false);
    await click("#doneStyle");
    await p.reload();
    await p.waitForSelector("#board button");
    assert.equal(await p.getAttribute("body", "data-fx"), "off");
    assert.equal(await p.getAttribute("#explore", "aria-pressed"), "true");
    assert.deepEqual(errors, []);
    console.log(mobile ? "WebKit OK" : "Chromium OK");
  } finally {
    await browser.close();
  }
}
