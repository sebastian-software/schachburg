# ADR-0003 · Schachregeln und lokale Zugsuche trennen

**Status** accepted · **Rückblickend dokumentiert am** 16. Dezember 2026

## Kontext

Die App muss eine Rochade, eine Umwandlung oder ein Matt auch dann korrekt behandeln, wenn der Computergegner noch rechnet. Dieselben Regeln gelten im Spiel zu zweit, beim Ausprobieren und in der Schachschule.

## Entscheidung

chess.js führt die Stellung und prüft Züge. Stockfish Lite läuft als WebAssembly im Worker und erhält die Stellung über UCI. Der Spielbetrieb und die Partieanalyse verwenden getrennte Suchabläufe. Bei Fehler oder Zeitüberschreitung der Computerzugsuche kann eine lokale Heuristik übernehmen. Die betroffene Partie wird zum Training.

## Alternativen und Folgen

Ein Suchdienst würde Rechenarbeit vom Telefon verlagern, bräuchte aber eine Verbindung und erhielte Stellungen. Nur mit eigenen Heuristiken ließe sich der Download verkleinern, auf Kosten der Variantenanalyse. Lokal hängt die Suchtiefe vom Gerät ab. Beim Engine-Update müssen Worker, WASM, zugehörige Quellen, Netz und Lizenzhinweise zusammenpassen.

## Prüfung und Anlass zur Neubewertung

Legale Zugfolgen unabhängig von den Bewertungen testen. Einen abgebrochenen Suchlauf beim Partiewechsel und einen Engine-Ausfall getrennt prüfen. Neu bewerten, wenn die Suche auf Zielgeräten die Bedienung spürbar beeinträchtigt oder ein Wechsel der Engine ansteht.

[Suche](../../engine.js) · [Analyse](../../analysis.js) · [Partiesteuerung](../../main.js) · [Quellpaket und Lizenzen](../../README.md#drittanbieter)
