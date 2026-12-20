// Offline only. Use chess.js's internal move stack for the exhaustive search
// to skip SAN formatting and position copies at every node.
import { Chess } from "chess.js";
import { writeFileSync } from "node:fs";

let seed = 19386;
const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 2**32;
const pick = a => a[Math.floor(random() * a.length)];
const square = i => "abcdefgh"[i & 7] + (8 - (i >> 4));
const lan = m => square(m.from) + square(m.to) + (m.promotion || "");

function play() {
  const g = new Chess(), history = [];
  for (let i = 0; i < 145; ++i) {
    const moves = g._moves();
    if (!moves.length) return g.isCheckmate() ? history : [];
    if (g.isInsufficientMaterial()) break;
    const checks = [];
    for (const m of moves) {
      g._makeMove(m);
      if (g.isCheck()) {
        checks.push(m);
        if (g.isCheckmate()) return [...history, g._undoMove()];
      }
      g._undoMove();
    }
    const captures = moves.filter(m => m.captured);
    const move = pick(checks.length && random() < .32 ? checks :
      captures.length && random() < .53 ? captures : moves);
    history.push(move);
    g._makeMove(move);
  }
  return [];
}

function solve(g, limit) {
  const memo = new Map();
  // True if the attacker can force mate against every reply.
  function wins(n) {
    const key = g.hash() + ":" + n;
    if (memo.has(key)) return memo.get(key);
    for (const m of g._moves({legal:false})) {
      g._makeMove(m);
      const ok = (n > 1 || g.isCheck()) && !g._isKingAttacked(m.color) && !escape(n);
      g._undoMove();
      if (ok) { memo.set(key, true); return true; }
    }
    memo.set(key, false);
    return false;
  }
  function escape(n) {
    const replies = g._moves();
    if (!replies.length) return !g.isCheck();
    return replies.some(r => {
      if (n === 1) return true;
      g._makeMove(r);
      const safe = !wins(n - 1);
      g._undoMove();
      return safe;
    });
  }
  // Store every successful choice and every legal defence. For a mistake,
  // keep one refutation so Hugo can demonstrate the escape on the board.
  function tree(n) {
    const good = {}, bad = {};
    for (const m of g._moves()) {
      g._makeMove(m);
      const replies = g._moves();
      if (!replies.length) {
        if (g.isCheck()) good[lan(m)] = {};
        else bad[lan(m)] = null;
      } else {
        const refutation = replies.find(r => {
          g._makeMove(r);
          const safe = n === 1 || !wins(n - 1);
          g._undoMove();
          return safe;
        });
        if (refutation) bad[lan(m)] = lan(refutation);
        else {
          const answers = good[lan(m)] = {};
          for (const r of replies) {
            g._makeMove(r);
            answers[lan(r)] = tree(n - 1);
            g._undoMove();
          }
        }
      }
      g._undoMove();
    }
    return {good, bad};
  }
  if (limit > 1 && wins(limit - 1)) return;
  if (!wins(limit)) return;
  return tree(limit);
}

const tasks = [];
const counts = [0,0,0,0];
for (let i = 0; Math.min(...counts.slice(1)) < 24; ++i) {
  const moves = play();
  if (!moves.length) continue;
  for (const n of [3,2,1]) {
    if (counts[n] >= 24 || moves.length < n * 2) continue;
    const g = new Chess();
    for (const m of moves.slice(0, 1 - n * 2)) g._makeMove(m);
    if (g.isCheck() || g._moves().length > 40 || g._halfMoves > 80) continue;
    const fen = g.fen();
    const solution = solve(g, n);
    if (!solution || Object.keys(solution.good).length > 3 || JSON.stringify(solution).length > 6000) continue;
    tasks.push({fen,n,...solution});
    counts[n]++;
    console.log(i, counts, fen);
    break;
  }
}
writeFileSync("mates.json", "[\n" + tasks.map(t => JSON.stringify(t)).join(",\n") + "\n]\n");
