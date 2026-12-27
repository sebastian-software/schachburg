# Änderungen entwickeln und prüfen

## Erster lokaler Durchlauf

Im Repository-Stamm mit Node.js 24 und npm ausführen. Die Version steht in `.nvmrc`. Für das Spiel reichen die eingecheckten Sprach- und Engine-Dateien. Der Build braucht weder einen Sprachdienst noch einen Familienserver.

```sh
npm ci
npm run test:unit
npm run build
```

Für schnelle Änderungen startet `npm run dev` den Entwicklungsserver. Zum Prüfen des Offline-Pakets den Produktionsbuild verwenden. Nach jedem neuen Build den Tab aktualisieren und die laufende Version in den Einstellungen beachten.

## Browsertests

Einmal die Browser und die Abhängigkeiten des Familienservers installieren. Danach prüft `npm run test:e2e` den aktuellen Inhalt von `dist` in Chromium und WebKit. `npm test` führt Unit-Tests, Build und alle Browsertests nacheinander aus.

```sh
npx playwright install chromium webkit
npm ci --prefix backend
npm run build
npm run test:e2e
npm run test:e2e -- mobile.test.mjs strategy.test.mjs
```

Der Befehl stellt `dist` selbst unter `http://127.0.0.1:4173/` bereit und beendet den Server danach. Zum Ausprobieren im Browser oder für einen einzelnen Aufruf wie `node mobile.test.mjs` startet `npm run serve:dist` denselben Server. `npm run preview` von Vite eignet sich nicht, weil er das Quellarchiv der Engine komprimiert ausliefert und das Offline-Paket dadurch unvollständig bleibt.

| Variable | Wirkung |
| --- | --- |
| `GAME_URL` | Adresse des Spiels, Standard `http://127.0.0.1:4173/`. Server und Tests verwenden denselben Wert. Eine Adresse außerhalb dieses Rechners wird ohne lokalen Server getestet. |
| `CHROME`, `WEBKIT` | Optionaler Pfad zu einer eigenen Chromium- oder WebKit-Programmdatei statt der von Playwright installierten. |

`offline.test.mjs` repariert eine fehlende Datei mit „Erneut laden“. Ohne `GAME_URL` startet er außerdem einen eigenen Server und simuliert damit Updates und eine fehlgeschlagene Erstinstallation. `npm run test:e2e` ruft ihn deshalb lokal ohne `GAME_URL` auf. Für den Geräteabgleich gibt es [eigene Tests mit temporärer Datenbank](../backend/README.md#tests-ohne-cloud-zugang).

Die Dateien `public/stockfish-19-lite-single.*` stammen unverändert aus dem npm-Paket stockfish 19.0.2. Das Paket ist keine Abhängigkeit des Projekts. Für einen Versionswechsel `npm pack stockfish@<Version>` ausführen, die Dateien aus `package/bin` übernehmen und den Worker-Pfad mitziehen.

## Offline-Paket und Updates

Der Produktionsbuild erzeugt einen Service Worker mit Prüfsummen für die Spieldateien. Er läuft über HTTPS oder auf localhost. Wie die App Updates prüft und anzeigt, beschreibt die [Spielanleitung](anleitung.md#offline-und-updates). Installierte Apps wechseln erst verzögert zur neuen Version. Ältere Clients sprechen deshalb eine Weile mit einer neueren API und umgekehrt. Änderungen am Abgleich, an gespeicherten Daten und am Service Worker müssen mit der zuletzt veröffentlichten Version zusammenarbeiten.

## Im lokalen Netz spielen

Nach `npm run build` auf dem Mac die Datei „Schachburg.command“ doppelklicken. Im Terminal stehen die lokalen Adressen. Auf dem iPhone im selben vertrauenswürdigen WLAN die Netzwerkadresse in Safari öffnen. Der Mac muss dabei wach bleiben. Zum Beenden im Terminal Ctrl+C drücken. Der Server stellt nur den Ordner dist im lokalen Netzwerk bereit. Über die Netzwerkadresse installiert Safari kein Offline-Paket, weil Service Worker HTTPS brauchen. Ohne den Mac funktioniert die App dann nicht.

## Veröffentlichung

Jeder Pull Request durchläuft die [CI](../.github/workflows/ci.yml). Sie ruft zwei wiederverwendbare Workflows auf. Die [App-Prüfungen](../.github/workflows/app-checks.yml) führen die Unit-Tests aus, bauen die Seite und verteilen alle Browsertests in Chromium und WebKit auf drei parallele Jobs. Auf den langsameren Linux-Runnern starten sie beide Browser vorab einmal (`--warmup`), wiederholen einen fehlgeschlagenen Browsertest einmal und melden das als `RETRY`. Die [Backend-Prüfungen](../.github/workflows/backend-checks.yml) übernehmen Typprüfung und Tests des Familienservers samt Edge-Dateien sowie einen Test des gebündelten Bunny-Skripts.

Bei jedem Push auf `main` führt die [Pages-Pipeline](../.github/workflows/pages.yml) die App-Prüfungen erneut aus und veröffentlicht danach den geprüften Inhalt von `dist` auf GitHub Pages. Ändern sich Dateien unter `backend/`, `package.json`, `package-lock.json`, `.nvmrc` oder die zugehörigen Workflows, veröffentlicht die [Bunny-Pipeline](../.github/workflows/bunny.yml) nach den Backend-Prüfungen auch die API. Ein Fehler im Backend hält so das Spiel nicht auf und umgekehrt.

## Ein Kapitel ergänzen

1. Den fachlichen Ort wählen. [practice.js](../practice.js) führt Grundlagen, [Eröffnungen](../openings.js), [Merkbilder](../patterns.js), [Eröffnungsfallen](../traps.js), [fortgeschrittene Übungen](../advanced.js) und [Meisterakademie](../academy.js) zusammen. Die [Lernreise](../tactics.js) bewertet Versuche separat.
2. Einen dauerhaften Schlüssel vergeben. Gelöste Kapitel verweisen auf diesen Schlüssel. Umbenennungen können Häkchen verschwinden lassen. Die Sterne der fünf Einstiegsaufgaben und der Lernreise hängen dagegen an Positionsnummern. Vor einer Umsortierung alte Spielstände prüfen.
3. Anfangsstellung, Zugrecht und Folge gemeinsam entwerfen. Pro Halbzug eine passende Erklärung und bei Bedarf Pfeile angeben. Vor der Lösung fragen, was auffällt. Nach dem Zug zeigen, welche Antwort jetzt möglich ist. In einer Falle beide Rollen und die verknüpfte Gegenübung prüfen.
4. In [explanations.js](../explanations.js) die Idee für „Hugo erklärt“ ergänzen. Die Erklärung soll helfen, das Motiv in einer anderen Stellung zu erkennen. Die [Sprachproduktion](#hugos-stimme-produzieren) und die Tests der betroffenen Kapitel mitziehen.
5. Mit `analysis.test.js` die Zugfolgen prüfen. Im Browser aus der richtigen Perspektive spielen, einen anderen legalen Zug versuchen, die Antwort anzeigen und danach ohne Hilfen abschließen. Für einen neuen Kurs auch Auswahl, Fortschrittsanzeige und Empfehlungen prüfen.

Für jede Eröffnung unter demselben Schlüssel in [opening-stories.js](../opening-stories.js) die Geschichte, den Plan und eine konkrete Gefahr ergänzen. Namensgebung, frühe Partien und Erfindung getrennt prüfen und die [Quellen](eroeffnungen.md) festhalten. Optionale Varianten verwenden englische Standardnotation ab der Grundstellung und markieren mit `focus` die wichtigen Felder im Brettbild. Die Lesetexte werden mit der Schule geladen. Für die Stimme bleiben Regel, Erklärung, Beispiel und Zughinweise maßgeblich.

### Beispiel aus der Fesselung

Im Kapitel `pin` in [practice.js](../practice.js) steht der weiße Läufer auf F1. Die Folge `["f1b5"]` beschreibt seinen Zug. Der Pfeil `b5c6` zeigt anschließend, wen der Läufer angreift. Der zweite Pfeil `c6e8` setzt die Linie bis zum schwarzen König fort. Damit sieht das Kind, warum der Springer auf C6 jetzt nicht wegspringen darf. Die Frage vor dem Zug, die Pfeile nach dem Zug und der Sprechtext erfüllen jeweils eine eigene Aufgabe.

## Ein Brettthema ergänzen

Farben stehen als Tokens am Anfang von [style.css](../style.css): gemeinsame Farben wie Sprechblase und Fokusring, dazu die Themenfarben mit den Werten von Honigholz. Ein neues Thema setzt in einem eigenen Block `body[data-theme="…"]` nur seine Tokens für Flächen, Rahmen, Felder, Brettrahmen und Kulisse. Seinen Namen in [backend/model.js](../backend/model.js) und in der Auswahl in [main.js](../main.js) ergänzen. Komponenten lesen Themenfarben und gemeinsame Farben nur aus Tokens. Einzelne Zustandsfarben, etwa Hugos Warnblase, stehen direkt in ihrer Regel. Eigene Selektoren braucht ein Thema nur für Kulisse und Schmuck, etwa die Linien im Stadion. Handyregeln stehen in [mobile.css](../mobile.css) unter einer gemeinsamen Media Query für Hoch- und Querformat, Stapelebenen als `--z-…` ebenfalls bei den Tokens.

Kleine Schrift auf der hervorgehobenen Fläche `--action`, etwa im aktuellen Profil, nutzt `--text-soft-on-action` und `--gold-on-action`. Beide halten 4,5:1 auf `--action` in jedem Thema. Ein neues Thema prüft das mit [contrast.test.mjs](../contrast.test.mjs). Animierter Schmuck braucht keine eigene Pause für Dialoge: Solange einer offen ist, hält eine Regel in style.css alle Animationen dahinter an, damit der Browser die Unschärfe nicht in jedem Bild neu berechnet. Nach 45 Sekunden ohne Eingabe ruhen Kulisse und Brettschmuck wie der Himmel (`data-rest`).

Ohne GPU-Beschleunigung, etwa in WebKit auf Linux, kostet jedes Bild viel Rechenzeit. Drei Regeln halten die Themen dort flüssig:

- Hat ein Thema eigenen animierten Schmuck wie Sterne oder Glühwürmchen, bleibt sein Himmel still (`calm` in [effects.js](../effects.js)). Bewegen sich beide, fällt Glitzerreich auf unter 10 Bilder pro Sekunde.
- Den Farbton des Himmels setzt ein Thema über `--sky-hue`. Der Shader dreht die Farben selbst, denn ein CSS-Filter auf dem Canvas kostet bei jedem Bild.
- Leuchtet ein animiertes `<svg>`-Element, gehört das Leuchten als SVG-Filter in seine Zeichnung, nicht als CSS-Filter auf das Element. So zeichnet [aurora.js](../aurora.js) die Sterne. Als CSS-Filter verzögerte ihr Leuchten nach jedem Laden die ersten Bilder um Sekunden.

## Hugos Ton oder Sprache ändern

| Wo der Satz zu hören ist | Erst hier nachsehen |
| --- | --- |
| Lernreise | [hugo.json](../hugo.json) und [junior.js](../junior.js) |
| Spielereignis oder Ergebnis | [reactions.json](../reactions.json) und [commentary.js](../commentary.js) |
| Zusammengesetzter Tipp oder Partieanalyse | [main.js](../main.js), [discover.js](../discover.js), [analysis.js](../analysis.js) und [coach-lines.json](../coach-lines.json) |
| Schachschule | Kapiteldatei, [school.js](../school.js) und [school-speech.js](../school-speech.js) |

Die Textplanung zeigt fehlende Aufnahmen und Zeichenanzahl. Beide Aufrufe schreiben lokal dieselbe Planungsliste. Die erste Liste bei Bedarf vor dem zweiten Aufruf ansehen.

```sh
node render-voice.mjs --plan
node render-voice.mjs --school --plan
```

Erst `--generate` ruft den Sprachdienst auf und kann Credits verbrauchen. Ein frischer Checkout enthält die fertigen Pakete, aber keinen privaten Rohaufnahme-Cache. Deshalb kann der Plan dort auch bereits ausgelieferte Texte als fehlend zählen. Vor der Produktion den Cache und die Zeichengrenze prüfen.

Die Zuordnung zwischen Text und Aufnahme entsteht beim Verpacken. Die JSON-Indizes und die zugehörigen Binärdateien zusammen übernehmen. Nach Änderungen an gemeinsam genutzten Phrasen auch die Schulplanung prüfen. `speech-plan.test.js` kontrolliert vollständige Ansagen und Bytebereiche. Hörproben bleiben wichtig für Feldnamen, Pausen und die Betonung nach Sieg und Niederlage.

### Hugos Stimme produzieren

Die Sprachaufnahmen wurden mit [ElevenLabs](https://elevenlabs.io/) erzeugt. Zum Spielen, Bauen und Testen ist kein Schlüssel erforderlich. Die Lernreise verwendet `hugo.json`, die übrigen Texte stehen in `coach-lines.json`, `reactions.json`, den Übungen in `analysis.js` und dem Generator `render-voice.mjs`.

1. `node render-voice.mjs --plan` erstellt die Textliste in `.voice-cache/script.json` und zählt die noch fehlenden Zeichen. Der lokale Cache berücksichtigt Stimme, Text und Modelleinstellungen.
2. Für neue Aufnahmen `ELEVENLABS_API_KEY` als Umgebungsvariable setzen oder `HUGO_ENV` auf eine private Datei mit diesem Eintrag zeigen lassen. Der Schlüssel gehört weder ins Repository noch in die Browser-App. Mit `HUGO_VOICE` kann die Stimme gewechselt werden.
3. `HUGO_MAX_CHARS=100 node render-voice.mjs --sample --generate --pack` erzeugt eine kurze Zugprobe im Cache. Für die gesamte Serie `--sample` weglassen und die Zeichengrenze entsprechend dem Plan setzen. Die Grenze bezieht sich auf Textzeichen. Der Dienst berechnet je nach Stimme und Modell Credits. Ohne `--generate` gibt es keine API-Aufrufe.
4. Zum Verpacken vorhandener Aufnahmen mit FFmpeg erst `node render-voice.mjs --pack` und dann `node render-voice.mjs --school --pack` ausführen. Für Planung und neue Aufnahmen der Schule ebenfalls `--school` ergänzen. Die Texte stehen in `school-speech.js` und `explanations.js`. Die Lernreise nutzt einzelne Ogg-Dateien. Die übrigen Clips liegen als separate Ogg-Streams in `public/hugo-coach.bin` und `public/hugo-school-*.bin`. Die Bytebereiche stehen in `voice-index.json` und `school-index.json`. Mit `node --test speech-plan.test.js` die Zuordnung vor dem Veröffentlichen prüfen.

## Musik neu erzeugen

Die fünf Aufnahmen der eigenen Komposition lassen sich mit Playwright, Chromium und FFmpeg über `node render-music.mjs` neu erzeugen. Die App spielt sie als Ogg Opus über den Geräteplayer. Ohne Geräteplayer erzeugt Web Audio dieselbe Komposition direkt im Browser.

## Weitere Prüfwege

| Änderung | Passende Prüfung |
| --- | --- |
| Gegnerstärke oder Elo | [levels.test.mjs](../levels.test.mjs), [rating.test.mjs](../rating.test.mjs) mit Elo-Verlauf, Trainingshilfe und Rücknahme ausprobieren |
| Spielstil und Mattjäger | [analysis.test.js](../analysis.test.js) für die Zugwahl von Angriff und Wild, [attack.test.mjs](../attack.test.mjs) für Gambitantworten im Browser und das ungewertete Mattjäger-Training |
| Uhr und Ergebnisse | [chess-clock.test.js](../chess-clock.test.js), [clock.test.mjs](../clock.test.mjs), beide Farben und Zeitablauf prüfen |
| Figuren und Layout | [looks.test.mjs](../looks.test.mjs), [mobile.test.mjs](../mobile.test.mjs), [history.test.mjs](../history.test.mjs) für lange Zuglisten auf Desktopgrößen, hell und dunkel, gedrehtes Brett, kleine Höhe und reduzierte Bewegung prüfen |
| Grundablauf | [test.mjs](../test.mjs) für Tipp, Brettdrehung, Rücknahme, Besprechung und Schule, [welcome.test.mjs](../welcome.test.mjs) für Spielerauswahl und Profilwechsel, [tabs.test.mjs](../tabs.test.mjs) für zwei Tabs auf demselben Profil |
| Farben und Kontrast | [contrast.test.mjs](../contrast.test.mjs) prüft mit axe Spielerauswahl und Profildialoge in allen Brettthemen |
| Profile und Familienabgleich | [profiles.test.mjs](../profiles.test.mjs) mit beschädigten Daten, Startfehler, verschwundenem Profil, Serverfehlern und voller Familie |
| Musik und Geräusche | [soundtrack.test.mjs](../soundtrack.test.mjs) für Regler, Jubel und Audiositzung, [player.test.mjs](../player.test.mjs) für den Geräteplayer |
| Lernreise und Schule | [junior.test.mjs](../junior.test.mjs), [openings.test.mjs](../openings.test.mjs), [traps.test.mjs](../traps.test.mjs), [academy.test.mjs](../academy.test.mjs), [analysis.test.js](../analysis.test.js) für Übungsstellungen und das Mattbeispiel |
| Spielplan-Hilfe und Einsteigerkurse | [game-plans.test.js](../game-plans.test.js) für Auslöser, Lösungen und Aufnahmen, [game-plans.test.mjs](../game-plans.test.mjs) für den Wechsel zwischen Partie und Übung |
| Familienserver | `npm test --prefix backend`, [backend/family.test.mjs](../backend/family.test.mjs) mit zwei Browsern, [backend/edge.test.mjs](../backend/edge.test.mjs) nach `npm run build:edge` für das gebündelte Bunny-Skript |
| Neue Engine-Dateien | Worker-Pfade, WASM und [mitgelieferte Quellen und Lizenzen](../README.md#drittanbieter) gemeinsam prüfen |

Vor Änderungen an Touch, Medien oder Installation zusätzlich auf einem echten iPhone in Safari und vom Home-Bildschirm testen. Ein Browserfenster mit iPhone-Maßen bildet Audio-Unterbrechungen und die Systemleisten nur begrenzt ab.
