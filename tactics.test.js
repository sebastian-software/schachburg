import { test } from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import {
  tasks,
  taskAt,
  solution,
  evaluate,
  mark,
  recommend,
} from "./tactics.js";
import { readFileSync } from "node:fs";
test("Jede Aufgabe und ihr Spiegelbild sind legal und lösbar", () => {
  assert.equal(tasks.length, 33);
  for (const [i] of tasks.entries())
    for (const flip of [true, false]) {
      const t = taskAt(i, flip);
      const b = new Chess(t.fen);
      const pieces = b.board().flat().filter(Boolean);
      assert.ok(
        !b.isAttacked(
          pieces.find((p) => p.color === "b" && p.type === "k").square,
          "w",
        ),
        i,
      );
      assert.equal(b.inCheck(), i === 30 || i === 31, i);
      if (["spot", "guard", "escape"].includes(t.kind)) {
        assert.deepEqual(
          pieces
            .filter((p) => p.color === "w" && b.isAttacked(p.square, "b"))
            .map((p) => p.square),
          [t.focus],
          i,
        );
        assert.ok(!b.isAttacked(t.focus, "w"));
      }
      assert.match(solution(t, b), /^[a-h][1-8][a-h][1-8]$/, i);
      if (t.kind === "spot") continue;
      for (const move of b.moves({ verbose: true })) {
        const result = evaluate(t, b, move);
        const position = new Chess(t.fen);
        position.move(move);
        if (result.reply) position.move(result.reply);
        if (!result.ok) continue;
        if (["guard", "fork", "banana"].includes(t.kind)) {
          const second = solution(t, position, 1);
          assert.ok(second, i);
          const r = evaluate(t, position, second, 1);
          assert.ok(r.ok);
          position.move(second);
          if (t.kind === "banana") {
            position.move(r.reply);
            assert.ok(solution(t, position, 2));
          }
        }
      }
    }
});
test("Gabel mit Turmgewinn, zwei sichere Deckungen und eine Falle", () => {
  const guard = taskAt(10);
  const board = new Chess(guard.fen);
  for (const lan of ["a2a4", "a2d2"]) assert.ok(evaluate(guard, board, lan).ok);
  const trap = taskAt(16);
  const result = evaluate(trap, new Chess(trap.fen), "c3e4");
  assert.ok(!result.ok);
  assert.match(result.reply.lan, /^[df]5e4$/);
  const fork = taskAt(20),
    b = new Chess(fork.fen);
  b.move("d5c7");
  b.move("e8f8");
  assert.ok(!evaluate(fork, b, "c7d5", 1).ok);
  assert.ok(evaluate(fork, b, "c7a8", 1).ok);
});
test("Sterne werden nur einmal vergeben, Hilfen führen zur Wiederholung", () => {
  const p = { stars: [], retry: [] };
  mark(p, 0, false, true);
  assert.equal(p.stars.length, 0);
  mark(p, 0, true, true);
  assert.equal(recommend(p, 0), 1);
  assert.equal(recommend(p), 0);
  mark(p, 0, true, false);
  assert.equal(recommend(p), 1);
  assert.deepEqual(p.stars, [0]);
  mark(p, 30, true, false);
  assert.deepEqual(p.stars, [0]);
});
test("Zu jedem Sprechtext gehört ein Offline-Clip", () => {
  const texts = JSON.parse(readFileSync("hugo.json"));
  for (const key of Object.keys(texts))
    assert.ok(readFileSync("public/hugo-" + key + ".ogg").includes("OpusHead"), key);
});
