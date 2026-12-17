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
import { validProfile, fresh, change } from "./backend/model.js";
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
test("Eröffnungen erst erkennen, wenn die Zugfolge eindeutig ist", () => {
  for (const chapter of openings) {
    const prefix = chapter.signature;
    assert.equal(identifyOpening(prefix.slice(0, -1)), undefined);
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
