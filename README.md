# TheTwoKings – Projekte und Forum

Aktuelle Website: https://thetwokings.de

Statische Website direkt aus dem Repository-Root. Kein Build-Schritt erforderlich. Die Veröffentlichung erfolgt über die bestehende Cloudflare-Pages-Anbindung des Branches main.

- [Startseite mit den beiden Kronen](https://thetwokings.de/) und [Restlicht](https://thetwokings.de/music/)
- [Forum](https://thetwokings.de/forum/) und [Moderation in Cloudflare D1](docs/forum-moderation.md)
- Forum prüfen mit `node scripts/test-forum-api.mjs` und `node scripts/test-forum-browser.cjs` (Node 22.13+, playwright-core, CHROME). Beide verwenden eine isolierte Testdatenbank.
- Logo in `two-kings.svg`, quadratisches Symbol in `crown.svg`. DM Sans und Fraunces werden lokal ausgeliefert. Die Lizenztexte liegen unter `assets/kings/`.
- [Wilsons 3D-Lernlabor](https://thetwokings.de/wilson-lernlabor/) und [Lernecke mit Bildtrainer](https://thetwokings.de/wilson)
- [Das Wehr und Samis Dino-Insel](https://thetwokings.de/das-wehr/) mit Browserfassung, Trailer und Windows-Download
- Comic-Leser: comic.html
- Hardware-Garage: werkstatt.html und preisradar.html
- Neues Spiellabor: piratenjagd.html
- Klassischer Game Hub: klassischer-game-hub.html

Prüfungen: node scripts/check-site.mjs und node scripts/test-capture.cjs.
Details: RELEASE-2026-10-27.md. Datenstand der Preisreihen: 19.10.2026.

## Gestaltung und Fachredaktion

Jeder Bereich beginnt mit der Handlung, für die Menschen ihn besuchen. Wilson zeigt die Maschine und öffnet die Mission. Die Dino-Insel zeigt die eigene Spielwelt und führt zum Spielstart. Für spätere Einstiege eignen sich dieselben Mittel: ein erkennbares Motiv aus dem Projekt, eine klare erste Aktion und weitere Angebote in Leserichtung darunter. Auf kleinen Displays zählen eine lesbare Überschrift und ein erreichbares Startziel. Am Desktop geben unterschiedlich breite Text- und Bildflächen dem Hauptmotiv Platz. Licht und dezente Übergänge modellieren das Motiv. Beschriftungen, Fokusmarkierung und Bedienelemente behalten klare Konturen.

Für technische Aussagen verweisen die Bauteilkarten möglichst auf die konkrete Produktseite oder Datenblattseite. Zu Zahlen gehören Typ, Messort und Betriebsbedingung. Bei einer Diagnose unterscheiden wir Beobachtung, mögliche Ursachen und die Messung, mit der sie sich auseinanderhalten lassen. Abbildungen im Labor stammen aus dem Projekt. Lieferantenfotos lassen sich über die beschrifteten Links beim Hersteller ansehen. Eigene Lehrbeispiele verwenden frei beschriebene Verfahren und synthetische Messwerte.

## Bisheriger Game Hub – technische Dokumentation

# The Two Kings – Multi-Page Game Hub v1.3.3

## Seiten
- `/` Game Hub
- `/bogen.html` Wüsten-Bogen
- `/trex.html` T. rex Piratenjagd
- `/impressum.html` Impressum
- `/datenschutz.html` Datenschutzerklärung
- `/nutzungsregeln.html` Regeln für öffentliche Einträge

## Datenschutzarchitektur
- kein Werbe- oder Marketing-Tracking im Anwendungscode
- kein allgemeiner Cookie-Banner
- Sessionfortschritt nur im `sessionStorage`
- öffentliche Bestenliste nur nach aktiver Bestätigung
- Nutzung beider Spiele ohne Score-Upload möglich
- lokaler, minimaler Supabase-HTTP-Client statt jsDelivr
- Lösch- und Datenschutzanfragen: `kontakt@thetwokings.de`

## Deployment
1. `kontakt@thetwokings.de` einrichten und testen.
2. Gesamten Inhalt in das Root-Verzeichnis des GitHub-Repositories kopieren.
3. Falls noch nicht erfolgt: `schema.sql`, danach einmalig `migrate-legacy-scores.sql` in Supabase ausführen.
4. Edge Function deployen: `supabase functions deploy submit-score`.
5. Cloudflare-Preview testen und danach nach `main` mergen.

## Vor jedem Release
- Cloudflare Analytics, Zaraz und sonstige Integrationen prüfen.
- Supabase DPA, Projektregion und Aufbewahrung prüfen.
- Browser-Netzwerk prüfen: erwartet werden nur eigene Domain und Supabase.
- Impressum, Datenschutz, Einwilligungscheckbox und Löschkontakt testen.

## v1.3.1 Mobile Fix
- T.-rex-Startdialog im Querformat scrollbar.
- Kompakte Darstellung bei geringer Displayhöhe.
- Startbuttons bleiben beim Scrollen erreichbar.
- Safari-Dynamic-Viewport und Safe Areas berücksichtigt.

## v1.3.2 Datenschutz und Optik
- Rechtliche Seiten mit breiterem, mobil optimiertem Layout.
- T.-rex-Einstellungen und lokaler Score-Fallback vollständig auf `sessionStorage` umgestellt.
- Kein `localStorage` mehr im Anwendungscode.
- Cloudflare-, Supabase-, Speicher- und Löschhinweise präzisiert.
- Nutzungsregeln um Avatar-Nutzungsrechte ergänzt.

## v1.3.3 Mobile Gameplay Fixes
- T.-rex-Drehhinweis erscheint nur während aktivem Spiel im Hochformat.
- Abschlussdialog und Bestenliste dürfen wieder im Hochformat bedient werden.
- T.-rex-Statusanzeige aus der Netzklickzone verschoben und für Touch-Eingaben durchlässig gemacht.
- Bogen-Vorschau simuliert steile Flugbahnen auch oberhalb des sichtbaren Canvas bis zur Rückkehr beziehungsweise Landung.
