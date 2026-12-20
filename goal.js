import { Chess } from "chess.js";
import { analyse, colors, contrast, explain, label } from "./analysis.js";

// Training sensitivity, not a model of how people at a given rating play.
// Compress large advantages so giving back a pawn when up a queen stays quiet.
export function worthReviewing(goal, best, after) {
  const scale = score => 500 * Math.tanh(score / 500);
  const threshold = goal <= 1700 ? 85 + (1700 - goal) * 0.15 : 85 - (goal - 1700) * 0.05;
  return scale(best) - scale(after) >= threshold;
}

export function compareGoal(goal, move, best, reply) {
  const lan = move.lan;
  const after = reply ? -reply.score : 0;
  if (move.san.endsWith("#") || best.line[0] === lan) return;
  const missedMate = best.score === 99999 && after < 90000;
  const allowsMate = after < -90000 && best.score > -90000;
  if (!missedMate && !allowsMate && !worthReviewing(goal, best.score, after)) return;
  const board = new Chess(move.before);
  board.move(lan);
  const answer = reply && board.move(reply.line[0]);
  const item = {
    fen: move.before, line: best.line, actual: [lan],
    consequence: [lan, answer?.lan], loss: best.score - after,
  };
  let text;
  if (board.isCheckmate())
    text = "Matt droht! " + label(answer) + ". Wie schützt du deinen König?";
  else if (missedMate)
    text = "Du kannst sofort mattsetzen! Welches Schach lässt dem König keinen Ausweg?";
  else if (allowsMate)
    text = "Nach " + label(answer) + " droht eine Mattfolge. Wie bringst du deinen König in Sicherheit?";
  else if (!answer)
    text = "Damit wird es remis. Findest du einen Zug, der deinen Vorteil behält?";
  else
    text = contrast(item, "actual")?.text ||
      (colors[answer.color] + " kann " + label(answer) + " spielen. " + explain(board, answer).text);
  const better = new Chess(move.before);
  const alternative = better.move(best.line[0]);
  const why = better.isCheckmate() ? "Schachmatt! Der König hat keinen Ausweg."
    : contrast(item, "line")?.text || explain(better, alternative).text;
  return {
    danger: true, text,
    arrows: answer && (!missedMate || board.isCheckmate()) ? [answer.lan] : [],
    alternative: {
      board: new Chess(move.before), arrows: [alternative.lan],
      text: "Probier mal " + label(alternative) + ". " + why,
    },
  };
}

export function checkGoal(game, lan, goal, done) {
  const moves = game.history({ verbose: true });
  // Include repetitions in the draw check, without modifying the live game.
  const board = new Chess();
  for (const move of moves) board.move(move.lan);
  const move = board.move(lan);
  const pending = { board, lan, goal, arrows: [], text: "Hugo prüft deinen Zug …" };
  pending.cancel = analyse([...moves, move], () => {}, ([best, reply]) => {
    done(pending, compareGoal(goal, move, best, reply));
  }, () => done(pending, null), {
    start: moves.length, count: board.isGameOver() ? 1 : 2, live: true,
  });
  return pending;
}
