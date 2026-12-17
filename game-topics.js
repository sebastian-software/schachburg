import { Chess } from "chess.js";

// Kept apart from the lesson catalogue so a finished game can log its topic
// without loading the school. A training suggestion, never a verdict on a
// sacrifice.
export function gameTopic(moves, side) {
  const opponent = moves.filter((m) => m.color !== side);
  if (opponent.at(-1)?.san.endsWith("#")) return "defend";
  if (opponent.some((m) => m.captured && m.captured !== "p" &&
    !new Chess(m.after).moves({ verbose: true }).some((r) => r.captured && r.to === m.to)))
    return "protect";
  const opening = moves.filter((m) => m.color === side).slice(0, 10);
  if (opening.length >= 6 && !opening.slice(0, 6).some((m) => ["b","n"].includes(m.piece)))
    return "center";
  if (opening.length === 10 && !opening.some((m) => m.san.startsWith("O-O")))
    return "castle";
  return null;
}

export function reviewTopic(items) {
  const key = items.reduce((best, item) =>
    item.loss >= 100 && (!best || item.loss > best.loss) ? item : best, null);
  if (!key) return null;
  if (key.danger) return "defend";
  if (key.attack) return "mate";
  if (key.consequence?.length >= 2) {
    const board = new Chess(key.fen);
    const move = board.move(key.consequence[0]);
    const reply = board.move(key.consequence[1]);
    if (!move.captured && gameTopic([reply], move.color) === "protect") return "protect";
  }
  return "tactics";
}
