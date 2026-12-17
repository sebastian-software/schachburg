# Änderungsprotokoll

Die Schachburg hat keine Versionsnummern. Jeder Stand auf `main` wird auf GitHub Pages veröffentlicht. Unter dem Zahnrad zeigt die App die kurze Commit-ID der laufenden Version. Hier stehen nur Änderungen, bei denen Familien oder Betreiber eines eigenen Familienservers etwas beachten sollten. Die vollständige Liste zeigt der [Commit-Verlauf](https://github.com/sebastian-software/schachburg/commits/main).

## 2026-12-17 · Spielstile und Mattjäger (`6509626`)

- **Normal** entspricht der bisherigen Zugauswahl. Die neuen Stile **Angriff** und **Wild** sind frei wählbar.

## 2026-12-13 · Glitzerreich (`c791b87`)

- Wer einen eigenen Familienserver betreibt, aktualisiert vor der Auswahl des Glitzerreichs auch die API.

## 2026-12-13 · Elo-Verlauf (`a5cf544`)

- Den Familienserver aus diesem Stand bereitstellen. Ältere Server speichern den Verlauf nicht.
- Vor dem ersten Abgleich alle Geräte aktualisieren. Ältere Clients lehnen das neue Profilfeld ab.
- Bestehende Profile erhalten den Verlauf mit der nächsten Wertung. Das JSONB-Schema der Datenbank bleibt unverändert.

## 2026-12-13 · Schach-Guide (`3afed6a`)

- Alte lokale Trainingsstellungen werden beim nächsten Speichern des Profils durch Themenkürzel ersetzt.

## 2026-12-12 · Stadion, Burgfreunde, Lichteffekte und Zuglupe (`ae8ec08`)

- Bei einem eigenen Familienserver auch die API aktualisieren, damit sie die neuen Profilfelder für Stadion, Figurensets, Lichteffekte und Zuglupe akzeptiert.
