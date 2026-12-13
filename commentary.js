import { Chess } from "chess.js";
import { value } from "./engine.js";

// Only comment on verifiable events. A running clock never gets hints about
// the next move. Avoid calling an exchange or a sacrifice a mistake.
export function reaction(game, m, { human, tutor, level }) {
  const local = level === "two" || human === m.color;
  if (game.isCheckmate()) return local ? "mate" : "lost";
  if (game.isGameOver()) return;
  const previous = game.history({ verbose: true }).at(-2);
  if (m.captured === "q" && previous?.captured === "q" && previous.to === m.to)
    return "trade";
  const replies = game.moves({ verbose: true });
  const recapture = replies.some((r) => r.to === m.to && r.captured);
  if (!local) {
    if (
      value[m.captured] >= 3 &&
      !recapture &&
      !previous?.captured &&
      previous?.to === m.to
    )
      return "drop";
    return;
  }
  if (replies.some((r) => r.san.endsWith("#")))
    return tutor ? "danger" : undefined;
  const before = new Chess(m.before);
  const loose = (board, square) =>
    board.isAttacked(square, game.turn()) && !board.isAttacked(square, m.color);
  const threatened = replies.find(
    (r) =>
      value[r.captured] >= 3 &&
      loose(game, r.to) &&
      (r.to === m.to || !loose(before, r.to)) &&
      !(value[m.captured] >= value[r.captured]),
  );
  if (threatened) return tutor ? threatened.captured : undefined;
  if (m.isKingsideCastle() || m.isQueensideCastle()) return "castle";
  if (m.promotion && !recapture) return "promotion";
  if (!recapture && value[m.captured] >= 3 && !previous?.captured)
    return m.captured === "q" ? "queen" : "win";
  if (!recapture && m.piece === "n") {
    const hits = game
      .board()
      .flat()
      .filter(
        (p) =>
          p?.color === game.turn() &&
          (p.type === "k" || value[p.type] >= 3) &&
          game.attackers(p.square, m.color).includes(m.to),
      );
    if (hits.length >= 2)
      return hits.some((p) => p.type === "k") ? "fork" : "double";
  }
  if (
    !recapture &&
    value[m.piece] >= 3 &&
    loose(before, m.from) &&
    previous &&
    !new Chess(previous.before).isAttacked(m.from, game.turn())
  )
    return "escape";
}

export function thinkingPause(ready, speak) {
  let timer,
    reminded = false;
  function reset(newTurn = false) {
    clearTimeout(timer);
    if (newTurn) reminded = false;
    if (!reminded && ready())
      timer = setTimeout(() => {
        if (!ready()) return;
        reminded = true;
        speak();
      }, 45000);
  }
  return reset;
}
