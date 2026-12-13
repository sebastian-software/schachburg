import { test } from "node:test";
import assert from "node:assert/strict";
import { chessClock, clockText } from "./chess-clock.js";

test("Time uses monotonic elapsed milliseconds, including late ticks", () => {
  let t = 1000;
  const c = chessClock("1+0", null, () => t);
  c.resume("w");
  t += 1500;
  c.resume("w");
  assert.equal(c.remaining().w, 58500);
  c.pause();
  t += 150000;
  assert.equal(c.remaining().w, 58500);
  c.resume("w");
  t += 58501;
  assert.equal(c.press("w"), false);
  assert.equal(c.expired, "w");
  assert.equal(clockText(c.remaining().w), "00:00");
  assert.equal(clockText(1), "00:01");
});
test("Increment only credited to player completing a move; undo removes it; restore pauses", () => {
  let t = 1000;
  const c = chessClock("3+2", null, () => t);
  c.resume("w");
  t += 500;
  assert.ok(c.press("w"));
  c.resume("b");
  t += 3000;
  assert.deepEqual(c.remaining(), { w: 181500, b: 177000 });
  const restored = chessClock("3+2", c.snapshot(), () => t);
  t += 600000;
  assert.deepEqual(restored.remaining(), { w: 181500, b: 177000 });
  restored.undo();
  assert.deepEqual(restored.remaining(), { w: 179500, b: 180000 });
});
