import { names } from "./analysis.js";
import { value } from "./attack.js";

// A plan describes the idea. Only the separate practice board has solutions.
export const courses = [
  { title: "Gut starten", icon: "Footprints", steps: ["middle", "develop", "castle"] },
  { title: "Gefahr erkennen", icon: "Shield", steps: ["escape", "guard", "check"] },
  { title: "Chancen nutzen", icon: "Zap", steps: ["take", "fork", "mate"] },
];

export const plans = {
  middle: {
    title: "Die Mitte besetzen",
    why: "Von der Mitte aus kommst du schnell auf beide Seiten. Ziehst du den Bauern vor dem König oder der Dame, machst du zugleich einem Läufer Platz.",
  },
  develop: {
    title: "Figuren ins Spiel holen",
    why: "Ein Springer am Rand erreicht nur wenige Felder. Ein Läufer hinter Bauern kommt kaum voran. Hol eine Figur heraus, die noch wartet. Schau vorher, ob sie am Ziel sicher ist.",
  },
  castle: {
    title: "Den König verstecken",
    why: "In der Mitte öffnen sich bald Wege für Türme und Läufer. Mit der Rochade bringst du den König hinter seine Bauern und holst den Turm hervor. Prüfe, ob die Bauern noch Schutz bieten.",
  },
  escape: {
    title: "Eine Figur retten",
    why: "Sieh nach jedem gegnerischen Zug nach, was die Figur jetzt angreift. Such für deine bedrohte Figur ein Feld, auf dem sie niemand gleich schlagen kann.",
  },
  guard: {
    title: "Einen Helfer finden",
    why: "Manchmal kann eine Figur stehen bleiben, wenn eine zweite sie deckt. Stell dir vor, der Gegner schlägt sie. Wer könnte zurückschlagen? Vergleiche auch, welche Figuren ihr dabei tauscht.",
  },
  check: {
    title: "Ein Schach abwehren",
    why: "Im Schach geht dein König vor. Kannst du den Angreifer schlagen, eine Figur dazwischenstellen oder mit dem König ausweichen? Gegen einen Springer hilft Dazwischenstellen nicht.",
  },
  take: {
    title: "Sicher schlagen",
    why: "Stell dir deine Figur auf dem Zielfeld vor. Kann dein Gegner sie dort gleich zurückschlagen? Ein Bauer als Beute lohnt sich selten, wenn du dafür deinen Springer verlierst.",
  },
  fork: {
    title: "Zwei Ziele finden",
    why: "Ein Springer kann zwei Figuren auf einmal angreifen. Gibt er dabei Schach, muss sich der Gegner zuerst um den König kümmern. So bleibt oft keine Zeit für die andere Figur.",
  },
  mate: {
    title: "Den letzten Ausweg sehen",
    why: "Schau zuerst, wohin der König fliehen könnte. Manchmal versperren ihm seine eigenen Bauern den Weg. Gib dann Schach und prüfe, ob der Gegner schlagen oder etwas dazwischenstellen kann.",
  },
};

export const stepKeys = courses.flatMap(c => c.steps);

export function readPlans(saved) {
  return stepKeys.filter(key => Array.isArray(saved) && saved.includes(key));
}

export function guidanceEnabled(prefs, elo) {
  return prefs.tutor && prefs.level !== "two" && !prefs.matchGoal && !prefs.explore &&
    (prefs.guidance === "on" || (prefs.guidance !== "off" && elo < 1000));
}

const center = ["d4", "e4", "d5", "e5"];
// No engine search or proposed moves here. Urgent threats take precedence
// over occasional reminders. Derive timing from the position so undo works.
export function gamePlan(game, last) {
  const side = game.turn(), rival = side === "w" ? "b" : "w";
  const pieces = game.board().flat().filter(p => p?.color === side);
  const king = pieces.find(p => p.type === "k").square;
  const question = (key, text, squares, detail, threatened) => ({ key, text, squares, detail, threatened });
  if (game.inCheck()) {
    const attackers = game.attackers(king, rival);
    return question("check", "Schach! Wie bringst du deinen König in Sicherheit?", attackers,
      attackers.length > 1 ? "Zwei Figuren geben Schach. Dein König muss selbst ziehen."
        : names[game.get(attackers[0]).type] + " auf " + attackers[0].toUpperCase() + " gibt Schach.");
  }
  // Even a defended queen needs attention when a pawn attacks it.
  pieces.sort((a, b) => value[b.type] - value[a.type]);
  for (const piece of pieces) {
    const square = piece.square;
    const attacks = game.attackers(square, rival);
    if (!attacks.length) continue;
    const guarded = game.isAttacked(square, side);
    const from = guarded ? attacks.find(s => {
      const attacker = game.get(s).type;
      return attacker !== "k" && value[attacker] < value[piece.type];
    }) : attacks[0];
    if (!from) continue;
    const threat = names[game.get(from).type] + " auf " + from.toUpperCase() + " greift " + square.toUpperCase() + " an.";
    if (guarded)
      return question("escape", "Wer braucht gerade deine Hilfe?", [square, from],
        threat + " Deine Figur ist gedeckt, aber sie ist mehr wert als der Angreifer.", piece.type);
    return question(piece.type === "p" ? "guard" : "escape",
      names[piece.type] + " auf " + square + " steht allein. Kannst du die Figur retten oder decken?", [from],
      threat + " Keine deiner Figuren deckt " + square.toUpperCase() + ".", piece.type);
  }
  const moves = game.moves({verbose: true});
  if (last?.captured && moves.some(m => m.captured && m.to === last.to))
    return question("take", "Auf " + last.to + " hat dein Gegner zugeschlagen. Kannst du sicher zurückschlagen?", []);
  const turn = game.moveNumber();
  if (turn <= 3 && !pieces.some(p => center.includes(p.square)) &&
      moves.some(m => m.piece === "p" && center.includes(m.to)))
    return question("middle", "Wie kommst du in die Mitte?", center);
  if (turn <= 12 && turn % 2 === 0 && moves.some(m => m.isKingsideCastle() || m.isQueensideCastle()))
    return question("castle", "Wie wär’s mit einer Rochade?", [king]);
  if (turn <= 10 && (turn <= 3 || turn % 2 === 0)) {
    const home = pieces.filter(p => "nb".includes(p.type) &&
      p.square[1] === (side === "w" ? "1" : "8") && moves.some(m => m.from === p.square));
    if (home.length)
      return question("develop", "Wer wartet hinten noch auf seinen ersten Zug?", home.map(p => p.square));
  }
  if (turn % 3 === 0 && moves.some(m => m.captured))
    return question("take", "Was kannst du schlagen?", [...new Set(moves.filter(m => m.captured).map(m => m.from))]);
  if (turn > 6 && turn % 3 === 1) {
    const alone = pieces.find(p => value[p.type] >= 3 && !game.isAttacked(p.square, side));
    if (alone) return question("guard", "Wer könnte die Figur decken?", [alone.square],
      names[alone.type] + " auf " + alone.square.toUpperCase() + " ist gerade nicht angegriffen, aber auch nicht gedeckt.");
  }
}
