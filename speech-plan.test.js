import { schoolPhrases } from "./school-speech.js";
import { chapters } from "./practice.js";
import { explanations } from "./explanations.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Chess } from "chess.js";
import { lessons, explain, label } from "./analysis.js";
import { mission, preview } from "./discover.js";
import { planSpeech } from "./speech-plan.js";

const index = JSON.parse(readFileSync("voice-index.json"));
const speech = (text) => assert.ok(planSpeech(text, index), text);
const school = JSON.parse(readFileSync("school-index.json"));
test("All voice banks have contiguous standalone Ogg Opus streams", () => {
  const banks = new Map();
  for (const [a, b, bank] of [...Object.values(index), ...Object.values(school)]) {
    const name = bank == null ? "coach" : "school-" + bank;
    if (!banks.has(name)) banks.set(name, { end: 0, data: readFileSync("public/hugo-" + name + ".bin") });
    const pack = banks.get(name);
    assert.equal(a, pack.end);
    assert.equal(pack.data.toString("ascii", a, a + 4), "OggS");
    assert.equal(pack.data.toString("ascii", a + 28, a + 36), "OpusHead");
    pack.end = b;
  }
  for (const {end, data} of banks.values()) assert.equal(end, data.length);
});
test("Hugo can explain every chapter and read its fixed prompts", () => {
  const all = { ...index, ...school };
  for (const text of schoolPhrases) assert.ok(planSpeech(text, all), text);
  for (const c of chapters) {
    assert.ok(explanations[c.key]?.length > 80, c.key);
    assert.ok(planSpeech([c.rule, explanations[c.key], c.course == null ? c.example : c.ask].join(" "), all), c.key);
    for (const note of c.notes)
      assert.ok(planSpeech("Gut gesehen! Du bist dran. " + note, all), note);
  }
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
    for (const note of item.notes) speech("Gut gesehen! " + note);
  }
  for (const text of [
    "Schach und Gabel! Du greifst E8 und A8 an. Kann der Gegner beide retten?",
    "Nach Bauer F2 → F3 kann Schwarz mit Dame D8 → H4 mattsetzen.",
    "Falls jetzt Dame von D8 nach H4 kommt, hast du eine Antwort! Bauer G2 → G3 blockiert das Schach.",
    "Pass auf! Turm auf B5 steht allein. Wer kann helfen?",
    "Bauer E7 → E8 (Dame). Das ist Schachmatt!",
  ])
    speech(text);
  const white = { human: "w" };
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

import { reaction, thinkingPause, resultComment } from "./commentary.js";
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
  assert.equal(reaction(board, mate, { ...clock, level: "two" }), "blackMate");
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

import { highlight, matchSpeech } from "./commentary.js";
test("Highlights cover both sides but skip routine play, castling and threats", () => {
  const white = { human: "w" };
  const game = new Chess();
  for (const move of [
    "e4",
    "e5",
    "Nf3",
    "Nc6",
    "Bb5",
    "a6",
    "Ba4",
    "Nf6",
    "O-O",
  ])
    assert.equal(highlight(game, game.move(move), white), undefined);
  const fork = new Chess("r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1");
  assert.equal(highlight(fork, fork.move("Nc7+"), white), "fork");
  const royal = new Chess("4k3/8/8/8/3n4/8/8/Q3K3 b - - 0 1");
  const forkMove = royal.move("Nc2+");
  assert.equal(highlight(royal, forkMove, { human: "b" }), "royal");
  assert.equal(highlight(royal, forkMove, white), "opponentFork");
  const promotion = new Chess("4k3/P7/8/8/8/8/8/4K3 w - - 0 1");
  const promote = promotion.move("a8=Q");
  assert.equal(highlight(promotion, promote, white), "promotion");
  assert.equal(highlight(promotion, promote, { human: "b" }), "opponentPromotion");
  const hanging = new Chess("4k3/8/8/4p3/3Q4/8/8/4K3 b - - 0 1");
  assert.equal(highlight(hanging, hanging.move("exd4"), white), "queenLost");
});
test("Both voices follow the human side, even on a flipped board", () => {
  for (const [winner, moves] of [
    ["b", ["f3", "e5", "g4", "Qh4#"]],
    ["w", ["e4", "e5", "Bc4", "Nc6", "Qh5", "Nf6", "Qxf7#"]],
  ]) {
    const game = new Chess();
    const last = moves.map(m => game.move(m)).at(-1);
    for (const speak of [reaction, highlight]) {
      for (const human of ["w", "b"]) {
        const prefs = { human, flip: human === "w", tutor: true };
        assert.equal(speak(game, last, prefs), human === winner ? "mate" : "lost");
        assert.equal(speak(game, last, { ...prefs, level: "two" }),
          winner === "w" ? "whiteMate" : "blackMate");
      }
    }
  }
});
test("Clock results and draws never celebrate the wrong side", () => {
  const game = new Chess();
  const white = { human: "w" };
  assert.equal(resultComment(game, white, "w", "b"), "timeLoss");
  assert.equal(resultComment(game, white, "b", "w"), "timeWin");
  assert.equal(resultComment(game, white, "b", null), "timeDraw");
  assert.equal(resultComment(game, { level: "two" }, "w", "b"), "timeBlack");
  assert.equal(resultComment(new Chess("k7/8/1QK5/8/8/8/8/8 b - - 0 1"), white), "stalemate");
  assert.equal(resultComment(new Chess("k7/8/2K5/8/8/8/8/8 b - - 0 1"), white), "materialDraw");
});
test("Quick play cancels stale tips, leaves speech intact and avoids repeating advice", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const said = [];
  const voice = {
    busy: false,
    play(_, text) {
      said.push(text);
    },
  };
  let time = 0;
  const match = matchSpeech(voice, () => time);
  const suggest = () => match.suggest("Eröffnung", () => true, true);
  suggest();
  t.mock.timers.tick(2000);
  match.cancel();
  t.mock.timers.tick(3000);
  assert.deepEqual(said, []);
  suggest();
  t.mock.timers.tick(2500);
  match.say("Zu früh");
  time += 12000;
  suggest();
  t.mock.timers.tick(2500);
  voice.busy = true;
  match.say("Nicht unterbrechen");
  voice.busy = false;
  t.mock.timers.tick(12000);
  assert.deepEqual(said, ["Eröffnung"]);
  match.reset();
  suggest();
  t.mock.timers.tick(2500);
  assert.equal(said.length, 2);
});

test("Only the game result waits for a running comment", () => {
  const said = [];
  const voice = {
    busy: true,
    play(_, text) {
      said.push(text);
    },
    whenFinished(cb) {
      this.next = cb;
    },
  };
  const match = matchSpeech(voice);
  match.say("Gabel");
  assert.equal(voice.next, undefined);
  match.say("Matt", null, true);
  assert.deepEqual(said, []);
  voice.busy = false;
  voice.next();
  assert.deepEqual(said, ["Matt"]);
});

test("Hugo has a whole recording for every match comment and can combine school feedback", () => {
  const comments = JSON.parse(readFileSync("reactions.json"));
  for (const text of Object.values(comments).flat())
    assert.equal(planSpeech(text, index)?.length, 1, text);
  const all = { ...index, ...school };
  for (const c of chapters) {
    const position = new Chess(c.fen);
    for (const [step, lan] of c.line.entries()) {
      const move = position.move(lan);
      if (step % 2) continue;
      const hint = c.course != null ? c.notes[step] : step === 2
        ? "Schau auf " + lan.slice(0, 2) + "."
        : c.opening || c.pattern ? c.notes[0] : c.hint;
      const text = label(move) + ". " + hint;
      assert.ok(planSpeech(text, all), text);
    }
  }
  for (const text of [
    "Probier’s mal mit der Figur auf E5.",
    "Das geht auch! Probier’s mal von C3.",
    "Versuch’s mal von A1.",
    "Auf G4 hat dein Gegner zugeschlagen. Kannst du sicher zurückschlagen?",
  ]) assert.ok(planSpeech(text, all), text);
});
