# ADR-0008 · Trainingsstärke und persönliche Wertung unterscheiden

**Status** accepted · **Rückblickend dokumentiert am** 16. Dezember 2026

## Kontext

Ein Kind soll auf einem erreichbaren Niveau beginnen und mit der Zeit stärkere Gegner bekommen. Die eingebaute Elo-Begrenzung der Engine deckt den gewünschten Einstiegsbereich nur teilweise ab. Gleich benannte Stufen verschiedener Programme sind ohne gemeinsame Messung schwer vergleichbar.

## Entscheidung

Die Schachburg bestimmt zu Beginn einer Partie eine feste Gegnerstärke. Oberhalb der Trainingsstufen nutzt sie die UCI-Begrenzung von Stockfish. Unterhalb der nativen Grenze wählt sie mit zunehmender Wahrscheinlichkeit schwächere Alternativen und kennzeichnet die Stärke mit „≈“. Die persönliche Schachburg-Elo folgt dem Ergebnis gewerteter Computerpartien. Bei Gästen bleibt sie lokal.

## Alternativen und Folgen

Nur native Stufen würden eine eigene Schwächungslogik sparen, aber Einsteigern den unteren Bereich nehmen. Zufällige legale Züge allein würden oft unplausible Fehler erzeugen. Das Mischen von Suchvarianten bewahrt einen Bezug zur Stellung, garantiert aber keine bestimmte Gewinnquote. Die interne Elo ist ein Anhaltspunkt für die Gegnerwahl. Für beide klassischen Gegner nutzt die Wertung feste Vergleichswerte.

## Prüfung und Anlass zur Neubewertung

Ein neues Profil beginnt bei 1000 und trifft im Modus „Entspannt“ auf ungefähr 850. Ein Sieg gegen einen gleich eingestuften Gegner bringt bei 1000 nach aktueller Formel 16 Punkte. In einer Trainingspartie bleibt der Wert erhalten, etwa nach Tipp, Zuglupe oder Rücknahme. Bei einem Engine-Wechsel oder vor Aussagen über Vergleichbarkeit mit Turnierwertungen die Skala erneut prüfen.

[Stufen](../../strength.js) · [Wertung](../../backend/model.js) · [Partieabschluss](../../main.js) · [Tests](../../levels.test.mjs) · [Aktuelle Parameter](../anleitung.md#spielstärke)
