import { Chess } from "chess.js";

export const modes = {
  material: "Material gewinnen",
  survive: "Matt verhindern",
  draw: "Remis retten",
  win: "Vorteil verwerten",
};

// Each diagram has a sample continuation for hints. The goal is checked on
// the actual board, so other solutions work too.
const positions = [
  ["material", "r3k3/8/8/3N4/8/8/PP6/6K1", "d5c7", "Greif König und Turm gleichzeitig an."],
  ["material", "3k3q/8/8/4N3/8/8/PP6/6K1", "e5f7", "Kann dein Springer mit Schach die Dame angreifen?"],
  ["material", "6k1/8/8/7r/4N3/8/P7/1K6", "e4f6", "Suche ein Springerschach mit einem zweiten Ziel."],
  ["material", "3k3q/8/8/8/8/8/6P1/R5K1", "a1a8", "Der Turm kann auf der letzten Reihe Schach geben."],
  ["survive", "4r1k1/5ppp/8/8/8/8/R4PPP/6K1", "h2h3", "Verschaff deinem König ein Fluchtfeld."],
  ["survive", "r1b1k1nr/pppp1ppp/2n2q2/2b1p3/4P3/2N5/PPPP1PPP/R1BQKBNR", "g1h3", "Dein Springer kann das Feld neben dem König decken."],
  ["survive", "r1b1k1nr/pppp1ppp/2n5/2b1p3/4P2q/2N5/PPPP1PPP/R1BQKBNR", "g2g3", "Wie kannst du die Dame vom Angriff ablenken?"],
  ["survive", "2kr4/ppp5/8/8/8/8/PPP3B1/1K6", "a2a3", "Dein König braucht Platz auf der zweiten Reihe."],
  ["draw", "5rk1/5p1p/8/7Q/8/8/q7/7K", "h5g5 g8h8 g5f6 h8g8 f6g5 g8h8 g5f6 h8g8 f6g5", "Gib immer wieder Schach. Drei gleiche Stellungen ergeben Remis."],
  ["draw", "8/8/8/8/8/6q1/1R6/4nk1K", "b2f2 f1f2", "Dein König kann nicht ziehen. Opfere den Turm mit Schach fürs Patt."],
  ["draw", "8/8/8/8/8/5k2/1p6/3N3K", "d1b2", "Kannst du den letzten Bauern stoppen? Ein Springer allein reicht nicht zum Matt."],
  ["draw", "7k/8/8/8/8/1n6/5r2/6K1", "g1f2", "Tausch so ab, dass niemand mehr mattsetzen kann."],
  ["win", "8/8/4k3/1R6/8/8/8/R5K1", "a1a6", "Treibe den König mit beiden Türmen Reihe für Reihe an den Rand."],
  ["win", "8/4k3/8/3K4/8/8/8/1Q6", "b1f5", "Enge den König mit der Dame ein. Lass ihm bis zum Matt ein Feld."],
  ["win", "8/4k3/8/4K3/8/8/8/R7", "a1a7", "Sperre den König mit deinem Turm ein. Hilf mit deinem König nach."],
  ["win", "2K5/2P3k1/8/8/8/8/r7/5R2", "f1f4", "Bau mit dem Turm eine Brücke, damit sich der König vor Schachgeboten verstecken kann."],
  ["win", "8/k1P5/2K5/8/8/8/8/8", "c7c8r", "Vorsicht, mit der Dame wäre es Patt! Welche andere Figur reicht zum Matt?"],
  ["win", "8/3P2k1/8/3K4/8/8/8/8", "d7d8q", "Verwandle deinen Bauern und setze dann matt."],
];

function diagram([kind, placement, line, hint], black) {
  const ranks = placement.split("/");
  if (black) {
    ranks.reverse();
    for (let i = 0; i < ranks.length; i++)
      ranks[i] = ranks[i].replace(/[a-z]/gi, c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase());
    line = line.replace(/[1-8]/g, rank => 9 - Number(rank));
  }
  return { kind, fen: ranks.join("/") + (black ? " b" : " w") + " - - 0 1", line: line.split(" "), hint };
}
export const scenarios = positions.flatMap(row => [diagram(row, false), diagram(row, true)]);

export function prize(move) {
  return ["r", "q"].includes(move.captured) &&
    !new Chess(move.after).moves({verbose:true}).some(r => r.san.endsWith("#") || (r.captured && r.to === move.to));
}

// Prefer a defence that actually spoils the fork over a cooperative reply.
export function materialReply(game) {
  const replies = game.moves({verbose:true});
  const escape = replies.find(r => !new Chess(r.after).moves({verbose:true}).some(m =>
    m.san.endsWith("#") || prize(m)));
  return { move: escape || replies[Math.floor(Math.random() * replies.length)], escaped: !!escape };
}
