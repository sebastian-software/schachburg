# Schachburg entwickeln und verstehen

Schachburg verbindet eine spielbare Schachpartie mit Übungen und einer Besprechung am Brett. Wer die App ausprobieren oder auf dem iPhone installieren möchte, findet die [Spielanleitung im Hauptverzeichnis](../README.md).

| Frage | Einstieg |
| --- | --- |
| Für wen bauen wir das Spiel? Woran erkennen wir, ob es hilft? | [Ziele und Grenzen](ziele.md) |
| Was passiert zwischen dem Antippen einer Figur und Hugos Antwort? | [Architektur und Abläufe](architektur.md) |
| Was sieht ein Kind auf einem zweiten Gerät? Was passiert bei einem Verbindungsabbruch? | [Daten und Familienabgleich](daten.md) |
| Wo ergänze ich eine Übung, einen Kommentar oder ein Figurenset? | [Änderungen entwickeln und prüfen](entwicklung.md) |
| Warum haben wir diese Lösung gewählt? Was würde die Wahl ändern? | [Architekturentscheidungen](adr/README.md) |
| Wie betreibe ich eine eigene API? | [Betriebsanleitung für den Familienserver](../backend/README.md) |

## Was bei einer Änderung mitziehen sollte

Die Übersichtstexte beschreiben das aktuelle Verhalten. Ändert sich etwa der Umfang eines Familienprofils, gehören die Feldübersicht in [Daten und Familienabgleich](daten.md) und die Tests zum selben Änderungsschritt wie der Code. Bei einer grundsätzlichen Richtungsänderung hält ein neuer [ADR](adr/README.md) fest, warum die bisherige Entscheidung nicht mehr passt.
