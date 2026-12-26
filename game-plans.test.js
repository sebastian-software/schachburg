import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Chess } from "chess.js";
import { gamePlan, guidanceEnabled, plans, readPlans, stepKeys } from "./game-plans.js";
import { attempt, exercises, positionFor } from "./plan-practice.js";
import { planSpeech } from "./speech-plan.js";
import { calloutsActive, dangerPause, promptFor } from "./callouts.js";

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
    recorded(promptFor(cue));
    assert.ok(plans[cue.key]);
  }
  return cue;
}

test("Short coaching is opt-in and limited to normal games against the computer", () => {
  const prefs = { tutor: true, level: "easy" };
  assert.equal(calloutsActive(prefs), false);
  for (const callouts of ["short", "pause"]) {
    assert.equal(calloutsActive({...prefs, callouts}), true);
    for (const option of [{ tutor: false }, { level: "two" }, { matchGoal: 1100 }, { explore: true }])
      assert.equal(calloutsActive({...prefs, callouts, ...option}), false);
  }
  assert.equal(promptFor(question("e4 e5 Qh5 Nf6")), "Pass auf deine Dame auf!");
  assert.equal(promptFor(question("e4 d5 exd5")), "Kannst du sicher zurückschlagen?");
  recorded("again");
});

function preview(moves, lan) {
  const board = new Chess();
  for (const move of moves.split(" ")) board.move(move);
  const before = board.fen();
  const plan = dangerPause(board, lan);
  assert.equal(board.fen(), before);
  if (plan) {
    assert.equal(plan.board.fen(), board.move(lan).after);
    recorded(plan.text);
    assert.ok(plan.board.move(plan.arrows[0]));
  }
  return plan;
}

test("Pauses show a single legal reply before a loss or mate, for either side", () => {
  assert.deepEqual(preview("f3 e5", "g2g4").arrows, ["d8h4"]);
  assert.deepEqual(preview("e4 e5", "f1a6").arrows, ["b8a6"]);
  assert.deepEqual(preview("e4 e5 Qh5 Nf6", "b1c3").arrows, ["f6h5"]);
  assert.deepEqual(preview("e4 e5 Nf3", "f8a3").arrows, ["b2a3"]);
  assert.equal(preview("e4 e5", "g1f3"), undefined);
  assert.equal(preview("e4 e5 Nf3 Nc6 Bb5 a6", "b5c6"), undefined);
  assert.equal(preview("e4 d5", "b1c3"), undefined);
  assert.equal(preview("f3 e5 g4", "d8h4"), undefined);
  assert.equal(preview("e4 e5 Qh5 Nf6 Nc3 Ng8 Nb5 Nf6 Nc3 Ng8 Nb5 Nf6", "b5c3"), undefined);
});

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
