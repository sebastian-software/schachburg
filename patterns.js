import { Chess } from "chess.js";
import { piece } from "./art.js";

// The goal is the shape. The sample replies merely give the learner a legal
// route to it. Only the highlighted pieces belong to the mnemonic.
function bull(long) {
  return {
    key: long ? "longHorns" : "shortHorns",
    title: long ? "Stierkopf · lange Hörner" : "Stierkopf · kurze Hörner",
    icon: "🐂",
    rule: "Zwei Bauern in der Mitte, zwei Springer dahinter und zwei Läufer als Hörner. " +
      (long ? "Die langen Hörner reichen bis B5 und G5." : "Die kurzen Hörner stehen auf C4 und F4."),
    example: long
      ? "Stell dir vor, Schwarz greift deinen Läufer auf B5 mit A6 an. Kümmere dich zuerst um den Läufer, auch wenn das zweite Horn noch fehlt."
      : "Das ist ein Wunschbild. Wenn Schwarz deinen Bauern auf E4 angreift, prüfe zuerst, ob du ihn decken musst. Nach dem Aufbau kannst du hier kurz rochieren.",
    targets: "d4 e4 c3 f3 " + (long ? "b5 g5" : "c4 f4"),
    setup: "",
    ask: "Bauen wir einen Stierkopf! Lass zuerst den Bauern vor deinem König zwei Felder vorlaufen.",
    moves: [
      ["e4", "E4 ist besetzt. Dein Läufer auf F1 hat jetzt Platz."],
      ["d6", "Du hast Platz für einen zweiten Bauern in der Mitte. Stell ihn direkt neben den ersten."],
      ["d4", "D4 und E4 bilden die Mitte des Stierkopfs."],
      ["g6", "Schwarz bereitet den Läuferzug nach G7 vor. Welcher Springer kann von C3 aus E4 decken?"],
      ["Nc3", "Der Springer auf C3 sichert E4."],
      ["Bg7", "Der schwarze Läufer schaut bis D4. Stelle den zweiten Springer spiegelbildlich zum ersten auf."],
      ["Nf3", "Beide Springer sind im Spiel. Jeder schützt einen der Mittelbauern."],
      ["Nd7", long ? "Baue mit dem Läufer von F1 das lange Horn auf B5." : "Baue mit dem Läufer von F1 das kurze Horn auf C4."],
      [long ? "Bb5" : "Bc4", long ? "Von B5 aus greift der Läufer den Springer auf D7 an." : "Dein Läufer auf C4 zielt auf F7."],
      [long ? "e6" : "b6", long ? "Der Läufer auf C1 soll das zweite lange Horn bilden. Welches Feld liegt gegenüber von B5?" : "Der Läufer auf C1 soll das zweite kurze Horn bilden. Welches Feld liegt gegenüber von C4?"],
      [long ? "Bg5" : "Bf4", long ? "Die langen Hörner stehen auf B5 und G5. Dein Läufer auf G5 greift sogar die Dame an!" : "Die kurzen Hörner stehen auf C4 und F4. C4 zielt auf F7. Denk an die Rochade!"],
    ],
  };
}

export const patterns = [
  bull(false), bull(true),
  {
    key: "stonewall", title: "Die Steinmauer", icon: "🧱",
    rule: "Vier Bauern bilden eine Mauer im Zickzack. C3 und E3 stützen D4. Die beiden Spitzen D4 und F4 kontrollieren gemeinsam E5.",
    example: "Dein Springer kann später über F3 nach E5 hüpfen. Die Mauer hat aber ein Loch auf E4. Der Läufer auf C1 hat wenig Platz und braucht einen eigenen Plan.",
    targets: "c3 d4 e3 f4",
    setup: "d4 d5 e3 Nf6 Bd3 e6",
    ask: "Die halbe Mauer steht schon! Welcher Bauer kann von C3 aus D4 schützen?",
    moves: [
      ["c3", "D4 ist jetzt doppelt durch Bauern gedeckt."],
      ["Bd6", "Schwarz entwickelt den Läufer. Welcher Doppelschritt des F-Bauern gibt deiner Mauer eine zweite Spitze?"],
      ["f4", "Die Steinmauer steht. D4 und F4 kontrollieren E5. Achte auf E4, denn dort kann keiner deiner Bauern mehr einen Springer vertreiben."],
    ],
  },
  {
    key: "hedgehog", title: "Der Igel", icon: "🦔",
    rule: "Schwarz rollt sich zusammen. Vier Bauern auf A6, B6, D6 und E6 bilden die Stacheln. Der C-Bauer wurde gegen den weißen D-Bauern getauscht.",
    example: "Weiß hat mehr Platz. Hinter den Stacheln kann Schwarz seine Figuren vorbereiten. Prüfe später, ob ein Vorstoß nach B5 oder D5 sicher ist.",
    targets: "a6 b6 d6 e6",
    setup: "e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nf6 Nc3 d6 Be2",
    ask: "Du bist Schwarz. Zwei Stacheln stehen schon auf D6 und E6. Welcher Bauer am Rand kann B5 bewachen?",
    moves: [
      ["a6", "Dein A-Bauer kontrolliert B5. Dort können die weißen Springer jetzt nicht gefahrlos landen."],
      ["O-O", "Weiß rochiert. Rücke den Nachbarn des A-Bauern ein Feld vor. Damit öffnest du B7 für den Läufer."],
      ["b6", "Alle vier Stacheln sind da. Bring bald den Läufer nach B7 und sorge für die Sicherheit deines Königs."],
    ],
  },
  {
    key: "hippo", title: "Das Nilpferd", icon: "🦛",
    rule: "Wie ein Nilpferd unter Wasser hält sich Schwarz zurück. Die Läufer stehen auf B7 und G7. Die Springer bleiben auf D7 und E7 hinter den Bauern.",
    example: "Aus der Deckung kannst du später mit E5 oder D5 die Mitte angreifen. Achte auf weiße Bauern, die weit vorrücken. Du hast wenig Platz zum Ausweichen.",
    targets: "a6 b6 d6 e6 g6 h6 b7 g7 d7 e7",
    setup: "e4 g6 d4 Bg7 Nc3 d6 Nf3 e6 Be2 b6 O-O Bb7 Re1 a6 a4 h6 h3",
    ask: "Du bist Schwarz. Deine Läufer sind schon bereit. Wie kommt dein Springer von B8 hinter den D-Bauern?",
    moves: [
      ["Nd7", "Der Springer auf D7 hilft bei einem späteren Vorstoß nach E5."],
      ["Be3", "Weiß entwickelt den Läufer. Bring den zweiten Springer hinter deinen E-Bauern."],
      ["Ne7", "Das Nilpferd ist komplett. Die Springer können nicht mit einem Bauernzug nach E5 oder D5 angegriffen werden. Schau jetzt, wo du Platz gewinnen kannst."],
    ],
  },
].map(({setup, moves, targets, ...item}) => {
  const board = new Chess();
  for (const san of setup.split(" ").filter(Boolean)) board.move(san);
  const fen = board.fen();
  const line = moves.map(([san]) => board.move(san).lan);
  const squares = targets.split(" ");
  return {
    ...item, fen, line, squares, pattern: true,
    notes: moves.map(([,text]) => text),
    arrows: moves.map(() => []),
    pieces: squares.map(square => board.get(square)),
  };
});

// Keep the diagram oriented like the exercise, including for Black.
export function diagram(item) {
  const black = item.black ?? (item.pieces[0].color === "b");
  let html = "";
  for (let i = 0; i < 64; i++) {
    const n = black ? 63 - i : i;
    const square = "abcdefgh"[n % 8] + (8 - Math.floor(n / 8));
    const figure = item.pieces[item.squares.indexOf(square)];
    const focus = item.focus?.includes(square) ? " diagramFocus" : "";
    html += '<span class="' + ((i + Math.floor(i / 8)) % 2 ? "shade" : "") + focus + '">' +
      (figure ? piece(figure, "ink") : "") + '</span>';
  }
  const label = item.label ?? "Zielfelder " + item.squares.join(", ").toUpperCase();
  return '<div class="patternBoard" role="img" aria-label="' + label + '">' + html + '</div>';
}
