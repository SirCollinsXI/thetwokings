# JARVIS · Vom Prototyp zur Veröffentlichung

Für jeden neuen Prototyp halten wir einen Nutzerweg, ein messbares Ziel und eine feste Kennung im zugehörigen Pull Request fest. Eine Kennung gehört zu einem Entwurf und bleibt für dessen Nachtests erhalten.

## Vor der Veröffentlichung

Im Stammverzeichnis des Projekts mit Node.js ausführen.

```sh
node scripts/jarvis-review.cjs jarvis-zeitstrahl-v1
node --test jarvis/*.test.cjs jarvis/blocks/*.test.cjs scripts/jarvis-review.test.cjs
```

Der erste Aufruf erzeugt einen Markdown-Prüfbogen für die PR-Beschreibung. Für den nächsten Prototyp eine neue, eindeutige Kennung einsetzen. Alle fünf festen Perspektiven und fünf zusätzliche Perspektiven aus dem Pool prüfen. Die Zusatzfragen werden anhand der Kennung gemischt und ohne Wiederholung ausgewählt. Die Auswahl einmal im PR festhalten. Bei einem Fehler bleiben Fragen und Kennung bestehen. Der zweite Aufruf prüft den CPU-Kern, die Blockwerkstatt, die Zeitleistendaten und das Auswahlverfahren. Für die Bedienung sind zusätzliche Browserprüfungen nötig.

1. Pro Perspektive eine Beobachtung, eine Entscheidung und das Ergebnis des Nachtests vermerken. Die Beispielfragen beziehen sich auf den TTK-8. Die Prüfschritte an den jeweiligen Prototyp anpassen und den alten Weg als Regressionstest erhalten.
2. Fehler bei Funktion, Verständlichkeit oder Bedienung korrigieren und am selben Entwurf erneut testen. Eine bestandene Prüfung erfordert keine kosmetische Änderung. Eine offene Freigabehürde bleibt offen.
3. Immer Funktion und Fehlerfall, DE/EN/ZH, Mobilbreite, Tastatur, Hell/Dunkel, Datenschutz und betroffene Bestandswege prüfen. Simulation und echte Hardwarebelege getrennt angeben. Bei Speicheränderungen mindestens einen alten Stand prüfen.
4. Vor dem Zusammenführen die getestete Revision, den Vorschau-Link, relevante Prüfungen und den Freigabestand abgleichen. Nur das freigegebene Paket veröffentlichen. Der Zeitstrahl enthält Schätzungen für einzelne Prototypen. Eine Etappe erst nach überprüfter Veröffentlichung in timeline.js als veröffentlicht kennzeichnen und das tatsächliche Datum eintragen. Für den FPGA-Schritt ist ein belegter Test auf einem Board erforderlich.

## Nach der Veröffentlichung

| PDCA | Nachweis im Pull Request |
| --- | --- |
| Plan | Was soll sich für Besucher verbessern? Einen konkreten Sollwert festhalten. |
| Do | Nutzerweg auf der Hauptdomain mit der veröffentlichten Revision nachspielen. |
| Check | Ergebnis mit dem Ziel vergleichen, Fehlerfall und bestehende Wege mitprüfen. |
| Act | Bestätigte Verbesserung als Prüffall sichern. Abweichung beheben oder mit Grund, Priorität und Abnahmekriterium in die offenen Punkte übernehmen. |

Für offene Punkte eine knappe Liste im PR führen. Vor der Weiterarbeit frühere Einträge und offene PRs abgleichen. Den nächsten umsetzbaren Punkt in einem eigenen, kleinen Folge-PR mit Rückverweis bearbeiten. Nach Veröffentlichung den Beleg im Arbeitsplan verlinken. Keine zweite Umsetzung für dieselbe Idee beginnen. Ein benötigtes Gerät, externe Kosten oder eine ausstehende Entscheidung sind ausdrücklich zu kennzeichnen.
