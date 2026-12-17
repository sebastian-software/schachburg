import { attackMove, forcingMove, initiative, pressure } from "./attack.js";
import { variations, soften } from "./strength.js";
import { Chess } from "chess.js";

// One Stockfish worker serves moves, hints and the analysis. It survives
// between searches; only an error or a hanging search ends it, and the next
// search starts a fresh one. Every "go" answers with exactly one "bestmove"
// in order, so a queue of search ids tells stale replies apart.
const file = "./stockfish-19-lite-single.js";
export const limits = { boot: 60000, wait: 20000, think: 10000 };
let worker,
  ready = false,
  boot,
  owner,
  ids = [],
  count = 0;
function kill() {
  clearTimeout(boot);
  worker?.terminate();
  worker = null;
  ready = false;
  ids = [];
}
function crash() {
  kill();
  owner?.fail();
}
function spawn() {
  let w;
  try {
    w = worker = new Worker(file);
  } catch {
    return false;
  }
  w.onmessage = ({ data }) => w === worker && receive(data);
  w.onerror = () => w === worker && crash();
  boot = setTimeout(() => w === worker && crash(), limits.boot);
  w.postMessage("uci");
  return true;
}
function receive(data) {
  if (data === "uciok") {
    clearTimeout(boot);
    ready = true;
    return owner?.flush();
  }
  if (data.startsWith("bestmove")) {
    const id = ids.shift();
    if (owner && id === owner.id) owner.answer(data);
  } else if (owner && owner.id && ids[0] === owner.id) owner.info(data);
}

// A session owns the worker until it closes. Opening another one cancels it.
// `fail` runs once on a startup timeout, a hanging search or a worker error.
export function session({ info = () => {}, best, fail, cancel = () => {} }) {
  owner?.cancel();
  let commands, timer;
  const s = {
    id: 0,
    info,
    answer(data) {
      clearTimeout(timer);
      s.id = 0;
      best(data);
    },
    flush() {
      if (!commands) return;
      clearTimeout(timer);
      s.id = ++count;
      ids.push(s.id);
      for (const c of commands) worker.postMessage(c);
      commands = null;
      timer = setTimeout(() => owner === s && crash(), limits.think);
    },
    search(list) {
      if (owner !== s) return;
      commands = list;
      if (ready) return s.flush();
      if (!worker && !spawn()) return setTimeout(() => owner === s && s.fail());
      timer = setTimeout(() => owner === s && s.fail(), limits.wait);
    },
    close() {
      if (owner !== s) return;
      owner = null;
      clearTimeout(timer);
      if (ids.length) worker?.postMessage("stop");
    },
    fail() {
      s.close();
      fail();
    },
    cancel() {
      s.close();
      cancel();
    },
  };
  owner = s;
  return s;
}

let current;
export function stop() {
  current?.close();
  current = null;
}
export function search(game, level, done, style = "normal") {
  stop();
  const hunter = level === "hunter";
  if (hunter) style = "hunter";
  const attack = !!level && style !== "normal";
  if (attack) {
    const move = forcingMove(game, style);
    if (move) return done(move);
  }
  const moves = game.history({ verbose: true }).map((m) => m.lan);
  const weak = level && level < 1320;
  const limit = !!level && !hunter;
  const pool = weak || attack ? variations() : null;
  const s = (current = session({
    info: (data) => pool && data.startsWith("info depth") && pool.add(data),
    best(data) {
      stop();
      const move = data.split(" ")[1];
      const candidates = pool?.moves();
      const choice = weak ? soften(level, move, candidates) : move;
      done(attack ? attackMove(game, choice, candidates, style) : choice);
    },
    fail() {
      current = null;
      done(null);
    },
  }));
  // Reset every option a previous move, hint or analysis may have changed.
  s.search([
    "ucinewgame",
    "setoption name UCI_LimitStrength value " + limit,
    ...(limit ? ["setoption name UCI_Elo value " + Math.max(1320, level)] : []),
    "setoption name MultiPV value " +
      (pool ? (weak || style === "wild" ? 32 : hunter ? 5 : 12) : 1),
    "position startpos moves " + moves.join(" "),
    "go movetime " + (level ? 600 : 350),
  ]);
}
export const value = { p: 1, b: 3, n: 3, r: 5, q: 9, k: 0 };
export function classic(game, level, style = "normal") {
  const aggressive = style !== "normal";
  if (aggressive) {
    const forced = forcingMove(game, style);
    if (forced) return forced;
  }
  const copy = new Chess(game.fen());
  const moves = copy.moves({ verbose: true });
  const before = aggressive ? pressure(copy, copy.turn()) : 0;
  if (!aggressive && level === "easy" && Math.random() < 0.58)
    return moves[Math.floor(Math.random() * moves.length)].lan;
  let best = -Infinity,
    pick;
  for (const m of moves) {
    copy.move(m);
    let score =
      (value[m.captured] || 0) +
      (m.promotion ? value[m.promotion] - 1 : 0) +
      Math.random() * 0.45;
    if (aggressive) score += initiative(copy, m, before, style) / 100;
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
