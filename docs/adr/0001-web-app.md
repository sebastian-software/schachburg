# ADR-0001 · Eine statische Web-App für alle Geräte

**Status** accepted · **Rückblickend dokumentiert am** 16. Dezember 2026

## Kontext

Eine Familie möchte auf dem Laptop und auf dem iPhone dasselbe Spiel öffnen. Auch Gäste ohne Benutzerkonto sollen sofort losspielen können. Ein eigener Server für jede Partie würde den Betrieb des öffentlichen Spiels von laufenden Kosten abhängig machen.

## Entscheidung

Wir liefern die Spieloberfläche mit Vite als statische Dateien aus. Der Browser führt die Spiellogik aus. Relative Pfade ermöglichen die Veröffentlichung unter einem Projektpfad auf GitHub Pages. Ein Web-App-Manifest ermöglicht den Start vom Home-Bildschirm. Die Familien-API bleibt ein eigenständiges, optionales Angebot.

## Alternativen und Folgen

Separate native Apps würden mehr Kontrolle über die Audioausgabe und den Lebenszyklus bieten. Dafür müssten wir mehrere Auslieferungswege pflegen. Die gemeinsame Web-App vereinfacht die Verteilung und verlangt Tests für Safari, kleine Fenster, Touch und den installierten Modus. Der statische Host liefert bei jedem Erstbesuch auch die großen Spielressourcen aus.

## Prüfung und Anlass zur Neubewertung

Ein frischer Browser muss als Gast ohne API-Adresse eine Partie starten können. Wenn wesentliche Funktionen dauerhaft an Plattformgrenzen scheitern, prüfen wir erneut, ob eine native Hülle den zusätzlichen Aufwand rechtfertigt.

[Einstieg](../../index.html) · [Manifest](../../public/manifest.webmanifest) · [Pages-Build](../../.github/workflows/pages.yml) · [Startbildschirm testen](../../welcome.test.mjs)
