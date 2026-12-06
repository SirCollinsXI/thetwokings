# JARVIS · Diagnose-Labor — separater Prototyp 0.1.0

Sechs lösbare Hardwarefälle, ein drehbares PC-Modell, verbindliche Vorbereitung für Innenarbeiten und nachvollziehbare Lernbewertung in Deutsch, Englisch und vereinfachtem Chinesisch.

## Öffnen

`index.html` direkt im Browser öffnen. Die Lernmission benötigt weder Build noch Installation, Internetverbindung, Anmeldung oder API-Schlüssel. Alle Laufzeitdateien befinden sich in diesem Ordner. Alternativ aus diesem Ordner einen lokalen Webserver starten:

```bash
python -m http.server 8765
```

Dann `http://localhost:8765/` öffnen. Zum Teilen eines bestimmten Falls sind `?lang=de|en|zh&case=CASE_ID` verfügbar. Unbekannte Sprachwerte fallen auf Deutsch zurück, unbekannte Fall-IDs öffnen einen gültigen Zufallsfall. Sprache und Antwortreihenfolge bleiben während eines Versuchs stabil. Die Ergebnisse bestehen nur in der geöffneten Sitzung; ein Reload beginnt neu.

## Umfang und Herkunft

Ausgangspunkt ist [PR #59](https://github.com/SirCollinsXI/thetwokings/pull/59), Merge `bce0731f9ba1d47f72f9aa25dfbd1f020be746a3`. Der Prototyp basiert auf Repository-Stand `0ee83dad0a4d66abe5f743c24c5a4be49f0fe917`.

- `jarvis-labor.js` ist die separate Weiterentwicklung des ursprünglichen Sprach-, Bauteil-, Auswahl- und Bedienkonzepts. Die bekannten GPU-Maße, der 6+2-Pin-Anschluss, der PCIe-Clip und die Display-Diagnose werden weiterverwendet.
- `jarvis-model.js` übernimmt Geometrie, Projektion, Rasterisierung, Tiefenpuffer, Bauteilauswahl und Kamerasteuerung des vorhandenen Modells. Ergänzt wurden Fehlerzustände, RAM-Auswahl, ESD-Darstellung, stärkere Hervorhebung und Begrenzung der Renderfläche.
- `diagnose-data.js` enthält die drei Sprachfassungen, Fragen, eindeutigen Beobachtungen und Quellen. `diagnose-core.js` verwaltet Sicherheitszustand, Diagnosefortschritt, Antwortreihenfolge und Bewertung unabhängig vom DOM.
- Die ursprünglichen Root-Dateien und die neun Schritte der veröffentlichten Montagelektion werden nicht verändert. Keine Startseitenverlinkung, Weiterleitung, Deployment-Konfiguration oder produktive API wird angefasst.
- [source-manifest.json](source-manifest.json) hält Quell-Commits und Git-Blob-Hashes fest. Ein neues Unterverzeichnis allein macht eine Main-Veröffentlichung noch nicht gewünscht: Der Prototyp gehört auf einen separaten Branch beziehungsweise eine Vorschau.

## Die sechs Aufträge

Die Auswahl zeigt neutrale Auftragstitel. Diese Tabelle dokumentiert die Lösungen für Redaktion und Tests.

| ID | Eindeutige Beobachtung | Lösung | Innenarbeit |
|---|---|---|---|
| `display-port` | Kabel am Mainboard; Beispiel-CPU ohne integrierte Grafik | Bei ausgeschalteten Geräten den Monitor am GPU-Ausgang anschließen | Nein |
| `gpu-power` | Vorgesehener Zusatzstromanschluss sichtbar leer; passende Versorgung bestätigt | Freigegebenen PCIe-6+2-Pin-Stecker vollständig verbinden | Ja |
| `gpu-seat` | Karte schräg im x16-Slot, Kontakte teilweise sichtbar, Clip offen | Nach Handbuch neu einsetzen und befestigen | Ja |
| `ram-seat` | Einziges kompatibles Modul in A2, ein Ende erhöht, Verriegelung offen | Modul nach der für dieses Übungsboard geltenden Anleitung einsetzen | Ja |
| `monitor-input` | Geprüftes DisplayPort-Kabel; im OSD ist HDMI 1 gewählt | Monitorquelle auf DisplayPort ändern | Nein |
| `display-cable` | Kontrollierter Vergleich mit gleichem Monitor, Port und Eingang: nur Ersatzkabel liefert Bild | Fehlerhaftes Signal-Kabel ersetzen | Nein |

Jeder Auftrag hat **genau einen vorgegebenen Fehler**. Startmeldungen, Sichtbefunde und A/B-Vergleich sind ausdrücklich simulierte Fallbeobachtungen, keine Messwerte des Nutzer-PCs. Eine VGA-/DRAM-Anzeige allein beweist keinen Komponentendefekt. Beim RAM-Fall gilt A2 nur für das beschriebene Übungsboard; beim Stromfall gelten 8-Pin und die Netzteildimensionierung nur für die Beispielkarte.

## Ablauf und Sicherheitszustand

Innenfälle: drei vorbereitende Entscheidungen → beide Befunde erfassen → Ursache wählen → passend reparieren → sicheren Aufbau abschließen und Funktion prüfen → Auswertung.

Die drei Vorbereitungen sind getrennt: vollständig herunterfahren und relevante Stromquellen trennen; Restenergie nach Gerätehandbuch behandeln; geprüftes kabelgebundenes ESD-System aus Armband und Matte entsprechend dessen Vorgaben vorbereiten. Eine universelle Entladezeit wird nicht behauptet. Karten werden an den Kanten gehalten, das Netzteil bleibt geschlossen und modulare Kabel müssen für das konkrete Netzteil freigegeben sein. Die Logik sperrt Innenprüfungen und Reparaturen ohne vollständige Vorbereitung. Der abschließende Start widerruft die Freigabe für weitere Innenarbeit.

Äußere Fälle verlangen eine passende Entscheidung zum äußeren Signalweg. Das Gehäuse bleibt geschlossen; hierfür wird kein ESD-Armband gefordert. Signal-Kabel werden im beschriebenen Ablauf bei ausgeschaltetem PC und Monitor umgesteckt. Die Eingangsquelle im OSD lässt sich ohne Innenarbeit ändern. Auch diese Fälle werden erst durch die explizite Erfolgskontrolle als abgeschlossen bewertet.

Das Modell ist schematisch und kann Gehäuseflächen zur Erklärung ausblenden. Die Textbeobachtungen bleiben maßgeblich; alle Fälle sind über beschriftete Tasten auch ohne Canvas lösbar.

## Bewertung

| Bereich | Maximum |
|---|---:|
| Sicher arbeiten | 30 |
| Zwei Befunde erfassen | 20 |
| Ursache bestimmen | 20 |
| Passend reparieren | 20 |
| Funktion bestätigen | 10 |
| **Gesamt** | **100** |

Pro Entscheidungsfrage: sofort richtig = 100 % ihrer Punkte; nach einer verschiedenen falschen Antwort = 50 %; nach zwei verschiedenen falschen Antworten = 0 %. Ein Hinweis reduziert den Anteil einmalig um weitere 25 Prozentpunkte, mindestens auf 0. Wiederholte Klicks auf denselben Fehler erzeugen keine weiteren Abzüge und bereits abgeschlossene Aktionen keine weiteren Punkte. Beispiel: erste interne Sicherheitsfrage falsch, dann Hinweis, dann korrekt → 2,5 statt 10; alle anderen Aufgaben korrekt → 92,5/100.

Unsichere Optionen werden nicht ausgeführt. Sie setzen zusätzlich `needsSafetyReview`, damit eine hohe Punktzahl den Sicherheitslernbedarf nicht verdeckt. Die Bewertung ist eine Lernhilfe und kein Befähigungsnachweis. Ein neuer Versuch setzt Fehler, Hinweise, Antwortreihenfolgen und Sicherheitsfreigabe zurück; die Sitzungsanzeige zählt eindeutig abgeschlossene Fälle.

## Zufall und Bedienung

Fisher–Yates mischt alle Antwort-IDs einmal je Versuch. Im Browser wird `crypto.getRandomValues` genutzt, bei dessen Fehlen `Math.random`. Für reproduzierbare Kern-Tests ist ein RNG injizierbar. Ein Sprachwechsel, Hinweis oder Rendern mischt die laufende Frage nicht erneut. Zufall bedeutet keine erzwungene Abwechslung: Zwei Versuche dürfen zufällig dieselbe Reihenfolge erhalten. Zufällige Aufträge werden aus einem gemischten Vorrat ohne Wiederholung bis zum Ende der Runde gewählt.

Maus oder ein Finger dreht das Modell; Bauteile sind am Modell und über Tasten auswählbar. Im Untersuchungsabschnitt erfasst ein passender Bauteilklick den zugehörigen noch offenen Befund. Alle Antworten sind mit Tab und Enter erreichbar. Pfeiltasten drehen das fokussierte Modell, +/− wechseln den Zoom, Home setzt die Ansicht zurück. Kleine Displays zeigen die benötigten Befunde zusätzlich direkt bei der Diagnosefrage. Touch-Tasten sind mindestens 44 × 44 CSS-Pixel groß.

## Tests

Aus diesem Ordner mit Node.js 20 oder neuer:

```bash
npm test
```

Die Kern- und Modelltests benötigen keine NPM-Pakete. Sie prüfen alle sechs Lösungswege, fehlende Sicherheitsvorbereitung und Schrittfolgen, externe Fälle ohne künstliche ESD-Sperre, Ergebnisprüfung, Hinweise, wiederholte Antworten, Grenzen der Punkte, Neustart, Sprachvollständigkeit und erreichbare Antwortpositionen. Die Modelltests prüfen Fehlergeometrie, RAM-Bestückung, OSD-Quelle, Auswahl, Pixelbudget, Pointer-Abbruch und den Fall ohne Canvas-Kontext.

**Echte Browserprüfung ohne Installation:** Über HTTP [tests/browser-runner.html](tests/browser-runner.html) öffnen und die Prüfungen starten. Der Runner lädt die echte Lernseite in einem gleichursprünglichen Iframe. Er prüft die Oberflächenabläufe und responsive CSS-Layouts in diesem Browser; er ersetzt keine reale iPhone-/Safari-Abnahme.

**Automatisierte Browserprüfung mit Playwright:**

```bash
npm install --no-save --package-lock=false playwright
npx playwright install chromium webkit
npm run test:browser
```

Der Node-Runner startet einen lokalen Server selbst. Details zu Umgebungsvariablen stehen am Anfang von `tests/browser.test.cjs`. Fehlende Browser-Binaries werden ausdrücklich als nicht geprüft gemeldet; sie dürfen nicht als bestandene UI-Tests ausgegeben werden.

## Fachliche Grundlage

Abruf für diese Fassung: 06.12.2026. Die konkreten Fälle, Zahlen und Bewertung sind eigene Lehrbeispiele; Herstelleranleitungen begründen die Prüf- und Schutzregeln.

- [ASUS: No Power / No Boot / No Display](https://www.asus.com/support/faq/1042632/) — getrennte Prüfung von RAM, Grafikversorgung, Grafikausgang, Monitorquelle und Signal-Kabel.
- [ASUS: Q-LED](https://www.asus.com/support/faq/1042678/) — Diagnosebereiche und weitere Prüfschritte; eine LED isoliert nicht jede mögliche Ursache.
- [Dell: Electrical Safety und ESD](https://www.dell.com/support/kbdoc/en-us/000137973/safety-precautions-when-working-with-electrical-equipment) — Trennen, ESD, Kantenkontakt und sichere Ablage.
- [Dell: Safety when replacing components](https://www.dell.com/support/kbdoc/en-us/000175301/safety-precautions-while-replacing-components-in-dell-device) — Vorbereitung vor Innenarbeiten und ESD-Potentialausgleich.
- [CORSAIR: PSU cable compatibility](https://www.corsair.com/us/en/explorer/diy-builder/power-supply-units/are-psu-cables-universal/) — Modularleitungen sind nicht allein wegen ähnlicher Stecker austauschbar.

Keine Anbindung an Produktivdaten, keine Hardware-Erkennung, kein Score-Upload und keine externen Schrift- oder Script-Abhängigkeiten. Quellenlinks werden erst bei bewusstem Öffnen aufgerufen.
