# ADR-0002 · Die vollständige Spielversion offline bereitstellen

**Status** accepted · **Rückblickend dokumentiert am** 16. Dezember 2026

## Kontext

Eine installierte App soll auch ohne Netz eine Partie besprechen und ein bisher unbesuchtes Kapitel vorlesen können. Ein neuer Sprachindex kann auf andere Bytebereiche verweisen als die Audiodatei einer älteren Version.

## Entscheidung

Jeder Produktionsbuild erhält ein Manifest mit Dateiprüfsummen. Der Service Worker bereitet einen eigenen Cache je Geltungsbereich und Version vor. Die Installation wartet auf das Paket. Beim Update kann der Worker Dateien der Vorgängerversion nach Hashvergleich übernehmen. Ein wartendes Update kann der Nutzer ausdrücklich aktivieren. Den sichtbaren Versionsstand liefert die geladene HTML-Seite.

## Alternativen und Folgen

Beim Nachladen auf Abruf wäre der erste Download kleiner. Dann fehlten unterwegs womöglich gerade die benötigten Übungen. Das vollständige Paket braucht beim Installieren Bandbreite und während des Wechsels zeitweise Platz für zwei Versionen. Browser können gespeicherte Dateien entfernen. Deshalb prüft die App vorhandene Einträge und kann Lücken online nachladen.

## Prüfung und Anlass zur Neubewertung

Nach „Offline bereit“ das Netz trennen, die App neu öffnen, einen Computerzug abwarten, eine Erklärung anhören und ein Musikstück wechseln. Auch das Update mit gespeicherter Partie und die Reparatur eines fehlenden Titels prüfen. Bei häufig scheiternden Erstinstallationen oder stark wachsenden Sprachpaketen die Paketaufteilung neu bewerten.

[Build](../../build-offline.mjs) · [Service Worker](../../offline-worker.js) · [Updateanzeige](../../offline.js) · [Offline-Test](../../offline.test.mjs)
