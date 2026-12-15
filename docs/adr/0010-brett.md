# ADR-0010 · Das Brett bedienbar halten und Effekte getrennt zeichnen

**Status** accepted · **Rückblickend dokumentiert am** 16. Dezember 2026

## Kontext

Auf kleinen Displays müssen Kinder eine Bedrohung auch bei verspielten Figuren sofort erkennen. Auf flachen Laptopfenstern konkurrieren das Brett, der Zugverlauf und „Neue Partie“ um dieselbe Höhe. Langes Drücken soll eine Figur bewegen können, ohne die Textauswahl des Browsers zu öffnen.

## Entscheidung

Die Felder bleiben direkt bedienbare Elemente im DOM. Unterschiedliche Silhouetten und gemeinsame Seitenmerkmale tragen die Erkennung. Koordinaten stehen am Brettrand. Pfeile, Leuchten und Partikel ergänzen das Brett. Die Darstellung passt sich dem verfügbaren Platz an. Auf breiten Bildschirmen wandern Bedienelemente neben das Brett, auf dem Telefon öffnen längere Inhalte in Dialogen.

## Alternativen und Folgen

Ein vollständig in WebGL gezeichnetes Brett würde die Inszenierung vereinheitlichen. Dafür müssten wir Trefferflächen und zugängliche Bedienelemente gesondert pflegen. Die Trennung hält das Spiel auch bei fehlendem WebGL benutzbar. Sie verlangt, dass Feldraster, Koordinaten, Pfeile und Effekte bei Größenwechsel und Drehung zusammenpassen.

## Prüfung und Anlass zur Neubewertung

Bei jedem Figurenset beide Seiten auf hellen und dunklen Feldern vergleichen. Mit deaktivierten Effekten, gedrehtem Brett, langem Zugverlauf und kleinen Ansichten testen. Falls Kinder Figuren häufig verwechseln, zuerst die Form und die Seitenkennzeichnung überprüfen.

[Brett und Bedienung](../../main.js) · [Figuren](../../art.js) · [Effekte](../../effects.js) · [Mobile Darstellung](../../mobile.css) · [Darstellungstests](../../looks.test.mjs)
