# Admin Center: Wilson-Spritzgussglossar DE/EN/ZH

## Bedienung

Bei Spritzgussbeiträgen und Antworten werden Titel und eigener Beitragstext lokal
auf bekannte Begriffe geprüft. Das angezeigte Eltern-Thema einer Antwort, Nickname
und andere Metadaten werden nicht ausgewertet. Das hilft bei DE, EN, ZH und
gemischten Beiträgen, auch ohne Translator-API. Nicht-Spritzguss-Bereiche bleiben
ohne Glossar. Die Trefferliste ist bei Treffern geöffnet, bei null Treffern
aufklappbar. Die drei Sprachspalten stapeln sich auf schmalen Bildschirmen.
Das Original bleibt unverändert; die Fachwortliste ist **keine Vollübersetzung**.
Keine automatische Moderationsentscheidung.

Beispiele: Rückstromsperre / non-return valve / 止逆阀 ist das Gesamtsystem;
Sperrring / check ring / 止逆环 bezeichnet den Ring. Massepolster (Restmassepolster) /
melt cushion / 残余料垫 bleibt vom Nachdruck / holding pressure / 保压压力 getrennt.
Varianten wie NRV, RSP, Spritzgussmaschine, mold/mould, Bindestrichformen und
chinesische Synonyme sind bewusst als Aliasse gepflegt. Längere, überlappende Phrasen
haben Vorrang; jeder Begriff wird pro Beitrag einmal genannt.
Die begrenzte Aliasliste ist kein deutsch-englisch-chinesischer Parser.
Mehrdeutige Wörter wie gate, barrel oder manifold müssen im Kontext geprüft werden.

## Wilson-Quellen und Datenpflege

Die 39 Konzepte sind eine statische, kuratierte Teilmenge, keine automatische
Kopie des gesamten Wilson-Katalogs. Zum Laufzeitpunkt werden keine Wilson-
Skripte, Bilder, externen Quellen oder Übersetzungsdienste geladen.
Quellen im Repository:

| Begriffe | Bestand |
|---|---|
| Maschine, Granulat, Formteil, Einfülltrichter, Schnecke, Plastifizierzylinder, Düse, Werkzeug, Schließeinheit, Auswerfer, Schutztür | wilson-lernlabor/content.js, terms |
| Schmelze, Nachdruck, Staudruck, Trennebene, Auswerferstift | wilson-lernlabor/cycle-learning.js, terms |
| Rückstromsperre, Sperrring, Einzugsöffnung, Einzugszone, Kompressionszone, Meteringzone, Heizband | wilson-lernlabor/references.js, screw/barrel; Sperrring EN aus PR #90 |
| Restmassepolster | forum/words.mjs, molding (DE Massepolster / EN melt cushion / ZH 残余料垫), cycle-learning.js (Schmelzepolster); DE Restmassepolster aus PR #90 |
| Heißkanal, Verteiler, Anschnitt, Kavität, Verweilzeit, Trocknungstrichter, Markierstoff, Zykluszeit, Kaltanguss, fünf Ausschuss-/Sperrteilbegriffe | wilson-lernlabor/materialzeit.js, names, descriptions, fields, qualityTerms, terms; Verteiler EN auch PR #90 |
| Ausbuchsen / barrel relining / 料筒重新镶套 | PR #90 DE/EN; ZH neu ergänzt (fachliche/mandarinsprachige Freigabe offen) |

Zusätzliche Synonyme, Flexionsformen und abweichende Schreibweisen wurden
redaktionell ergänzt. Einzugsöffnung als DE-Nennform für feed throat und die
neue ZH-Nennform für Ausbuchsen werden in der UI als Ergänzung mit offener
Fachfreigabe markiert. Nicht für verbindliche Prozessanweisungen verwenden.
Neue Einträge in admin/molding-glossary.mjs ergänzen, Quellen dokumentieren und
alle drei kanonischen Formen/Aliasse durch die Tests prüfen.

## Datenschutz und Grenzen

- Das neue Glossarmodul ist rein synchron und deterministisch. Es nutzt kein
  Fetch, keine externe API, keine Speicherung, Telemetrie, Clipboard oder
  Übersetzungsfunktion. Darstellung über textContent, nicht innerHTML.
- Nur bereits durch die bestehende Admin-API bereitgestellte Daten sind
  Eingabe. Server-Authentisierung, CSRF, Cookie, D1-Bindings, Freigabe- und
  Löschregeln, CSP, no-store und Origin-Beschränkung bleiben unverändert.
  Glossardaten sind öffentlich auslieferbarer Wortbestand ohne Beitragsdaten.
- Die bisherige optionale Vollübersetzung ist absichtlich auf bereits
  veröffentlichte EN/ZH-Beiträge in der Live-Ansicht beschränkt. Keine
  automatische Browser-Übersetzung und keine Übergabe privater Originale an
  Translator (auch wenn die API verfügbar ist). Die Korrekturen aus PR #90
  gelten weiterhin nur für die künstliche Übersetzung auf veröffentlichten EN-Karten.
- translate=no und notranslate sind zusätzliche Hinweise, kein technischer
  Zugriffsschutz gegen Betriebssysteme, manuell aktivierte Seitenübersetzung,
  Browser-Erweiterungen, Screenshots oder Betriebssystem-Sprachdienste.
  Private Beiträge daher nicht extern übersetzen und nur auf privatem Gerät lesen.
- Logout, Fehler und pagehide entfernen Karten und Vorschau; ein veralteter
  List-Response kann nach pagehide keine Karten wieder anzeigen. Bei BFCache-
  Rückkehr wird neu autorisiert. Eine im Moment des Abbruchs bereits gesendete
  Moderationsaktion kann serverseitig abgeschlossen sein; nach Wiederkehr
  immer aktuellen Stand prüfen.
- Der Admin-Timeout verwendet AbortController und Timer statt der neueren
  AbortSignal.timeout-Funktion. Keine Polyfills oder externen Abhängigkeiten
  zur Laufzeit. Vorhandene Admin-Browseranforderungen (z.B. native Dialoge)
  bleiben bestehen. Diese Änderung behauptet keine Freigabe für alte iOS-Versionen.

## Lokale Tests

Im Projektverzeichnis mit Node 24 ausführen.

```sh
node scripts/test-admin-molding-glossary.mjs
node scripts/test-admin-molding-glossary-dom.mjs
node scripts/test-forum-admin.mjs
```

Der DOM-Test verwendet das echte Admin-Modul mit instrumentiertem Minimal-DOM
und ausschließlich synthetischen API-Antworten; er ist kein visueller Test.
Optional unter Linux mit JavaScriptCoreGTK 4.1:
```sh
python3 scripts/test-admin-molding-glossary-jsc.py
```

Der vollständige Browser-Test ist für Playwright(-core) und vorhandene
Browser-Binaries vorbereitet. Mit installiertem Playwright-Core:
```sh
node scripts/test-admin-molding-glossary-browser.cjs
BROWSER=webkit node scripts/test-admin-molding-glossary-browser.cjs
```
Optional BROWSER_PATH für einen installierten Chromium-Browser und
PLAYWRIGHT_MODULE für einen abweichenden Modulpfad setzen.
Tests fahren nur gegen einen isolierten HTTP-Mock, blockieren fremde
Requests, simulieren Translator-Ausfälle und prüfen 375, 390, 1280 px.

## Lokale Vorschau und iPhone-Prüfung

Testserver lokal im Projektverzeichnis starten.
```sh
node scripts/preview-admin-molding-glossary.mjs
```
Dann http://127.0.0.1:8787/admin/ öffnen. Die Vorschau zeigt **nur erfundene
Testdaten** und kennt keine Produktionsdatenbank, echten Gerätecodes,
Anmeldedaten oder Live-URL. Freigabe, Ablehnung, Entfernen und Logout ändern
nur flüchtige Mock-Daten. Neustart setzt alles zurück.

Für iPhone im eigenen WLAN: den Testserver explizit mit
TTK_TEST_HOST=0.0.0.0 starten (PowerShell:
`$env:TTK_TEST_HOST='0.0.0.0'; node scripts/preview-admin-molding-glossary.mjs`).
In Safari die private LAN-IP des PCs mit Port 8787 öffnen, z.B.
http://192.168.x.y:8787/admin/. Firewall ggf. nur für privates WLAN konfigurieren;
Server nach dem Test mit Ctrl+C beenden. Im LAN sieht man ausschließlich die
Testdaten; keinen Server mit echten Daten für diesen Test starten.

Manuelle Abnahme:
1. In Safari bei offenen DE/EN/ZH-Beiträgen stimmen Begriffspaare und Layout ohne
   seitliches Scrollen; Ein-/Ausklappen funktioniert. Test in Hell/Dunkel.
2. Keine Vollübersetzung bei offenen Beiträgen; öffentlicher Testbeitrag zeigt
   optionalen Button. Auch bei fehlender Browser-Übersetzung bleibt Glossar sichtbar.
3. Freigabedialog öffnen, abbrechen, anschließend fiktiven Beitrag freigeben.
   Nur der fiktive Beitrag wechselt zur veröffentlichten Ansicht.
4. Safari zurück/vor sowie Logout: keine alte private Karte vor der neuen
   Zugriffsprüfung, keine echten Daten oder externen Anfragen.
5. Leere Trefferliste und PC-Artikel prüfen; Originaltext unverändert.
