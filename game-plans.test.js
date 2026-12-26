import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Chess } from "chess.js";
import { gamePlan, guidanceEnabled, plans, readPlans, stepKeys } from "./game-plans.js";
import { attempt, exercises, positionFor } from "./plan-practice.js";
import { planSpeech } from "./speech-plan.js";

const voice = JSON.parse(readFileSync("voice-index.json"));
const lines = JSON.parse(readFileSync("hugo.json"));
function recorded(text) {
  if (lines[text]) assert.ok(readFileSync("public/hugo-" + text + ".ogg").length);
  else assert.ok(planSpeech(text, voice), text);
}
function question(sequence) {
  const board = new Chess();
  let last;
  for (const move of sequence.split(" ").filter(Boolean)) last = board.move(move);
  const position = board.fen();
  const cue = gamePlan(board, last);
  assert.equal(board.fen(), position);
  if (cue) {
    recorded(cue.text);
    assert.ok(plans[cue.key]);
  }
  return cue;
}

test("Regular computer games use the player's rating and respect overrides and other modes", () => {
  const prefs = { tutor: true, level: "1450" };
  assert.equal(guidanceEnabled(prefs, 999), true);
  assert.equal(guidanceEnabled({...prefs, level: "400"}, 1000), false);
  assert.equal(guidanceEnabled({...prefs, guidance: "on"}, 1450), true);
  assert.equal(guidanceEnabled({...prefs, guidance: "off"}, 650), false);
  for (const option of [{ tutor: false }, { level: "two" }, { matchGoal: 1100 }, { explore: true }])
    assert.equal(guidanceEnabled({...prefs, ...option, guidance: "on"}, 750), false);
});

test("Prompts follow the position for either side, with danger before development", () => {
  assert.equal(question("").key, "middle");
  assert.equal(question("e4").key, "middle");
  assert.deepEqual(question("e4 e5").squares.sort(), ["b1", "f1", "g1"]);
  assert.deepEqual(question("e4 e5 Nf3").squares, ["f3"]);
  assert.equal(question("e4 e5 Nf3 Nc6 Bc4 Bc5").key, "castle");
  assert.equal(question("e3 e5 Bc4 Nf6 Nc3 Bc5 d3").key, "castle");
  assert.deepEqual(question("e4 f6 a3 a6 Qh5+").squares, ["h5"]);
  const danger = question("e4 e5 Qh5 Nf6");
  assert.equal(danger.key, "escape");
  assert.match(danger.detail, /F6.*H5/);
  assert.equal(question("e4 d5 exd5").key, "take");
  assert.equal(question("e4 e5 Nf3 Nc6 Bc4 a6 d3 d5").key, "escape");
});

test("Each introductory exercise has a legal example, a spoken prompt and a reason", () => {
  assert.deepEqual(Object.keys(exercises), stepKeys);
  assert.deepEqual(readPlans(["mate", "mate", 1, "invalid", "check"]), ["check", "mate"]);
  assert.deepEqual(readPlans({}), []);
  for (const key of stepKeys) {
    const task = exercises[key];
    assert.ok(plans[key].why);
    for (const text of [task.ask, task.hint, task.success]) recorded(text);
    const board = positionFor(task);
    assert.equal(board.isGameOver(), false);
    assert.ok(attempt(task, board, task.sample).won, key);
  }
  for (const id of ["danger", "show"]) recorded(id);
});

test("Alternative solutions work and a protected bait shows the actual reply", () => {
  for (const [key, move] of [["middle", "d2d4"], ["develop", "f1c4"], ["guard", "b1b4"], ["escape", "e4f4"]]) {
    const task = exercises[key];
    assert.ok(attempt(task, positionFor(task), move).won);
  }
  for (const [key, move, reply] of [["take", "c3d5", "d8d5"], ["escape", "e4d5", "d8d5"], ["develop", "f1a6", "b8a6"]]) {
    const task = exercises[key], board = positionFor(task);
    const result = attempt(task, board, move);
    assert.ok(!result.won);
    assert.deepEqual(result.arrows, [reply]);
    assert.ok(board.move(reply).captured);
  }
  const start = positionFor(exercises.middle);
  assert.ok(attempt(exercises.middle, start, "a2a3").hint);
  assert.equal(start.fen(), new Chess().fen());
});
