# V53: Touchkamera und Apple-WebKit gemeinsam prüfen

Dieser Branch ist ein isolierter Prüfstand. Er basiert auf `97c7cf1b8a9ddcffeba68d740efe6746affb7479` (bereits integrierter PR #41) und übernimmt das V53-Spielpaket von PR #40 (`78e5c2eada1b36351d0b4e92b90b046f9c850dae`). Er wird nicht gemergt oder produktiv veröffentlicht.

**Gerätebefund 29.11.2026:** Die erste kombinierte Vorschau stürzte auf einem realen iPhone nach hängendem Ton und kurzem Loslaufen ab. Ein anschließend reproduzierter Fehler im Sample-Audiotreiber ist jetzt gezielt korrigiert. V53 ist weiterhin nicht als auf dem iPhone stabil freigegeben. Ursache, begrenzter Fix und Prüfungen: [iPhone-/Audio-Audit](wehr-v53-iphone-audio-audit.md).

## Bewahrte Änderungen

- `das-wehr/index.html` lädt das Touchkamera-Manifest und weiterhin `launcher.js?v=ios-start-v1` aus PR #41.
- Der Produktlauncher bleibt gegenüber PR #41 bytegleich: Apple-Touchgeräte initialisieren den Motor vor dem PCK-Download; Canvasdichte höchstens 1, Zielbudget 800.000 Pixel.
- Die Engine erhält unter einem neuen Inhaltsnamen den Touch-Pointerfilter sowie eine Zustandsprüfung für Sample-Pause/Fortsetzung und die Bereinigung ersetzter Audio-Ende-Listener. Alle anderen Enginebytes bleiben gleich. Der separate Touchpfad, Maus, Stift und Druckwerte bleiben erhalten. Originalengine und vorherige Touchengine bleiben vollständig verfügbar.
- Alle bisherigen Manifest-/Downloadteile, Engine-Dateien, Audio-Worklets, Credits und Lizenzen bleiben verfügbar.
- 150 Sprachaufnahmen (50 DE, 50 EN, 50 zh_CN), ihre Dialogzuordnungen und die Speicheridentität werden gegen die erhaltenen Originalpakete verifiziert. Details und Einzelhashes: [Integritätsbericht](wehr-v53-asset-integrity.json).
- Die unabhängige V54-Entwicklung (`codex/wehr-v54-handy-web`, zu Beginn `a8bd23e96b503b79a5c469bb5743e8e83a71fdee`) wird weder übernommen noch geändert.

## Spielstände

`project.binary`, Checkpoint-/Ladecode und der Pfad `user://dino-expedition.save` sind unverändert. Der Prüfer öffnet keine existierenden Nutzerspielstände. Ein fremder Browser-Origin hat eine eigene IndexedDB; auf einer Vorschau ist der produktive Spielstand deshalb nicht automatisch sichtbar.

Der neue Upgrade-Test erstellt einen echten Spielstand mit dem erhaltenen alten V53-Paket im isolierten Testbrowser. Er läuft dazu ein kurzes Stück mit dem alten Paket, damit ein ignorierter Ladebefehl nicht als erfolgreicher Test durchgeht. Danach startet er das neue Paket auf derselben Test-Origin, überprüft die unveränderten gespeicherten Bytes und lädt Position/Blickrichtung. Anschließend prüft er gleichzeitiges Gehen/Umsehen, Fingerfreigabe, Touch-Abbruch und erneutes Laden. Das ist ein Kompatibilitätstest, kein Backup eines Spielstands auf einem realen iPhone.

## Fehlgeschlagener Workflow

[Run 46147870689](https://github.com/SirCollinsXI/thetwokings/actions/runs/46147870689) von PR #40 scheiterte am Kamerawinkel: bei 88 CSS-Pixeln Blickbewegung wurden etwa −0,893221 statt −0,446769 rad gespeichert. Cloudflare und Spielstart waren erfolgreich. Die alten grünen Tests von PR #41 enthielten diese Winkelprüfung nicht. [Ausführlicher Audit](wehr-v53-workflow-audit.md).

Die Winkelassertion und ihre Toleranz bleiben erhalten. Ein Funktionstest mit den tatsächlichen Engine-Callbacks weist zusätzlich nach, dass der ursprüngliche Pointerlistener Touchbewegungen als Mausbewegungen weiterreicht. Der neue Filter schließt diesen zweiten Pfad gezielt.

Die verbindlichen Browserergebnisse stehen im zum jeweiligen Commit gehörenden Workflow und in dessen JSON-/Screenshotartefakten. Ein grüner Startbildschirm allein gilt nicht als Kameranachweis. Ein vollständiger instrumentierter Chromium-141-Lauf auf dem ursprünglichen gemeinsamen Paket bestand beide Winkelprüfungen (88 und 92 CSS-Pixel); WebKit unter macOS 26 blieb während des Touchtests hängen. Der finale Workflow vergleicht deshalb gepinntes Chromium mit aktuellem System-Chrome und verwendet für Playwright-WebKit den expliziten macOS-15-Runner.

## Wiederholbare Prüfungen

Statische Integritätsprüfung ohne zusätzliche Pakete:

```sh
python3 scripts/check-wehr-v53-assets.py --json /tmp/v53-assets.json
node scripts/test-wehr-v53-input-bridge.cjs
node scripts/test-wehr-v53-audio.cjs
node --check scripts/test-wehr-mobile.cjs
node --check scripts/test-wehr-v53-startup.cjs
```

Der Workflow `.github/workflows/wehr-v53-regression.yml` testet nur Pull Requests und nur die erfolgreiche unveränderliche Cloudflare-Vorschau des exakten PR-Head-SHA. Er schreibt weder Repository noch Live-Daten und hat keinen Produktionsfallback. Matrix: Chromium 141 und aktuelles System-Chrome auf Ubuntu 24.04 sowie WebKit 26 auf macOS 15. Die tatsächlich gestartete Browserversion wird protokolliert. JSON-Berichte und Screenshots werden pro Browser als Artefakte gesichert.

Für einen vorhandenen lokalen Playwright-1.56.1-Testrechner:

```sh
export PREVIEW_URL='http://127.0.0.1:4173'
export DINO_BROWSER=chromium
export DINO_REQUIRE_PREVIEW=1
export DINO_UPGRADE_SAVE=1
export HOMEPAGE_SCREENSHOTS=/tmp/v53-chromium
node scripts/test-wehr-v53-startup.cjs
node scripts/test-wehr-mobile.cjs
```

`DINO_BROWSER=webkit` wählt WebKit. Eine explizite Browserinstallation mit WebGL 2 ist Voraussetzung.

## Aussagegrenzen

Chromium erhält native Mehrfingerereignisse über CDP. WebKit erhält synthetische DOM-TouchEvents am echten Godot-Eingang, weil Playwright dort keinen nativen Mehrfingerpfad anbietet. Beides ersetzt keinen Test auf einem physischen iPhone.

Der Ressourcentest prüft die Apple-Ladereihenfolge und Canvasauflösung sowie verfügbare WASM-/JS-Pufferstichproben. Er misst keinen Gesamt- oder Spitzenspeicherverbrauch des iPhone-Prozesses und keinen vollständigen GPU-Speicher.

Die hiesige lokale Testumgebung hat keine ausführbare Chromium-/WebKit-Testinstallation; der verfügbare Cloud-Browser bietet kein WebGL 2. Die Web-Prüfungen laufen deshalb in der isolierten CI. Die ausgeführten nativen Godot-Tests sind zusätzlich im [nativen Audit](wehr-v53-native-audit.md) dokumentiert.

## Diagnose ohne Änderung der Produktpakete

Bei einem fehlgeschlagenen Kameratest erzeugt der Workflow eine temporäre PCK-Kopie mit zusätzlichen Eingabeprotokollen und eine temporäre Engine-Kopie mit lesender Dateisystemdiagnose. Playwright ersetzt die Antworten ausschließlich in seinem eigenen Testkontext. Diese Kopien werden nicht als Produktassets veröffentlicht. Der normale Test bleibt bei einem Fehler rot, auch wenn der getrennte Diagnoselauf erfolgreich ist.
