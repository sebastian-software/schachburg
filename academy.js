import { Chess } from "chess.js";

export const courses = [
  ["Taktik", 1200, "Rechne bis zum Ende der Kombination. Was bleibt nach dem letzten Schlag?"],
  ["Strategie", 1500, "Suche einen Plan. Welche Figur steht schlecht und wo wäre sie stärker?"],
  ["Königsangriff", 1700, "Zähle Angreifer und Verteidiger. Wo kann der König noch entkommen?"],
  ["Endspiele", 1800, "Prüfe, ob du gewinnen musst oder ob ein Remis schon ein Erfolg ist."],
  ["Meisterpläne", 2000, "Wechsle die Perspektive. Was würde die andere Seite am liebsten spielen?"],
];

// Positions are composed teaching examples. Uppercase pieces are white.
// The first piece to move determines the side. Notes may add tactical arrows
// after a |, otherwise the board traces the move just played.
export const academy = [];
function lesson(course, key, title, setup, moves, rule, ask, ...steps) {
  const board = new Chess();
  board.clear();
  for (const token of setup.split(" ")) {
    const type = token[0].toLowerCase(), square = token.slice(1);
    const color = type === token[0] ? "b" : "w";
    if (board.get(square) || !board.put({ type, color }, square))
      throw new Error(title + " · " + token);
  }
  const line = moves.split(" ");
  const side = board.get(line[0].slice(0, 2)).color;
  const fen = board.fen().replace(" w ", " " + side + " ");
  academy.push({
    course, key: "academy-" + key, title, fen, line, rule, ask,
    notes: steps.map(s => s.split("|")[0]),
    arrows: steps.map((s, i) => s.split("|")[1]?.split(" ") ?? [line[i].slice(0,4)]),
  });
}

lesson(0, "deflect", "Ablenkung", "Kg1 Re1 Ra1 kg8 re8 qd7 ra7 Qg3 pf7 pg7 ph7", "e1e8 d7e8 a1a7",
  "Eine Figur kann zwei Aufgaben haben. Lenke sie mit Schach von einer ab.",
  "Die Dame bewacht E8 und A7. Wo schlägst du zuerst?",
  "Der Turm gibt Schach. Die Dame muss eingreifen.|e8g8",
  "Jetzt fehlt auf A7 die Deckung. Wer nutzt das aus?",
  "Du hast beide Türme bekommen und nur einen verloren.");
lesson(0, "attract", "Hinlenkung", "Kg1 Rd1 Ne5 ke8 qh8 pf7", "d1d8 e8d8 e5f7 d8e7 f7h8",
  "Locke den König auf ein Feld, das der Springer zusammen mit der Dame angreifen kann.",
  "Wie lockst du den König nach D8?",
  "Du bietest den Turm mit Schach an.", "Der König nimmt. Finde die Gabel.",
  "Der Springer greift König und Dame an.|f7d8 f7h8", "Der König weicht aus. Hol dir den Lohn.",
  "Für den Turm hast du die Dame und einen Bauern bekommen.");
lesson(0, "overload", "Überlastung", "Kg1 Ra1 Rb1 kg8 ra8 bb6 pc5 qd8 pf7 pg7 ph7 Pf2 Pg2 Ph2 Qc2", "a1a8 d8a8 b1b6",
  "Prüfe, ob ein Verteidiger nach dem ersten Rückschlag noch das zweite Ziel erreicht.",
  "Die Dame deckt beide Figuren. Welche kannst du mit Schach nehmen?",
  "Schwarz nimmt den Turm auf A8 zurück.", "Vorher deckte die Dame B6 über C7. Was hat sich geändert?",
  "Auch der Läufer fällt.");
lesson(0, "zwischen", "Der Zwischenzug", "Kg1 Qd1 Bc4 Ne5 kg8 rd4 pf7 pg7 ph7", "c4f7 g8f8 d1d4",
  "Bevor du eine Figur schlägst, prüfe, ob du mit Schach noch mehr gewinnen kannst.",
  "Der Turm steht auf D4. Kannst du zuerst einen Bauern mitnehmen?",
  "Schach zwingt den König zu einer Antwort.", "Der König weicht aus. Was ist auf D4 geblieben?", "Du hast Turm und Bauer erobert. Dein Läufer steht noch auf F7.");
lesson(0, "clearance", "Räumung mit Tempo", "Kg1 Re1 Be4 kg8 pf7 pg7 ph7 qe8 Ng5", "e4h7 g8f8 e1e8 f8e8 h7d3",
  "Räume die Angriffslinie mit Schach, damit der Gegner keine Zeit zur Abwehr hat.",
  "Wer versperrt dem Turm die E-Linie?", "Der Läufer gibt Schach und räumt E4.",
  "Der König weicht aus. Nutze jetzt die offene Linie.", "Der Turm erobert die Dame mit Schach.", "Der König nimmt. Bring den Läufer aus der Ecke ins Zentrum.", "Der Läufer ist zurück. Du hast die Dame für einen Turm gewonnen.");
lesson(0, "skewer", "Der Spieß von hinten", "Kd3 Qa3 kg7 rh8", "h8h3 d3d4 h3a3",
  "Steht der König vor einer wertvollen Figur, kann ein Schach den Weg freiräumen.",
  "Wo bekommt dein Turm den König vor die Dame?", "Der König steht im Schach.", "Was steht dahinter?", "Die Dame fällt.");
lesson(0, "boden", "Bodens Matt", "Kc1 Rd1 Nd2 Pa2 Pb2 Pc3 kg8 qa5 bf8 bf5", "a5c3 b2c3 f8a3",
  "Zwei Läufer auf sich kreuzenden Diagonalen können einen König einsperren. Öffne dafür die Diagonale zum König.",
  "Du spielst Schwarz. Wie lockst du B2 aus dem Weg?",
  "Die Dame bietet sich mit Schach an.", "Der Bauer nimmt. Welche Diagonale führt jetzt bis C1?",
  "Matt! Ein Läufer gibt Schach, der andere nimmt B1 und C2.|a3c1 f5b1");
lesson(0, "pawnFork", "Die Bauerngabel vorbereiten", "Kg1 Pd3 Be3 kg8 nb7 ne5 pc5", "e3c5 b7c5 d3d4",
  "Zwei wertvolle Figuren auf derselben Reihe können einem Bauern zum Opfer fallen.",
  "Wie lockst du den Springer von B7 nach C5?", "Der Läufer nimmt den Bauern.", "Die Figuren stehen jetzt nebeneinander. Wo ist die Gabel?", "Der Bauer greift beide Springer an. Nach einem Springerschach musst du zuerst deinen König retten.|d4c5 d4e5");
lesson(0, "wind", "Die Zwickmühle", "Kg1 Bf6 Rg7 kh8 pa7 pb7 ph6 rf8", "g7b7 h8g8 b7g7 g8h8 g7a7",
  "Wechsle zwischen Abzugs- und Turmschach. Dazwischen kann der Turm Material einsammeln.",
  "Der Läufer zielt auf H8. Wie nimmst du B7 mit Schach?",
  "Der Läufer gibt das Schach.|f6h8", "Der König geht nach G8. Stell die Ausgangslage wieder her.",
  "Der Läufer schützt den Turm.|f6g7 g7g8", "Der König kehrt zurück. Was kannst du noch holen?",
  "Auch der zweite Bauer fällt mit Abzugsschach.|f6h8");
lesson(0, "ladder", "Matt in drei Zügen", "Kg1 Ra1 Rb5 ke6", "a1a6 e6e7 b5b7 e7e8 a6a8",
  "Schneide dem König mit einem Turm den Rückweg ab. Der andere treibt ihn an den Rand.",
  "Gib mit dem A-Turm Schach. In dieser Variante weicht der König zweimal gerade zurück.", "Eine Reihe ist gesperrt.", "Der König weicht zurück. Setze die Leiter fort.",
  "Die Türme wechseln sich ab.", "Noch ein Schritt.", "Am Rand gibt es kein Entkommen.");

lesson(1, "outpost", "Der ewige Springer", "Kg1 Nc3 Pc4 Pe4 Pf2 Pg2 Ph2 kg8 pc5 pe5 pf7 pg7 ph6 rd8 Ra1 Pa2 pb7", "c3d5 d8d7 a1b1",
  "Ein Vorposten ist ein gedecktes Feld, von dem kein feindlicher Bauer deine Figur vertreiben kann.",
  "Welches Feld im Zentrum wird von zwei weißen Bauern gedeckt?",
  "D5 ist sicher. C5 und E5 können nicht rückwärts ziehen.|c4d5 e4d5",
  "Der Turm räumt D8. Besetze mit deinem Turm die halboffene B-Linie.",
  "Der Springer kontrolliert B6 und C7. Der Turm greift B7 an.|d5b6 b1b7");
lesson(1, "badBishop", "Den Läufer befreien", "Kg1 Bc1 Pb2 Pd2 Pe4 Pf2 Pg2 Ph2 kg8 bc8 pb7 pd6 pe5 pf7 pg7 ph7", "d2d3 c8e6 c1e3",
  "Ein Läufer hinter eigenen Bauern braucht eine freie Diagonale. Suche den Bauern, der ihm im Weg steht.",
  "Welcher Bauernzug öffnet dem Läufer den Weg und stützt E4?",
  "Ein Schritt genügt. Dein Bauer schützt E4.|d3e4 c1e3", "Schwarz entwickelt den Läufer. Stelle deinen auf die E-Linie.",
  "Von E3 schaut der Läufer bis A7 und H6.|e3a7 e3h6");
lesson(1, "openFile", "Die offene Linie", "Kg1 Ra1 Rf1 Pa2 Pb2 Pe3 Pf2 Pg2 Ph2 kg8 ra8 rf8 pa7 pb7 pe6 pf7 pg7 ph7", "a1d1 a8c8 d1d7",
  "Eine offene Linie ist eine Straße. Suche am Ende ein Feld, auf dem du etwas angreifen kannst.",
  "Welcher Turm erreicht die D-Linie und lässt den anderen Turm hinter F2?",
  "Auf der D-Linie steht kein Bauer.", "Schwarz wählt die C-Linie. Wo greifst du zwei Bauern zugleich an?",
  "Auf der siebten Reihe greift der Turm B7 und F7 an.|d7b7 d7f7");
lesson(1, "blockade", "Einen Freibauern blockieren", "Kg1 Nf3 Pf2 Pg2 Ph2 kg8 pd5 pf7 pg7 ph7", "f3d4 g8f8 g1f1",
  "Ein Springer direkt vor einem Freibauern blockiert ihn und kann trotzdem über ihn springen.",
  "Stoppe den D-Bauern, bevor er ins Rollen kommt.",
  "D4 ist besetzt. Der Bauer kann nicht vorwärts.|d4c6 d4e6", "Der schwarze König kommt näher. Führe deinen König zur Mitte.",
  "Der König nähert sich über E2. So kann er den Springer später ablösen.|f1e2");
lesson(1, "isolate", "Den isolierten Bauern belagern", "Kg1 Rd1 Nc3 Pf2 Pg2 Ph2 kg8 rd8 nf6 pd5 pf7 pg7 ph7", "d1d4 g8f8 c3e2",
  "Ein isolierter Bauer hat keine Nachbarbauern. Blockiere ihn, bevor du den Druck erhöhst.",
  "Wie blockierst du D5 mit dem Turm?",
  "Von D4 greift der Turm den Bauern direkt an.", "Schwarz holt den König. Beginne die Springerreise über die zweite Reihe.",
  "Über F4 kann der Springer ebenfalls D5 angreifen.|e2f4 f4d5");
lesson(1, "chain", "Die Bauernkette angreifen", "Kg1 Pd4 Pe5 Pc3 Pf2 Pg2 Ph2 kg8 pd5 pe6 pc7 pb6 pf7 pg7 ph7", "c7c5 g1f1 c5d4 c3d4 g8f8",
  "Greife eine Bauernkette am Fuß an. Wenn ein Bauer zurückschlägt, hat er seinen alten Platz verlassen.",
  "Du spielst Schwarz. Wie greifst du D4 von der Seite an?",
  "C5 trifft D4, den Stützpunkt von E5.|c5d4 d4e5", "Weiß zieht den König heran. Löse die Spannung auf D4.",
  "Der ursprüngliche D-Bauer fällt.", "C3 übernimmt seine Aufgabe. Hole nun den König zur Mitte.",
  "D4 hat keinen C-Bauern mehr als Rückhalt. Der König kann sich über E7 nähern.");
lesson(1, "space", "Raum gewinnen", "Kg1 Pc4 Pd4 Pe4 Pf2 Pg2 Ph2 kg8 nc6 pd6 pe5 pf7 pg7 ph7 Nb1", "d4d5 c6e7 b1c3",
  "Ein Vorstoß lohnt sich besonders, wenn er Platz schafft und gleichzeitig eine Figur vertreibt.",
  "Welcher Bauer kann den Springer mit Unterstützung von C4 und E4 angreifen?",
  "D5 gewinnt Raum und greift C6 an.|d5c6", "Der Springer zieht sich zurück. Entwickle jetzt deine letzte Figur.",
  "C3 stützt E4. Behalte den Rückhalt deiner Bauernkette im Blick.|c3e4");
lesson(1, "pair", "Das Läuferpaar", "Kg1 Bc1 Bf1 Pe4 Pd4 Pf2 Pg2 Ph2 kg8 nc6 nf6 pe5 pd6 pf7 pg7 ph7", "d4e5 d6e5 f1c4",
  "Zwei Läufer ergänzen sich auf hellen und dunklen Feldern. Öffne ihnen Diagonalen.",
  "Welcher Tausch räumt D4 für die Läufer?",
  "Der Bauer verlässt D4.", "Schwarz nimmt zurück. Welcher Läufer kann F7 ins Visier nehmen?",
  "Der helle Läufer zielt auf F7. Der andere kann nach G5.|c4f7 c1g5");
lesson(1, "worst", "Die schlechteste Figur", "Kg1 Na3 Re1 Pa2 Pb2 Pe4 Pf3 Pg2 Ph2 kg8 nf6 re8 pa7 pb7 pe5 pf7 pg7 ph7", "a3c4 e8e6 c4e3",
  "Suche die Figur mit den wenigsten Aufgaben. Plane für sie eine Route mit zwei Zügen.",
  "Wie bringst du den Randspringer über C4 in Richtung Zentrum?",
  "Schon jetzt greift er E5 an.|c4e5", "Der Turm deckt E5. Finde den Weg über E3 zum Vorposten D5.",
  "Von E3 aus erreicht der Springer D5 und F5.|e3d5 e3f5");
lesson(1, "twoWings", "Zwei Schwächen", "Kh2 Rb1 Pf2 Pg2 Ph3 Pa3 Pc3 kg8 rc8 pa5 pe5 pf7 pg7 ph7", "b1b5 c8a8 b5e5",
  "Greife weit auseinanderliegende Ziele an. Wenn eines entkommt, bleibt oft das andere zurück.",
  "Auf welcher Reihe kann dein Turm zwei lose Bauern angreifen?",
  "Der Turm greift gleichzeitig A5 und E5 an.|b5a5 b5e5", "Der Turm deckt den A-Bauern. Welches Ziel ist geblieben?",
  "E5 fällt. Behalte jetzt den entfernten A-Bauern im Blick.");

lesson(2, "greek", "Das griechische Geschenk", "Kg1 Qd1 Bd3 Nf3 Pe5 Bc1 kg8 rf8 pf7 pg7 ph7", "d3h7 g8h7 f3g5 h7g8 d1h5",
  "Vor einem Läuferopfer auf H7 prüfst du, ob Springer und Dame rechtzeitig nachkommen. Rechne auch mit einer Ablehnung.",
  "Wie lockst du den König aus der Deckung?", "Der Läufer bietet sich mit Schach an.",
  "Der König nimmt. Welcher Springer kann Schach geben und zugleich die Diagonale der Dame räumen?",
  "Der Läufer auf C1 schützt G5.|c1g5 g5h7", "Der König geht zurück. Bring die Dame auf die H-Linie.",
  "Auf H7 droht Matt. Der Springer schützt die Dame beim Einschlag.|h5h7 g5h7");
lesson(2, "hook", "Der Bauernhaken", "Kg1 Qh6 Pf6 kg8 rf8 pf7 pg6 ph7", "h6g7",
  "Ein weit vorgerückter Bauer kann ein Feld direkt vor dem gegnerischen König decken. Prüfe, ob der König die Dame dort schlagen darf.",
  "Wo gibt deine Dame ein gedecktes Schach?", "Matt! F6 deckt G7. Die Dame nimmt dem König auch H8 und F8.|f6g7 g7g8");
lesson(2, "lift", "Der Turmschwenk", "Kg1 Re1 Qd3 kg8 rf8 pf7 pg7 ph7", "e1e3 h7h6 e3g3",
  "Ein Turm gelangt oft schneller über die dritte Reihe zum König als über die Grundreihe.",
  "Hebe den Turm auf die Höhe der Dame.", "Auf der dritten Reihe kann der Turm seitlich schwenken.",
  "Schwarz hat ein Luftloch geschaffen. Wie setzt du G7 unter Druck?",
  "Der Turm zielt auf G7. Prüfe auch die Diagonale der Dame nach H7.|g3g7 d3h7");
lesson(2, "battery", "Dame vor Läufer", "Kg1 Qe2 Bd3 kg8 rf8 pf7 pg7 ph7", "e2e4 f7f5 e4d5",
  "Eine Batterie besteht aus zwei Figuren auf einer Linie. Steht die Dame vorn, kann der Läufer sie beim Eindringen schützen.",
  "Stelle die Dame zwischen den Läufer und H7.",
  "Auf H7 droht die Dame mit Unterstützung des Läufers einzudringen.|e4h7 d3e4",
  "F5 unterbricht die Diagonale. Wechsle mit Schach auf die Nachbardiagonale.",
  "Schach über E6 und F7. Der Bauernzug hat diese Diagonale geöffnet.|d5g8");
lesson(2, "opposite", "Angriff bei langer Rochade", "Kc1 Rd1 Rh1 Pa2 Pb2 Pc2 Pf2 Pg2 Ph2 kg8 ra8 rf8 pa7 pb7 pc7 pf7 pg6 ph7", "h2h4 a7a5 h4h5",
  "Bei entgegengesetzten Rochaden kann hier der H-Bauer vorrücken, ohne den eigenen König zu entblößen. Vergleiche das Tempo beider Angriffe.",
  "Welcher Randbauer kommt in zwei Schritten an G6 heran?", "Der H-Bauer marschiert vor dem Turm.",
  "Schwarz beginnt auf der anderen Seite. Stelle jetzt Kontakt zu G6 her.",
  "Wenn Schwarz auf H5 nimmt, öffnet sich die H-Linie für deinen Turm.|h5g6 h1h5");
lesson(2, "backDoor", "Die Hintertür", "Kg1 Ra1 Pf2 Pg2 Ph2 kg8 re8 re2 pf7 pg7 ph7", "e2e1 a1e1 e8e1",
  "Verdopple deine Türme auf der offenen Linie und rechne alle Rückschläge durch.",
  "Schwarz am Zug. Wie zwingst du den Turm auf A1 zum Schlagen?",
  "Der vordere Turm gibt Schach. Sein Partner deckt ihn.|e1g1 e8e1", "Weiß nimmt. Jetzt kommt der hintere Turm.",
  "Matt! Die drei eigenen Bauern versperren dem König den Weg.|e1g1");
lesson(2, "exchange", "Das Qualitätsopfer", "Kg1 Qh5 Rf3 Bd3 kg8 rf8 nf6 pf7 pg7 ph7", "f3f6 g7f6 h5h7",
  "Der Springer auf F6 hält H7. Ist das Matt sicher, darfst du einen Turm für den Springer geben.",
  "Die Dame ist angegriffen. Kannst du den Angreifer mit dem Turm entfernen?",
  "Jetzt fehlt der Wächter von H7.", "Der Bauer nimmt zurück. Wo greift die Dame ein?",
  "Matt! Der Läufer schützt die Dame, F8 ist besetzt.|d3h7 h7g8");
lesson(2, "arabian", "Arabisches Matt", "Kg1 Rb7 Ne4 kh8 ra8", "e4f6 a8f8 b7h7",
  "Beim arabischen Matt deckt der Springer den Turm und nimmt dem König ein Fluchtfeld.",
  "Welcher Springersprung deckt H7 und G8?", "Der Springer steht bereit.|f6g8 f6h7",
  "Schwarz greift den Springer an. Wie kommst du dem Angriff zuvor?",
  "Matt! G7 hält der Turm, G8 und H7 der Springer.|f6g8 f6h7");
lesson(2, "luft", "Ein Luftloch schaffen", "Kg1 Ra7 Pf2 Pg2 Ph2 kg8 re8 pf7 pg7 ph7", "h2h3 e8e1 g1h2",
  "Vor dem Angriff lohnt ein Blick zurück. Ein freies Feld kann ein Matt auf der Grundreihe verhindern.",
  "Wie verhinderst du das drohende Matt auf E1 mit dem H-Bauern?",
  "Der König hat jetzt einen Ausgang.|g1h2", "Der Turm kommt trotzdem. Nutze das freie Feld.",
  "Der König ist entkommen. Dein Turm bleibt auf der siebten Reihe aktiv.");
lesson(2, "counter", "Gegenangriff mit Schach", "Kg1 Qd1 Rd4 Pf2 Pg2 Ph2 kg8 qe7 pc5 pf7 pg7 ph7", "d4d8 e7d8 d1d8",
  "Eine angegriffene Figur muss nicht zurückweichen. Suche zuerst nach einem Schach, das noch stärker droht.",
  "Der Bauer auf C5 greift den Turm an. Wo schlägt der Turm zurück, ohne den Bauern zu nehmen?",
  "Der Turm gibt Schach. Die Dame auf D1 deckt ihn aus der Ferne.|d1d8 d8g8", "Schwarz nimmt mit der Dame. Wer übernimmt jetzt?",
  "Matt! Die Dame folgt dem Turm bis auf die Grundreihe.|d8g8");

lesson(3, "tempo", "Zugzwang vor dem Ziel", "Kc6 Pc5 kc8", "c6d6 c8d8 c5c6 d8c8 c6c7",
  "Ein Bauer kann einen Wartezug liefern. Halte den König nahe genug, um ihn beim Vorrücken zu schützen.",
  "Weiche nach rechts auf die D-Linie aus und halte C7.",
  "Dein König kontrolliert C7 und D7.", "Schwarz folgt. Gib den Zug mit dem Bauern ab.",
  "Der schwarze König muss weichen.", "Er stellt sich vor den Bauern. Schiebe ihn ohne Schach auf die siebte Reihe.",
  "Schwarz muss nach B7. Dein König zieht nach D7 und sichert C8.");
lesson(3, "triangle", "Das Königsdreieck", "Kd5 Pc5 kd7 pc7", "d5e5 d7c6 e5d4 c6d7 d4d5",
  "Wenn dein König für denselben Rückweg drei Züge braucht und der andere nur zwei, wechselt das Zugrecht.",
  "Spiele ein Dreieck über E5 und D4. Welche Stellung möchtest du wieder erreichen?",
  "Du weichst seitlich aus.", "Schwarz greift C5 an. Decke ihn von der vierten Reihe aus.",
  "Der Bauer ist sicher.|d4c5", "Schwarz kehrt nach D7 zurück. Schließe das Dreieck.",
  "Alles steht wie am Anfang. Jetzt muss Schwarz ziehen. Prüfe, ob er C6 oder E6 freigibt.");
lesson(3, "square", "Das Quadrat des Bauern", "Kh1 Pa4 ke7", "e7d6 a4a5 d6c5 a5a6 c5b6",
  "Stell dir ein Quadrat von A4 bis A8 und E8 vor. Erreichst du es rechtzeitig, kannst du den Bauern ohne Hilfe einholen.",
  "Du spielst Schwarz. Nähere dich dem Bauern diagonal über die sechste Reihe.",
  "D6 liegt im Quadrat.", "Das Quadrat schrumpft. Bleibe darin und nähere dich der C-Linie.",
  "C5 reicht gerade noch.", "Der Bauer rückt vor. Greife ihn von der Seite an.",
  "Selbst nach A7 kommt der König rechtzeitig über B7. Remis ist gesichert.|b6b7 b7a8");
lesson(3, "break", "Drei gegen drei", "Kh1 Pa5 Pb5 Pc5 kh8 pa7 pb7 pc7", "b5b6 a7b6 c5c6 b7c6 a5a6",
  "Zwei Bauern können sich opfern, damit der dritte durchkommt. Entscheidend ist, welcher gegnerische Bauer zuerst schlägt.",
  "Welchen Bauern schiebst du zwischen zwei schwarze Bauern?",
  "B6 greift beide Nachbarn an.|b6a7 b6c7", "Der A-Bauer nimmt. Lenke nun B7 von der A-Linie weg.",
  "C6 bietet sich an.", "B7 nimmt auch den zweiten Bauern. Welche Bahn ist frei?",
  "Der A-Bauer läuft durch. Vergleiche die Wege beider Seiten zur Umwandlung.|a6a8");
lesson(3, "lucena", "Lucena · die Brücke", "Kc8 Pc7 Rf1 kg7 ra2", "f1f4 a2a1 c8d7 a1d1 d7e6 d1e1 e6d5 e1d1 f4d4",
  "Der eigene König blockiert das Umwandlungsfeld. Bereite auf der vierten Reihe einen Schutz gegen die seitlichen Turmschachs vor.",
  "Auf welcher Reihe kann dein Turm später die Schachs abfangen?",
  "Der Turm wartet auf der vierten Reihe.", "Der Gegner wartet ebenfalls. Räume C8 über D7.",
  "C8 ist frei und der König deckt C7.", "Schach von hinten. Weiche auf die E-Linie aus.",
  "Von D1 aus kann der Turm C7 nicht schlagen.", "Wieder Schach. Nähere dich D4.",
  "Der König erreicht D5.", "Noch ein Schach. Baue die Brücke!",
  "D4 blockiert das Schach. Nach Turmtausch nimmt dein König zurück und der Bauer läuft durch.|d5d4 c7c8");
lesson(3, "philidor", "Philidor · die sechste Reihe", "Kd5 Pe4 Rh1 ke8 ra2", "a2a6 h1h7 a6b6 e4e5 b6b1",
  "Der verteidigende Turm hält den König von der sechsten Reihe fern. Erst wenn der Bauer vorrückt, wechselt er nach hinten.",
  "Schwarz hält remis. Auf welche Reihe muss dein Turm?",
  "Der weiße König kommt nicht nach vorn.|a6h6", "Der Turm auf H7 stört dich nicht. Warte eine Linie weiter.",
  "Die Sperre bleibt bestehen.", "Der Bauer ist vorgerückt und bietet seinem König keinen Schutz mehr. Wechsle auf die erste Reihe.",
  "Jetzt drohen Schachs von hinten. Der König findet vor seinem Bauern kein Versteck.|b1e1");
lesson(3, "wrong", "Der falsche Läufer", "Kf6 Bg4 Ph6 kg8", "g8h7 g4f3 h7h8",
  "Beim Randbauern zählt die Farbe des Eckfeldes. Ein Läufer auf hellen Feldern kann den König aus der dunklen Ecke H8 nicht vertreiben.",
  "Du hast nur den König. Wie näherst du dich der Ecke über die siebte Reihe?",
  "Der König nähert sich der Ecke.", "Der Läufer kann H8 nicht angreifen. Nimm das Umwandlungsfeld ein.",
  "Bleib in der Nähe von H8. Die Mehrfigur reicht hier nicht zum Sieg.");
lesson(3, "distance", "Fernopposition", "Kd2 Pa2 ke8 pa7", "d2e2 e8d7 e2d3 d7c6 d3c4",
  "Bei der Opposition stehen die Könige auf einer Linie. Zwischen ihnen liegt eine ungerade Zahl freier Felder. Wer jetzt ziehen muss, weicht oft zuerst aus.",
  "Nimm die Fernopposition auf der E-Linie.",
  "Fünf freie Felder trennen euch.|e2e8", "Schwarz geht auf die D-Linie. Folge ihm mit einem diagonalen Schritt.",
  "Nur noch drei Felder Abstand.|d3d7", "Wieder weicht Schwarz seitlich aus. Nimm die direkte Opposition.",
  "Nur C5 liegt zwischen euch. Schwarz ist am Zug.|c4c6");
lesson(3, "cut", "Den König abschneiden", "Kc4 Pb4 Rh1 kf6 ra8", "h1e1 a8c8 c4b5",
  "Ein Turm kann eine ganze Linie sperren. Der gegnerische König muss dann zusehen, wie dein König den Freibauern begleitet.",
  "Wie hältst du den König östlich der E-Linie?",
  "Der Turm baut einen Zaun.|e1e8", "Schach auf der C-Linie. Tritt direkt vor den Bauern.",
  "Auf B5 schützt der König den Bauern. Der andere König muss erst am Turm vorbei.|b5b4");
lesson(3, "simplify", "Abtausch ins Bauernendspiel", "Kc6 Pb6 Rd1 kc8 rd8 ph7", "d1d8 c8d8 b6b7 d8e7 c6c7",
  "Rechne vor dem Turmtausch das Bauernendspiel aus. Welcher König kommt zuerst zum Umwandlungsfeld?",
  "Auch B7 mit Schach ist stark. Für diesen Plan tausche zuerst die Türme.", "Der Turm bietet sich mit Schach an.", "Der König nimmt. Welcher Bauer kann jetzt bis auf die siebte Reihe?",
  "Der Bauer ist nur noch einen Schritt vom Ziel entfernt.", "Der König weicht zurück. Sichere B8 vor der Umwandlung mit deinem König.",
  "B8 ist gedeckt. Jetzt kann Schwarz die Dame nicht mehr verhindern.|c7b8");

lesson(4, "prevent", "Prophylaxe", "Kg1 Ra1 Rf1 Pa2 Pc2 Pd3 Pe4 Pf2 Pg2 Ph2 kg8 ra8 rf8 nc6 pc7 pd6 pe5 pf7 pg7 ph7 Nb1", "c2c3 a8d8 b1d2",
  "Gib dem Gegner gedanklich einen freien Zug. Kannst du seinen Plan stoppen und dabei deinen eigenen vorbereiten?",
  "Der Springer möchte nach D4. Verhindere das mit einem Bauern, ohne E4 zu räumen.",
  "C3 beherrscht D4 und bereitet den eigenen Vorstoß D4 vor.|c3d4", "C3 ist besetzt. Entwickle den Springer so, dass er E4 deckt.",
  "Der Springer hat über D2 eine neue Route. Er kann weiter nach F3.|d2e4 d2f3");
lesson(4, "perpetual", "Dauerschach statt Niederlage", "Kh1 Qh5 kg8 rf8 qa2 pf7 ph7", "h5g5 g8h8 g5f6 h8g8 f6g5 g8h8 g5f6 h8g8 f6g5",
  "Wenn du materiell hinten liegst, suche ein Schach, das du immer wieder erneuern kannst. Dreimal dieselbe Stellung mit demselben Zugrecht ergibt in der Schachburg remis.",
  "Von welchem Feld der G-Linie gibst du Schach?",
  "Die Dame sperrt die G-Linie.", "Wie gibst du von F6 aus wieder Schach?",
  "Auf der langen Diagonale gibt es keinen sicheren Unterschlupf.|f6h8",
  "Der König ist zurück. Wiederhole das Schach auf der G-Linie.",
  "Zum zweiten Mal steht die Dame hier mit Schach.", "Zurück auf die Diagonale.",
  "Die Dame bleibt außerhalb der Reichweite des Königs.", "Gib ein letztes Mal Schach auf G5.",
  "Dreimal dieselbe Stellung. Du rettest trotz des fehlenden Turms ein Remis.");
lesson(4, "stalemateNet", "Die Pattrettung", "Kh1 Rb7 kf2 qg3", "b7b2 f2f1 b2f2",
  "Kann dein König gar nicht ziehen, kann es sich lohnen, die letzte bewegliche Figur mit Schach anzubieten.",
  "Weiß kämpft ums Remis. Wo kann der Turm auf der B-Linie Schach geben?",
  "Der Turm greift den König an.", "Schwarz weicht aus. Biete den Turm direkt vor dem König an.",
  "Nach Kxf2 oder Dxf2 wäre es Patt! Prüfe die drei Felder neben H1.");
lesson(4, "rookOnly", "Die Dame wäre zu viel", "Kc6 Pc7 ka7", "c7c8r a7a6 c8a8",
  "Eine neue Dame nimmt manchmal ein Fluchtfeld zu viel. Prüfe vor der Umwandlung, ob der Gegner danach noch ziehen kann.",
  "Die Dame würde auch A6 kontrollieren. Welche Figur lässt A6 frei?",
  "Ein Turm! Er sperrt die achte Reihe, lässt aber A6 offen.",
  "Der König hat nur A6. Gib Schach auf der A-Linie.",
  "Matt! Der Turm sperrt die A-Linie, dein König die drei Fluchtfelder daneben.");
lesson(4, "race", "Umwandlung mit Schach", "Kf2 Pa6 kh8 ph3", "a6a7 h3h2 a7a8q h8h7 a8h1",
  "Bei einem Bauernrennen zählt jedes Schach. Rechne auch den ersten Zug nach der Umwandlung aus.",
  "Wage das Rennen. Welcher Bauer erreicht die letzte Reihe mit Schach?", "Beide Bauern sind dem Ziel nahe.",
  "Schwarz ist nur noch einen Schritt entfernt. Verwandle mit Schach!", "Die neue Dame gewinnt ein Tempo.",
  "Der König muss ausweichen. Blockiere den schwarzen Bauern auf seinem Zielfeld.",
  "Über die lange Diagonale hat die Dame H1 erreicht. Der Bauer kommt nicht weiter.|a8h1");
lesson(4, "shelter", "Was bleibt nach dem Tausch?", "Kg1 Qc2 Rf1 Pf2 Pg2 Ph2 kg8 qe7 re8 pf7 pg7 ph7", "c2c4 e7e6 c4e6 e8e6 f1d1",
  "Wenn die Damen getauscht werden, frage dich schon vorher, welche Linie deinem Turm danach gehört.",
  "Wie bringst du die Dame von der C-Linie mit einem Angriff auf F7 ins Spiel?",
  "Die Dame nimmt F7 ins Visier.|c4f7", "Schwarz bietet den Damentausch an. Nimm auf E6.",
  "Der schwarze Turm muss sich entscheiden.", "Er nimmt zurück. Besetze die freie Linie neben der E-Linie.",
  "Von D1 aus kann der Turm über D8 eindringen. Prüfe, wie Schwarz seine Grundreihe deckt.|d1d8");
lesson(4, "reserve", "Ein Reservetempo bewahren", "Ke4 Pa2 Ph2 ke6 pa7 ph7", "a2a3 a7a6 h2h3",
  "Ein Doppelschritt verbraucht zwei mögliche Bauernzüge auf einmal. In Königsstellungen kann genau dieser Unterschied zählen.",
  "Die Könige stehen in Opposition. Gib den Zug mit dem A-Bauern ab und behalte einen weiteren Schritt in Reserve.",
  "Der König muss nicht ausweichen.", "Schwarz macht es dir nach. Spiele auch auf dem anderen Flügel nur einen Schritt.",
  "Beide Bauern können noch einmal ziehen. Zähle vor dem nächsten Tausch die verbleibenden Wartezüge.");
lesson(4, "restriction", "Den Springer einsperren", "Kg1 Pb4 Pc4 Pd3 Pf2 Pg2 Ph2 kg8 na6 pb7 pc7 pf7 pg7 ph7 Ne2", "b4b5 a6b8 e2c3",
  "Prüfe die Rückzugsfelder einer Figur, bevor du sie angreifst. Eigene Bauern können dem Gegner den Weg versperren.",
  "Treibe den Randspringer mit einem gedeckten Bauern zurück.",
  "B5 greift A6 an. C7 ist besetzt und D3 bewacht C4.|b5a6 d3c4",
  "Der Springer zieht sich zurück. Auf welchem Feld deckt dein Springer B5?",
  "C3 sichert deinen Raumgewinn. Der schwarze Springer muss seine Entwicklung neu beginnen.|c3b5");
lesson(4, "outside", "Der entfernte Freibauer", "Kf4 Pa4 Pf3 Pg3 ke6 pf6 pg6", "a4a5 e6d6 a5a6 d6c6 f4e4",
  "Ein entfernter Freibauer kann den König weglocken. Der Gewinn liegt dann auf dem anderen Flügel.",
  "Welcher Bauer zwingt den König zu einer langen Reise?",
  "Der A-Bauer bindet den König.", "Schwarz läuft los. Treibe den Bauern noch einen Schritt vor.",
  "Die Umwandlung rückt näher.", "Der König hat den Flügel verlassen. Verbessere deinen König Richtung Zentrum.",
  "Der König steht bereit, auf einen Bauernvorstoß zu reagieren. Rechne nach, wie lange Schwarz bis A6 braucht.");
lesson(4, "quiet", "Der stille Zug", "Kf6 Qd5 kh8 pa7", "d5f7 a7a6 f7g7",
  "Ein stiller Zug gibt kein Schach und schlägt nichts. Suche ein Feld, von dem aus die Dame alle Fluchtwege abschneidet.",
  "Matt in zwei. Wie sperrst du den König ein, ohne Schach zu geben?",
  "Die Dame nimmt G8 und H7. Der König auf F6 kontrolliert G7.|f7g8 f7h7 f6g7",
  "Schwarz kann nur einen Bauern ziehen. Auf welchem Feld deckt dein König die Dame?",
  "Matt! Ohne den schwarzen A-Bauern wäre dein erster Zug Patt gewesen.|f6g7 g7h8");
