# JARVIS Diagnose-Prototyp — Prüfbericht

**Stand: 06.12.2026 · Ergebnis: 30/30 Kern-/Modelltests und 28/28 Browser-Integrationstests bestanden.**

Getestete Laufzeitfassung: `a15d72bfb56091ba2fcefdcc8bc130bbaf17b327`.

- [Geprüfte Vorschau](https://558cae7b.wuesten-bogen-app.pages.dev/prototypes/jarvis-diagnose/?lang=de&case=gpu-power)
- [Browser-Prüflauf selbst starten](https://558cae7b.wuesten-bogen-app.pages.dev/prototypes/jarvis-diagnose/tests/browser-runner)
- Branch: `prototype/jarvis-diagnose-20261206`
- Ausgangsstand: `0ee83dad0a4d66abe5f743c24c5a4be49f0fe917`
- Die nachträgliche Ergänzung dieses Berichts verändert keine Laufzeitdatei.

## Kern und 3D-Modell

Ausgeführt mit Node.js 24.22.3:

```bash
node --test prototypes/jarvis-diagnose/tests/core.test.cjs prototypes/jarvis-diagnose/tests/model.test.cjs
```

| Prüfgruppe | Ergebnis | Geprüft |
|---|---:|---|
| Kern und Inhalte | 20/20 | Alle sechs Fälle mit 100 Punkten lösbar; Sicherheitsfreigabe; Reihenfolge; zwei erforderliche Befunde; falsche Antworten; Hinweise; wiederholte Klicks; Scoregrenzen; Neustart; DE/EN/ZH; zufällige Positionen |
| Modell | 10/10 | Alle Fehlerzustände; korrekte einzelne RAM-Bestückung; Displayquelle HDMI 1 → DP; Fokus; Monitorzustand; begrenzte Renderfläche; zusammengefasste Frames; Pointer-Abbruch; Betrieb ohne Canvas-Kontext |
| **Gesamt** | **30/30** | **0 fehlgeschlagen, 0 übersprungen** |

Die Zufallsprüfung nutzt reproduzierbare RNG-Sequenzen und prüft, dass jede Antwortposition erreichbar ist. Die laufende Frage bleibt bei erneutem Lesen und Sprachwechsel unverändert angeordnet. Im Browser wird für neue Versuche der verfügbare Zufallsgenerator verwendet; gleiche Reihenfolgen können zufällig erneut auftreten.

## Browser-Integration auf der Vorschau

Umgebung: Chrome 156 unter Linux, Cloud-Testbrowser. Browserkennung: `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36`.

Der bereitgestellte Browser-Runner bedient die echte Lernseite über ihre HTML-Steuerelemente in einem gleichursprünglichen Iframe. Es wird kein interner Versuchszustand injiziert. Diese 28 Prüfungen lösen DOM-Ereignisse programmatisch aus; sie sind keine physische Touch-Abnahme.

| Prüfung | Umfang | Ergebnis |
|---|---:|---|
| Alle sechs Fälle auf Deutsch | 6 vollständige Abläufe | 6/6 bestanden, jeweils 100/100 |
| Alle sechs Fälle auf Englisch | 6 vollständige Abläufe | 6/6 bestanden, jeweils 100/100 |
| Alle sechs Fälle auf Chinesisch | 6 vollständige Abläufe | 6/6 bestanden, jeweils 100/100 |
| Layout 390 × 844 CSS-Pixel | GPU-Sitz, DE/EN/ZH | 3/3 bestanden |
| Layout 360 × 800 CSS-Pixel | Monitorquelle, DE/EN/ZH | 3/3 bestanden |
| Sprachwechsel im laufenden Fall | Teilbefunde und Frage in DE/EN/ZH wechseln | Bestanden; Reihenfolge und Fortschritt bleiben erhalten |
| Sicherheit, Fehler, Hinweis, Neustart | Innenarbeit sperren; denselben Fehler zweimal wählen; Hinweis; danach neuer Versuch | Bestanden; 92,5/100 und Sicherheitswarnung, anschließend 100/100 ohne Altfehler |
| 3D-Canvas | Sichtbare Modellpixel und tatsächliche Pixeländerung nach Drehen | Bestanden |
| Ungültige URL-Parameter | Unbekannte Sprache und Fall-ID | Bestanden; gültiger deutscher Versuch |
| **Gesamt** | **28 Prüfungen** | **28 bestanden, 0 fehlgeschlagen** |

In allen getesteten Phasen gab es bei diesen Breiten keinen horizontalen Überlauf. Die vom Runner erfassten sichtbaren Buttons und Select-Felder erreichten mindestens 44 × 44 CSS-Pixel. Übersetzte Fragen und Optionen, beide Befunde und die Bewertung wurden geprüft. Der Runner meldete keine Anwendungsfehler, fehlerhaften Ressourcen oder fremden HTTP-Ressourcen in seinem Beobachtungsumfang. Browser-Erweiterungsmeldungen außerhalb der App wurden nicht als Appfehler gewertet.

Zusätzlich wurde ein GPU-Stromfall über die Browser-Steuerung mit Klicks und Enter bis zur Bewertung bedient. Der Wechsel DE → ZH → EN → DE erhielt die Antwortpositionen; die echte Drehtaste änderte die sichtbare Modellansicht. Diese zusätzliche Stichprobe erfolgte auf der vorherigen Vorschau; die abschließend geprüfte Fassung bereinigt lediglich die doppelte Befundrückmeldung, ein Symbol und den Canvas-Testablauf.

### Im Testlauf korrigierte Auffälligkeiten

- Das Monitor-OSD zeigte zunächst die gegenüber den Falldaten vertauschten Quellen. Modell, Test und Lerntext stimmen jetzt überein: Kabel DisplayPort, anfängliche Quelle HDMI 1, korrigierte Quelle DP.
- Der RAM-Fall beschrieb ein einzelnes Modul; das Modell zeigte zuvor zwei. Das Modell zeigt jetzt genau ein Modul mit erhöhtem Ende, auch nach der Reparatur bleibt diese Bestückung erhalten.
- Mobil standen die benötigten Befunde zunächst erst unter dem Aufgabenpanel. Sie sind jetzt zusätzlich direkt an der Diagnosefrage sichtbar.
- Ein erster Browserlauf hatte 27/28 Erfolge: Die Canvas-Drehprüfung konnte in einem ausgeblendeten beziehungsweise nicht sichtbaren Iframe vor dem tatsächlichen Rendern auswerten. Der korrigierte Test scrollt den Frame sichtbar und verlangt zwei echte Renderframes vor jedem Pixelvergleich. Ein Timeout ist weiterhin ein Fehler und kann die Prüfung nicht bestehen lassen. Der vollständige anschließende Lauf bestand mit 28/28.

## Grenzen der Abnahme

Die mitgelieferte separate Playwright-Suite für Chromium und WebKit konnte in der lokalen Ausführungsumgebung nicht starten: Die erforderlichen Browser-Binaries fehlten; der reguläre Download wurde mit HTTP 403 „Site Unavailable“ abgewiesen. Daraus entstanden zwei fehlgeschlagene Umgebungsgates und sieben übersprungene UI-Testgruppen. Diese Läufe werden ausdrücklich **nicht** als bestanden gezählt. Der erfolgreiche Browser-Runner wurde unabhängig davon im verfügbaren Cloud-Chrome ausgeführt.

**Nicht abgenommen:** echtes iPhone, Safari/WebKit, reale Fingerbedienung und gerätespezifische Leistung. Die mobilen Layoutprüfungen liefen als unterschiedlich breite Chrome-Iframes. Es gibt keine Messung oder Steuerung echter PC-Hardware. Der Prototyp ist ein Lernmodell mit einem vorgegebenen Fehler pro Fall, keine reale Hardwarediagnose oder Zertifizierung.

## Abgrenzung zur Live-Seite

Der Vergleich mit dem Ausgangsstand enthält ausschließlich neue Dateien in `prototypes/jarvis-diagnose/`. Die Root-Dateien `jarvis-labor.js`, `jarvis-model.js`, `jarvis-labor.html` und `jarvis-labor.css` entsprechen weiterhin den in `source-manifest.json` festgehaltenen Git-Blob-Hashes. Weder produktive Einstiegsseiten noch bestehende Workflows, Weiterleitungen oder APIs wurden geändert. Der Branch wurde nicht nach `main` übernommen.
