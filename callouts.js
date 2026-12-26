import { Chess } from "chess.js";
import { gainAfterReply, value } from "./attack.js";
import comments from "./reactions.json" with { type: "json" };

// Keep cues short enough to hear while playing. All are in the offline pack.
export function calloutsActive(prefs) {
  return prefs.tutor && prefs.level !== "two" && !prefs.matchGoal && !prefs.explore &&
    (prefs.callouts === "short" || prefs.callouts === "pause");
}

export function promptFor(question) {
  if (!question) return;
  if (question.threatened === "p") return "Wer könnte die Figur decken?";
  if (question.threatened) return comments[question.threatened][0];
  if (question.key === "take" && !question.squares.length)
    return "Kannst du sicher zurückschlagen?";
  return question.text;
}

// The move remains on a copy until the child decides. Only show a legal
// one-move reply. Skip pawn losses and exchanges that at least break even.
export function dangerPause(game, lan) {
  // Keep the earlier positions so a threefold draw never triggers a pause.
  const history = game.history({verbose: true});
  const board = new Chess(history[0]?.before ?? game.fen());
  for (const previous of history) board.move(previous.lan);
  const move = board.move(lan);
  if (board.isGameOver()) return;
  const replies = board.moves({verbose: true});
  const stop = (reply, text) => ({
    board, lan, text, danger: true, pause: true, arrows: [reply.lan],
  });
  const mate = replies.find(r => r.san.endsWith("#"));
  if (mate) return stop(mate, comments.danger[0]);

  const gained = (value[move.captured] || 0) + (move.promotion ? value[move.promotion] - 1 : 0);
  const hits = replies.filter(r => value[r.captured] >= 3 && value[r.captured] > gained)
    .sort((a, b) => value[b.captured] - value[a.captured]);
  for (const hit of hits) {
    const next = new Chess(hit.after);
    if (!next.isDraw() && gainAfterReply(next, hit) > gained)
      return stop(hit, comments[hit.captured][0]);
  }
}
