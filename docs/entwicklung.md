# Änderungen entwickeln und prüfen

## Erster lokaler Durchlauf

Im Repository-Stamm mit Node.js 24 und npm ausführen. Für das Spiel reichen die eingecheckten Sprach- und Engine-Dateien. Der Build braucht weder einen Sprachdienst noch einen Familienserver.

```sh
npm ci
node --test analysis.test.js tactics.test.js speech-plan.test.js chess-clock.test.js
npm run build
```

Für schnelle Änderungen startet `npm run dev` den Entwicklungsserver. Zum Prüfen des Offline-Pakets den Produktionsbuild verwenden. Nach jedem neuen Build den Tab aktualisieren und die laufende Version in den Einstellungen beachten.

Für die folgenden Browsertests einmal die Browser installieren und den Inhalt von `dist` mit Python 3 auf der lokalen Loopback-Adresse bereitstellen.

```sh
npx playwright install chromium webkit
python3 -m http.server 4191 --bind 127.0.0.1 --directory dist
```

In einem zweiten Terminal im selben Verzeichnis das Ziel ausdrücklich setzen. Einzelne Tests verwenden sonst unterschiedliche Standardports.

```sh
export GAME_URL=http://127.0.0.1:4191/
node mobile.test.mjs
node strategy.test.mjs
node commentary.test.mjs
```

Für den vollständigen Offline-Test in einer separaten Shell ohne `GAME_URL` den Befehl `node offline.test.mjs` ausführen. Er betreibt einen eigenen lokalen Server, simuliert ein Update und prüft auch die Reparatur fehlender Dateien. Für den Geräteabgleich gibt es [eigene Tests mit temporärer Datenbank](../backend/README.md#tests-ohne-cloud-zugang).

## Ein Kapitel ergänzen

1. Den fachlichen Ort wählen. [practice.js](../practice.js) führt Grundlagen, [Eröffnungen](../openings.js), [Merkbilder](../patterns.js), [Eröffnungsfallen](../traps.js), [fortgeschrittene Übungen](../advanced.js) und [Meisterakademie](../academy.js) zusammen. Die [Lernreise](../tactics.js) bewertet Versuche separat.
2. Einen dauerhaften Schlüssel vergeben. Gelöste Kapitel verweisen auf diesen Schlüssel. Umbenennungen können Häkchen verschwinden lassen. Die Sterne der fünf Einstiegsaufgaben und der Lernreise hängen dagegen an Positionsnummern. Vor einer Umsortierung alte Spielstände prüfen.
3. Anfangsstellung, Zugrecht und Folge gemeinsam entwerfen. Pro Halbzug eine passende Erklärung und bei Bedarf Pfeile angeben. Vor der Lösung fragen, was auffällt. Nach dem Zug zeigen, welche Antwort jetzt möglich ist. In einer Falle beide Rollen und die verknüpfte Gegenübung prüfen.
4. In [explanations.js](../explanations.js) die Idee für „Hugo erklärt“ ergänzen. Die Erklärung soll helfen, das Motiv in einer anderen Stellung zu erkennen. Die [Sprachproduktion](../README.md#hugos-stimme-produzieren) und die Tests der betroffenen Kapitel mitziehen.
5. Mit `analysis.test.js` die Zugfolgen prüfen. Im Browser aus der richtigen Perspektive spielen, einen anderen legalen Zug versuchen, die Antwort anzeigen und danach ohne Hilfen abschließen. Für einen neuen Kurs auch Auswahl, Fortschrittsanzeige und Empfehlungen prüfen.

### Beispiel aus der Fesselung

Im Kapitel `pin` in [practice.js](../practice.js) steht der weiße Läufer auf F1. Die Folge `["f1b5"]` beschreibt seinen Zug. Der Pfeil `b5c6` zeigt anschließend, wen der Läufer angreift. Der zweite Pfeil `c6e8` setzt die Linie bis zum schwarzen König fort. Damit sieht das Kind, warum der Springer auf C6 jetzt nicht wegspringen darf. Die Frage vor dem Zug, die Pfeile nach dem Zug und der Sprechtext erfüllen jeweils eine eigene Aufgabe.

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

## Weitere Prüfwege

| Änderung | Passende Prüfung |
| --- | --- |
| Gegnerstärke oder Elo | [levels.test.mjs](../levels.test.mjs), [rating.test.mjs](../rating.test.mjs), Trainingshilfe und Rücknahme ausprobieren |
| Uhr und Ergebnisse | [chess-clock.test.js](../chess-clock.test.js), [clock.test.mjs](../clock.test.mjs), beide Farben und Zeitablauf prüfen |
| Figuren und Layout | [looks.test.mjs](../looks.test.mjs), [mobile.test.mjs](../mobile.test.mjs), hell und dunkel, gedrehtes Brett, kleine Höhe und reduzierte Bewegung prüfen |
| Lernreise und Schule | [junior.test.mjs](../junior.test.mjs), [openings.test.mjs](../openings.test.mjs), [traps.test.mjs](../traps.test.mjs), [academy.test.mjs](../academy.test.mjs) |
| Neue Engine-Dateien | Worker-Pfade, WASM und [mitgelieferte Quellen und Lizenzen](../README.md#drittanbieter) gemeinsam prüfen |

Die [Pages-Pipeline](../.github/workflows/pages.yml) führt nur einen Teil dieser Prüfungen aus. Vor Änderungen an Touch, Medien oder Installation zusätzlich auf einem echten iPhone in Safari und vom Home-Bildschirm testen. Ein Browserfenster mit iPhone-Maßen bildet Audio-Unterbrechungen und die Systemleisten nur begrenzt ab.
