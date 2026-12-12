const offsets = { relaxed: -150, equal: 0, challenge: 150 };
export function target(mode, elo) {
  if (!Object.hasOwn(offsets, mode)) return null;
  return String(Math.min(3190, Math.max(400, elo + offsets[mode])));
}
export const strengthLabel = (level) =>
  level < 1320 ? "≈ " + level : level + " Elo";

// Keep the last complete iteration so a timed-out search never mixes depths.
export function variations() {
  let depth = -1,
    batch = [],
    complete = [];
  return {
    add(info) {
      const match =
        /^info depth (\d+) .*?multipv (\d+) score (cp|mate) (-?\d+) (?!upperbound|lowerbound).*?\bpv ([a-h][1-8][a-h][1-8][qrbn]?)/.exec(
          info,
        );
      if (!match) return;
      const [, d, index, unit, n, lan] = match;
      if (+d !== depth) {
        if (batch.length >= complete.length) complete = batch;
        batch = [];
        depth = +d;
      }
      if (+index !== batch.length + 1) return;
      batch.push({
        lan,
        score: unit === "mate" ? Math.sign(+n) * 10000 - Number(n) : Number(n),
      });
    },
    moves() {
      return batch.length >= complete.length ? batch : complete;
    },
  };
}

// A training scale, not a calibrated Elo conversion. Mix Stockfish's limited
// move with alternatives, allowing larger oversights at lower targets.
export function soften(level, native, moves, random = Math.random) {
  const weakness = (1320 - level) / 920;
  if (moves.length < 2 || random() >= weakness) return native;
  const best = Math.max(...moves.map((m) => m.score));
  const tolerance = 55 + 550 * weakness ** 2;
  const weights = moves.map(({ lan, score }) => {
    if (lan.length === 5 && !lan.endsWith("q")) return 0;
    return Math.exp((score - best) / tolerance) + 0.18 * weakness ** 2;
  });
  let roll = random() * weights.reduce((sum, w) => sum + w, 0);
  for (const [i, w] of weights.entries())
    if ((roll -= w) < 0) return moves[i].lan;
  return native;
}
