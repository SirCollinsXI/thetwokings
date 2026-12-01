# V53 – Audit der bisherigen GitHub-Workflows

Stand: 2026-11-29. Nur lesende Untersuchung; keine Workflow-Reruns, keine Repository-/Live-/V54-Änderungen durch diesen Audit.

## PR #40: belegter Fehler

- PR: https://github.com/SirCollinsXI/thetwokings/pull/40
- Head: `78e5c2eada1b36351d0b4e92b90b046f9c850dae`
- Run: https://github.com/SirCollinsXI/thetwokings/actions/runs/46147870689
- Workflow: `.github/workflows/homepage-preview.yml`, Name „Homepage on Cloudflare Pages“, Run 34, pull_request.
- Job: `preview`, ID 140987772716, https://github.com/SirCollinsXI/thetwokings/actions/runs/46147870689/job/140987772716
- Fehlgeschlagener Schritt: 5, „Compare the public homepage, test the release preview and run the first-click study“.
- Erfolgreich davor: Checkout, Node, Cloudflare-Preview-Auflösung, Homepage-/Layout-/Erstklicktests, Godot-Start, Kampagnenstart, Bewegung und gespeicherte Kameraposition.
- Preview: https://278486ab.wuesten-bogen-app.pages.dev
- Fehlerstelle: `scripts/test-wehr-mobile.cjs:153` (`verifySwipe`), aufgerufen in Zeile 223 nach dem Zweifingertest.
- Assertion: `camera turns only by right finger travel, with correct direction`.
- Start-yaw: 0; Rechtsbewegung: 88 CSS-Pixel.
- Erwarteter Winkel: -0.44676923076923075 rad; tatsächlicher Winkel: -0.8932209014892578 rad. Fast genau doppelter Betrag, gleiche Drehrichtung.
- Browserkontext: Chromium, 844×390 CSS-/Canvas-Pixel, DPR 1. DOM-Diagnostik zeigte getrennte wechselnde `changedTouches` für Joystick ID 0 und Blickfinger ID 1, keine Mousemoves.
- Kein Deploymentfehler: Cloudflare-Preview wurde gefunden und war ausführbar. Die protokollierten 503-Meldungen der Grußwand wurden durch die Homepageprüfungen behandelt und lösten den Exit nicht aus. Der unabhängige `shared-wall`-Job war grün.
- Nicht als bloßen Flake oder Infrastrukturfehler behandeln: Der neue Präzisionstest hat eine fachliche Abweichung nachgewiesen. Die eigentliche Verarbeitung-/Skalierungsursache wird im separaten Kameraaudit untersucht; keine bloße Toleranzerhöhung empfehlen.

## PR #41: was die grünen Runs belegen

- PR: https://github.com/SirCollinsXI/thetwokings/pull/41
- Head: `e10086946f174440ccaae09700309bd7db3f1399`; Merge: `97c7cf1b8a9ddcffeba68d740efe6746affb7479`.
- Homepage: https://github.com/SirCollinsXI/thetwokings/actions/runs/46152102408 ; Preview-Job 141000755939, Shared-Wall 141000756212, beide erfolgreich.
- WebKit: https://github.com/SirCollinsXI/thetwokings/actions/runs/46152102415 ; WebKit-Job 141000756041, erfolgreich.
- Preview: https://297dd0aa.wuesten-bogen-app.pages.dev
- WebKit-Start: Menü nach 24.004 ms; WebKit 26.0 / Playwright build 2215 unter macOS, iPhone-15-Geräteeinstellungen, 393×659, DPR 3.
- Log meldet `navigator.maxTouchPoints=0`. Das ist kein echter iPhone-Gerätetest und kein hinreichender Beleg der Touch-HUD-/Zweifingerfunktion.
- Bestehender WebKit-Test erwartet `#launch.hidden` und Screenshot >12.000 Bytes. Er misst keinen Speicherpeak, prüft keine abgesicherte Kampagneninteraktion und keinen Spielstand-Ladezyklus.
- Der grüne Chromium-Test von #41 verwendete den alten Test ohne Sollwinkelprüfung aus #40. Sein Log zeigt nach der Zweifingerbewegung yaw +2.8777811527252197. Dieser grüne Status bestätigt nur Bewegung/Speicherung, nicht korrekte Kamerarichtung/-distanz.

## Minimal nötige CI-Verbesserung für den gemeinsamen V53-Patch

1. Separater V53-Regressionstest als versioniertes Skript; unabhängiger PR-only Workflow mit Chromium-/WebKit-Matrix. Bestehende allgemeine Homepageprüfungen bleiben bestehen. Kein `push main` und keine Deploy-/Merge-/Schreibschritte im neuen isolierten Workflow.
2. `actions/checkout` auf die exakte `github.event.pull_request.head.sha`, nicht implizit auf den synthetischen GitHub-Merge-Commit. Das alte Inline-WebKit-Skript benötigte keinen Checkout; der neue gemeinsame Test soll ihn haben, damit Testversion, Paket und Preview eindeutig derselben Revision zugeordnet sind.
3. Ausschließlich gleiche Repository-PRs; `contents: read`, `checks: read`. Keine Secrets nötig. Kein `pull_request_target`.
4. Cloudflare-Check für exakt diesen Head-SHA auswerten, App `cloudflare-workers-and-pages`, Name `Cloudflare Pages`, neuester Check. `queued/in_progress` begrenzt abwarten; bei terminalem Fehler mit Diagnose abbrechen. Nur erwartete Preview-Hostform `https://[0-9a-f]+.wuesten-bogen-app.pages.dev` zulassen.
5. Preview-URL MUSS vorhanden sein. Den Default `https://thetwokings.de` aus dem neuen Regressionstest entfernen; kein stiller Live-Fallback. Für lokale Tests explizit Loopback-URL zulassen. Jede Testausgabe soll Origin, SHA, Manifestname und Laufzeitversion enthalten.
6. Browserfehler nicht nur loggen: Page-crash und unbehandelte Page-errors in der Spiele-Route müssen den Test fehlschlagen lassen. Fremde Homepage-/Grußwandendpunkte sind für den V53-Regressionsnachweis unnötig; direkt `/das-wehr/?lang=de` öffnen.
7. Spielstart funktional prüfen: Manifest/Versionsreferenzen, WebGL2/DecompressionStream, Launcher verborgen, sichtbares Godot-Menü, Kampagnenstart und neuer Save in frischem isoliertem Testprofil. Danach neuen Tab/Seitenreload im gleichen Testkontext öffnen und identischen Save wieder laden. Niemals echte User-Profile oder die produktive Origin verwenden.
8. Touch: Joystick allein darf Kamera nicht drehen; zwei Finger mit wechselnden `changedTouches`; Blickfinger allein nach Joystickfreigabe; Abbruch-/Freigabereihenfolgen; nach Reload wieder stabil. Numerische Winkelprüfung beibehalten, sobald Kameraursache geklärt ist. Prüfen, dass Schritte tatsächlich durchlaufen wurden und nicht wegen fehlendem Touchsupport übersprungen werden.
9. Playwrights öffentliche WebKit-API bietet keinen CDP-Multitouchpfad. Synthetisch eingespeiste DOM-TouchEvents können denselben Enginehandler prüfen, müssen aber als synthetisch gekennzeichnet werden; sie ersetzen keinen physischen iPhone-Test. Chromium-CDP und WebKit-DOM-Injektion dürfen im Bericht nicht ununterscheidbar „echte Touchtests“ heißen.
10. Apple-Speicherpfad prüfen: die tatsächlich erzeugte `Engine`-Instanz vor Klick instrumentieren und Abschluss protokollieren; `fetchDinoAsset`-Beginn für `index.pck` protokollieren. Assertion: erster PCK-Abruf beginnt erst nach erfolgreichem ersten Engine-init. Canvasbreite/-höhe müssen exakt der Apple-DPR-/800.000-Pixel-Formel entsprechen, einschließlich Rundung. iPhone sowie iPad-MacIntel-Erkennung gesondert abdecken.
11. Speicherangaben sauber benennen: Paketbytes, Canvaspixel und Ladeüberlappung sind überprüfbare Ressourcenparameter; JS-Heap aus Chromium-CDP erfasst weder vollständigen WASM- noch GPU-Speicher. Einen realen iOS-Prozesspeak nur mit entsprechender Messung behaupten.
12. Immer begrenzte Log-/JSON-/Screenshotartefakte hochladen, getrennt nach Browser. Browser installieren in versionsfestem Playwright-Setup. WebKit auf macOS verwenden, sofern Linux-WebKit/WebGL lokal nicht funktioniert. Tool-Installationsfehler von Produktassertions unterscheiden.

## Rohbelege

- `pr40-preview.log`
- `pr41-preview.log`
- `pr41-webkit.log`
- `runs.json`
- `pr40-test-wehr-mobile.cjs`
- `pr40-homepage-preview.yml`

Tokenbuffer-Zwischenanalyse: `decode_gdc.py` mit GDC-v101-Format auf Basis der offiziellen Godot-Quellen `modules/gdscript/gdscript_tokenizer_buffer.cpp` und `gdscript_tokenizer.h`; separat an Kameraaudit übergeben. `project.binary` bestätigt V53, 1440×900, `canvas_items/expand`; `walker.look` nutzt 0,0022 rad pro Designkoordinateneinheit.


## Zusätzlicher Eingabebefund im gemeinsamen V53-Patch

Die ausgelieferte Engine `engine-ebd65656d2b42250.js` bindet ihren Mausbewegungs-Callback an `window.pointermove`, ohne `pointerType` zu prüfen. Dieselben Finger werden außerdem durch den separaten `touchmove`-Callback verarbeitet. Der bisherige Browsertrace beobachtete nur `mousemove`; eine leere Mausliste schloss diesen zweiten Pointerpfad daher nicht aus.

`scripts/test-wehr-v53-input-bridge.cjs` extrahiert die tatsächlichen Enginefunktionen. Bei einer Touch-Pointerbewegung mit `movementX=22` und 2×-Canvasskalierung reicht die alte Engine zusätzlich ein Mausdelta von 44 weiter. Die neue Engine `engine-e8b1deb39ab4d6c2.js` ergänzt ausschließlich `if(evt.pointerType==="touch")return;` am Beginn dieses Callbacks. Reguläre Touchereignisse, Maus-/Stifteingaben, Druck, Modifikatoren und Skalierung werden funktional gegengeprüft. Alte Engine und WASM bleiben unverändert erhalten.

Der vollständige instrumentierte Chromium-141-Lauf [46285597160](https://github.com/SirCollinsXI/thetwokings/actions/runs/46285597160) bestand 88px (−0,44661048rad) und nach Reload/Fingerfreigabe/Abbruch 92px (−0,46691099rad). Dort erzeugten Touch-Pointer zusätzliche Mausereignisse mit relativem Delta 0. Die neue Matrix protokolliert deshalb sowohl `pointerType`/`movementX/Y` als auch die tatsächlich gestartete Browserversion und prüft zusätzlich den System-Chrome. Der im Test gesetzte User-Agent ist kein Versionsnachweis.

### Grenzen und Korrekturen des Testaufbaus

- Ein nichtstandardmäßiger Altsave wird durch Gehen erzeugt. Seine Erstellung soll nicht selbst vom bereits bekannten alten Kamerapfad abhängen.
- Eine zunächst eingeführte 10s-Grenze beim ersten IndexedDB-Lesen war kürzer als beobachtete Shader-/Szenenstarts. Die Einzelgrenze ist nun 90s innerhalb eines harten Gesamtbudgets von 120s. Die zuvor äußere 25s-Grenze war kürzer als ein erlaubter Read und konnte schon nach einer einzigen veralteten Beobachtung abbrechen. Versuchszahl und Dauer werden protokolliert; Sollwinkel und Toleranz bleiben gleich. Zusätzlich begrenzen Job- und Schrittlaufzeiten einen blockierten Browser.
- Playwright 1.56.1 mit WebKit 26 unter dem wechselnden `macos-latest` (hier macOS 26.7.2) startete zwar, blieb jedoch während längerer Eingaben hängen. Drei instrumentierte Schritte waren korrekt, ein vollständiger WebKit-Touch-Pass war damit nicht belegt. Die Matrix pinnt nun macOS 15, die explizite Zielplattform dieses Playwright-Builds. Ein weiterer Fehler bleibt sichtbar und wird nicht als Erfolg gewertet.
- Messpunkte zeigen 32 MiB WASM-Puffer nach initialem Engine-init und 115 MiB nach Start sowie 258.987 bzw. 799.542 Canvaspixel. Das sind Puffer-/Auflösungsstichproben, keine vollständige iPhone-RAM- oder GPU-Spitzenmessung.

Der anschließend geprüfte Kandidat `ebba007` bestätigte unter echtem System-Chrome 158.0.8127.36 Touch-Pointerbewegungen mit `movementX=22`. Im instrumentierten Lauf liefern sowohl Chromium 141 als auch Chrome 158 mit dem neuen Filter für die vier Blickschritte korrekt −0,111652419, −0,223305106, −0,334957808 und −0,446610481rad, ohne zusätzlichen Maus-Look-Pfad. Der nachfolgende IDB-Checkpointtest blieb zunächst rot; daher wird dieser Lauf nicht als vollständiger Speicher-/Kameratest ausgewiesen. Seine Zeitmessung begründet die oben beschriebene konsistente Pollingfrist.
