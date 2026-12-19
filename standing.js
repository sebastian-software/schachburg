import { session } from "./engine.js";
import { rating } from "./backend/model.js";
import { variations } from "./strength.js";

export function forecast(elo, opponent) {
  return [1, 0.5, 0].map(score => rating(elo, opponent, score) - elo);
}

// The engine scores a position for the side to move. Keep the display in
// the player's perspective even when the board is flipped.
export function standing(score, turn, human) {
  const relative = turn === human ? score : -score;
  const ahead = relative > 0;
  const mate = Math.abs(relative) > 9000;
  const even = Math.abs(relative) < 60;
  const leader = ahead ? human : human === "w" ? "b" : "w";
  const color = leader === "w" ? "Weiß" : "Schwarz";
  return {
    short: even ? "Gleichauf" : ahead ? "Du führst" : "Im Rückstand",
    detail: mate ? color + " kann mattsetzen."
      : even ? "Die Stellung ist ungefähr ausgeglichen."
      : color + (Math.abs(relative) >= 200 ? " steht deutlich besser." : " steht etwas besser."),
  };
}

// A move, a hint or a review can preempt this short, read-only search.
export function evaluatePosition(game, done) {
  const pool = variations();
  const task = session({
    info: line => pool.add(line),
    best() {
      task.close();
      done(pool.moves()[0]?.score);
    },
    fail: () => done(),
  });
  task.search([
    "ucinewgame",
    "setoption name UCI_LimitStrength value false",
    "setoption name MultiPV value 1",
    "position startpos moves " + game.history({verbose:true}).map(m => m.lan).join(" "),
    "go movetime 180",
  ]);
  return () => task.close();
}
