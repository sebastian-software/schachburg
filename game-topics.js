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

// A small, device-local window. Each game counts at most once per skill.
// Only the current game's observations need move numbers (for undo).
const skills = {
  defend: ["König schützen", "konnte dein Gegner sofort mattsetzen"],
  mate: ["Matt auf der Grundreihe", "hattest du ein Matt in einem Zug, das du nicht gespielt hast"],
  protect: ["Figuren sichern", "wurde eine Figur geschlagen, ohne dass du direkt zurückschlagen konntest"],
  center: ["Die Mitte erobern", "blieben deine Springer und Läufer in den ersten sechs Zügen zu Hause"],
  "academy-blockade": ["Einen Freibauern blockieren", "wurde ein gegnerischer Bauer zur Dame"],
};
const knownSkill = key => typeof key === "string" && Object.hasOwn(skills, key);
export function readPractice(saved) {
  const games = Array.isArray(saved?.games) ? saved.games.slice(0, 7) : [];
  const now = saved?.now || {};
  return {
    games: games.map(row => Array.isArray(row) ? [...new Set(row.filter(knownSkill))] : []),
    now: Object.fromEntries(Object.entries(now).filter(([key, ply]) =>
      knownSkill(key) && Number.isSafeInteger(ply) && ply > 0)),
  };
}

export function observeMove(record, game, move, human) {
  const ply = game.history().length;
  const note = key => { record.now[key] ??= ply; };
  if (move.color === human) {
    if (!move.san.endsWith("#") && !record.now.mate &&
        new Chess(move.before).moves().some(san => san.endsWith("#"))) note("mate");
    if (!game.isGameOver() && !record.now.defend &&
        game.moves().some(san => san.endsWith("#"))) note("defend");
    if (ply === (human === "w" ? 11 : 12) &&
        !game.history({verbose:true}).some(m => m.color === human && ["b","n"].includes(m.piece)))
      note("center");
  } else {
    if (move.promotion === "q") note("academy-blockade");
    if (move.san.endsWith("#")) note("defend");
    if (move.captured && move.captured !== "p" && !move.san.endsWith("#")) {
      const previous = game.history({verbose:true}).at(-2);
      if (!previous?.captured && !game.moves({verbose:true}).some(r =>
        (r.captured && r.to === move.to) || r.san.endsWith("#"))) note("protect");
    }
  }
}

export function practiceTip(record) {
  const games = [Object.keys(record.now), ...record.games];
  const counts = new Map();
  for (const row of games)
    for (const key of row) counts.set(key, (counts.get(key) || 0) + 1);
  const [key, count] = [...counts].sort((a,b) => b[1] - a[1])[0] || [];
  if (!(count >= 2)) return;
  const [title, reason] = skills[key];
  return {key, title, why: "In " + count + " deiner letzten Computerpartien " + reason + "."};
}
