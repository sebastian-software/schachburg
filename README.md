# Schachburg

[Schachburg im Browser spielen](https://sebastian-software.github.io/schachburg/)

Schach für Computer und Smartphone mit Professor Hugo, Hugos Lernreise, Schachschule und Partieanalyse. Die Engine rechnet direkt im Browser. Nach dem ersten Laden funktioniert das Spiel auch ohne Internet. Familienprofile lassen sich optional über einen eigenen Server auf mehreren Geräten abgleichen.

## Auf dem iPhone

Öffne die Schachburg in Safari. Wähle „Teilen“ → „Zu Home-Bildschirm hinzufügen“, aktiviere „Als Web-App öffnen“ und tippe auf „Hinzufügen“. Die App startet dann ohne die Browserleisten. Öffne die App einmal über das neue Symbol mit Internetverbindung. Warte unter dem Zahnrad auf „Offline bereit“. Lokal gespeicherte Daten können in der Web-App und in Safari getrennt sein.

Was offline funktioniert und wie Updates ankommen, steht in der [Spielanleitung](docs/anleitung.md#offline-und-updates).

## Weiterlesen

- [Spielanleitung](docs/anleitung.md): Lernreise, Schachschule, Spielstärke, Profile und Einstellungen
- [Projektdokumentation](docs/README.md): [Ziele](docs/ziele.md), [Architektur](docs/architektur.md), [Daten und Familienabgleich](docs/daten.md) und [Entscheidungen (ADRs)](docs/adr/README.md)
- [Änderungen entwickeln und prüfen](docs/entwicklung.md) und [Mitmachen](CONTRIBUTING.md)
- [Betriebsanleitung für den optionalen Familienserver](backend/README.md)
- [Änderungsprotokoll mit Hinweisen zum Aktualisieren](CHANGELOG.md)
- [Sicherheitslücken melden](SECURITY.md)

## Lizenz

Der eigene Code und die eigenen Inhalte der Schachburg stehen nach Wahl unter der [MIT-Lizenz](LICENSE-MIT) oder der [Apache-Lizenz 2.0](LICENSE-APACHE). Dazu gehören Lektionen, Texte, Grafiken, Figurensets und Musik. Copyright 2026 Sebastian Software GmbH. Beiträge zum Projekt stehen unter denselben beiden Lizenzen, sofern nicht ausdrücklich anders angegeben.

Hugos Sprachaufnahmen (`public/hugo-*.ogg`, `public/hugo-coach.bin` und `public/hugo-school-*.bin`) sind davon ausgenommen. Sie sind mit ElevenLabs erzeugt, und alle Rechte daran bleiben vorbehalten. Du darfst sie in der Schachburg und in abgewandelten Fassungen davon nutzen und weitergeben, solange die Aufnahmen selbst unverändert bleiben und dieser Hinweis dabei ist. Zusätzlich gelten die [Nutzungsbedingungen](https://elevenlabs.io/terms-of-use-eu) und die [Prohibited Use Policy](https://elevenlabs.io/use-policy) von ElevenLabs. Die Aufnahmen dürfen insbesondere nicht zum Trainieren oder Verbessern von KI-Modellen, in Datensätzen oder zum Nachbilden der Stimme verwendet werden. Die Texte, aus denen sie entstehen, und `render-voice.mjs` stehen unter MIT oder Apache 2.0.

Bestandteile von Drittanbietern behalten ihre eigenen Lizenzen.

## Drittanbieter

[Stockfish.js v19.0.2](https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.2) ist ein eigenständiges Programm und bleibt unter der [GPLv3](public/Copying.txt). Die App startet es in einem eigenen Web Worker und tauscht mit ihm nur UCI-Textbefehle aus. JS- und WASM-Datei sind unveränderte Release-Artefakte. Das [Quellarchiv](public/stockfish-source.tar.gz) enthält den zugehörigen Quellcode und die Build-Skripte. Für den Lite-Build das [Netz von Chris Bao](public/nn-61e7af4bb97d.nnue) nach src/ im entpackten Archiv kopieren und dort gemäß Upstream-Anleitung im Projektstamm `npm run build-single-lite` ausführen. Die [Lizenzhinweise](public/Licenses.txt) enthalten auch chess.js, Lucide, Fredoka, Nunito und die Ladehilfe von Vite.

## Rechtliches

[Impressum](https://sebastian-software.de/imprint) · [Datenschutz](https://sebastian-software.de/privacy)

Was die App selbst speichert und was sie beim Familienabgleich überträgt, steht unter [Daten und Familienabgleich](docs/daten.md).
