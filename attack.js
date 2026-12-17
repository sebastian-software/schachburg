import { Chess } from "chess.js";

// Exact lines only. As soon as the other player deviates the engine takes over.
const hunt = new Map([
  ["", ["e2e4"]],
  ["e4 e5", ["f1c4"]],
  ["e4 e5 Bc4 Nc6", ["d1h5"]],
  ["e4 e5 Bc4 Bc5", ["d1h5"]],
  ["e4 e5 Bc4 Nc6 Qh5 g6", ["h5f3"]],
  ["e4", ["e7e5"]],
  ["f3", ["e7e5"]],
  ["g4", ["e7e5"]],
]);

// Accept real opening risk in exchange for open lines and quick development.
const gambits = new Map([
  ["", ["e2e4"]],
  ["e4 e5", ["f2f4", "d2d4"]], // King's Gambit or Danish Gambit
  ["e4 e5 f4 exf4", ["g1f3", "f1c4"]],
  ["e4 e5 d4 exd4", ["c2c3"]],
  ["e4 e5 d4 exd4 c3 dxc3", ["f1c4"]],
  ["e4 e5 d4 exd4 c3 dxc3 Bc4 cxb2", ["c1b2"]],
  ["e4 c5", ["d2d4"]],
  ["e4 c5 d4 cxd4", ["c2c3"]], // Smith-Morra
  ["e4", ["e7e5"]],
  ["e4 e5 Nf3", ["f7f5", "d7d5"]], // Latvian or Elephant Gambit
  ["e4 e5 Bc4", ["b7b5"]],
  ["d4", ["e7e5", "g8f6"]],
  ["d4 Nf6 c4", ["e7e5"]],
  ["f4", ["e7e5"]],
]);

export function forcingMove(game, style, random = Math.random) {
  const legal = game.moves({ verbose: true });
  const mate = legal.find(m => m.san.endsWith("#"));
  if (mate) return mate.lan;
  const book = style === "hunter" ? hunt : style === "wild" ? gambits : null;
  if (!book || game.moveNumber() > 5) return;
  const line = book.get(game.history().join(" "));
  if (!line) return;
  const choice = line[Math.floor(random() * line.length)];
  return legal.find(m => m.lan === choice)?.lan;
}

// Count attacks on the squares around the enemy king. Compare before and
// after to include discovered attacks by pieces that didn't move.
export function pressure(board, side) {
  const king = board.findPiece({ type: "k", color: side === "w" ? "b" : "w" })[0];
  let total = 0;
  for (const file of "abcdefgh") {
    if (Math.abs(file.charCodeAt(0) - king.charCodeAt(0)) > 1) continue;
    for (let rank = Math.max(1, +king[1] - 1); rank <= Math.min(8, +king[1] + 1); rank++) {
      const square = file + rank;
      if (square !== king) total += board.attackers(square, side).length;
    }
  }
  return total;
}

export function initiative(board, move, before, style, random = Math.random) {
  const gain = pressure(board, move.color) - before;
  const check = move.san.includes("+");
  const bonus = 20 * gain + (check ? 34 : 0) +
    (move.captured ? 23 : 0) + (move.promotion ? 15 : 0);
  if (style !== "wild") return bonus;
  // A piece offered with check or mounting pressure makes a bolder line.
  // Vary the appetite for risk so the same position can play out differently.
  const offer = (check || gain > 0) && board.isAttacked(move.to, board.turn());
  return (bonus * 2 + (offer ? 135 : 0)) * (0.7 + random() * 0.8);
}

export function attackMove(game, native, moves, style, random = Math.random) {
  if (!moves.length) return native;
  const best = moves.reduce((a, b) => a.score >= b.score ? a : b);
  // UCI mate scores are encoded near +/-10000. Never trade a forced win
  // for a flashy check, or accelerate a forced loss.
  if (Math.abs(best.score) > 9000) return best.lan;
  const hunter = style === "hunter";
  const baseline = hunter ? best : moves.find(m => m.lan === native);
  if (!baseline) return native;
  if (baseline.score < -9000) return best.lan;
  const risk = style === "wild" ? 320 : hunter ? 35 : 85;
  const board = new Chess(game.fen());
  const before = pressure(board, board.turn());
  let pick = baseline.lan, high = -Infinity;
  for (const { lan, score } of moves) {
    // At a training level keep the handicap. Vary how much evaluation the
    // opponent can give up for initiative independently of the Elo setting.
    if (score < -9000 || score < baseline.score - risk ||
        (!hunter && score > baseline.score + 75)) continue;
    const move = board.move(lan);
    const rank = score + initiative(board, move, before, style, random);
    board.undo();
    if (rank > high) {
      high = rank;
      pick = lan;
    }
  }
  return pick;
}
