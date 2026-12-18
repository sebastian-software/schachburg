# Familienserver für Schachburg

Dieser optionale Node-24-Dienst verbindet die statische Schachburg mit PlanetScale **Postgres**. GitHub Pages hostet nur das Spiel. Es gibt keinen voreingestellten Server und keine öffentliche Registrierung. Ohne Verbindung werden keine Anfragen an diese API geschickt.

## Inbetriebnahme

1. Auf dem gewünschten Postgres-Branch [schema.sql](schema.sql) einmal mit einer Rolle für Schemaänderungen ausführen. Für die Anwendung genügt eine separate Rolle mit CONNECT, Schema-USAGE und SELECT, INSERT und UPDATE auf `schachburg_families`. Keine Admin-Zugangsdaten verwenden. Die Tabelle muss im Standard-Suchpfad der Rolle liegen.
2. Im PlanetScale-Dashboard die Postgres-Verbindungs-URL für diese Rolle holen. Der [PgBouncer-Port 6432](https://planetscale.com/blog/scaling-postgres-connections-with-pgbouncer) eignet sich für den Pool. Die API verifiziert TLS immer, URL-Abfrageparameter werden ignoriert. Der Pool erlaubt bis zu drei Verbindungen pro Prozess.
3. Pro Familie einen eigenen zufälligen Code erzeugen. Den Code nur innerhalb der Familie teilen. Das folgende Kommando erzeugt die komplette Variable für eine Familie mit der internen ID `familie1`.

```sh
node -e "console.log(JSON.stringify({familie1:require('node:crypto').randomBytes(24).toString('base64url')}))"
```

4. Die folgenden Werte als Laufzeitvariablen im Secret-Manager des Servers hinterlegen. Niemals ins Frontend, in Vite-Variablen oder in Git eintragen.

| Variable | Wert |
| --- | --- |
| DATABASE_URL | Postgres-Verbindungs-URL mit Passwort |
| DATABASE_SCHEMA | Für ein eigenes Schema auf einem geteilten Cluster in Einrichtung und API auf `schachburg` setzen. Ohne Angabe bleibt der bisherige Standard-Suchpfad aktiv. |
| FAMILY_CODES | Ausgabe aus Schritt 3, ein JSON-Objekt mit stabilen Familien-IDs als Schlüsseln und geheimen Codes als Werten |
| ALLOWED_ORIGINS | Für die öffentliche Seite `https://sebastian-software.github.io`, ohne Pfad oder abschließenden Schrägstrich. Mehrere Origins mit Komma trennen. |
| HOST, PORT | Standard für Node ist 127.0.0.1 und 8080. Im Container wird auf 0.0.0.0 gebunden. |

5. Im Ordner backend mit Node 24 `npm ci --omit=dev --ignore-scripts` und `npm start` ausführen. Alternativ aus dem Repository-Stamm ein Container-Image bauen und mit den gesetzten Variablen starten.

```sh
docker build -t schachburg-api backend
docker run --rm -p 127.0.0.1:8080:8080 -e DATABASE_URL -e FAMILY_CODES -e ALLOWED_ORIGINS schachburg-api
```

6. Einen HTTPS-Reverse-Proxy auf diesen lokalen Port richten. POST und OPTIONS für /v1/connect und /v1/sync ohne Weiterleitung erlauben. Authorization weitergeben, aber weder Header noch Body protokollieren. Am Proxy zusätzlich Anfragen pro IP begrenzen. Im Spiel unter **Profile → Familie verbinden** die öffentliche HTTPS-Basisadresse ohne /v1 und den Familiencode eingeben. Nur für Tests auf demselben Rechner ist auch HTTP auf localhost oder 127.0.0.1 erlaubt.

## Lokale Einrichtung für Postgres

Eine private Datei außerhalb des Repositorys mit Dateirechten 0600 anlegen. Darin stehen `DATABASE_URL` für die API und bei Bedarf `SCHEMA_DATABASE_URL` für die einmalige Einrichtung auf demselben Host und in derselben Datenbank. Die Ports dürfen abweichen. Aus dem Projektstamm ausführen.

```sh
node backend/setup.mjs ~/.config/schachburg/server.env --init
```

Der Befehl legt die Tabelle an, falls sie fehlt, und prüft dann die Rechte der API-Rolle. Ohne `--init` prüft er nur. Bei getrennten Rollen die Rechte wie oben beschrieben vergeben. Die Schema-Zugangsdaten bleiben lokal. Nur die in Schritt 4 aufgeführten Variablen an den Server übergeben.

## Betrieb und Datenschutz

- Die Familien-ID bleibt auch bei Codewechsel gleich. Ein neuer Code für dieselbe ID und ein Neustart aller Instanzen widerrufen alle bisherigen Zugänge dieser Familie. Vorher ausstehende Änderungen übertragen. Ein falsch eingegebener Code wird vor der ersten SQL-Anfrage abgewiesen.
- Beim Verbinden tauscht der Browser den Code gegen ein dauerhaftes Bearer-Token. Das Token ist so vertraulich wie der Code. Jeder mit dem Token kann alle Profile der Familie lesen und ändern. Trennen löscht die Verbindung und den Profilcache in diesem Browser, nicht die Daten auf dem Server. Lokale Partien bleiben auf dem Gerät. Auf geteilten Rechnern die Browserdaten bei Bedarf löschen.
- Serveradresse, Token und lokaler Profilcache liegen im localStorage des Spielursprungs. Alle unter demselben Origin veröffentlichten Anwendungen können auf diesen Speicher zugreifen. Für getrennte Vertrauensbereiche das Spiel auf einer eigenen Domain hosten und ALLOWED_ORIGINS anpassen. CORS ersetzt keine Authentifizierung.
- Nur Spitznamen verwenden. Eine Tabellenzeile enthält maximal zwölf Profile und Bestätigungszähler für bis zu 128 schreibende Geräteverbindungen. Kommt eine weitere hinzu, vergisst der Server den Zähler einer Verbindung, die seit mindestens 30 Tagen nichts geschrieben hat. Der Elo-Verlauf enthält pro Profil bis zu 50 Ergebnisse mit Zeitstempel, Wert vor und nach der Partie, Gegnerstärke und Ergebnis. Die Kurve folgt der Reihenfolge der Wertung, auch bei später eingereichten Offline-Partien. Bestehende Profile erhalten den Verlauf mit der nächsten Wertung. Das JSONB-Schema bleibt unverändert. Kein Zugverlauf, keine FEN, keine Engine-Analyse. Bei Neuverbindung entsteht eine neue Geräte-ID. Ein im Spiel gelöschtes Profil verschwindet aus der Tabellenzeile, nicht aber aus Backups. Zum endgültigen Löschen einer Familie den Zugang entfernen und die Zeile für ihre family_id administrativ löschen. Datenbank-Backups und lokale Kopien separat beachten.
- Änderungen werden gebündelt. Die API bestätigt Sequenznummern und verwendet eine Revisionsprüfung bei gleichzeitigen Schreibzugriffen. Ergebnisse werden in Eingangsreihenfolge gewertet, Sterne vereinigt. Bei derselben Einstellung gewinnt der zuletzt verarbeitete Wert. Ein Ereignis, das sich nicht anwenden lässt, etwa ein neues Profil in einer vollen Familie, wird übersprungen, bestätigt und mit Grund unter `rejected` gemeldet. Es blockiert keine späteren Änderungen. Das gilt für Clients, die `partial: true` senden. Ältere Clients erhalten weiterhin 422 für das ganze Paket, außer bei Änderungen an einem inzwischen gelöschten Profil. Diese überspringt der Server für alle Clients. Der Server vertraut den gemeldeten Spielergebnissen. Die Elo ist für privates Training gedacht.
- Höchstens 8 KiB pro Anfrage, zehn Änderungen pro Paket, 30 authentifizierte Anfragen pro Familie und 300 authentifizierte Anfragen insgesamt pro Minute und Prozess. Fehlgeschlagene Anmeldungen zählen getrennt: zehn pro Minute und Client-IP und 300 insgesamt. Sie können Familien mit gültigem Token nicht aussperren. Die IP stammt aus `X-Real-IP`, sonst aus dem letzten Eintrag von `X-Forwarded-For`, sonst aus der Socket-Adresse. Der Node-Dienst beachtet diese Header nur von einem Reverse-Proxy auf demselben Rechner. Der Proxy sollte `X-Real-IP` selbst setzen. Ein gültiger Abgleich liest die Familienzeile, Änderungen schreiben sie zusätzlich. Kein Polling. Diese Limits begrenzen Last und garantieren keine feste Rechnung. Datenbank- und Hosting-Kosten separat überwachen.

Beim Update auch den Familienserver aus diesem Stand bereitstellen. Alte Server speichern den Verlauf nicht. Clients ab diesem Stand lesen unbekannte Bretter, Figuren, Avatare und Felder späterer Versionen mit Standardwerten. Ältere Clients lehnen solche Werte noch ab, bis sie aktualisiert sind.

## Tests ohne Cloud-Zugang

Im Stammverzeichnis mit Node 24 ausführen. PGlite führt das SQL in einer temporären PostgreSQL-Umgebung aus. `npm run check` prüft auch die Edge-Dateien `bunny.ts` und `planetscale.ts`.

```sh
npm ci
npm ci --prefix backend
npm run check --prefix backend
npm test --prefix backend
npm run build:edge && node --test backend/edge.test.mjs
npm run build
npx playwright install chromium webkit
npm run test:e2e -- backend/family.test.mjs
```

Der letzte Befehl stellt `dist` bereit, startet eine kurzlebige API mit zufälligem Code auf der Loopback-Adresse und prüft zwei getrennte Browser.

## Bunny Edge Scripting

Alternativ zum Node-Dienst kann ein Standalone-Skript die beiden Routen bedienen. Es verwendet denselben Code für die Zugriffskontrolle, die Wertung und den Abgleich. Der Datenbankadapter verwendet [PlanetScale Postgres über HTTP](https://planetscale.com/changelog/neon-serverless-driver-http-mode). Das Skript benötigt weder einen eigenen Datenbankpool noch Bunny Storage.

1. Das dedizierte Schema `schachburg` wie oben einrichten. Eine eigene Rolle ohne globale Rechte erhält USAGE im Schema und SELECT, INSERT und UPDATE auf `schachburg.schachburg_families`.
2. Im Projektstamm `npm ci` und `npm run build:edge` ausführen. Die Datei `backend/dist/schachburg.js` enthält keine Zugangsdaten.
3. Im Standalone-Skript die beiden [Secrets](https://bunny.net/docs/scripting/secrets) `DATABASE_URL` (direkte PlanetScale-Postgres-URI der eingeschränkten Rolle) und `FAMILY_CODES` (JSON ohne äußere Shell-Anführungszeichen) setzen. Den erzeugten Code im Editor bereitstellen. Die für diese Installation erlaubte Origin steht in `bunny.ts`.
4. Die HTTPS-Basisadresse ohne Pfad im Familienmenü verwenden. Zugriffe auf die Datenbank entstehen erst nach erfolgreicher Authentifizierung. Die Anfragegrenzen gelten pro laufender Edge-Instanz, kein kontoweites Kostenlimit. Auch abgelehnte Anfragen können Bunny-Nutzung verursachen.

### Veröffentlichung über GitHub Actions

Der Workflow „Schachburg API on Bunny“ veröffentlicht Änderungen an Backend, Paketdateien oder Workflow auf `main`. Er lässt sich dort auch manuell starten. Der Build prüft die API und das fertige Skript. Ein separater Job lädt das geprüfte Bundle mit dem Organisationssecret `BUNNY_API_KEY` hoch und vermerkt den Commit bei der Veröffentlichung. Die beiden Laufzeit-Secrets bleiben bei Bunny. Schemaänderungen vor dem Deployment separat einspielen.
