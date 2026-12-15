# ADR-0007 · Hugos Stimme vorab aufnehmen und offline ausliefern

**Status** accepted · **Rückblickend dokumentiert am** 16. Dezember 2026

## Kontext

Auch Kinder, die noch wenig lesen, sollen Aufträge und Erklärungen unabhängig vom Gerät wiedererkennen. Die Systemstimme klang im bisherigen Einsatz unbefriedigend. Feldnamen und Figuren ändern sich jedoch bei jedem Zug.

## Entscheidung

Wir erzeugen die deutsche Stimme vor der Veröffentlichung mit ElevenLabs. Lernreise, Partie und Schule verwenden Ogg Opus. Für feste Aussagen bevorzugen wir ganze Sätze. Für variable Ansagen plant die App vor dem Abspielen eine vollständige Folge aus Bausteinen. Der Browser schickt beim Spielen keine Texte an den Sprachdienst.

## Alternativen und Folgen

Eine Online-Synthese könnte beliebige Sätze sprechen, würde während des Spiels aber Netz und einen geschützten Zugang brauchen. Systemstimmen sparen Downloadvolumen, klingen je nach Gerät unterschiedlich. Vorproduzierte Aufnahmen kosten Speicherplatz und bei Textänderungen Produktionsaufwand. Ältere Browser können das Format unter Umständen nicht abspielen. Fehlt ein Baustein, lässt die App die unvollständige Ansage aus.

## Prüfung und Anlass zur Neubewertung

Nach einer Textänderung die Abdeckung der Sprachpläne und die Indizes prüfen. Einzelfelder, mehrteilige Sätze und das Ende einer langen Erklärung auch offline anhören. Bei neuen Sprachen, häufig fehlenden Sätzen oder steigenden Installationsabbrüchen Format und Aufteilung neu bewerten.

[Sprachproduktion](../../render-voice.mjs) · [Planung](../../speech-plan.js) · [Wiedergabe](../../narrator.js) · [Prüfung](../../speech-plan.test.js)
