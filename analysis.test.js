import { test } from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { contrast, lessons, review, explain } from "./analysis.js";

for (const lesson of lessons)
  test(lesson.title, () => {
    const position = new Chess(lesson.fen);
    assert.equal(lesson.notes.length, lesson.line.length);
    for (const lan of lesson.line) {
      assert.ok(!position.isGameOver());
      const m = position.move(lan);
      assert.ok(explain(position, m).text);
    }
  });
test("Hugo erkennt das Matt und zeigt den rettenden Bauernzug", () => {
  const game = new Chess();
  for (const move of ["f3", "e5", "g4", "Qh4#"]) game.move(move);
  const results = [
    { line: ["e2e4"], score: 22 },
    { line: ["e7e5"], score: 32 },
    { line: ["e2e4"], score: -62 },
    { line: ["d8h4"], score: 99999 },
  ];
  const positions = review(game.history({ verbose: true }), results, "w");
  assert.ok(positions[1].loss > positions[0].loss);
  assert.deepEqual(contrast(positions[1], "line").arrows, ["d8h4", "g2g3"]);
  assert.match(contrast(positions[1], "actual").text, /Matt/);
  assert.deepEqual(
    explain(game, game.history({ verbose: true }).at(-1)).arrows,
    ["h4e1"],
  );
});

import { mission, preview } from "./discover.js";
import { validProfile, fresh, change, normalize } from "./backend/model.js";
test("Zuglupe erklärt die Eröffnung und verändert die Partie nicht", () => {
  const g = new Chess();
  assert.deepEqual(mission(g).squares.sort(), ["d4", "d5", "e4", "e5"]);
  assert.deepEqual(preview(g, "e2e4").arrows, ["e4d5"]);
  assert.equal(g.history().length, 0);
  g.move("f3");
  g.move("e5");
  const bad = preview(g, "g2g4");
  assert.ok(bad.danger);
  assert.deepEqual(bad.arrows, ["d8h4"]);
  assert.equal(g.turn(), "w");
  assert.equal(g.get("g2").type, "p");
  assert.ok(!preview(g, "e2e4").danger);
});
test("Springergabel und Rochade", () => {
  const fork = preview(new Chess(lessons[2].fen), "d5c7");
  assert.match(fork.text, /Schach/);
  assert.deepEqual(fork.arrows, ["c7e8", "c7a8"]);
  const castle = preview(new Chess(lessons[1].fen), "e1g1");
  assert.equal(castle.board.get("f1").type, "r");
});
test("Bestehende Profile können beide Designs und die Zuglupe verwenden", () => {
  const p = fresh("f".repeat(32), "Hugo", 2);
  delete p.effects;
  delete p.explore;
  assert.ok(validProfile(p));
  for (const [key, value] of Object.entries({
    theme: "stadium",
    pieces: "team",
    explore: true,
    effects: false,
  }))
    change([p], { id: p.id, kind: "edit", key, value });
  assert.ok(validProfile(p));
  assert.equal(p.pieces, "team");
});
test("Die Affenbande und der Affenavatar werden im Profil gespeichert", () => {
  const profile = fresh("e".repeat(32), "Koko", 8);
  for (const [key, value] of Object.entries({
    theme: "jungle",
    pieces: "monkeys",
  }))
    change([profile], { id: profile.id, kind: "edit", key, value });
  assert.equal(profile.pieces, "monkeys");
  assert.ok(validProfile(profile));
});

import { target, soften, variations } from "./strength.js";
import { chapters, recommend, reviewTopic, topics, gameTopic } from "./practice.js";
test("Adaptive Ziele halten die Grenzen der Spielstufen ein", () => {
  assert.deepEqual(
    ["relaxed", "equal", "challenge", "sf"].map((m) => target(m, 1000)),
    ["850", "1000", "1150", null],
  );
  assert.equal(target("relaxed", 410), "400");
  assert.equal(target("challenge", 3190), "3190");
});
test("Schwächere Stufen verzeihen häufiger Fehler", () => {
  const v = variations();
  for (const [i, lan] of ["e2e4", "d2d4", "g2g4"].entries())
    v.add(
      `info depth 5 seldepth 8 multipv ${i + 1} score cp ${-i * 175} nodes 100 pv ${lan}`,
    );
  v.add("info depth 6 seldepth 9 multipv 1 score cp 2 nodes 300 pv e2e4");
  v.add("info depth 6 seldepth 9 multipv 2 score cp -5 nodes 310 pv d2d4");
  v.add("info depth 7 seldepth 10 multipv 1 score cp 5 nodes 320 pv e2e4");
  assert.equal(v.moves().length, 3);
  let seed = 5;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let prev = Infinity;
  for (const level of [400, 600, 800, 1000, 1200, 1320]) {
    const slips = Array.from({ length: 5000 }, () =>
      soften(level, "e2e4", v.moves(), random),
    ).filter((m) => m === "g2g4").length;
    assert.ok(slips < prev);
    prev = slips;
  }
  assert.equal(prev, 0);
});
test("Guide keeps only topic keys and prioritizes unlearned patterns", () => {
  const recent = topics([{ topic: "defend", fen: "discard", line: ["e2e4"] }, null, "protect", "protect", "invalid", "mate"]);
  assert.deepEqual(recent, ["defend", null, "protect", "protect", null]);
  assert.equal(recommend(recent, []).key, "protect");
  assert.equal(recommend(recent, ["protect"]).key, "defend");
  assert.equal(reviewTopic([{loss: 90000, danger: true}]), "defend");
  assert.equal(reviewTopic([{loss: 40}]), null);
  const g = new Chess();
  for (const move of ["f3","e5","g4","Qh4#"]) g.move(move);
  assert.equal(gameTopic(g.history({verbose:true}), "w"), "defend");
  assert.notEqual(gameTopic(g.history({verbose:true}), "b"), "defend");
});

for (const item of chapters) test("Guide · " + item.title, () => {
  const g = new Chess(item.fen);
  assert.equal(item.line.length, item.notes.length);
  for (const lan of item.line) {
    assert.ok(!g.isGameOver());
    assert.equal(g.move(lan).lan, lan);
  }
  if (item.key === "promotion") assert.ok(g.inCheck() && g.isAttacked("a7", "w"));
  if (item.key === "passant") assert.ok(!g.get("d5"));
  if (item.key === "pin") assert.equal(g.moves({square:"c6"}).length, 0);
});

test("Über 1000 Elo berücksichtigt Hugo bisherige Themen und gelöste Kapitel", () => {
  assert.equal(recommend(["protect"], [], 1000).key, "protect");
  assert.equal(recommend(["protect"], [], 1001).key, "defender");
  assert.equal(recommend(["mate"], [], 1250).key, "smother");
  assert.notEqual(recommend(["mate"], ["smother"], 1250).key, "smother");
});
test("Die neuen Mattaufgaben enden mit Matt, das Doppelschach hat zwei Angreifer", () => {
  for (const c of chapters.filter(c => ["defender","smother","anastasia","doubleCheck"].includes(c.key))) {
    const g = new Chess(c.fen);
    g.move(c.line[0]);
    if (c.key === "doubleCheck") assert.equal(g.attackers("e8","w").length, 2);
    else {
      g.move(c.line[1]);
      g.move(c.line[2]);
      assert.ok(g.isCheckmate());
    }
  }
});

import { identifyOpening, openings } from "./openings.js";
import { openingStories } from "./opening-stories.js";

test("Jede Eröffnung erklärt ihre Geschichte, ihren Plan und eine Gegenidee", () => {
  for (const { key } of openings) {
    for (const field of ["title", "story", "plan", "risk"])
      assert.ok(openingStories[key]?.[field]?.trim(), key + "." + field);
  }
});

test("Die Brettbilder der drei Varianten zeigen die angekündigten Angriffe", () => {
  for (const key of ["italian", "scotch", "london"]) {
    const { moves, focus } = openingStories[key].variation;
    const game = new Chess();
    for (const move of moves.split(" ")) game.move(move);
    assert.deepEqual(game.history(), moves.split(" "));
    assert.equal(game.turn(), "b");
    if (key === "italian") {
      assert.deepEqual(focus, ["f7", "d8", "h8"]);
      for (const square of ["d8", "h8"]) assert.ok(game.attackers(square, "w").includes("f7"));
      game.move("Kxf7");
      assert.equal(game.move("Qf3").san, "Qf3+");
    } else if (key === "scotch") {
      assert.deepEqual(focus, ["d4", "e5"]);
      assert.equal(game.get("e5").type, "n");
      assert.ok(game.attackers("e5", "w").includes("d4"));
    } else {
      assert.deepEqual(focus, ["f4", "b5", "c7"]);
      assert.deepEqual(game.attackers("c7", "w").sort(), ["b5", "f4"]);
      game.move("Na6");
      assert.ok(game.attackers("c7", "b").includes("a6"));
    }
  }
});

test("Beim Jerome-Gambit blockiert der Springer den Weg zum Läufer bis Sg6", () => {
  const chapter = openings.find(c => c.key === "jerome");
  const game = new Chess(chapter.fen);
  for (const move of chapter.line.slice(0, -2)) game.move(move);
  assert.ok(game.isCheck());
  assert.ok(game.attackers("e5", "w").includes("h5"));
  assert.ok(!game.attackers("c5", "w").includes("h5"));
  assert.deepEqual(chapter.arrows.at(-3), ["h5f7", "h5e5"]);
  assert.equal(game.move(chapter.line.at(-2)).san, "Ng6");
  assert.ok(game.attackers("c5", "w").includes("h5"));
});

test("Die Warnungen zum Egg-Gambit und zur Spanischen Partie lassen sich nachspielen", () => {
  const egg = openings.find(c => c.key === "egg");
  const game = new Chess(egg.fen);
  for (const move of egg.line) game.move(move);
  assert.equal(game.move("Qxh1").captured, "r");
  game.reset();
  for (const move of "e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 Nxe5 Qd4".split(" ")) game.move(move);
  for (const square of ["e4", "e5"]) assert.ok(game.attackers(square, "b").includes("d4"));
});

test("Eröffnungen erst erkennen, wenn die Zugfolge eindeutig ist", () => {
  for (const chapter of openings) {
    const prefix = chapter.signature;
    const parent = { evans: "italian", jerome: "italian", alien: "caro" }[chapter.key];
    assert.equal(identifyOpening(prefix.slice(0, -1))?.key, parent);
    assert.equal(identifyOpening(prefix), chapter);
    const position = new Chess(chapter.fen);
    assert.equal(chapter.line.length % 2, 1);
    const game = new Chess();
    if (position.turn() === "b") game.move("e4");
    for (const lan of chapter.line) game.move(lan);
    assert.equal(identifyOpening(game.history()), chapter);
  }
  assert.equal(identifyOpening(["e4","e5","Nf3","Nc6","Nc3"]), undefined);
});

import { patterns } from "./patterns.js";
test("Die Merkbilder zeigen nur die beabsichtigten Figuren der eigenen Seite", () => {
  for (const [i, c] of patterns.entries()) {
    const board = new Chess(c.fen);
    const side = board.turn();
    for (const move of c.line) board.move(move);
    assert.ok(c.pieces.every(p => p.color === side));
    assert.equal(c.pieces.map(p => p.type).join(""), ["ppnnbb","ppnnbb","pppp","pppp","ppppppbbnn"][i]);
    if (c.key === "longHorns") assert.ok(board.isAttacked("d8", "w"));
    if (c.key === "shortHorns") assert.ok(board.isAttacked("f7", "w"));
  }
});

import { traps } from "./traps.js";
test("Jede Abwehr verhindert das Matt der passenden Angriffsübung", () => {
  const defenses = traps.filter(c => c.failure);
  assert.equal(defenses.length, 3);
  for (const defense of defenses) {
    const attack = traps.find(c => c.key === defense.partner);
    assert.equal(attack.partner, defense.key);
    const safe = new Chess(defense.fen);
    const missed = new Chess(defense.fen);
    const attacker = new Chess(attack.fen);
    assert.notEqual(safe.turn(), attacker.turn());
    for (const move of defense.line) {
      safe.move(move);
      assert.ok(!safe.isGameOver());
      assert.ok(!safe.moves().some(san => san.endsWith("#")));
    }
    for (const move of defense.failure.line) missed.move(move);
    for (const move of attack.line) attacker.move(move);
    assert.ok(attacker.isCheckmate());
    assert.equal(missed.fen(), attacker.fen());
  }
});

import { academy, courses } from "./academy.js";
test("Meisterakademie hat fünf vollständige Kurse und eindeutige Fortschrittsschlüssel", () => {
  assert.equal(new Set(chapters.map(c => c.key)).size, chapters.length);
  assert.equal(academy.length, 50);
  for (const [i, [, elo]] of courses.entries()) {
    const group = academy.filter(c => c.course === i);
    assert.equal(group.length, 10);
    if (elo >= 1500) assert.equal(recommend([], [group[0].key], elo), group[1]);
  }
  for (const c of academy) {
    const g = new Chess(c.fen);
    const enemy = g.turn() === "w" ? "b" : "w";
    const king = g.board().flat().find(p => p?.color === enemy && p.type === "k");
    assert.ok(!g.isAttacked(king.square, g.turn()), c.key);
    assert.equal(c.line.length % 2, 1, c.key);
    assert.equal(c.arrows.length, c.line.length);
    for (const arrow of c.arrows.flat()) assert.match(arrow, /^[a-h][1-8][a-h][1-8]$/);
    for (const move of c.line) g.move(move);
    if (["boden","ladder","hook","backDoor","exchange","arabian","counter","rookOnly","quiet"]
      .includes(c.key.slice(8))) assert.ok(g.isCheckmate(), c.key);
    if (c.key === "academy-perpetual") assert.ok(g.isThreefoldRepetition());
    if (c.key === "academy-stalemateNet") {
      for (const reply of ["Qxf2","Kxf2"]) {
        g.move(reply);
        assert.ok(g.isStalemate());
        g.undo();
      }
    }
  }
});

import { attackMove, forcingMove } from "./attack.js";
import { classic } from "./engine.js";

test("Angreifer nutzen Matt für beide Farben und reagieren auf Verteidigung", () => {
  const game = new Chess();
  for (const move of ["f3", "e5", "g4"]) game.move(move);
  for (const style of ["attack", "wild", "hunter"]) {
    assert.equal(forcingMove(game, style), "d8h4");
    assert.equal(classic(game, "easy", style), "d8h4");
  }
  game.reset();
  for (const reply of ["e5", "Nc6", "g6", "d6"]) {
    game.move(forcingMove(game, "hunter"));
    game.move(reply);
  }
  assert.equal(game.move(forcingMove(game, "hunter")).san, "Qxf7#");
  game.undo();
  game.undo();
  game.move("Nf6");
  assert.equal(forcingMove(game, "hunter"), undefined);
});

test("Alien-Gambit: Erst das Opfer benennt die Variante, danach folgt die Springergabel", () => {
  const game = new Chess();
  for (const reply of ["c6", "d5", "dxe4", "Nf6", "h6"]) {
    game.move(forcingMove(game, "wild"));
    game.move(reply);
  }
  assert.equal(identifyOpening(game.history()).key, "caro");
  assert.equal(forcingMove(game, "attack"), undefined);
  assert.equal(game.move(forcingMove(game, "wild")).san, "Nxf7");
  const chapter = identifyOpening(game.history());
  assert.equal(chapter.key, "alien");
  assert.deepEqual(game.history(), chapter.signature);
  assert.ok(["d8", "h8"].every(s => game.attackers(s, "w").includes("f7")));
  game.move("Kxf7");
  assert.deepEqual(game.getCastlingRights("b"), { k: false, q: false });
  assert.equal(game.move(forcingMove(game, "wild")).san, "Nf3");
  game.move("Bg4");
  assert.equal(game.move(chapter.line[14]).san, "Ne5+");
  assert.ok(["f7", "g4"].every(s => game.attackers(s, "w").includes("e5")));
  for (const move of chapter.line.slice(15)) game.move(move);
  assert.equal(game.history().at(-1), "Qxg4");

  const other = new Chess();
  for (const san of "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Ng5 e6".split(" ")) other.move(san);
  assert.equal(forcingMove(other, "wild"), undefined);
  assert.equal(identifyOpening(other.history()).key, "caro");
});

test("Wild variiert Gambits und riskiert Material für Schach, aber kein bekanntes Matt", () => {
  const game = new Chess();
  game.move("e4");
  game.move("e5");
  assert.equal(forcingMove(game, "wild", () => 0), "f2f4");
  assert.equal(forcingMove(game, "wild", () => 0.9), "d2d4");
  for (const move of ["Nf3", "Nc6", "Bc4", "Bc5"]) game.move(move);
  const fen = game.fen();
  const pick = (style, score) => attackMove(game, "e1g1", [
    { lan: "e1g1", score: 0 }, { lan: "c4f7", score },
  ], style, () => 0.5);
  assert.equal(pick("wild", -175), "c4f7");
  assert.equal(pick("attack", -175), "e1g1");
  assert.equal(pick("attack", -10), "c4f7");
  assert.equal(pick("wild", -9998), "e1g1");
  assert.equal(pick("attack", 9998), "c4f7");
  assert.equal(game.fen(), fen);
});

import { analyse } from "./analysis.js";
import { limits, search, stop } from "./engine.js";

test("Stockfish läuft in einem Worker weiter und erholt sich nach Fehlern", async () => {
  const workers = [];
  let blocked = false;
  globalThis.Worker = class {
    constructor() {
      if (blocked) throw new Error("blocked");
      this.sent = [];
      workers.push(this);
    }
    postMessage(m) {
      this.sent.push(m);
    }
    terminate() {
      this.dead = true;
    }
    emit(data) {
      this.onmessage({ data });
    }
  };
  Object.assign(limits, { boot: 1000, wait: 20, think: 20 });
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  const moves = [];
  const done = (m) => moves.push(m);
  const game = new Chess();

  search(game, "1500", done);
  const w = workers[0];
  assert.deepEqual(w.sent, ["uci"]);
  w.emit("uciok");
  assert.ok(w.sent.includes("setoption name UCI_LimitStrength value true"));
  assert.ok(w.sent.includes("setoption name UCI_Elo value 1500"));
  assert.ok(w.sent.includes("setoption name MultiPV value 1"));
  w.emit("bestmove e2e4 ponder e7e5");
  assert.deepEqual(moves, ["e2e4"]);

  // A hint reuses the worker with unlimited strength.
  let from = w.sent.length;
  search(game, null, done);
  assert.equal(workers.length, 1);
  const hint = w.sent.slice(from);
  assert.equal(hint[0], "ucinewgame");
  assert.ok(hint.includes("setoption name UCI_LimitStrength value false"));
  assert.ok(!hint.some((c) => c.includes("UCI_Elo")));
  assert.equal(hint.at(-1), "go movetime 350");

  // A cancelled search ends with "stop" and its late bestmove is ignored.
  stop();
  assert.equal(w.sent.at(-1), "stop");
  search(game, "2000", done);
  assert.equal(w.sent.at(-1), "stop");
  w.emit("bestmove a2a3");
  assert.equal(w.sent.at(-1), "go movetime 600");
  assert.deepEqual(moves, ["e2e4"]);
  w.emit("bestmove d2d4");
  assert.deepEqual(moves, ["e2e4", "d2d4"]);

  // A hanging search falls back once and the next move gets a fresh worker.
  search(game, "1500", done);
  await pause(40);
  assert.deepEqual(moves.at(-1), null);
  assert.ok(w.dead);
  search(game, "1500", done);
  assert.equal(workers.length, 2);

  // A slow start only skips this move; the worker keeps loading.
  const before = moves.length;
  await pause(40);
  assert.equal(moves.length, before + 1);
  assert.equal(moves.at(-1), null);
  assert.ok(!workers[1].dead);
  workers[1].emit("uciok");
  from = workers[1].sent.length;
  search(game, "1500", done);
  assert.equal(workers[1].sent.at(-1), "go movetime 600");
  workers[1].emit("bestmove g1f3");
  assert.equal(moves.at(-1), "g1f3");

  // The analysis resets the options and a game search cancels it cleanly.
  const failed = [];
  const lines = [{ lan: "e2e4" }];
  analyse(lines, () => {}, () => {}, () => failed.push(true));
  const a = workers[1].sent.slice(from + 1);
  assert.ok(a.includes("setoption name UCI_LimitStrength value false"));
  assert.ok(a.includes("setoption name MultiPV value 1"));
  search(game, "1500", done);
  assert.deepEqual(failed, []);
  await pause(1);
  assert.deepEqual(failed, [true]);
  workers[1].emit("bestmove e2e4");
  workers[1].emit("bestmove c2c4");
  assert.equal(moves.at(-1), "c2c4");

  let scores;
  analyse([...lines, { lan: "e7e5" }], () => {}, (r) => (scores = r), () => failed.push(true));
  for (const n of [30, -20]) {
    workers[1].emit("info depth 12 score cp " + n + " nodes 1 pv e2e4 e7e5");
    workers[1].emit("bestmove e2e4");
  }
  assert.deepEqual(scores.map((s) => s.score), [30, -20]);
  assert.ok(workers[1].sent.includes("position startpos moves e2e4"));
  assert.deepEqual(failed, [true]);

  // A stuck search from a cancelled game restarts the worker for the next one.
  limits.wait = 1000;
  search(game, "1500", done);
  stop();
  search(game, "1500", done);
  const count = moves.length;
  await pause(40);
  assert.equal(moves.length, count);
  assert.equal(workers.length, 3);
  assert.ok(workers[1].dead);
  workers[2].emit("uciok");
  assert.equal(workers[2].sent.at(-1), "go movetime 600");
  workers[2].emit("bestmove b1c3");
  assert.equal(moves.at(-1), "b1c3");

  // A worker that cannot start never blocks the game.
  workers[2].emit("bogus");
  blocked = true;
  stop();
  workers[2].onerror();
  search(game, "1500", done);
  await pause(5);
  assert.equal(moves.at(-1), null);
  delete globalThis.Worker;
});

test("Angriff und Wild nutzen Figurengewinne auch jenseits der Elo-Bremse", () => {
  for (const [line, quiet, take] of [
    ["e4 e5 Nf3 Nc6 Bc4 Nd4 Nxd4", "d7d5", "e5d4"],
    ["e4 e5 Nf3 Qh4", "f3e5", "f3h4"],
    ["e4 e5 Qh5 Nc6 Qxe5+", "d8e7", "c6e5"],
  ]) {
    const game = new Chess();
    for (const san of line.split(" ")) game.move(san);
    for (const style of ["attack", "wild"]) {
      const pool = [{ lan: quiet, score: -457 }, { lan: take, score: -109 }];
      assert.equal(attackMove(game, quiet, pool, style), take);
      assert.equal(attackMove(game, quiet, pool.slice(1), style), take);
      pool[1].score = -9998;
      assert.equal(attackMove(game, quiet, pool, style), quiet);
    }
    assert.equal(game.history().join(" "), line);
  }
});

test("Wild setzt den Läufer mit einem Bauern unter Druck und erkennt die Rücknahme", () => {
  const game = new Chess();
  for (const san of "e4 e5 Nf3 Nc6 Bc4 Bc5".split(" ")) game.move(san);
  const pool = [{ lan: "e1g1", score: 40 }, { lan: "d2d4", score: -20 }];
  assert.equal(attackMove(game, "e1g1", pool, "wild", () => 0.5), "d2d4");
  assert.equal(attackMove(game, "e1g1", pool, "attack"), "e1g1");
  const trade = new Chess();
  for (const san of "e4 e5 Nf3 Nc6 Bb5 a6".split(" ")) trade.move(san);
  assert.equal(attackMove(trade, "b5a4", [
    { lan: "b5a4", score: 0 }, { lan: "b5c6", score: 120 },
  ], "wild", () => 0), "b5a4");
});

import { forecast, standing } from "./standing.js";
test("Spielstand bleibt aus eigener Sicht und die Vorschau ist keine Buchung", () => {
  assert.deepEqual(forecast(1000, 850), [9, -7, -23]);
  assert.deepEqual(forecast(1250, 1250), [16, 0, -16]);
  assert.equal(standing(-59, "b", "b").short, "Gleichauf");
  assert.equal(standing(230, "b", "b").short, "Du führst");
  assert.equal(standing(-230, "w", "b").short, "Du führst");
  assert.equal(standing(230, "b", "w").short, "Im Rückstand");
  assert.equal(standing(-9998, "b", "b").detail, "Weiß kann mattsetzen.");
});

import { compareGoal, worthReviewing } from "./goal.js";

test("Ziel-Elo ändert die Empfindlichkeit, nicht die Spielstärke", () => {
  const profile = fresh("1".repeat(32), "Mia", 1);
  assert.equal(normalize({...profile, goalElo: undefined}).goalElo, 0);
  change([profile], { kind: "edit", id: profile.id, key: "goalElo", value: 1700 });
  assert.equal(profile.goalElo, 1700);
  assert.equal(profile.elo, 1000);
  assert.ok(!validProfile({...profile, goalElo: 2550}));
  assert.equal(worthReviewing(1300, 50, -50), false);
  assert.equal(worthReviewing(1700, 50, -50), true);
  assert.equal(worthReviewing(1700, 900, 800), false);
  assert.equal(worthReviewing(1700, -30, 50), false);
});

test("Zieltraining zeigt Mattgefahr und eine Abwehr, ohne den Zug zu übernehmen", () => {
  const game = new Chess();
  for (const lan of ["f3", "e5"]) game.move(lan);
  const fen = game.fen();
  const move = game.move("g4");
  const best = {line:["g2g3"], score:-50};
  const reply = {line:["d8h4"], score:99999};
  const report = compareGoal(1700, move, best, reply);
  assert.match(report.text, /Matt.*h4/);
  assert.deepEqual(report.arrows, ["d8h4"]);
  assert.deepEqual(report.alternative.arrows, ["g2g3"]);
  assert.equal(report.alternative.board.fen(), fen);
  assert.equal(compareGoal(1700, move, {line:[move.lan], score:0}, reply), undefined);
  const miss = compareGoal(1700, game.move("Nc6"), reply, {line:["e2e4"],score:-850});
  assert.match(miss.text, /sofort matt/);
  assert.match(miss.alternative.text, /Schachmatt/);
  game.undo();
  assert.equal(compareGoal(1700, game.move("Qh4#"), reply), undefined);
});

import { readPractice, observeMove, practiceTip } from "./game-topics.js";
test("Hugo zählt ein Thema nur einmal je Computerpartie", () => {
  const record = readPractice({games:[["unknown", "defend", "defend"], null], now: {bad:-1}});
  assert.equal(practiceTip(record), undefined);
  const g = new Chess();
  for (const move of ["f3","e5","g4","Qh4#"]) observeMove(record,g,g.move(move),"w");
  assert.deepEqual(record.now, {defend:3});
  assert.equal(practiceTip(record).key,"defend");
  assert.match(practiceTip(record).why,/In 2/);
  assert.equal(readPractice({games:Array(10).fill(["mate"])}).games.length,7);
});
test("Hugo erkennt übersehenes Matt, freie Figuren, Entwicklung und Umwandlung", () => {
  for (const [fen, side, moves, key] of [
    [undefined, "b", ["f3","e5","g4","Nc6"], "mate"],
    ["r6k/8/8/B7/8/8/5PP1/6K1 w - - 0 1","w",["g3","Rxa5"],"protect"],
    [undefined, "w", ["a3","e5","a4","d5","h3","Nc6","h4","Nf6","g3","Bd6","g4"],"center"],
    ["8/8/8/8/8/4k3/p7/7K b - - 0 1","w",["a1=Q+"],"academy-blockade"],
  ]) {
    const record = readPractice({games:[[key]]});
    const board = new Chess(fen);
    for (const move of moves) observeMove(record,board,board.move(move),side);
    const tip = practiceTip(record);
    assert.equal(tip?.key,key);
    assert.equal(chapters.find(c=>c.key===key).title,tip.title);
  }
});
