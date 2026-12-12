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
