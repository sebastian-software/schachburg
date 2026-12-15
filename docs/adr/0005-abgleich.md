# ADR-0005 · Änderungen über eine optionale Familien-API abgleichen

**Status** accepted · **Rückblickend dokumentiert am** 16. Dezember 2026

## Kontext

Zwei Geräte können offline gleichzeitig Ergebnisse sammeln. Geht die Antwort des Servers verloren, darf ein erneuter Versuch die Partie kein zweites Mal werten. Die öffentliche App soll ohne gemeinsamen Datenbankzugang funktionieren.

## Entscheidung

Eine Familie verbindet ihre eigene Serveradresse und einen Code. Die API tauscht den Code gegen ein Familientoken. Browser senden gebündelte, je Gerätekennung nummerierte Ereignisse. Der Server bestätigt eine fortlaufende Nummer und schützt konkurrierende Schreibvorgänge über die Revision der Familienzeile. Node mit PostgreSQL und Bunny mit dem PlanetScale-HTTP-Adapter verwenden denselben Handler.

## Alternativen und Folgen

Ein kompletter Profilersatz beim Speichern könnte jüngere Ergebnisse des anderen Geräts überschreiben. Ein direkter Datenbankzugriff aus dem Browser würde die Trennung von Familienzugang und Datenbankrolle aufheben. Das Ereignisverfahren verlangt lokale Warteschlangen, Wiederholungen und eine Konfliktregel. Für einzelne Einstellungen zählt die Reihenfolge der Verarbeitung. Alle Personen mit demselben Familienzugang können alle Familienprofile ändern.

## Prüfung und Anlass zur Neubewertung

Der [API-Test](../../backend/api.test.ts) prüft unter anderem Isolation, Wiederholungen und gleichzeitige Änderungen. Die Gerätekennung ist Teil der Zusage gegen Doppelwertung. Bei individuellen Zugriffsrechten, häufigen Schreibkonflikten oder konkurrierenden Instanzen mit gemeinsamem Lastlimit das Modell neu bewerten. Prozesslokale Limits geben keine Kostengarantie.

[Protokoll im Browser](../../profiles.js) · [Handler](../../backend/handler.ts) · [Bunny](../../backend/bunny.ts) · [Node](../../backend/server.ts) · [Betrieb](../../backend/README.md)
