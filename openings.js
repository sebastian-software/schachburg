import { Chess } from "chess.js";

// Only the defining moves identify an opening. Later moves illustrate one plan.
const openGame = [
  ["e4", "Jetzt steht dein Bauer in der Mitte. Siehst du, wie Dame und Läufer rauskommen?"],
  ["e5", "Schwarz hält dagegen. Welcher Springer kann von F3 aus E5 angreifen?"],
  ["Nf3", "Der Springer greift E5 an und räumt G1 für die kurze Rochade."],
];
const dPawn = ["d4", "Dein Bauer kontrolliert E5. Gleichzeitig öffnest du die Diagonale für den Läufer auf C1."];
const ePawn = ["e4", "Weiß hat E4 gespielt und kontrolliert D5 und F5."];
const examples = [
  {
    key: "italian", title: "Italienische Partie", prefix: 5,
    rule: "Bring den Läufer früh nach C4. Von dort schaut er auf F7, einen Bauern, den anfangs nur der König schützt. Bereite die Rochade vor.",
    example: "Der Blick auf F7 ist eine Drohung für später. Schlägst du dort zu früh, kann der König deinen Läufer einfach nehmen.",
    ask: "Dein Läufer will raus! Zieh den Bauern vor dem König zwei Felder vor.",
    moves: [...openGame,
      ["Nc6", "Der Springer deckt E5. Wohin kann dein Läufer ziehen, um F7 anzupeilen?"],
      ["Bc4", "Das ist Italienisch! Der Läufer schaut auf F7. Zwischen deinem König und dem Turm ist jetzt Platz.", ["c4f7"]],
      ["Bc5", "Schwarz zielt auf F2. Wie bringst du deinen König mit einem einzigen Zug hinter die Bauern auf dem Königsflügel?"],
      ["O-O", "Dein König steht sicherer. Mit C3 kannst du später D4 vorbereiten und mehr Platz im Zentrum gewinnen.", ["h1f1","c2c3"]],
    ],
  },
  {
    key: "spanish", title: "Spanische Partie", prefix: 5,
    rule: "Dein Läufer zieht nach B5. Dort greift er den Springer an, der auf den Bauern auf E5 aufpasst. Genau das ist die Idee der Spanischen Partie.",
    example: "Nach A6 kannst du den Läufer nach A4 zurückziehen. Von dort schaut er weiterhin auf C6. Ein sofortiger Tausch gewinnt den E-Bauern nicht automatisch.",
    ask: "Los geht’s mit dem Bauern vor deinem König. Lass ihn zwei Felder vorlaufen.",
    moves: [...openGame,
      ["Nc6", "Schwarz deckt E5. Greife mit deinem Läufer den Verteidiger auf C6 an."],
      ["Bb5", "Jetzt ist es Spanisch. Dein Läufer setzt den Springer unter Druck. Er ist noch nicht gefesselt, denn auf D7 steht ein Bauer.", ["b5c6","c6e5"]],
      ["a6", "Der Bauer greift deinen Läufer an. Zieh ihn ein Feld zurück und behalte C6 im Blick."],
      ["Ba4", "Du behältst den Läufer und kannst bald kurz rochieren. Achte auf B5, denn dann muss der Läufer erneut weichen.", ["a4c6","b7b5"]],
    ],
  },
  {
    key: "scotch", title: "Schottische Partie", prefix: 5,
    rule: "Mit D4 machst du früh die Mitte auf. Schau mal, welche Figuren schon freie Bahn haben und welche noch ganz hinten stehen.",
    example: "Nach dem Bauerntausch kann dein Springer von F3 zurückschlagen. Wenn du stattdessen mit der Dame zurückschlägst, kann der schwarze Springer auf C6 sie nehmen.",
    ask: "Wer kann gleich mit dem ersten Zug auf E4 landen?",
    moves: [...openGame,
      ["Nc6", "Der Springer deckt E5. Greife E5 mit einem zweiten Bauernzug an. Welcher Bauer kann zwei Felder vor?"],
      ["d4", "Das ist Schottisch. Dein D-Bauer bietet dem Bauern auf E5 einen Tausch an.", ["d4e5"]],
      ["exd4", "Schwarz hat geschlagen. Welche Figur kann zurücknehmen, ohne dass deine Dame früh herausmuss?"],
      ["Nxd4", "Dein Springer steht zentral. Wenn Schwarz ihn mit dem Springer auf C6 tauscht, kannst du mit der Dame zurücknehmen.", ["c6d4","d1d4"]],
    ],
  },
  {
    key: "queensGambit", title: "Damengambit", prefix: 3,
    rule: "Bei einem Gambit bietest du etwas an, um dafür einen Vorteil zu bekommen. Hier lockst du den schwarzen D-Bauern aus der Mitte. Deinen Bauern bekommst du oft wieder zurück.",
    example: "Schwarz kann auf C4 nehmen oder den Bauern auf D5 verteidigen. Hier übst du das abgelehnte Damengambit mit E6.",
    ask: "Lass den Bauern vor deiner Dame gleich zwei Felder vorlaufen.",
    moves: [dPawn,
      ["d5", "Schwarz besetzt D5. Biete jetzt deinen C-Bauern an, um den schwarzen Bauern aus der Mitte zu locken."],
      ["c4", "Das ist das Damengambit. Wenn Schwarz nimmt, kontrolliert der D-Bauer das Feld E4 nicht mehr.", ["c4d5","d5c4"]],
      ["e6", "Schwarz lehnt ab und deckt D5. Welcher Springer kann D5 von C3 aus zusätzlich angreifen?"],
      ["Nc3", "Zwei weiße Figuren greifen D5 an. Schwarz hat den Bauern gedeckt. Entwickle als Nächstes auch deinen Königsflügel.", ["c3d5","c4d5"]],
    ],
  },
  {
    key: "london", title: "Londoner System", prefix: 3,
    rule: "Bring deinen Läufer von C1 nach F4, bevor der eigene Bauer auf E3 die Diagonale versperrt. Danach kann ein stabiles Bauerndreieck entstehen.",
    example: "Die Bauern auf C3 und E3 können später beide D4 schützen. Schau trotzdem vor jedem Zug, ob Schwarz etwas angreift, etwa B2 mit der Dame auf B6.",
    ask: "Wir starten vor der Dame. Wie kommt dein Bauer in einem Zug nach D4?",
    moves: [dPawn,
      ["d5", "Hol den Läufer von C1 vor die Bauernkette. Von wo aus schaut er über E5 bis nach C7?"],
      ["Bf4", "Dieser frühe Läuferzug ist typisch für das Londoner System. Behalte B2 im Blick, denn der Läufer deckt ihn jetzt nicht mehr.", ["f4c7"]],
      ["Nf6", "Schwarz kontrolliert E4. Zieh den E-Bauern ein Feld vor. Damit deckst du D4 und öffnest dem anderen Läufer den Weg."],
      ["e3", "Dein Läufer auf F4 steht frei. Entwickle nun den Springer nach F3 und achte auf den Gegenstoß C5.", ["e3d4","c7c5"]],
    ],
  },
  {
    key: "sicilian", title: "Sizilianische Verteidigung", prefix: 2, black: true,
    rule: "Schwarz antwortet auf E4 mit C5. Der C-Bauer kontrolliert D4 von der Seite. Das führt oft zu ganz unterschiedlichen Plänen für Weiß und Schwarz.",
    example: "In der offenen Sizilianischen Partie tauscht Schwarz den C-Bauern gegen den weißen D-Bauern. Auf der halboffenen C-Linie kann später ein schwarzer Turm Druck machen.",
    ask: "Weiß spielt E4. Wo muss dein C-Bauer hin, damit er D4 im Blick hat?",
    moves: [ePawn,
      ["c5", "Das ist Sizilianisch. Wenn Weiß D4 spielt, kann dein C-Bauer dort schlagen.", ["c5d4"]],
      ["Nf3", "Weiß bereitet D4 vor. Spiele in diesem Beispiel den D-Bauern ein Feld vor, um E5 zu kontrollieren."],
      ["d6", "Dein Bauer kontrolliert E5 und macht dem Läufer auf C8 Platz.", ["d6e5"]],
      ["d4", "Weiß fordert deinen C-Bauern heraus. Tausche ihn gegen den weißen Zentrumsbauern."],
      ["cxd4", "Nach Springer schlägt D4 kannst du mit dem Springer nach F6 ziehen und E4 angreifen. Die C-Linie ist für dich halboffen.", ["f3d4","g8f6"]],
    ],
  },
  {
    key: "french", title: "Französische Verteidigung", prefix: 2, black: true,
    rule: "Erst E6, dann D5. Und wenn Weiß bis E5 vorläuft? Dann schau dir D4 an. Dort steht der Bauer, der E5 den Rücken freihält.",
    example: "Dein Läufer auf C8 hat hinter E6 wenig Platz. Versuche ihn später zu aktivieren oder gegen einen weißen Läufer zu tauschen.",
    ask: "Weiß spielt E4. Du willst bald nach D5. Wie kann der Bauer vor deinem König helfen?",
    moves: [ePawn,
      ["e6", "Das ist Französisch. Dein Bauer auf E6 kann einen eigenen Bauern auf D5 schützen.", ["e6d5"]],
      ["d4", "Weiß hat zwei Bauern in der Mitte. Welcher Doppelschritt greift E4 direkt an?"],
      ["d5", "Du greifst E4 an. Weiß kann den Bauern decken, tauschen oder nach vorne ziehen.", ["d5e4"]],
      ["e5", "Weiß schiebt vor. D4 stützt E5. Greife D4 mit dem C-Bauern an."],
      ["c5", "Du greifst die Basis der Kette an. Mit dem Springer nach C6 kannst du den Druck auf D4 erhöhen.", ["c5d4","b8c6"]],
    ],
  },
  {
    key: "caro", title: "Caro-Kann-Verteidigung", prefix: 2, black: true,
    rule: "Du willst nach D5. Diesmal hilft dir der C-Bauer dabei. Schau mal, wie viel Platz dein Läufer auf C8 dadurch behält.",
    example: "In der Vorstoßvariante spielt Weiß E5. Bring den Läufer nach F5, bevor du mit E6 seine Diagonale blockierst.",
    ask: "Weiß spielt E4. Wie kann dein C-Bauer das Feld D5 schützen?",
    moves: [ePawn,
      ["c6", "Das ist Caro-Kann. Dein C-Bauer kontrolliert D5. Dein Läufer auf C8 kann nach dem D-Bauernzug heraus.", ["c6d5"]],
      ["d4", "Weiß greift nach dem Zentrum. Setze den Plan um und greife E4 mit dem D-Bauern an."],
      ["d5", "Der C-Bauer stützt D5. Wenn Weiß dort schlägt, kannst du mit ihm zurücknehmen.", ["c6d5","d5e4"]],
      ["e5", "Weiß zieht vor. Entwickle den Läufer von C8 auf die andere Seite der künftigen Bauernkette nach F5."],
      ["Bf5", "Jetzt kannst du E6 spielen, ohne den Läufer einzusperren. Achte auf einen möglichen Angriff mit G4.", ["e7e6"]],
    ],
  },
];

// Replay the moves only when a lesson needs its position. Recognising an
// opening during a game only compares the move names.
export const openings = examples.map(({ moves, prefix, black, ...chapter }) => {
  const steps = moves.slice(black ? 1 : 0);
  let replay;
  function play() {
    if (replay) return replay;
    const board = new Chess();
    if (black) board.move(moves[0][0]);
    const fen = board.fen();
    return (replay = { fen, line: steps.map(([san]) => board.move(san).lan) });
  }
  return {
    ...chapter, opening: true,
    get fen() { return play().fen; },
    get line() { return play().line; },
    signature: moves.slice(0, prefix).map(([san]) => san),
    notation: moves.map(([san], i) =>
      (i % 2 ? "" : (i / 2 + 1) + ". ") +
      san.replace(/^N/, "S").replace(/^B/, "L")).join(" "),
    notes: steps.map(([, text]) => text),
    arrows: steps.map(([, , arrows]) => arrows ?? []),
  };
});

export function identifyOpening(history) {
  return openings.find(({ signature }) =>
    signature.every((san, i) => history[i] === san));
}
