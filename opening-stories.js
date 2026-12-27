// Reading material for the school. Keep it separate from the recorded tips
// and from the opening names needed during a game. Sources in docs/eroeffnungen.md.
export const openingStories = {
  italian: {
    title: "Ein Schachbuch von Hand",
    story: "Vor rund 400 Jahren schrieb der Italiener Gioachino Greco Schachpartien von Hand auf. Darin zog der weiße Läufer schon nach C4. Was sieht er von dort?",
    plan: "Auf C4 schaut dein Läufer bis zum Bauern auf F7. Gleichzeitig macht er den Weg für die kurze Rochade frei.",
    risk: "Nur der König schützt F7. Das reicht, solange dein Läufer allein angreift. Rochiere erst und hol Verstärkung.",
    variation: {
      title: "Fegatello-Angriff",
      moves: "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7",
      focus: ["f7", "d8", "h8"],
      text: "Was passiert, wenn Schwarz im dritten Zug den Springer nach F6 zieht? Schon der Italiener Giulio Polerio kannte dieses Opfer. Wie beim Alien-Gambit greift der Springer auf F7 Dame und Turm an. Nach Kxf7 gibt die Dame von F3 aus Schach.",
      risk: "Schwarz kann schon im fünften Zug mit Sa5 deinen Läufer angreifen. Dann passt der Trick nicht mehr.",
    },
  },
  spanish: {
    title: "Wohin mit dem Läufer?",
    story: "Der spanische Priester Ruy López empfahl 1561 in seinem Schachbuch B5 statt C4. Die Idee war älter. Noch heute heißt die Eröffnung in vielen Ländern „Ruy López“.",
    plan: "Der Springer auf C6 deckt E5. Mit dem Läufer auf B5 greifst du den Beschützer an. So machst du Druck, ohne gleich zu tauschen.",
    risk: "Nach 3. … a6 4. Lxc6 dxc6 5. Sxe5 greift die schwarze Dame von D4 aus Springer und Bauer E4 an. Der Mehrbauer ist schnell wieder weg.",
  },
  scotch: {
    title: "Ein Zug per Brief",
    story: "1824 schickten sich London und Edinburgh ihre Züge per Brief. Erst spielte London 3. d4, dann gewann Edinburgh mit derselben Idee. Der Italiener Ercole del Rio hatte sie schon 1750 beschrieben.",
    plan: "Mit D4 öffnest du die Mitte. Nach dem Tausch hat dein Läufer auf C1 freie Bahn und der Springer steht mitten auf dem Brett.",
    risk: "Wer soll auf D4 zurückschlagen? Nimm den Springer. Deine Dame könnte der schwarze Springer von C6 aus sofort schlagen.",
    variation: {
      title: "Halloween-Gambit",
      moves: "e4 e5 Nf3 Nc6 Nc3 Nf6 Nxe5 Nxe5 d4",
      focus: ["d4", "e5"],
      text: "Warte mit D4, bis alle vier Springer draußen sind. Dann opferst du einen auf E5. Jetzt jagt dein D-Bauer den schwarzen Springer. Steffen Jakob gab dem Gambit seinen gruseligen Namen, weil der Zug so erschreckt.",
      risk: "Die Jagd bringt dir Platz. Findet Schwarz sichere Felder, fehlt dir für den Rest der Partie ein Springer.",
    },
  },
  queensGambit: {
    title: "Muss die Dame dran glauben?",
    story: "Der Name kommt vom Bauern vor der Dame. Der zieht zuerst. Philipp Stamma aus Aleppo empfahl das Gambit vor fast 300 Jahren. Manche nannten es sogar Aleppo-Gambit.",
    plan: "Du bietest den Bauern auf C4 an. Schlägt Schwarz zu, räumt der schwarze Bauer D5. Dann kannst du mit E4 die Mitte besetzen.",
    risk: "Schwarz darf ablehnen. Nach E6 ist D5 gut gedeckt. Bring wie in der Übung den Springer nach C3, damit er D5 mit angreift.",
  },
  london: {
    title: "Erst Wien, dann London",
    story: "James Mason spielte diesen Aufbau schon 1882 in Wien. Seinen Namen bekam er nach dem Londoner Turnier von 1922. Dort spielte ihn auch Weltmeister José Raúl Capablanca.",
    plan: "Bring den Läufer nach F4, bevor du E3 spielst. So bleibt er draußen und die Bauern auf E3 und später C3 stützen D4.",
    risk: "Wer passt jetzt auf B2 auf? Der Läufer hat C1 verlassen. Kommt die schwarze Dame nach B6, prüfe zuerst, ob B2 in Gefahr ist.",
    variation: {
      title: "Jobava-London",
      moves: "d4 d5 Bf4 Nf6 Nc3 g6 Nb5",
      focus: ["f4", "b5", "c7"],
      text: "Der Aufbau ist nach Baadur Jobava und Richárd Rapport benannt. Du ziehst den Springer über C3 nach B5. Dort nimmt er zusammen mit dem Läufer C7 ins Visier. Ein Sprung nach C7 greift König und Turm zugleich an.",
      risk: "Schwarz kann C7 mit Sa6 decken. Schau vor dem Sprung nach, wie oft C7 geschützt ist.",
    },
  },
  sicilian: {
    title: "Ein Name von einer Insel",
    story: "Giulio Polerio untersuchte C5 schon 1594. In einer alten italienischen Handschrift hieß die Eröffnung „das sizilianische Spiel“. Später spielte auch Weltmeister Bobby Fischer oft so.",
    plan: "Mit C5 greifst du D4 von der Seite an. Tauschst du dort die Bauern, hat dein Turm später auf der C-Linie freie Bahn bis zum weißen Bauern.",
    risk: "Weiß kann mit dem Springer auf D4 zurückschlagen. Er steht sofort in der Mitte. Bring auch deine Figuren heraus, etwa den Springer nach F6 mit Angriff auf E4.",
  },
  french: {
    title: "Die Antwort aus Paris",
    story: "1834 spielten Paris und London per Brief gegeneinander. Jacques Chamouillet überzeugte das Pariser Team, auf E4 mit E6 zu antworten. Daher kommt der französische Name.",
    plan: "Nach E6 und D5 kann Weiß mit E5 vorrücken. Wer stützt diesen Bauern? Der Bauer auf D4. Genau den greifst du mit C5 an.",
    risk: "Dein eigener Bauer auf E6 versperrt dem Läufer auf C8 den Weg nach F5. Vergleiche mal mit Caro-Kann. Dort kommt der Läufer gleich raus.",
  },
  caro: {
    title: "Zwei Namen für einen Plan",
    story: "Horatio Caro schrieb 1886 über diese Verteidigung. Auch der Wiener Schachmeister Marcus Kann spielte sie. Vier Jahre später verband eine Schachzeitschrift ihre Namen.",
    plan: "Dein C-Bauer stützt D5. Anders als bei der Französischen Verteidigung ist E6 noch frei. So kann dein Läufer von C8 nach F5 flitzen.",
    risk: "Dafür steht auf C6 schon ein Bauer. Dein Springer auf B8 braucht einen anderen Weg, zum Beispiel über D7.",
  },
  evans: {
    title: "Der Trick des Kapitäns",
    story: "Der walisische Kapitän William Davies Evans spielte in den 1820er-Jahren gegen Alexander McDonnell. Er rochierte erst und bot dann den B-Bauern an. Hier probierst du die Idee einen Zug früher.",
    plan: "Nimmt der Läufer auf B4, jagst du ihn mit C3. Damit bereitest du zugleich D4 vor. Zähl mal, wie oft der Läufer ziehen muss, bis deine beiden Bauern in der Mitte stehen.",
    risk: "Das kostet dich einen Bauern. Trödelst du nach dem Opfer, kann Schwarz die Figuren herausbringen und den Mehrbauern behalten.",
  },
  egg: {
    title: "Ein Experiment mit Spitznamen",
    story: "Unter „Egg-Gambit“ findest du verschiedene Zugfolgen. Wer zuerst genau so gespielt hat, ist unklar. In der Schachburg testen wir, wozu der frühe Zug G4 gut ist.",
    plan: "Dein Bauer kontrolliert F5 und H5. Vergleiche das mit einem Springer auf F3. Der greift E5 an und macht Platz für die Rochade. Was hilft dir gerade mehr?",
    risk: "Am Ende der Übung greifst du die Dame auf D5 an. Doch durch die Lücke auf G2 kann sie bis H1 ziehen und deinen Turm schlagen!",
  },
  jerome: {
    title: "Zwei Opfer in der Zeitung",
    story: "1876 druckte eine amerikanische Schachzeitschrift eine Partie von Alonzo Wheeler Jerome gegen William Shinkman. Jeromes gewagte Idee trägt heute seinen Namen.",
    plan: "Mit zwei Opfern lockst du den König nach F7. Deine Dame gibt von H5 aus Schach. Zieht der Springer von E5 nach G6 dazwischen, ist der Weg zum Läufer auf C5 frei.",
    risk: "Zähl nach dem Schlag auf C5 nach. Du hast den Läufer zurückgewonnen. Für deinen Springer hast du aber nur zwei Bauern bekommen.",
  },
  alien: {
    title: "Ein Alien am Schachbrett?",
    story: "Viele kennen das Opfer gegen Caro-Kann durch den Schachspieler Witty Alien und seine Videos. Wer den Springer als Erster nach F7 geschickt hat, ist nicht sicher belegt.",
    plan: "Auf F7 greift dein Springer Dame und Turm an. Nimmt der König, darf er nicht mehr rochieren. Nach 7. … Lg4 erwischt dein zweiter Springer von E5 aus König und Läufer zugleich.",
    risk: "Mit 7. … e6 vermeidet Schwarz die Gabel und behält die Figur. In unserer Übung klappt der Trick und du hast am Ende einen Bauern mehr.",
  },
  elephant: {
    title: "Ein Elefant gegen den Weltmeister",
    story: "1964 spielte Anatoli Lutikow das Gambit gegen Exweltmeister Michail Tal in Tallinn. Lutikow schob nach dem Tausch sofort den Bauern nach E4. Hier holst du zuerst den Läufer heraus.",
    plan: "Weiß greift E5 an. Mit D5 greifst du selbst E4 an. Später jagt dein Bauer von E4 aus den Springer und öffnet deinem Läufer den Weg nach H2.",
    risk: "Der Springer kann nach E5 ausweichen. Von dort greift er F7 an und Weiß hat noch einen Bauern mehr. Prüfe also auch die Drohungen gegen deinen König.",
  },
};
