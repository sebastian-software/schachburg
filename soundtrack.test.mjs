import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
for (const mobile of [false, true]) {
  const browser = await (mobile ? webkit : chromium).launch({
    executablePath: mobile ? process.env.WEBKIT : process.env.CHROME,
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: mobile,
      hasTouch: mobile,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    p.setDefaultTimeout(6000);
    await p.addInitScript(() => {
      window.noises = 0;
      Object.defineProperty(navigator, "audioSession", {
        value: { type: "auto" },
      });
      const resume = AudioContext.prototype.resume;
      AudioContext.prototype.resume = function () {
        if (window.blocked)
          return Promise.reject(new Error("Gesture required"));
        return resume.call(this);
      };
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        window.noises++;
        return start.apply(this, args);
      };
      const connect = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function (node, ...args) {
        if (node === this.context.destination) {
          window.context = this.context;
          const meter = this.context.createAnalyser();
          const mute = this.context.createGain();
          mute.gain.value = 0;
          connect.call(this, meter);
          connect.call(meter, mute);
          connect.call(mute, node);
          window.level = () => {
            const a = new Float32Array(meter.fftSize);
            meter.getFloatTimeDomainData(a);
            return Math.max(...a.map(Math.abs));
          };
          return node;
        }
        return connect.call(this, node, ...args);
      };
    });
    await p.goto(process.env.GAME_URL || "http://127.0.0.1:4191/");
    await p.click("#guest");
    await p.click("#gear");
    await p.click("#designs");
    await p.click("#monkeys");
    await p.click("#gear");
    await p.uncheck("#nativeMusic");
    assert.equal(await p.inputValue("#music"), "0");
    assert.equal(await p.evaluate(() => !!window.level), false);
    await (mobile ? p.tap("#startMusic") : p.click("#startMusic"));
    await p.waitForFunction(() => window.level?.() > 0.001);
    assert.equal(await p.inputValue("#music"), "50");
    assert.equal(
      await p.evaluate(() => navigator.audioSession.type),
      "playback",
    );
    await p.evaluate(async () => {
      window.blocked = true;
      await window.context.suspend();
    });
    await p.waitForFunction(() =>
      document.querySelector("#musicStatus").textContent.includes("pausiert"),
    );
    await p.evaluate(() => {
      window.blocked = false;
      window.previous = window.context;
    });
    await (mobile ? p.tap("#startMusic") : p.click("#startMusic"));
    await p.waitForFunction(
      () => window.context !== window.previous && window.level() > 0.001,
    );
    await p.fill("#music", "45");
    await p.waitForFunction(() => window.level?.() > 0.001);
    await p.fill("#scene", "60");
    await p.check("#cheers");
    assert.ok(await p.evaluate(() => window.noises >= 65));
    await p.screenshot({ path: "/tmp/mixer" + mobile + ".png" });
    await p.uncheck("#volume");
    await p.waitForFunction(() => window.level() < 0.00001);
    assert.equal(await p.isDisabled("#music"), true);
    assert.equal(await p.evaluate(() => navigator.audioSession.type), "auto");
    await p.check("#volume");
    await p.waitForFunction(() => window.level() > 0.001);
    for (const hidden of [true, false]) {
      await p.evaluate((hidden) => {
        Object.defineProperty(document, "hidden", {
          configurable: true,
          value: hidden,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      }, hidden);
      await p.waitForFunction(
        (hidden) =>
          hidden ? window.level() < 0.00001 : window.level() > 0.001,
        hidden,
      );
      if (hidden) await p.evaluate(() => window.context.suspend());
    }
    await p.reload();
    await p.click("#gear");
    assert.equal(await p.inputValue("#music"), "45");
    assert.equal(await p.inputValue("#scene"), "60");
    assert.equal(await p.isChecked("#cheers"), true);
    await p.fill("#music", "0");
    assert.equal(await p.evaluate(() => navigator.audioSession.type), "auto");
    await p.fill("#scene", "0");
    await p.waitForFunction(() => window.level?.() < 0.00001);
    await p.click("form button");
    await p.click("#new");
    await p.click("#guest");
    await p.selectOption("#mode", "two");
    await p.click("#start");
    const move = async (squares) => {
      for (const s of squares.split(" ")) await p.click("[data-s=" + s + "]");
    };
    await move("e2 e4 d7 d5 e4 d5 d8 d5 b1 c3 d5 d4");
    const before = await p.evaluate(() => window.noises);
    await move("c3 d5");
    assert.equal(await p.evaluate(() => window.noises), before);
    await move("d4 d3 c2 d3");
    assert.ok((await p.evaluate(() => window.noises)) >= before + 65);
    assert.deepEqual(errors, []);
    console.log(mobile ? "WebKit OK" : "Chromium OK");
  } finally {
    await browser.close();
  }
}
