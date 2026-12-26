import { Chess } from "chess.js";

export const value = { p: 1, b: 3, n: 3, r: 5, q: 9, k: 0 };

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
  // Alien Gambit against Caro-Kann. Bring the second knight into play
  // only if Black accepts the sacrifice.
  ["e4 c6", ["d2d4"]],
  ["e4 c6 d4 d5", ["b1c3"]],
  ["e4 c6 d4 d5 Nc3 dxe4", ["c3e4"]],
  ["e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6", ["e4g5"]],
  ["e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Ng5 h6", ["g5f7"]],
  ["e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Ng5 h6 Nxf7 Kxf7", ["g1f3"]],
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
  if (!book || game.moveNumber() > 7) return;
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

// A knight for a rook still wins material. Check every legal reply, including
// a capture elsewhere or a promotion, before calling something a free piece.
export function gainAfterReply(board, move) {
  const taken = value[move.captured] ?? 0;
  if (taken < 3) return 0;
  const replies = board.moves({ verbose: true });
  if (!replies.length) return 0;
  let cost = 0;
  for (const reply of replies) {
    if (reply.san.endsWith("#")) return 0;
    cost = Math.max(cost, (value[reply.captured] ?? 0) +
      (reply.promotion ? value[reply.promotion] - 1 : 0));
  }
  return Math.max(0, taken - cost);
}

// Look for a move that makes the opponent save a piece. A fork counts
// both targets. A defended queen is still a good target for a knight.
function threats(board, move) {
  const piece = value[move.promotion ?? move.piece];
  let bonus = 0;
  for (const target of board.board().flat()) {
    if (!target || target.color === move.color || value[target.type] < 3) continue;
    if (piece >= value[target.type] && board.isAttacked(target.square, target.color)) continue;
    if (board.attackers(target.square, move.color).includes(move.to))
      bonus += 12 + value[target.type] * 4;
  }
  return bonus;
}

export function initiative(board, move, before, style, random = Math.random) {
  const gain = pressure(board, move.color) - before;
  const check = move.san.includes("+");
  const bonus = 20 * gain + (check ? 34 : 0) +
    (move.captured ? 15 + 8 * value[move.captured] : 0) + (move.promotion ? 15 : 0);
  if (style === "hunter") return bonus;
  const chase = threats(board, move);
  if (style !== "wild") return bonus + chase;
  const offer = (check || gain > 0) && board.isAttacked(move.to, board.turn());
  return (bonus * 2 + chase * 3 + (offer ? 135 : 0)) * (0.7 + random() * 0.8);
}

export function attackMove(game, native, moves, style, random = Math.random) {
  if (!moves.length) return native;
  const best = moves.reduce((a, b) => a.score >= b.score ? a : b);
  // UCI mate scores are encoded near +/-10000. Never trade a forced win
  // for a flashy check, or accelerate a forced loss.
  if (Math.abs(best.score) > 9000) return best.lan;
  const hunter = style === "hunter";
  const baseline = hunter ? best : moves.find(m => m.lan === native) ?? best;
  if (baseline.score < -9000) return best.lan;
  const risk = style === "wild" ? 320 : hunter ? 35 : 85;
  const board = new Chess(game.fen());
  const before = pressure(board, board.turn());
  let pick = baseline.lan, high = -Infinity;
  let prize, prizeScore = -Infinity;
  for (const { lan, score } of moves) {
    if (score < -9000 || score < baseline.score - risk) continue;
    const move = board.move(lan);
    // Inspect obvious wins BEFORE applying the training handicap. Stockfish
    // can still veto bait that loses the game a few moves down the line.
    if (!hunter && score >= best.score - (style === "wild" ? 160 : 75)) {
      const net = gainAfterReply(board, move);
      const reward = score + net * 50;
      if (net >= 2 && reward > prizeScore) {
        prize = lan;
        prizeScore = reward;
      }
    }
    if (hunter || score <= baseline.score + 75) {
      const rank = score + initiative(board, move, before, style, random);
      if (rank > high) {
        high = rank;
        pick = lan;
      }
    }
    board.undo();
  }
  return prize ?? pick;
}
