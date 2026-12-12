# Schachburg

Zum Spielen auf dem Mac die Datei „Schachburg.command“ doppelklicken. Im Terminal stehen die lokalen Adressen. Auf dem iPhone im selben vertrauenswürdigen WLAN die Netzwerkadresse in Safari öffnen. Der Mac muss dabei wach bleiben. Zum Beenden im Terminal Ctrl+C drücken. Der Server stellt nur den Ordner dist im lokalen Netzwerk bereit.

Die Partie und Einstellungen bleiben im jeweiligen Browser. Ein Wechsel zwischen Geräten synchronisiert die Partie nicht. Für zwei Spieler am selben Brett unter „Neue Partie“ den Modus „Zu zweit am Gerät“ wählen. Zum Ziehen Start und Ziel antippen oder die Figur ziehen. Der Schalter bei Professor Hugo blendet den Tutor aus.

## Spielstärke

Die beiden klassischen Übungsgegner sind eigene Heuristiken. Der erste spielt häufig zufällig, der zweite prüft mögliche Antworten auf Materialverlust und Matt. Beide haben keine kalibrierte Elo. Stockfish 19 Lite nutzt WebAssembly in einem einzelnen Worker. Die Elo-Stufen verwenden UCI_LimitStrength und UCI_Elo mit 600 ms pro Zug. Ein Tipp verwendet eine eigene unbegrenzte Spielstärke mit 350 ms Suchzeit. Die Erklärungen entstehen aus Regeln und Stellung. Die Elo-Zahl ist keine Messung der eigenen Spielstärke. Bei einem Ladefehler übernimmt der klassische Gegner.

## Entwicklung

Node 24, npm ci, npm run dev. Zum Aktualisieren des spielbaren Ordners npm run build. Die Dateien public/stockfish-19-lite-single.* stammen unverändert aus dem npm-Paket stockfish 19.0.2. Bei Versionswechsel Worker-Pfad und Dateien zusammen aktualisieren. Für den Browsertest npm run preview starten und in einem zweiten Terminal npx playwright install chromium webkit und node test.mjs ausführen.

Stockfish.js steht unter GPLv3, siehe public/Copying.txt und https://github.com/nmrugg/stockfish.js . Vor einer öffentlichen Weitergabe die zugehörigen Quelltexte und Lizenzhinweise mitliefern. Weitere verwendete Pakete sind chess.js, Lucide, Fredoka und Nunito. Dieses Projekt ist für den privaten lokalen Gebrauch eingerichtet.

## Hugos Schachschule

Über den Doktorhut öffnest du fünf Übungen. Du kannst direkt auf dem Brett ziehen oder die Lösung schrittweise ansehen. Nach der Antwort des Gegners kannst du auch den nächsten eigenen Zug ausprobieren. Sterne für selbst gespielte erste Züge bleiben im Browser. Eine laufende Partie pausiert während der Übungen.

Nach Matt oder Remis öffnet „Mit Hugo besprechen“ die Analyse. Solange die Partie noch nicht ersetzt wurde, öffnet der Doktorhut die Analyse auch nach einem Neuladen. Über den Farbschalter kannst du die andere Seite untersuchen. Im Auswahlmenü sind mit ◆ Züge markiert, bei denen die kurze Suche eine Verschlechterung von mindestens 100 Centipawns oder einen entsprechenden Wechsel der Mattbewertung sieht.

- „Partie“ zeigt die tatsächlich gespielten Züge.
- „Antwort“ zeigt nach dem gespielten Zug eine mögliche Fortsetzung von Stockfish.
- „Hugos Idee“ lässt dich zuerst selbst ziehen und zeigt auf Wunsch die Empfehlung mit bis zu zwei weiteren Halbzügen.

Stockfish prüft lokal jede Stellung bis Tiefe 12 oder etwa 145 ms pro Stellung. Die Analyse ist eine schnelle Einschätzung. Gleichwertige Alternativen können abweichen. Hugo erklärt mit Schachregeln, Angriffen und geprüften Zugfolgen. Die Analyse stellt keine vollständige strategische Bewertung dar. Tests der Übungsstellungen und des Mattbeispiels laufen mit node --test analysis.test.js.
