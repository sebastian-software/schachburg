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
