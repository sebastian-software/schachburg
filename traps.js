import { Chess } from "chess.js";

// The attacking line includes the tempting mistake. Start the defender
// immediately before it, so both roles see the same decision and consequences.
const examples = [
  {
    key: "fool", name: "Narrenmatt",
    setup: "f3 e5",
    rule: "Der F-Bauer hat die Diagonale zum weißen König geöffnet. Solange der G-Bauer noch auf G2 steht, kann er ein Schach auf H4 abblocken.",
    example: "Prüfe vor jedem Bauernzug am Königsflügel, wie du ein Schach auf der Diagonale H4–E1 beantworten würdest.",
    attack: "Die Bauern auf F3 und G4 lassen eine Diagonale offen. Wie setzt Schwarz in einem Zug matt?",
    attackHint: "Zieh die Dame von D8 ans andere Ende der freien Diagonale zum König.",
    defend: "Lass den G-Bauern als Schutz stehen. Entwickle den Springer von B1 so, dass er E4 deckt.",
    defendHint: "Von C3 aus hilft der Springer in der Mitte.",
    mistake: "Auf G4 ist dein Bauer schon zu weit vorgerückt. Was kann die schwarze Dame jetzt tun?",
    danger: [
      ["g4", "Damit ist der Weg von H4 nach E1 frei.", ["h4e1"]],
      ["Qh4#", "Matt! Auf F2 steht kein Bauer mehr und der Bauer auf G4 kann nicht zurück nach G3.", ["h4e1"]],
    ],
    safe: [
      ["Nc3", "Der Springer spielt mit. Der Bauer auf G2 kann im Notfall noch nach G3 ziehen."],
      ["Qh4+", "Schach! Stelle einen Bauern dazwischen und greife dabei die Dame an.", ["h4e1"]],
      ["g3", "Gerettet! Die Dame muss sich um ihre eigene Sicherheit kümmern. Der Bauer auf H2 schützt G3.", ["g3h4","h2g3"]],
    ],
  },
  {
    key: "scholar", name: "Schäfermatt",
    setup: "e4 e5 Qh5 Nc6",
    rule: "Die weiße Dame zielt auf F7. Der König ist dort der einzige Verteidiger. Sobald auch der Läufer auf C4 angreift, droht Matt.",
    example: "Ein Angriff auf die Dame hilft nur, wenn er auch die Mattdrohung stoppt. Achte darauf, ob sich die Dame von einer anderen Seite wieder an F7 heranschleicht.",
    attack: "Die Dame schaut auf F7. Wie kannst du mit deinem Läufer einen zweiten Angreifer dazuholen?",
    attackHint: "Die Diagonale von C4 führt direkt nach F7.",
    defend: "Dame und Läufer zielen auf F7. Schiebe einen Bauern zwischen Dame und F7 und greife damit die Dame an.",
    defendHint: "Der Bauer von G7 kann die Diagonale auf G6 sperren.",
    mistake: "Der Springer jagt die Dame, aber F7 bleibt bedroht. Schau, wo die Dame landen kann.",
    danger: [
      ["Bc4", "Zwei Angreifer gegen einen Verteidiger. Schwarz muss F7 schützen.", ["c4f7","h5f7"]],
      ["Nf6", "Der Springer greift die Dame an. Wo kann sie mit Matt zuschlagen?", ["f6h5"]],
      ["Qxf7#", "Schäfermatt! Der Läufer schützt die Dame auf F7. Der König darf sie nicht nehmen.", ["c4f7","f7e8"]],
    ],
    safe: [
      ["g6", "Die Diagonale ist zu. Deine Bauern auf F7 und H7 schützen G6.", ["g6h5"]],
      ["Qf3", "Die Dame zielt schon wieder auf F7. Blockiere die F-Linie mit dem Springer von G8.", ["f3f7","c4f7"]],
      ["Nf6", "Jetzt passt der Springerzug! Er blockiert die Dame und bringt eine Figur ins Spiel.", ["f3f6"]],
    ],
  },
  {
    key: "legal", name: "Seekadettenmatt",
    setup: "e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6",
    rule: "Der Läufer auf G4 fesselt den Springer an die Dame. Weiß darf den Springer trotzdem ziehen. Wer die Dame nimmt, lässt ein Matt in zwei Zügen zu.",
    example: "Vor einem großen Materialgewinn lohnt ein Blick auf alle gegnerischen Schachgebote. Hier kann Schwarz den Springer mit einem Bauern schlagen und das Matt verhindern.",
    attack: "Welcher Springer kann auf E5 schlagen und dem schwarzen Läufer dabei die Dame anbieten?",
    attackHint: "Zieh den Springer vor deiner Dame von F3 weg.",
    defend: "Die weiße Dame ist zu haben. Schlage stattdessen den gefährlichen Springer auf E5 mit einem Bauern.",
    defendHint: "Der Bauer auf D6 kann den Springer beseitigen.",
    mistake: "Du hast die Dame gewonnen. Doch beide weißen Springer und der Läufer können jetzt gemeinsam mattsetzen.",
    danger: [
      ["Nxe5", "Die Dame ist ungedeckt. Nimmt Schwarz das Angebot an, beginnt der Mattangriff.", ["g4d1","e5f7"]],
      ["Bxd1", "Die Dame ist weg. Locke den König mit einem Läuferschach auf F7 aus seinem Versteck.", ["c4f7"]],
      ["Bxf7+", "Der Springer auf E5 schützt den Läufer. Dem König bleibt nur E7.", ["e5f7","e8e7"]],
      ["Ke7", "Der König steht mitten im Brett. Welcher Zug des Springers von C3 setzt matt?"],
      ["Nd5#", "Seekadettenmatt! Der Springer auf D5 gibt Schach. Sein Partner deckt D7 und F7, der Läufer deckt E8 und E6.", ["d5e7","e5d7","f7e8"]],
    ],
    safe: [
      ["dxe5", "Du hast den Springer entfernt, der den Läufer auf F7 schützen sollte. Die Mattkombination ist gestoppt."],
      ["Qxg4", "Weiß nimmt den Läufer. Entwickle den Springer von G8 mit einem Angriff auf die Dame."],
      ["Nf6", "Die Dame wird angegriffen. Weiß hat einen Bauern gewonnen, doch dein König ist dem Matt entkommen.", ["f6g4"]],
    ],
  },
];

function variation(fen, moves) {
  const board = new Chess(fen);
  return {
    line: moves.map(([san]) => board.move(san).lan),
    notes: moves.map(([,text]) => text),
    arrows: moves.map(([, ,arrows]) => arrows ?? []),
  };
}

export const traps = examples.flatMap(t => {
  const position = new Chess();
  for (const move of t.setup.split(" ")) position.move(move);
  const mistakeIndex = t.danger.length === 2 ? 0 : 1;
  const shared = { trap: true, rule: t.rule, example: t.example };
  const attackKey = t.key + "Attack", defenseKey = t.key + "Defense";
  const attack = new Chess(position.fen()), defense = new Chess(position.fen());
  if (mistakeIndex) defense.move(t.danger[0][0]);
  else attack.move(t.danger[0][0]);
  const failure = variation(defense.fen(), t.danger.slice(mistakeIndex));
  failure.notes[0] = t.mistake;
  return [
    {
      ...shared, key: defenseKey, partner: attackKey, title: t.name + " · Abwehr",
      fen: defense.fen(), ask: t.defend, hint: t.defendHint, failure,
      ...variation(defense.fen(), t.safe),
    },
    {
      ...shared, key: attackKey, partner: defenseKey, title: t.name + " · Angriff",
      fen: attack.fen(), ask: t.attack, hint: t.attackHint,
      ...variation(attack.fen(), t.danger.slice(1 - mistakeIndex)),
    },
  ];
});
