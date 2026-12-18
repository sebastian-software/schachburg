# Mitmachen

Danke, dass du die Schachburg verbessern möchtest. Fehlerberichte, Vorschläge und Pull Requests sind willkommen.

## Fehler melden und Ideen vorschlagen

Für [neue Issues](https://github.com/sebastian-software/schachburg/issues/new/choose) gibt es Vorlagen für Fehler und Vorschläge. Bei Fehlern helfen Gerät, Browser und die Version aus dem Zahnrad sehr. Sicherheitslücken bitte nicht öffentlich melden, sondern wie in [SECURITY.md](SECURITY.md) beschrieben.

## Änderungen vorbereiten

Wie du die App lokal baust, testest und um Übungen oder Sprachaufnahmen erweiterst, steht in [Änderungen entwickeln und prüfen](docs/entwicklung.md). Einen Überblick über Ziele, Architektur und Entscheidungen gibt die [Projektdokumentation](docs/README.md).

- Kleine, fokussierte Pull Requests gegen `main` lassen sich am besten prüfen.
- Dokumentation und Oberfläche sind auf Deutsch. Commit-Nachrichten und Pull Requests schreiben wir auf Englisch.
- Tests und Dokumentation gehören zum selben Änderungsschritt wie der Code. Sichtbares Verhalten beschreibt die [Spielanleitung](docs/anleitung.md), Hinweise zum Aktualisieren das [Änderungsprotokoll](CHANGELOG.md).
- Jeder Push auf `main` wird sofort veröffentlicht, Änderungen unter `backend/` auch als API. Installierte Apps aktualisieren sich verzögert. Änderungen am Abgleich, an gespeicherten Daten und am Service Worker müssen deshalb mit der zuletzt veröffentlichten Version zusammenarbeiten.
- Beiträge stehen wie das Projekt nach Wahl unter der [MIT-Lizenz](LICENSE-MIT) oder der [Apache-Lizenz 2.0](LICENSE-APACHE), sofern du nicht ausdrücklich etwas anderes angibst. Für Hugos Sprachaufnahmen gilt die Ausnahme aus der [README](README.md#lizenz).
- Keine Schlüssel oder Zugangsdaten ins Repository oder in die Browser-App. Neue Sprachaufnahmen verbrauchen Credits beim Sprachdienst. Bitte vorher im Issue abstimmen.
