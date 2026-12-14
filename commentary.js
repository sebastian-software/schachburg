import { Chess } from "chess.js";
import { value } from "./engine.js";

// A shared board has two players. Only address one side in a computer game.
export function resultComment(game, { human, level }, expired, timeWinner) {
  const shared = level === "two";
  if (expired) {
    if (!timeWinner) return "timeDraw";
    if (shared) return timeWinner === "w" ? "timeWhite" : "timeBlack";
    return timeWinner === human ? "timeWin" : "timeLoss";
  }
  if (game.isCheckmate()) {
    if (shared) return game.turn() === "w" ? "blackMate" : "whiteMate";
    return game.turn() === human ? "lost" : "mate";
  }
  if (game.isStalemate()) return "stalemate";
  if (game.isThreefoldRepetition()) return "repetition";
  if (game.isInsufficientMaterial()) return "materialDraw";
  if (game.isDraw()) return "fiftyMoves";
}

// Only comment on verifiable events. A running clock never gets hints about
// the next move. Avoid calling an exchange or a sacrifice a mistake.
export function reaction(game, m, { human, tutor, level }) {
  const local = level === "two" || human === m.color;
  if (game.isGameOver()) return resultComment(game, { human, level });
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

// Describe opposing tactics without praising the computer or giving hints.
export function highlight(game, move, prefs) {
  if (game.isGameOver()) return resultComment(game, prefs);
  const opponent = prefs.level !== "two" && move.color !== prefs.human;
  if (opponent && move.promotion) return "opponentPromotion";
  if (move.promotion) return move.promotion === "q" ? "promotion" : "under";
  if (move.isEnPassant()) return opponent ? undefined : "ep";
  if (game.inCheck()) {
    const king = game
      .board()
      .flat()
      .find((p) => p?.color === game.turn() && p.type === "k");
    if (game.attackers(king.square, move.color).length > 1)
      return "doubleCheck";
    if (move.piece === "n") {
      const targets = game
        .board()
        .flat()
        .filter(
          (p) =>
            p?.color === game.turn() &&
            ["q", "r"].includes(p.type) &&
            game.attackers(p.square, move.color).includes(move.to),
        );
      if (opponent && targets.length) return "opponentFork";
      if (targets.some((p) => p.type === "q")) return "royal";
      if (targets.length) return "fork";
    }
  }
  if (move.captured === "q") {
    const previous = game.history({ verbose: true }).at(-2);
    if (
      move.piece === "q" &&
      game.moves({ verbose: true }).some((r) => r.to === move.to && r.captured)
    )
      return;
    if (previous?.captured === "q" && previous.to === move.to) return;
    return opponent ? "queenLost" : "queen";
  }
  if (!opponent && move.piece === "p" && move.captured === "r") return "sacrifice";
}

// Only the current position may speak. Never queue ordinary commentary.
export function matchSpeech(voice, now = () => performance.now()) {
  let timer,
    last = -Infinity;
  const heard = new Set();
  function cancel() {
    clearTimeout(timer);
  }
  function reset() {
    cancel();
    last = -Infinity;
    heard.clear();
  }
  function say(text, key, final = false) {
    if (voice.busy && final) {
      voice.whenFinished(() => say(text, key, true));
      return;
    }
    if (
      voice.busy ||
      (!final && now() - last < 6500) ||
      (key && heard.has(key))
    )
      return;
    if (key) heard.add(key);
    last = now();
    voice.play(null, text);
  }
  function suggest(text, eligible, once) {
    cancel();
    timer = setTimeout(() => {
      if (eligible()) say(text, once ? text : null);
    }, 2500);
  }
  return { cancel, reset, say, suggest };
}
