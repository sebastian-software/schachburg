# ADR-0004 · Nur ausgewählte Profildaten zwischen Geräten teilen

**Status** accepted · **Rückblickend dokumentiert am** 16. Dezember 2026

## Kontext

Ein Kind soll auf einem zweiten Gerät seine Figuren und seine Spielstärke wiederfinden. Dafür braucht die Familie weder ein Archiv aller Züge noch ein eigenes Konto pro Kind. Eine Lernempfehlung lässt sich bereits aus wenigen Themen ableiten.

## Entscheidung

Gastspiel, laufende Partie und detaillierter Lernstand bleiben im Browser. Der freiwillige Abgleich überträgt die im gemeinsamen Profilmodell vorgesehenen Einstellungen, die Sterne der Einstiegsübungen, die Statistik und einen begrenzten Wertungsverlauf. Für Empfehlungen speichern wir lokal Themenkürzel. Die Zugfolge der aktuellen Partie bleibt für Fortsetzung und Besprechung lokal verfügbar.

## Alternativen und Folgen

Rein lokale Profile wären einfacher, müssten aber auf jedem Gerät neu gepflegt werden. Eine vollständige Spielhistorie würde nachträgliche Analysen ermöglichen und zugleich dauerhaft mehr Daten sammeln. Mit dem gewählten Umfang kann ein Kind sein Brett auf dem Telefon wiedererkennen, muss dort aber eine neue Partie anfangen. Das Löschen lokaler Daten kann Lernfortschritt kosten.

## Prüfung und Anlass zur Neubewertung

Bei jedem neuen Profilfeld prüfen, ob es wirklich auf anderen Geräten gebraucht wird. Die Übertragung in zwei Browsern testen und den Inhalt des Modellvertrags prüfen. Ein geräteübergreifender Lernpfad oder eine spätere Partiensammlung würde eine neue Entscheidung über Zweck, Aufbewahrung und Löschung verlangen.

[Datenübersicht](../daten.md) · [Profilmodell](../../backend/model.js) · [Browserzustand](../../profiles.js) · [Gerätetest](../../backend/family.test.mjs)
