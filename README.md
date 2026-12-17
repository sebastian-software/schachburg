# Schachburg

[Schachburg im Browser spielen](https://sebastian-software.github.io/schachburg/)

Schach für Computer und Smartphone mit Professor Hugo, Hugos Lernreise, Schachschule und Partieanalyse. Die Engine rechnet direkt im Browser.

[Projektdokumentation](docs/README.md) · [Ziele](docs/ziele.md) · [Architektur](docs/architektur.md) · [Entscheidungen (ADRs)](docs/adr/README.md)

## Hugos Lernreise

Die Karte neben dem Profil startet den Kinderbereich. Eine laufende Partie pausiert währenddessen. Die ersten fünf Übungen beginnen mit dem Antippen einer bedrohten Figur. Danach geht es ums Retten, Decken, sichere Schlagen, Springergabeln und Matt. In den Aufgaben zum Decken und zur Gabel spielt Schwarz eine Antwort und das Kind führt die Idee zu Ende. Die Glühbirne hilft in zwei Schritten. Tippe auf Hugo, um ihn noch einmal zu hören.

Über die Karte öffnest du sechs Reihen mit je fünf Aufgaben sowie die Abenteuer „Rette den Gorilla“, „Halte den Schuss“ und „Bananenjagd“. Sterne und Wiederholungen bleiben pro Profil auf dem jeweiligen Gerät gespeichert. Es gibt keine Elo-Wertung. Nach einem Versuch mit Hilfe wird die Aufgabe noch einmal angeboten. Gelöste Stellungen werden bei Wiederholung gespiegelt.

Die Lernreise spricht bei eingeschaltetem Ton. Der Lautsprecher neben den Sternen schaltet die Ansagen um. Unter „Neue Partie“ und im Zahnrad findest du „Hugos Stimme“. Alle Sprachaufnahmen liegen im Offline-Paket. Die App spielt möglichst ganze Sätze und kombiniert bei wechselnden Feldern die passenden Aufnahmen. Wenn ein Text fehlt, bleibt er zum Lesen sichtbar. Im Spiel werden keine Texte an einen Sprachdienst gesendet.

- **Nur Highlights** kommentiert besondere Ereignisse auf beiden Seiten, etwa Doppelschach, Springergabeln gegen König und Dame, Umwandlungen und Matt. Normale Züge und Denkpausen bleiben still. Diesen Modus gibt es auch mit Schachuhr.
- **Tipps vorlesen** wartet in der Partie 2,5 Sekunden. Beim schnellen Weiterspielen verfallen überholte Tipps. Das Antippen einer Figur löst keine Ansage aus. Über „Tipp zeigen“ kannst du direkt einen Vorschlag abrufen.
- **Tipps und Kommentare** ergänzt kurze Reaktionen und nach 45 Sekunden ohne Eingabe einmal pro Zug einen Denkanstoß.
- **Aus** schaltet die Ansagen in der Partie ab. Der Lautsprecher in der Lernreise bleibt separat einstellbar.

### Hugo erklärt

In der Schule öffnet „Hugo erklärt“ die Strategie zur aktuellen Übung. Im Schach-Guide steht bei allen 85 Kapiteln „Anhören“. Bei eingeschaltetem Ton kannst du die Erklärung auch bei ausgeschalteten automatischen Ansagen hören. Mit „Tipps vorlesen“ spricht Hugo beim Öffnen einer Kapitelseite von selbst.

Die App verwendet Ogg Opus für Hugos Stimme und die Musik im Geräteplayer. Auf dem iPhone ist dafür [Safari ab iOS 18.4](https://webkit.org/blog/16574/webkit-features-in-safari-18-4/) nötig. Die App speichert die Aufnahmen zusammen mit dem Spiel für den Offline-Betrieb. Bei Platzmangel kann der Browser diese Daten wieder entfernen.

### Hugos Stimme produzieren

Die Sprachaufnahmen wurden mit [ElevenLabs](https://elevenlabs.io/) erzeugt. Zum Spielen, Bauen und Testen ist kein Schlüssel erforderlich. Die Lernreise verwendet `hugo.json`, die übrigen Texte stehen in `coach-lines.json`, `reactions.json`, den Übungen in `analysis.js` und dem Generator `render-voice.mjs`.

1. `node render-voice.mjs --plan` erstellt die Textliste in `.voice-cache/script.json` und zählt die noch fehlenden Zeichen. Der lokale Cache berücksichtigt Stimme, Text und Modelleinstellungen.
2. Für neue Aufnahmen `ELEVENLABS_API_KEY` als Umgebungsvariable setzen oder `HUGO_ENV` auf eine private Datei mit diesem Eintrag zeigen lassen. Der Schlüssel gehört weder ins Repository noch in die Browser-App. Mit `HUGO_VOICE` kann die Stimme gewechselt werden.
3. `HUGO_MAX_CHARS=100 node render-voice.mjs --sample --generate --pack` erzeugt eine kurze Zugprobe im Cache. Für die gesamte Serie `--sample` weglassen und die Zeichengrenze entsprechend dem Plan setzen. Die Grenze bezieht sich auf Textzeichen. Der Dienst berechnet je nach Stimme und Modell Credits. Ohne `--generate` gibt es keine API-Aufrufe.
4. Zum Verpacken vorhandener Aufnahmen mit FFmpeg erst `node render-voice.mjs --pack` und dann `node render-voice.mjs --school --pack` ausführen. Für Planung und neue Aufnahmen der Schule ebenfalls `--school` ergänzen. Die Texte stehen in `school-speech.js` und `explanations.js`. Die Lernreise nutzt einzelne Ogg-Dateien. Die übrigen Clips liegen als separate Ogg-Streams in `public/hugo-coach.bin` und `public/hugo-school-*.bin`. Die Bytebereiche stehen in `voice-index.json` und `school-index.json`. Mit `node --test speech-plan.test.js` die Zuordnung vor dem Veröffentlichen prüfen.

## Auf dem iPhone

Öffne die Schachburg in Safari. Wähle „Teilen“ → „Zu Home-Bildschirm hinzufügen“, aktiviere „Als Web-App öffnen“ und tippe auf „Hinzufügen“. Die App startet dann ohne die Browserleisten. Öffne die App einmal über das neue Symbol mit Internetverbindung. Warte unter dem Zahnrad auf „Offline bereit“. Lokal gespeicherte Daten können in der Web-App und in Safari getrennt sein.

Beim ersten Start speichert die App rund 17,4 MB auf dem Gerät. Danach funktionieren Partien, Stockfish, Hugo, Schachschule, Analyse, Designs und Musik ohne Netz. Lokale Profile funktionieren weiter. Der optionale Familienabgleich und externe Links brauchen eine Verbindung. Wenn iOS Website-Daten entfernt oder das Paket unvollständig ist, die App online öffnen und bei Bedarf „Erneut laden“ antippen.

Der Produktionsbuild erzeugt einen Service Worker mit Prüfsummen für die Spieldateien. Er läuft über HTTPS oder auf localhost. Unter dem Zahnrad stehen die laufende Version (auf GitHub Pages die kurze Commit-ID) und „Auf Updates prüfen“. Die App prüft beim erneuten Start, bei wiederhergestellter Verbindung und beim Zurückkehren in die App nach mindestens 15 Minuten seit der letzten Prüfung. Ein goldener Punkt am Zahnrad meldet ein vollständig geladenes Update. „Jetzt aktualisieren“ lädt dieses Fenster mit der neuen Version neu. Die lokal gespeicherte Partie bleibt erhalten. Ohne Antippen wechselt die App nach dem Schließen aller alten Fenster zur neuen Version. Zum Testen nach `npm run build` mit Playwright `node offline.test.mjs` ausführen.

Auf dem Telefon öffnet die Schriftrolle den Zugverlauf. Tippe auf Hugos Sprechblase, um seinen ganzen Hinweis und in der Schachschule auch die Erklärung der Variante zu lesen.

## Musik und Geräusche

Unter dem Zahnrad startet „Musik starten“ die Melodie. Auf iPhones ist „Musik über Geräteplayer“ voreingestellt. Regle die Lautstärke mit den Tasten des Geräts. Die Musik ist als Ogg Opus im Offline-Paket enthalten. Die fünf Aufnahmen der eigenen Komposition lassen sich mit Playwright, Chromium und FFmpeg über `node render-music.mjs` neu erzeugen.

Bei ausgeschaltetem Geräteplayer spielt Web Audio die Komposition direkt im Browser. „Musik neu starten“ baut die Audioausgabe neu auf. Der Medienmodus kann andere Musik auf dem Gerät pausieren.

Du kannst Retro-Musik und Umgebung unabhängig voneinander aufdrehen. Der Dschungel hat Affenrufe, das Stadion eine Fankurve. Trommelwirbel und Applaus kannst du für das Schlagen der gegnerischen Dame und für Schachmatt einschalten. Gegen den Computer werden nur deine Erfolge gefeiert. Der Lautsprecher schaltet alles zusammen stumm.

Alle drei Extras sind zunächst aus. Die Auswahl bleibt pro Profil in diesem Browser gespeichert. Beim nächsten Besuch startet der Klang nach der ersten Interaktion und verstummt bei ausgeblendetem Tab. Spieltöne, Jubel und Umgebung entstehen lokal per Web Audio.

## Glitzerreich

Über die Farbpalette → **Glitzerreich** wählst du die Regenbogenlagune mit Sternchen als Bauern, Kristallburgen als Türmen, Einhörnern als Springern, Waldelfen als Läufern, Meerjungfrauen als Damen und Elfenkönigen. Die beiden Seiten tragen rosa und türkise Streifen. Im Figurenmenü kannst du ihre Gesten ausprobieren. Die Musik kommt vom Bergsee. Bei eigenem Familienserver vor der Auswahl auch die API aktualisieren.

## Affenbande, Fußball und erste Strategie

Über das Zahnrad öffnest du „Brett und Figuren“. Mit „Affenbande“ geht es in den Dschungel. Der Gorilla mit der goldenen Krone ist der König. Die Affenchefin trägt als Dame eine rosa Krone mit Blüte. Kleine Schimpansen sind die Bauern, Elefanten die Türme, Hasen die Springer und Schlangen die Läufer. Die Farben von Himmel, Menüs und Schachschule passen sich dem gewählten Brett an.

Tippe in der Vorschau auf eine Figur, um ihre Geste anzusehen. Die Tiere und die Stadionelf reagieren beim Auswählen und Ziehen. In Ruhe bewegt sich gelegentlich eine einzelne Figur.

„Anpfiff“ kombiniert das Flutlichtstadion mit der Stadionelf. Die Bauern sind Bälle, die Türme Tore und die Springer Pferde. Der Fußballschuh läuft diagonal wie ein Läufer. Die Dame ist der Pokal, der König der Torwarthandschuh mit Kapitänsbinde. Die Palette zeigt alle sechs Figuren mit ihren Schachnamen. „Burgfreunde“ kombiniert das Moosbrett mit Figuren mit Gesichtern. Brett und Figuren lassen sich auch einzeln zusammenstellen.

Die Zuglupe bei Hugo oder unter „Neue Partie“ ist ein freiwilliges Training. Tippe auf eine Figur und ein Ziel. Hugo zeigt die mögliche Stellung, erklärt Angriffe und warnt vor unmittelbarem Matt. Mit „Ändern“ kannst du neu überlegen. Erst „Zug spielen“ führt den Zug aus. Hugo prüft kurze taktische Folgen und kann längere Kombinationen übersehen. Ab der ersten Vorschau bleibt die Partie auch nach Abschalten der Lupe ungewertet.

„Brett und Figuren“ enthält außerdem den Schalter für Lichteffekte und Animationen. Ohne WebGL gibt es einen statischen Himmel. Bei reduzierter Bewegung bleiben die Animationen aus. Die Einstellungen gehören zum jeweiligen Profil. Bei einem eigenen Familienserver bitte auch die API aktualisieren, damit sie die neuen Profilfelder akzeptiert.

## Familienprofile

Oben über den Avatar ein Profil mit Spitznamen und Tierbild anlegen. Jedes Profil hat eigene Einstellungen, Sterne, Statistik und Schachburg-Elo. Als Gast kannst du sofort lokal spielen.

**Auf mehreren Geräten** unter „Familie verbinden“ dieselbe API-Adresse und denselben Familiencode eingeben. Die [Anleitung für den optionalen Familienserver](backend/README.md) beschreibt den Betrieb mit PlanetScale Postgres. Es gibt keinen zentralen Standardserver. Bestehende lokale Profile bleiben getrennt. Über „Familie verbunden · Verwalten → Lokales Profil kopieren“ lässt sich ein Profil einmalig übernehmen. Danach auf den Geräten das Familienprofil auswählen.

Die Schachburg überträgt Änderungen gebündelt und prüft den Stand beim Start, nach längerer Abwesenheit und bei erneuter Internetverbindung. Unter „Jetzt abgleichen“ kannst du den Stand sofort aktualisieren. Laufende Partien bleiben lokal. Nach dem Trennen stehen die ursprünglichen lokalen Profile wieder zur Verfügung.

Über die Elo am eigenen Spieler oder **Profile → Meine Elo ansehen** öffnest du die Kurve der letzten 50 gewerteten Partien. Jeder Punkt steht für eine Wertung. Unter der Kurve stehen die neuesten Ergebnisse zuerst, mit Datum, Gegnerstärke und Änderung. Der Verlauf beginnt beim bisherigen Wert. Als Gast bleibt er im jeweiligen Browser. Bei verbundenen Familienprofilen wird er zusammen mit dem Profil abgeglichen.

Die persönliche Elo startet bei 1000 und verwendet einen K-Faktor von 32. Für die klassischen Gegner nehmen wir 600 und 1000 als interne Vergleichswerte an, für Stockfish den gewählten Richtwert. Ein Sieg gegen einen gleich starken Gegner bringt 16 Punkte. Die Zahl ist eine Trainingsschätzung für Schachburg. Spiele zu zweit und Partien mit angefordertem Zugtipp, Zuglupe, Rücknahme oder Engine-Ausfall bleiben ungewertet. Allgemeine Hinweise von Hugo sind erlaubt. Nach einem gewerteten Ergebnis ist die Rücknahme gesperrt.

## Lokal spielen

Nach dem Build auf dem Mac die Datei „Schachburg.command“ doppelklicken. Im Terminal stehen die lokalen Adressen. Auf dem iPhone im selben vertrauenswürdigen WLAN die Netzwerkadresse in Safari öffnen. Der Mac muss dabei wach bleiben. Zum Beenden im Terminal Ctrl+C drücken. Der Server stellt nur den Ordner dist im lokalen Netzwerk bereit.

Ohne Familienserver bleiben alle Daten im jeweiligen Browser. Für zwei Spieler am selben Brett unter „Neue Partie“ den Modus „Zu zweit am Gerät“ wählen. Zum Ziehen Start und Ziel antippen oder die Figur ziehen. Unter „Neue Partie“ wählst du „Mit Hugo“ oder „Schachuhr“. Die akustischen Zugkommentare lassen sich in beiden Modi einschalten.

Die Schachuhr startet mit der Partie. Bei „3+2“ hat jede Seite drei Minuten und erhält nach jedem eigenen Zug zwei Sekunden dazu. Die Uhr pausiert in Dialogen, beim Lernen und im Hintergrund. Nach dem Öffnen läuft die gespeicherte Bedenkzeit weiter. Die aktive Seite ist grün markiert, ab zehn Sekunden wechselt die Anzeige auf Rot. Wer die Zeit überschreitet, verliert. Hat die andere Seite nur den König, endet die Partie remis.

## Spielstärke

Unter **Neue Partie → Spielstil** lässt sich unabhängig von der Stufe wählen, wie viel der Computer riskiert.

- **Normal** behält die bisherige Zugauswahl bei.
- **Angriff** bevorzugt bei ähnlich guten Zügen Schachgebote, Schlagzüge und Druck auf die Felder um den König.
- **Wild** spielt auch Gambits und riskiert Material für den Angriff. Nach 1. e4 e5 2. Sf3 kann Schwarz etwa 2. … f5 oder 2. … d5 spielen. Wer die Drohung abwehrt, kann selbst in Vorteil kommen.

Beide Angriffsstile nutzen ein sofortiges Matt. Für die persönliche Wertung gelten die üblichen Regeln. Die eingestellte Elo ist ein Richtwert, die Spielstile sind nicht separat kalibriert.

Unter **Gegner → Mattjäger** gibt es zusätzlich ein Training ohne Wertung. Stockfish spielt ohne Elo-Limit mit derselben kurzen Bedenkzeit. Eine frühe Mattfalle kann bei guter Verteidigung scheitern.

Die beiden klassischen Übungsgegner sind eigene Heuristiken. Der erste spielt häufig zufällig, der zweite prüft mögliche Antworten auf Materialverlust und Matt. Beide haben keine kalibrierte Elo. Stockfish 19 Lite nutzt WebAssembly in einem einzelnen Worker. Unter „Neue Partie“ stehen drei automatische Stufen zur Wahl. „Entspannt“ liegt 150 Punkte unter dem Profil, „Auf Augenhöhe“ übernimmt dessen Wert, „Herausforderung“ liegt 150 Punkte darüber. Ein neues Profil startet entspannt bei einem Gegner mit etwa 850. Der Wert bleibt bis zum Partieende fest. Für Gäste passt sich die Schwierigkeit anhand eines separaten lokalen Werts an. Auch hier zählen nur Partien ohne Trainingshilfen. Über „Stockfish 19 Lite · selbst einstellen“ lässt sich ein fester Wert von 400 bis 3190 wählen.

Ab 1320 verwenden die Stufen UCI_LimitStrength und UCI_Elo mit 600 ms pro Zug. Darunter mischt Schachburg dem Vorschlag bei 1320 häufiger schwächere Alternativen aus bis zu 32 Stockfish-Varianten bei. Diese Trainingswerte sind Schätzungen ohne Kalibrierung gegen Shredder. Ein Tipp verwendet eine eigene unbegrenzte Spielstärke mit 350 ms Suchzeit. Die Erklärungen entstehen aus Regeln und Stellung. Die Elo-Zahl ist keine Messung der eigenen Spielstärke. Bei einem Ladefehler übernimmt der klassische Gegner.

## Entwicklung

Node 24, npm ci, npm run dev. Zum Aktualisieren des spielbaren Ordners npm run build. Die Dateien public/stockfish-19-lite-single.* stammen unverändert aus dem npm-Paket stockfish 19.0.2. Bei Versionswechsel Worker-Pfad und Dateien zusammen aktualisieren. Für den Browsertest npm run preview starten und in einem zweiten Terminal npx playwright install chromium webkit und node test.mjs ausführen.

Bei jedem Push auf main prüft GitHub Actions die Übungsstellungen, baut die Seite und veröffentlicht den Inhalt von dist auf GitHub Pages.

## Drittanbieter

[Stockfish.js v19.0.2](https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.2) wird unter [GPLv3](public/Copying.txt) ausgeliefert. Das [Quellarchiv](public/stockfish-source.tar.gz) enthält die Build-Skripte. Für den Lite-Build das [Netz von Chris Bao](public/nn-61e7af4bb97d.nnue) nach src/ im entpackten Archiv kopieren und dort gemäß Upstream-Anleitung im Projektstamm `npm run build-single-lite` ausführen. Die [Lizenzhinweise](public/Licenses.txt) enthalten auch chess.js, Lucide, Fredoka und Nunito.

## Hugos Schachschule

Unter **Doktorhut → Schach-Guide** findest du zehn Grundlagen, fünf Merkbilder, acht Eröffnungen, sechs Übungen zu Eröffnungsfallen, sechs Kapitel unter **Über 1000 Elo** und 50 Kapitel in der **Meisterakademie**. Alle Kapitel sind frei zugänglich. Oberhalb von 1000 eigener Schachburg-Elo empfiehlt Hugo bevorzugt noch offene Kombinationen und Endspiele. Spiele Weiß, zeige die schwarze Antwort mit „Weiter“ an und finde den zweiten weißen Zug. Nach einer Computerpartie kannst du den Guide auch direkt im Abschlussfenster öffnen. Hugo schlägt anhand der letzten fünf Computerpartien ein Thema vor. „Mit Hugo besprechen“ kann den Vorschlag mit Stockfish verfeinern. Die Empfehlungen sind Übungsideen, keine sicheren Fehlerdiagnosen. Für ein Häkchen alle Züge deiner Seite selbst spielen. Mit „Weiter“ zeigst du die Antwort der Gegenseite.

In der **Meisterakademie** wählst du einen von fünf Bereichen mit je zehn Aufgaben. Die Elo-Angaben für Taktik, Strategie, Königsangriff, Endspiele und Meisterpläne sind grobe Orientierungshilfen. Ab 1500 Schachburg-Elo oder nach den sechs fortgeschrittenen Kapiteln öffnet Hugo bevorzugt die Akademie. In der Vorschau siehst du die Ausgangsstellung aus deiner Perspektive. Spiele die Züge deiner Farbe selbst und tippe dazwischen auf „Weiter“. Jede Variante zeigt einen konkreten Plan mit Beispielantworten. Andere Züge können ebenfalls gut sein. Die Erklärungen und Pfeile sind offline verfügbar.

**Eröffnungsfallen** bietet Narrenmatt, Schäfermatt und Seekadettenmatt aus beiden Perspektiven. Bei „Abwehr“ spielst du die bedrohte Seite. Mit „Falle zeigen“ oder dem typischen Fehlzug kannst du die Folgen bis zum Matt durchgehen und dann die Verteidigung erneut versuchen. „Angreifen“ dreht das Brett und lässt dich die Kombination selbst spielen. Hugo zeigt jeweils eine mögliche Abwehr. Andere Züge können ebenfalls funktionieren.

**Merkbilder** zeigen, wie Figuren zusammenarbeiten. Baue den [Stierkopf mit kurzen oder langen Hörnern](https://ilearnchess.com/de/wiki/Er%C3%B6ffnung) oder die [Steinmauer](https://de.wikipedia.org/wiki/Stonewall-Angriff) mit Weiß auf. Beim [Igel](https://www.herderschach.de/Training/Online/index-tr048.html) und [Nilpferd](https://chessdays.com/openings/hippopotamus-defense/) übst du mit Schwarz. Die Vorschau zeigt nur die Figuren des Musters. Im Spiel können gegnerische Drohungen einen anderen Aufbau erfordern.

**Eröffnungen** erklärt für Weiß die Italienische, Spanische und Schottische Partie, das Damengambit und das Londoner System. Gegen E4 übst du mit Schwarz Sizilianisch, Französisch und Caro-Kann. Jede Übung zeigt eine mögliche Fortsetzung. Der Zugverlauf benennt diese acht Eröffnungen anhand der ersten Züge in genau dieser Reihenfolge. Zugumstellungen erkennt er nicht. Alles läuft lokal ohne zusätzliches Partiearchiv.

Pro Profil bleiben dafür nur Themenkürzel und gelöste Kapitel auf diesem Gerät. Alte lokale Trainingsstellungen werden beim nächsten Speichern des Profils durch Themenkürzel ersetzt. Die aktuelle Partie bleibt wie bisher bis zur nächsten Partie lokal verfügbar. Der Guide braucht keine Serververbindung.

Über den Doktorhut öffnest du fünf Übungen. Du kannst direkt auf dem Brett ziehen oder die Lösung schrittweise ansehen. Nach der Antwort des Gegners kannst du auch den nächsten eigenen Zug ausprobieren. Sterne für selbst gespielte erste Züge werden im jeweiligen Profil gespeichert. Eine laufende Partie pausiert während der Übungen.

Nach Matt oder Remis öffnet „Mit Hugo besprechen“ die Analyse. Solange die Partie noch nicht ersetzt wurde, öffnet der Doktorhut die Analyse auch nach einem Neuladen. Über den Farbschalter kannst du die andere Seite untersuchen. Im Auswahlmenü sind mit ◆ Züge markiert, bei denen die kurze Suche eine Verschlechterung von mindestens 100 Centipawns oder einen entsprechenden Wechsel der Mattbewertung sieht.

- „Partie“ zeigt die tatsächlich gespielten Züge.
- „Antwort“ zeigt nach dem gespielten Zug eine mögliche Fortsetzung von Stockfish.
- „Hugos Idee“ lässt dich zuerst selbst ziehen und zeigt auf Wunsch die Empfehlung mit bis zu zwei weiteren Halbzügen.

Stockfish prüft lokal jede Stellung bis Tiefe 12 oder etwa 145 ms pro Stellung. Die Analyse ist eine schnelle Einschätzung. Gleichwertige Alternativen können abweichen. Hugo erklärt mit Schachregeln, Angriffen und geprüften Zugfolgen. Die Analyse stellt keine vollständige strategische Bewertung dar. Tests der Übungsstellungen und des Mattbeispiels laufen mit node --test analysis.test.js.

Für den Offline-Test der Lernreise nach `npm run build` den Ordner mit `python3 -m http.server 4192 --bind 127.0.0.1 --directory dist` bereitstellen. In einem zweiten Terminal `node junior.test.mjs` mit Playwright, WebKit und Chromium starten.
