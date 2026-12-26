# Daten und Familienabgleich

**Ein Beispiel.** Am Laptop wählt ein Kind für sein verbundenes Profil die Affenbande, gewinnt eine gewertete Partie und löst ein Kapitel im Guide. Nach erfolgreichem Abgleich beider Geräte sieht es auf dem iPhone die Affenbande und die neue Wertung. Das Häkchen im Guide und die Zugliste bleiben am Laptop. Voraussetzung ist, dass beide Geräte dasselbe Familienprofil ausgewählt haben. Gleiche Spitznamen in zwei lokalen Profilen reichen dafür nicht.

## Wo welcher Stand liegt

| Daten | Speicher im Browser | Was die API übernimmt |
| --- | --- | --- |
| Gast und lokale Profile | `localStorage` unter `schachburg.family.v1`, Gastwertung beim lokalen Spiel | Keine automatische Übertragung. Die Kopierfunktion erzeugt aus einem lokalen Profil ein neues Familienprofil mit eigener ID. |
| Verbundenes Profil | Lokale Kopie im Familienzustand | ID, Spitzname, Avatar, Brett, Figuren, Effekte, Ton an/aus, Hugo-Modus und Zuglupe |
| Spielergebnisse | Profil bzw. separater Gaststand | Für verbundene Profile die Schachburg-Elo, Siege, Niederlagen, Remis und die letzten 50 Wertungen mit Zeitpunkt, vorherigem und neuem Wert, Gegnerstärke und Ergebnis |
| Lernfortschritt | Einstiegssterne im Profil. Lernreise, Wiederholungen, Themen der letzten fünf Computerpartien, gelöste Guide-Kapitel und Häkchen der drei Einsteigerkurse (`solvedPlans`) im lokalen Spiel | Nur die Sterne der fünf Einstiegsübungen |
| Aktuelles Spiel | `schachburg.game.<Profil-ID>` oder `schachburg.game.guest` enthält unter anderem Partiekennung, Züge, Uhr, Ergebnis und Trainingskennzeichen. `schachburg.recorded` merkt sich die Kennungen der letzten 20 gewerteten Partien, damit zwei Fenster dieselbe Partie nicht doppelt werten. | Nur das Ergebnisereignis einer gewerteten Partie im verbundenen Profil. Die API erhält keine Zugfolge. |
| Bedienung und Ton | Unter anderem Brettdrehung, Spielplan-Hilfe (`prefs.guidance`), Zurufe mit oder ohne Stopp (`prefs.callouts`), zuletzt gewählter Gegner, Kommentar- und Musikeinstellungen im lokalen Spiel | Nur die oben genannten Profilfelder |
| Verbindung | Serveradresse, Familientoken, Gerätekennung, Zähler und ausstehende Änderungen im Browser | Server ordnet den Zugang einer Familie zu und merkt sich den bestätigten Zähler je Gerätekennung. |
| Programm und Medien | Cache Storage des Service Workers | Die Dateien kommen vom statischen Host. |

[main.js](../main.js) speichert mit `save` und baut die Stellung aus den Zügen wieder auf. [profiles.js](../profiles.js) trennt Gast, lokale Familie und verbundene Familie. [backend/model.js](../backend/model.js) definiert die zulässigen Profildaten und Änderungen für beide Seiten. Welches Profil gerade aktiv ist, merkt sich der jeweilige Browser. Wer den Browser oder das Gerät wechselt, muss dort das passende Profil auswählen.

## Abgleich in fünf Schritten

1. **Verbinden.** Der Browser sendet den Familiencode an `POST /v1/connect`. Eine erfolgreiche Antwort enthält den Familienstand und ein Token für weitere Anfragen. Die App hat keine fest vorgegebene API-Adresse.
2. **Lokal ändern.** `record` wendet `add`, `edit`, `star`, `result` oder `remove` sofort an. Bei einer verbundenen Familie kommt das Ereignis mit aufsteigender Nummer `seq` in die lokale Warteschlange.
3. **Senden.** `POST /v1/sync` übermittelt Gerätekennung und Ereignisse in begrenzten Paketen. Ein leeres Paket fragt den Stand ab. Ein Verbindungsfehler lässt ausstehende Änderungen in der Warteschlange.
4. **Bestätigen.** [handler.ts](../backend/handler.ts) ignoriert bereits bestätigte Ereignisse. Neue Nummern müssen nur größer sein. Eine Lücke, etwa nach einer Wiederherstellung aus einem Backup, hält die Warteschlange nicht auf. Lässt sich ein Ereignis nicht anwenden, weil die Familie voll ist, das Profil inzwischen gelöscht wurde oder die Änderung ungültig ist, überspringt der Server nur dieses Ereignis. Er bestätigt es trotzdem und meldet Nummer und Grund unter `rejected`. Ältere App-Versionen senden dafür nicht `partial: true` und erhalten weiterhin einen Fehler für das ganze Paket. Ausgenommen sind Änderungen an einem inzwischen gelöschten Profil: Sie überspringt der Server auch für ältere Versionen, sonst bliebe deren Warteschlange für immer stehen. Beim Schreiben prüft er die Revision der Familienzeile. War ein anderes Gerät schneller, liest er den Stand erneut und versucht das Schreiben begrenzt oft.
5. **Zusammenführen.** Der Browser übernimmt die zurückgegebenen Profile, entfernt bis `ack` bestätigte Ereignisse und wendet noch ausstehende Änderungen erneut auf diesen Stand an. Übersprungene Änderungen nennt das Profilmenü bis zum nächsten **Jetzt abgleichen**. Ein offline angelegtes Profil, das nicht mehr in die volle Familie passt, wird mit seinen Partien zum lokalen Profil auf diesem Gerät.

### Neuere App-Versionen

Die App aktualisiert sich verzögert. Deshalb können Geräte mit verschiedenen Versionen in einer Familie abgleichen. [model.js](../backend/model.js) prüft Spitzname, Zahlenbereiche und Elo-Verlauf streng. Unbekannte Bretter, Figuren und Avatare einer neueren Version zeigt eine ältere als Standard an. Unbekannte Felder ignoriert sie. Der Server übernimmt nur Felder und Werte, die er selbst kennt.

### Profil löschen

Unter **Profil bearbeiten → Profil löschen** fragt die App mit dem Spitznamen nach. Danach verschwinden Elo, Statistik, Sterne und Einstellungen. Die gespeicherte Partie unter `schachburg.game.<Profil-ID>` löscht die App auf diesem Gerät sofort. In einer verbundenen Familie sendet sie das Ereignis `remove`. Andere Geräte entfernen Profil und Partie beim nächsten Abgleich. Änderungen, die ein anderes Gerät noch für dieses Profil sammelt, verwirft der Server. Datenbank-Backups enthalten das Profil, bis sie auslaufen.

### Was passiert, wenn die Antwort verloren geht?

Der Laptop sendet Ergebnis 17. Der Server übernimmt es, doch der Laptop empfängt die Bestätigung nicht. Beim nächsten Abgleich sendet er es erneut. Der Server kennt für diese Gerätekennung schon Nummer 17 und zählt die Partie kein zweites Mal. Zwei verschiedene Geräte können dagegen beide ein gültiges Ergebnis 17 haben.

Bei Änderungen derselben Einstellung gewinnt der zuletzt vom Server übernommene Wert. Ergebnisse werden in der Reihenfolge der Verarbeitung gewertet. Eine verspätet übertragene Offline-Partie kann daher am Ende der Kurve stehen, obwohl ihr Zeitstempel älter ist. Sterne derselben Übung zählen nur einmal.

## Grenzen und Wiederherstellung

- Bei fehlenden Änderungen zuerst auf dem ursprünglichen Gerät **Jetzt abgleichen** wählen und die ausstehenden Änderungen prüfen. Danach auf dem Zielgerät abgleichen und die Profilauswahl kontrollieren.
- Beim Trennen verschwindet die lokale Verbindung samt Profilkopie. Ausstehende Ereignisse können dabei verloren gehen. Die Familie auf dem Server bleibt bestehen. Das Löschen von Website-Daten kann zusätzlich lokale Partien und Lernfortschritte entfernen.
- Ein Familienzugang erlaubt das Lesen und Ändern aller Profile dieser Familie. Ein Avatar ist keine Zugangssperre. Nur Spitznamen verwenden und weder Familiencode noch Token in Fehlerberichten veröffentlichen.
- Der Browser trennt `localStorage` nach Origin. Ein anderer Pfad auf demselben Host schafft keine eigene Vertrauensgrenze. Hinweise zu eigener Domain, Codewechsel, Datenbankrechten und Lastgrenzen stehen in der [Betriebsanleitung](../backend/README.md).

Die Gründe für diese Aufteilung stehen in [ADR-0004](adr/0004-profilumfang.md) und [ADR-0005](adr/0005-abgleich.md).
