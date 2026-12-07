# Ballonfähre: Browser- und Geräteabnahme

Erweiterung zu [PR #64](https://github.com/SirCollinsXI/thetwokings/pull/64), auf Basis von main nach PR #66. Keine Änderung der Spiel- oder Produktionsdateien. Der bestehende Inselpfad-Workflow bleibt unverändert.

## Automatisierte Matrix

| Engine | Eingabe | Breite | Sprachen | Bewegung | Fälle |
|---|---|---|---|---|---:|
| Chromium | Touch | 320, 390 CSS-px | DE/EN/ZH | normal/reduziert | 12 |
| WebKit | Touch | 320, 390 CSS-px | DE/EN/ZH | normal/reduziert | 12 |
| Chromium | Tastatur | 1100 CSS-px | DE/EN/ZH | normal | 3 |
| WebKit | Tastatur | 1100 CSS-px | DE/EN/ZH | normal | 3 |

Jeder Fall verwendet einen frischen Browserkontext und eine lokale HTTP-Instanz. Die alte Dosenkai-Freischaltung wird einmal initialisiert. Die Sprache wird nicht für Selektoren oder die Zielerkennung verwendet: data-symbol und die drei Glyphen bilden den gemeinsamen Vertrag. Die bewegten Ziele werden mit Playwrights Touchscreen über ihre aktuelle Bildschirmposition angetippt, nicht durch simulierte DOM-Klicks oder abgeschaltete Animation. Der Test verlangt genau einen vertrauenswürdigen Click und bei Touch zusätzlich touchstart/touchend.

- Normale Bewegung: tatsächliche Veränderung der gerenderten Transformation und Position.
- Reduzierte Bewegung: keine Animation und keine Positionsänderung über mehrere Frames.
- Fehlwurf ohne Fortschritt, Sprachwechsel ohne Verlust des Spielzustands, drei Treffer, exakt vier Würfe, Ranglisten-Dialog, Neustart und perfekter Durchlauf (3 Würfe), gespeicherte Liste [3, 4], Reload, Rückkehr zur Seekarte und erneuter Einstieg.
- Ranglisten-GET mit fester Testantwort (7 Würfe); alle Schreibzugriffe und fremden Origins werden blockiert. Keine Aussage über die Produktions-D1-Datenbank oder deren API.
- Keine horizontalen Überläufe, keine unbehandelten JS-Fehler, kein öffentlicher Testeintrag.

Der Workflow ballonfaehre-browser.yml verwendet zwei unabhängige Jobs auf Linux. Er läuft bei passenden Pull Requests sowie bei manueller Auslösung, nicht bei einem Push auf main. Er enthält weder Deployment noch Produktions-URL.

## Lokal ausführen

Vom Repository-Wurzelverzeichnis mit Node 22:

```sh
npm install --no-save --no-audit --no-fund --ignore-scripts --prefix /tmp/ttk-ferry playwright-core@1.56.1
/tmp/ttk-ferry/node_modules/.bin/playwright-core install --with-deps chromium webkit
NODE_PATH=/tmp/ttk-ferry/node_modules node scripts/test-ballonfaehre-browser.cjs chromium
NODE_PATH=/tmp/ttk-ferry/node_modules node scripts/test-ballonfaehre-browser.cjs webkit
```

Auf Systemen mit installiertem Chrome/Chromium kann zusätzlich CHROME=/pfad/zum/browser für den Chromium-Lauf gesetzt werden. Fehlende Browser oder Bibliotheken sind ein fehlgeschlagener/ausstehender Lauf, kein erfolgreicher Test.

## Echte iPhone-Abnahme (separat, noch ausstehend)

Playwright-WebKit auf Linux und Touch-Emulation sind kein iOS-Safari-Test. Auf einer freigegebenen isolierten Vorschau mit einem echten iPhone:

1. Safari öffnen, iOS-Version, Modell, Safari-/Vorschauversion (Commit) und Datum festhalten; Hoch- und Querformat testen.
2. Unter Bedienungshilfen > Bewegung „Bewegung reduzieren“ zunächst ausschalten. Fähre sichtbar schaukeln lassen. In DE, EN und Mandarin die bewegten Symbole antippen: falsches Ziel zählt einmal, richtige Ziele verschwinden, genau vier Würfe nach einem Fehlwurf und drei Treffern.
3. Im laufenden Spiel Sprache wechseln; Ziel und Wurfanzahl bleiben erhalten. Ranglisten-Dialog öffnen/schließen, dabei keine öffentliche Veröffentlichung auslösen.
4. Neustart, drei Treffer, Reload, Rückkehr zur Seekarte und neuer Einstieg. Prüfen, ob Bestwert und Dosenkai-Fortschritt erhalten bleiben.
5. „Bewegung reduzieren“ einschalten und neu laden; die Fähre muss stillstehen und weiter vollständig bedienbar sein.
6. Reaktion auf schnelles Antippen, Seiten-Scrollen, Safari-Adressleiste, Vergrößerung, Orientierung und flüssige Animation manuell bewerten.

Ergebnis getrennt je Engine und Gerät dokumentieren. Eine grüne CI-Matrix ist lediglich der automatisierte Browsernachweis; reale Touch-Hardware, iOS-Safari-Verhalten und subjektive Flüssigkeit benötigen die Geräteabnahme.
