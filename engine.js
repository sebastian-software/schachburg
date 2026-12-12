import { variations, soften } from "./strength.js";
import { Chess } from "chess.js";
let worker, timer;
export function stop() {
  clearTimeout(timer);
  worker?.terminate();
  worker = null;
}
export function search(game, level, done) {
  stop();
  const moves = game.history({ verbose: true }).map((m) => m.lan);
  const engine = (worker = new Worker("./stockfish-19-lite-single.js"));
  const pool = level && level < 1320 ? variations() : null;
  const send = (s) => engine.postMessage(s);
  engine.onmessage = ({ data }) => {
    if (worker !== engine) return;
    if (data === "uciok") {
      if (level) {
        send("setoption name UCI_LimitStrength value true");
        send("setoption name UCI_Elo value " + Math.max(1320, level));
        if (pool) send("setoption name MultiPV value 32");
      }
      send("position startpos moves " + moves.join(" "));
      send("go movetime " + (level ? 600 : 350));
    }
    if (pool && data.startsWith("info depth")) pool.add(data);
    if (data.startsWith("bestmove")) {
      stop();
      const move = data.split(" ")[1];
      done(pool ? soften(level, move, pool.moves()) : move);
    }
  };
  engine.onerror = () => {
    if (worker === engine) {
      stop();
      done(null);
    }
  };
  timer = setTimeout(() => {
    stop();
    done(null);
  }, 12000);
  send("uci");
}
export const value = { p: 1, b: 3, n: 3, r: 5, q: 9, k: 0 };
export function classic(game, level) {
  const copy = new Chess(game.fen());
  const moves = copy.moves({ verbose: true });
  if (level === "easy" && Math.random() < 0.58)
    return moves[Math.floor(Math.random() * moves.length)].lan;
  let best = -Infinity,
    pick;
  for (const m of moves) {
    copy.move(m);
    let score =
      (value[m.captured] || 0) +
      (m.promotion ? value[m.promotion] - 1 : 0) +
      Math.random() * 0.45;
    if (m.san.includes("#")) score += 100;
    if (m.san.includes("+")) score += 0.16;
    if (["d4", "e4", "e5", "d5"].includes(m.to)) score += 0.26;
    if (level !== "easy")
      score -= Math.max(
        0,
        ...copy
          .moves({ verbose: true })
          .map((r) =>
            r.san.includes("#")
              ? 100
              : (value[r.captured] || 0) +
                (r.promotion ? value[r.promotion] - 1 : 0),
          ),
      );
    copy.undo();
    if (score > best) {
      best = score;
      pick = m.lan;
    }
  }
  return pick;
}
