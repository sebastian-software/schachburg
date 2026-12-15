# Entscheidungen der Schachburg

Ein Architecture Decision Record (ADR) beschreibt eine Entscheidung, ihren Anlass und ihre Folgen. Die ersten zehn Einträge dokumentieren rückblickend den umgesetzten Stand bis [d42a7f1](https://github.com/sebastian-software/schachburg/commit/d42a7f1d8ca6bdfff05c0f01d84f5d5db93d41f1). Das Datum in den Einträgen bezeichnet den Tag der Dokumentation. Die verlinkten Commits zeigen, wann die Umsetzung ins Projekt kam.

Die Alternativen erläutern die Abwägungen aus heutiger Sicht. Sie belegen keine formelle Abstimmung und keinen Vergleichstest. Den aktuellen Aufbau beschreibt die [Architekturübersicht](../architektur.md).

| Entscheidung | Status | Umsetzung im Git-Verlauf |
| --- | --- | --- |
| [0001 · Eine statische Web-App für alle Geräte](0001-web-app.md) | accepted | [`10a3dfb`](https://github.com/sebastian-software/schachburg/commit/10a3dfb9a37372d0a2177b3cdaac67cc70cb026b) · [`ad5ebcd`](https://github.com/sebastian-software/schachburg/commit/ad5ebcd844d450e5ebfd374815d01f82087c401d) |
| [0002 · Die vollständige Spielversion offline bereitstellen](0002-offline.md) | accepted | [`b17aab3`](https://github.com/sebastian-software/schachburg/commit/b17aab3ac342b17b2e05075b0e6c3dea6dd51f71) · [`876a328`](https://github.com/sebastian-software/schachburg/commit/876a328e1d12d7d56a3937409e4551c097061041) |
| [0003 · Schachregeln und lokale Zugsuche trennen](0003-engine.md) | accepted | [`10a3dfb`](https://github.com/sebastian-software/schachburg/commit/10a3dfb9a37372d0a2177b3cdaac67cc70cb026b) · [`b6b0795`](https://github.com/sebastian-software/schachburg/commit/b6b0795263be8198b53fe52276c71b7f428ba0c6) |
| [0004 · Nur ausgewählte Profildaten zwischen Geräten teilen](0004-profilumfang.md) | accepted | [`3f3acf1`](https://github.com/sebastian-software/schachburg/commit/3f3acf1a3f9e8cb4fdabf290922a36d40dc17e3a) · [`a5cf544`](https://github.com/sebastian-software/schachburg/commit/a5cf5442d5d8ee7df1b8908205f5a47b40fe43b9) · [`3afed6a`](https://github.com/sebastian-software/schachburg/commit/3afed6a82ae3f88941ef830b0ec5d57614c69796) |
| [0005 · Änderungen über eine optionale Familien-API abgleichen](0005-abgleich.md) | accepted | [`3f3acf1`](https://github.com/sebastian-software/schachburg/commit/3f3acf1a3f9e8cb4fdabf290922a36d40dc17e3a) · [`8fc18b4`](https://github.com/sebastian-software/schachburg/commit/8fc18b422440fb1611d8b97ca1c863ed0cf69892) |
| [0006 · Hugo kommentiert aus Sicht des spielenden Kindes](0006-hugo.md) | accepted | [`b27d413`](https://github.com/sebastian-software/schachburg/commit/b27d4131293c39b79814aaae061ef3ea44541792) · [`d42a7f1`](https://github.com/sebastian-software/schachburg/commit/d42a7f1d8ca6bdfff05c0f01d84f5d5db93d41f1) |
| [0007 · Hugos Stimme vorab aufnehmen und offline ausliefern](0007-sprache.md) | accepted | [`4101f71`](https://github.com/sebastian-software/schachburg/commit/4101f7130616722b2c755b723aa6063a39c9b2b8) · [`3416ed0`](https://github.com/sebastian-software/schachburg/commit/3416ed0c70ac134c35e17b3d5a7b13fda7f02f50) |
| [0008 · Trainingsstärke und persönliche Wertung unterscheiden](0008-spielstaerke.md) | accepted | [`33ab2ae`](https://github.com/sebastian-software/schachburg/commit/33ab2aec447ed5ebb28eee42dcf37dadd7facb22) · [`a5cf544`](https://github.com/sebastian-software/schachburg/commit/a5cf5442d5d8ee7df1b8908205f5a47b40fe43b9) |
| [0009 · Vorbereitete Übungen und freie Partieanalyse kombinieren](0009-lernwege.md) | accepted | [`08d6c7b`](https://github.com/sebastian-software/schachburg/commit/08d6c7b5d700ec97088f94bc94653789b025d947) · [`c1178d1`](https://github.com/sebastian-software/schachburg/commit/c1178d10615702b5bb6f0d1ca55566da91b08621) |
| [0010 · Das Brett bedienbar halten und Effekte getrennt zeichnen](0010-brett.md) | accepted | [`34292c6`](https://github.com/sebastian-software/schachburg/commit/34292c60373576a8f4fcfb09cfd630a5744f97d7) · [`96bb9ab`](https://github.com/sebastian-software/schachburg/commit/96bb9abe70986d829295a4cbf76b841be017a76f) · [`4101f71`](https://github.com/sebastian-software/schachburg/commit/4101f7130616722b2c755b723aa6063a39c9b2b8) |

## Eine Entscheidung ändern

Für eine neue Grundsatzfrage die nächste freie vierstellige Nummer mit einem kurzen Dateinamen wählen und den Eintrag oben verlinken. Beschreibe das konkrete Problem, die Wahl, ihre Folgen und einen Anlass, sie erneut zu prüfen. Ein Beispiel aus dem Spiel und ein passender Test machen die Entscheidung überprüfbar.

- **proposed** bezeichnet einen offenen Vorschlag.
- **accepted** beschreibt die geltende Entscheidung. Tippfehler und defekte Links lassen sich direkt korrigieren.
- **superseded** kennzeichnet eine abgelöste Entscheidung. Die neue Begründung erhält eine eigene Nummer. Beide Dateien verweisen aufeinander.
- **deprecated** bedeutet, dass die Entscheidung ohne Nachfolger entfallen ist.

Veränderliche Details wie Suchzeiten, Profilgrenzen oder Sprachpaketgrößen gehören in die zuständige Implementierung oder Anleitung. Ein neuer ADR lohnt sich, wenn sich der Grund für eine Lösung oder die Richtung des Projekts ändert.
