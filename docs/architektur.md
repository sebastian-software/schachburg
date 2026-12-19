# Architektur und Abläufe

Die Schachburg ist eine statisch ausgelieferte Web-App. Auf dem Gerät laufen die Schachregeln, die Gegnersuche, die Übungen und die Sprachausgabe. Eine Familie kann zusätzlich eine eigene API verbinden. Die API hat keine Aufgabe beim Berechnen eines Schachzugs.

```mermaid
flowchart TB
  Host["Statischer Host mit dist/"]
  subgraph Browser["Auf dem Gerät"]
    SW["Service Worker und Cache Storage"] -->|App und Dateien| App["main.js und Oberfläche"]
    App --> Regeln["chess.js und Stellung"]
    App <-->|Stellung und Varianten| SF["Stockfish im Web Worker"]
    App --> Schule["Lernreise, Schachschule und Analyse"]
    App --> Hugo["Kommentare, Sprecher und Musik"]
    App <--> Profile["profiles.js"]
    Profile <--> Lokal["localStorage"]
  end
  Host -->|Erster Seitenaufruf| App
  Host -->|Installation und Updates| SW
  Profile <-->|Optional über HTTPS| API["Familien-API"]
  API <--> DB[("PostgreSQL")]
```

Der **Service Worker** liefert Dateien und verwaltet Updates. Ein **Web Worker** führt Stockfish aus. Beide können unabhängig voneinander ausfallen. Ein geladenes Brett belegt daher weder die Verfügbarkeit der Engine noch die Vollständigkeit des Offline-Pakets.

## Vom Finger auf dem Brett zum Gegenzug

1. [main.js](../main.js) verarbeitet Auswahl, Tippen, Ziehen und Umwandlung. Die Stellung aus chess.js bestimmt die legalen Züge. Eine Drehung ändert die Ansicht, die Feldnamen bleiben gleich.
2. `submit` entscheidet, welche Stellung der Zug betrifft. Im Unterricht verarbeitet die Übung den Versuch. In der Zuglupe berechnet [discover.js](../discover.js) eine Vorschau auf einer Kopie. Erst die Bestätigung übernimmt den Zug in die Partie.
3. Im normalen Spiel übernimmt `play` den Zug. Die App aktualisiert unter anderem Brett, [Uhr](../chess-clock.js), gespeicherte Partie und mögliche Kommentare. Bei einem zweiten Menschen am selben Brett wechselt das Zugrecht ohne Engine-Aufruf.
4. Für den Computerzug wählt [engine.js](../engine.js) eine klassische Heuristik oder fragt Stockfish. Die Kommunikation mit dem Worker läuft über UCI. Züge, Tipps und Analyse teilen sich einen Worker. Vor jeder Suche setzt engine.js Spielstärke und Variantenzahl neu, eine Such-ID verwirft verspätete Antworten. [strength.js](../strength.js) verarbeitet Suchvarianten für die geschätzten Trainingsstufen. [attack.js](../attack.js) prüft in den offensiven Modi zuerst Matt in einem Zug und passende Eröffnungslinien. Angriff und Wild prüfen bei einem Figurenschlag die möglichen Antworten. Bleiben mindestens zwei Materialpunkte Gewinn und spricht die Enginebewertung nicht dagegen, darf der Zug die Elo-Bremse umgehen. Sonst zählen auch der Wert der geschlagenen Figur, Angriffe auf wertvollere Figuren und Druck auf den König. Die klassische Engine nutzt dieselbe Bewertung der Initiative. Hugos Tipps bleiben unabhängig vom Spielstil.
5. Liefert Stockfish keinen Zug, übernimmt der klassische Gegner nur diesen einen Zug. Der nächste Zug fragt wieder Stockfish, ein hängender Worker wird dafür neu gestartet. Die laufende Partie zählt dann als Training, die Einstellungen bleiben unverändert. Beim Wechsel der Partie beendet `clear` die Suche und verwirft ausstehende Antworten und Ansagen.

**Beispiel für die Datenform.** Der Zug von E2 nach E4 erscheint in Aufgaben als `e2e4`, in der gespeicherten Zugliste aus `game.history()` als `e4` und in Hugos Hinweis mit großgeschriebenen Feldern. Eine FEN beschreibt eine Ausgangsstellung. Bei einer Partie ist die Zugfolge für den Wiederaufbau und Stellungswiederholungen wichtig.

## Was Hugo berechnet und was Menschen vorgeben

| Situation | Herkunft der Erklärung | Zuständige Dateien |
| --- | --- | --- |
| Lernreise | Eine vorbereitete Stellung, ein Lernziel und eine Prüfung der Zugwirkung bestimmen Rückmeldung und Wiederholung. | [tactics.js](../tactics.js), [junior.js](../junior.js) |
| Kapitel aus dem Guide | Eine vorgegebene Folge verbindet eigene Züge mit Beispielantworten, Pfeilen und Erklärungen. | [practice.js](../practice.js), [school.js](../school.js), [explanations.js](../explanations.js) |
| Laufende Partie | Regeln erkennen Ereignisse wie Gabel, Damenverlust oder Matt. Die menschliche Seite und der gewählte Modus bestimmen, was Hugo sagt. | [commentary.js](../commentary.js), [reactions.json](../reactions.json) |
| Besprechung | Eine eigene Stockfish-Suche bewertet Stellungen. Regeln vergleichen Fortsetzungen und benennen konkrete Drohungen. | [analysis.js](../analysis.js), [school.js](../school.js) |

Die Besprechung unterscheidet den tatsächlichen Verlauf (`actual`), eine mögliche Folge des gespielten Zugs (`consequence`) und Hugos Vorschlag (`line`). Eine berechnete Antwort kann vom Partieverlauf abweichen. Die kurze Suche kann bessere Varianten übersehen.

[coaching.js](../coaching.js) verbindet Text und Brettmarkierungen. [speech-plan.js](../speech-plan.js) sucht eine vollständige Folge vorhandener Aufnahmen. [narrator.js](../narrator.js) liest die passenden Bytebereiche und spielt sie ab. [soundtrack.js](../soundtrack.js) regelt Musik und Effekte. Bei fehlender Aufnahme bleibt der Text sichtbar.

## Was beim Laden passiert

Vite baut die App mit relativen Pfaden. [build-offline.mjs](../build-offline.mjs) erzeugt aus den fertigen Dateien ein Manifest mit Prüfsummen, versieht die Seite mit ihrer Versionskennung und erstellt `dist/sw.js`. [offline-worker.js](../offline-worker.js) bedient bekannte GET-Anfragen innerhalb seines Geltungsbereichs. Er kann identische Dateien aus dem vorherigen Cache nach Prüfung übernehmen. Die POST-Anfragen zum Familienserver laufen außerhalb dieses Caches.

[offline.js](../offline.js) meldet den Zustand des Pakets und bietet ein wartendes Update an. Der sichtbare Versionsstand gehört zur geladenen Seite. Der Spielstand liegt getrennt vom Dateicache. [Daten und Familienabgleich](daten.md) beschreibt, welche Daten einen Gerätewechsel mitmachen.

## Betrieb

Der [Pages-Workflow](../.github/workflows/pages.yml) prüft Frontend und Backend und veröffentlicht die statischen Dateien. Der [Bunny-Workflow](../.github/workflows/bunny.yml) hat eigene Auslöser und baut die optionale API. Alternativ lässt sich die API als Node-Dienst betreiben. Ein erfolgreicher Pages-Build sagt nichts über die Erreichbarkeit eines Familienservers aus.
