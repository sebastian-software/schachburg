import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Chess } from "chess.js";
import { lessons, explain, label } from "./analysis.js";
import { mission, preview } from "./discover.js";
import { planSpeech } from "./speech-plan.js";

const index = JSON.parse(readFileSync("voice-index.json"));
const speech = (text) => assert.ok(planSpeech(text, index), text);
test("The voice pack has contiguous playable MP3 frame ranges", () => {
  const data = readFileSync("public/hugo-coach.bin");
  let end = 0;
  for (const [a, b] of Object.values(index)) {
    assert.equal(a, end);
    assert.ok(b > a && data[a] === 255 && (data[a + 1] & 224) === 224);
    end = b;
  }
  assert.equal(end, data.length);
});
test("Prefer whole sentences, never play part of a missing explanation", () => {
  assert.equal(
    planSpeech("Bauer von E2 nach E4. Damit besetzt du die Mitte.", index)
      .length,
    1,
  );
  assert.equal(
    planSpeech("Bauer von E2 nach E4. Unbekannt.", index),
    undefined,
  );
  for (const file of "abcdefgh")
    for (let rank = 1; rank <= 8; rank++)
      speech("Springer " + file + rank + " → F6.");
});
test("Hints, game review and exercises have complete spoken variants", () => {
  for (const item of lessons) {
    speech(item.ask);
    const position = new Chess(item.fen);
    speech(label(position.move(item.line[0])) + ". " + item.hint);
    for (const note of item.notes) speech("Gut gefunden! " + note);
  }
  for (const text of [
    "Schach und Gabel! Du greifst E8 und A8 an. Kann der Gegner beide retten?",
    "Nach Bauer F2 → F3 kann Schwarz mit Dame D8 → H4 mattsetzen.",
    "Falls jetzt Dame von D8 nach H4 kommt, hast du eine Antwort! Bauer G2 → G3 blockiert das Schach.",
    "Pass auf! Turm auf B5 ist angegriffen und ungedeckt. Kannst du helfen?",
    "Bauer E7 → E8 (Dame). Das ist Schachmatt!",
  ])
    speech(text);
  const game = new Chess();
  for (const move of [
    "e4",
    "e5",
    "Nf3",
    "Nc6",
    "Bb5",
    "a6",
    "Bxc6",
    "dxc6",
    "O-O",
  ]) {
    speech(mission(game).text);
    for (const m of game.moves({ verbose: true })) {
      speech(preview(game, m.lan).text);
      game.move(m.lan);
      speech(explain(game, m).text);
      game.undo();
    }
    game.move(move);
  }
});

import { reaction, thinkingPause } from "./commentary.js";
const reactions = JSON.parse(readFileSync("reactions.json"));

test("Comments distinguish a fork, mate threat and actual loss without clock hints", () => {
  Object.values(reactions).flat().forEach(speech);
  const learner = { human: "w", tutor: true };
  const clock = { ...learner, tutor: false };
  const puzzle = new Chess(lessons[2].fen);
  const fork = puzzle.move("d5c7");
  assert.equal(reaction(puzzle, fork, learner), "fork");
  assert.equal(reaction(puzzle, fork, clock), "fork");
  const board = new Chess();
  board.move("f3");
  board.move("e5");
  const mistake = board.move("g4");
  assert.equal(reaction(board, mistake, learner), "danger");
  assert.equal(reaction(board, mistake, clock), undefined);
  const mate = board.move("Qh4");
  assert.equal(reaction(board, mate, clock), "lost");
  assert.equal(reaction(board, mate, { ...clock, level: "two" }), "mate");
  const hanging = new Chess("4k3/8/8/4p3/8/8/8/3QK3 w - - 0 1");
  const drop = hanging.move("Qd4");
  assert.equal(reaction(hanging, drop, learner), "q");
  assert.equal(reaction(hanging, drop, clock), undefined);
  assert.equal(reaction(hanging, hanging.move("exd4"), clock), "drop");
});
test("Offer help once after 45 seconds of uninterrupted thinking", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let ready = true,
    count = 0;
  const reset = thinkingPause(
    () => ready,
    () => count++,
  );
  reset(true);
  t.mock.timers.tick(44000);
  reset();
  t.mock.timers.tick(44000);
  assert.equal(count, 0);
  t.mock.timers.tick(1000);
  assert.equal(count, 1);
  reset();
  t.mock.timers.tick(90000);
  assert.equal(count, 1);
  reset(true);
  ready = false;
  t.mock.timers.tick(45000);
  assert.equal(count, 1);
  ready = true;
  reset();
  t.mock.timers.tick(45000);
  assert.equal(count, 2);
});
