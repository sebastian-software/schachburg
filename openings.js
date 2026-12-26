import { Chess } from "chess.js";

// Only the defining moves identify an opening. Later moves illustrate one plan.
const openGame = [
  ["e4", "Jetzt steht dein Bauer in der Mitte. Siehst du, wie Dame und Läufer rauskommen?"],
  ["e5", "Schwarz hält dagegen. Welcher Springer kann von F3 aus E5 angreifen?"],
  ["Nf3", "Der Springer greift E5 an und räumt G1 für die kurze Rochade."],
];
const dPawn = ["d4", "Dein Bauer kontrolliert E5. Gleichzeitig öffnest du die Diagonale für den Läufer auf C1."];
const ePawn = ["e4", "Weiß hat E4 gespielt und kontrolliert D5 und F5."];
const italianStart = [...openGame,
  ["Nc6", "Der Springer deckt E5. Wohin kann dein Läufer ziehen, um F7 anzupeilen?"],
  ["Bc4", "Dein Läufer schaut auf F7. Achte jetzt darauf, wo der schwarze Läufer landet.", ["c4f7"]],
];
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
  {
    key: "evans", title: "Evans-Gambit", prefix: 7,
    rule: "Du verschenkst einen Bauern und bekommst dafür Zeit. Lock den schwarzen Läufer nach B4. Dann kannst du ihn gleich noch einmal jagen.",
    example: "Schau am Ende auf deine Bauern auf E4 und D4. Wie oft musste der schwarze Läufer ziehen, während du dir die Mitte geschnappt hast?",
    ask: "Wir starten wie in der Italienischen Partie. Welcher Bauer darf nach E4?",
    moves: [...italianStart,
      ["Bc5", "Der Läufer steht auf C5. Welcher Bauer kann ihn von B4 aus angreifen?"],
      ["b4", "Das ist das Evans-Gambit! Nimmt der Läufer den Köder?", ["b4c5"]],
      ["Bxb4", "Er hat angebissen! Jage ihn mit dem C-Bauern weiter."],
      ["c3", "Dein Bauer greift den Läufer an und deckt schon D4.", ["c3b4","c3d4"]],
      ["Ba5", "Der Läufer weicht aus. Stell jetzt einen zweiten Bauern neben deinen auf E4."],
      ["d4", "Da steht dein Bauernpaar! Nach einem Tausch auf D4 kann dein C-Bauer zurückschlagen.", ["e5d4","c3d4"]],
    ],
  },
  {
    key: "egg", title: "Egg-Gambit · Experiment", prefix: 3,
    rule: "Was passiert, wenn du schon im zweiten Zug den G-Bauern weit vorschickst? Probier es aus und schau, wer danach die Mitte angreift.",
    example: "Der Spitzname Egg-Gambit wird für verschiedene Zugfolgen benutzt. Hier testen wir E4 und G4. Vergleiche G4 mit einem Springerzug nach F3. Welcher Zug hilft dir bei der Rochade?",
    ask: "Schick zuerst den Bauern vor deinem König nach E4.",
    moves: [openGame[0],
      ["e5", "Schwarz hält die Mitte. Für unser Experiment zieht jetzt der G-Bauer gleich zwei Felder vor."],
      ["g4", "Ganz schön mutig! Auf G2 fehlt jetzt ein Bauer, der deinen König nach der kurzen Rochade schützen könnte.", ["g4f5","g4h5"]],
      ["d5", "Schwarz kontert in der Mitte. Welchen Bauern kann dein Bauer auf E4 schlagen?", ["d5e4"]],
      ["exd5", "Dein Bauer ist auf D5 gelandet. Wer kann ihn zurückholen?", ["d8d5"]],
      ["Qxd5", "Die Dame steht mitten auf dem Brett. Welcher Springer kann sie von C3 aus angreifen?"],
      ["Nc3", "Jetzt spielt dein Springer mit und die Dame muss aufpassen. Dein Bauer auf G4 hat dabei noch gar nicht geholfen.", ["c3d5"]],
    ],
  },
  {
    key: "jerome", title: "Jerome-Gambit", prefix: 7,
    rule: "Erst der Läufer, dann der Springer. Für zwei Schachgebote riskierst du gleich zwei Figuren. Zähl am Ende nach, was du zurückbekommst.",
    example: "Schwarz kann nach dem ersten Schach mit dem König schlagen. Dann darf der König nicht mehr rochieren. Reicht das für dich zum Sieg?",
    ask: "Wieder geht’s italienisch los. Zieh den Bauern vor deinem König zwei Felder vor.",
    moves: [...italianStart,
      ["Bc5", "Diesmal wagen wir das Opfer. Wo kann dein Läufer einen Bauern mit Schach schlagen?"],
      ["Bxf7+", "Schach! Nur der König bewacht diesen Bauern.", ["f7e8"]],
      ["Kxf7", "Der König steht auf F7. Welchen Bauern kann dein Springer jetzt mit Schach nehmen?"],
      ["Nxe5+", "Schon wieder Schach! Aber der schwarze Springer kann deinen Springer schlagen.", ["e5f7","c6e5"]],
      ["Nxe5", "Nun ist der Weg für deine Dame frei. Gib von H5 aus Schach."],
      ["Qh5+", "Schau in beide Richtungen. Die Dame greift den König und den Läufer auf C5 an.", ["h5f7","h5c5"]],
      ["Ng6", "Der Springer blockt das Schach. Was kann deine Dame auf der fünften Reihe einsammeln?"],
      ["Qxc5", "Du hast den Läufer zurück. Für deinen Springer hast du zwei Bauern bekommen. Schwarz hat noch eine Figur mehr!"],
    ],
  },
  {
    key: "alien", title: "Alien-Gambit", prefix: 11,
    context: "Gegen Caro-Kann lockst du den König mit einem Springeropfer nach F7. Jetzt kann Schwarz nicht mehr rochieren. Nach dem Fehler 7. … Lg4 holst du die Figur zurück und hast am Ende einen Bauern mehr. Mit 7. … e6 kann Schwarz die Gabel vermeiden.",
    rule: "Nach Springer von G5 nach F7 kann Schwarz mit König von E8 nach F7 zurückschlagen. Bei dem Tausch gibst du mehr her, als du bekommst.",
    example: "Schau auf F7 und G4. Kann eine Antwort beides schützen?",
    ask: "Schick zuerst den Bauern vor deinem König nach E4.",
    moves: [openGame[0],
      ["c6", "Lass den Bauern vor deiner Dame gleich zwei Felder vorlaufen.", ["c6d5"]],
      dPawn,
      ["d5", "Bauer auf E4 in Gefahr! Wer könnte die Figur decken?", ["d5e4"]],
      ["Nc3", "Der Springer auf C3 sichert E4.", ["c3e4"]],
      ["dxe4", "Auf E4 hat dein Gegner zugeschlagen. Kannst du sicher zurückschlagen?"],
      ["Nxe4", "Jetzt steht die Figur mitten auf dem Brett. Wer kann sie da vertreiben?"],
      ["Nf6", "Schwarz greift den Springer an. Wie kommst du dem Angriff zuvor? Schau auf G5.", ["f6e4"]],
      ["Ng5", "Welche Felder greift die Figur auf G5 an? Prüfe das vor deinem Zug.", ["g5f7"]],
      ["h6", "Springer auf G5 in Gefahr! Was kannst du schlagen?", ["h6g5"]],
      ["Nxf7", "Doppelangriff! Du greifst D8 und H8 an. Kann der Gegner beide retten?", ["f7d8","f7h8"]],
      ["Kxf7", "König auf F7. Wer wartet hinten noch auf seinen ersten Zug? Probier’s mal mit der Figur auf G1."],
      ["Nf3", "So bringst du eine Figur ins Spiel.", ["f3e5"]],
      ["Bg4", "Schau auf F7 und G4. Prüfe Schachgebote, Schlagzüge und Drohungen. Welche Idee findest du?", ["g4f3","g4d1"]],
      ["Ne5+", "Schach und Gabel! Du greifst F7 und G4 an. Kann der Gegner beide retten?", ["e5f7","e5g4"]],
      ["Ke8", "Was kannst du schlagen?", ["e5g4"]],
      ["Nxg4", "Du schlägst eine Figur. Was kann dein Gegner als Nächstes tun?", ["f6g4","d1g4"]],
      ["Nxg4", "Auf G4 hat dein Gegner zugeschlagen. Kannst du sicher zurückschlagen?"],
      ["Qxg4", "Du schlägst die angreifende Figur. Wer hat in der Mitte mehr zu sagen?", ["g4e4","d4e5"]],
    ],
  },
  {
    key: "elephant", title: "Elefantengambit", prefix: 4, black: true,
    rule: "Du spielst Schwarz. Weiß greift deinen Bauern auf E5 an. Traust du dich, sofort selbst den weißen Bauern auf E4 anzugreifen?",
    example: "Weiß kann den angebotenen Bauern auf D5 nehmen. Überleg dir vorher, welche Figur du dann schnell ins Spiel bringen kannst.",
    ask: "Weiß hat E4 gespielt. Stell deinen E-Bauern direkt davor.",
    moves: [ePawn,
      ["e5", "Jetzt stehen sich die Bauern gegenüber. Wer greift deinen zuerst an?"],
      ["Nf3", "Der Springer greift E5 an. Mach einen Gegenangriff mit dem Bauern vor deiner Dame.", ["f3e5"]],
      ["d5", "Das ist das Elefantengambit. Jetzt wackelt auch der weiße Bauer auf E4.", ["d5e4"]],
      ["exd5", "Weiß nimmt den Bauern. Bring den Läufer von F8 nach D6, damit er E5 deckt."],
      ["Bd6", "Der Läufer hält E5. Weiß hat einen Bauern mehr. Jetzt zählt jeder Zug.", ["d6e5"]],
      ["d4", "Auch der weiße D-Bauer greift E5 an. Wie kann dein Bauer vorlaufen und den Springer jagen?"],
      ["e4", "Dein Bauer greift den Springer an. Schau auch zum Läufer! Er hat jetzt freie Sicht auf H2.", ["e4f3","d6h2"]],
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
      san.replace(/^N/, "S").replace(/^B/, "L").replace(/^Q/, "D")).join(" "),
    notes: steps.map(([, text]) => text),
    arrows: steps.map(([, , arrows]) => arrows ?? []),
  };
});

export function identifyOpening(history) {
  // A gambit can start as an Italian Game. Prefer the most specific match.
  let match;
  for (const chapter of openings) {
    if (chapter.signature.length > (match?.signature.length ?? 0) &&
        chapter.signature.every((san, i) => history[i] === san)) match = chapter;
  }
  return match;
}
