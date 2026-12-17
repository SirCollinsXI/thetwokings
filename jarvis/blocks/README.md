# Die Dino-Brücke auf dem TTK-8

Prototyp für Folge 02. Im JARVIS-Lernpfad unter A liegt der Einstieg zur [Blockwerkstatt](./index.html). Öffne sie im Browser und ändere die Schaltung. In jedem der acht Bits des Rechenwerks steckt eine Kopie derselben fünf Gatter. Der obere Eingang von Block 05 kann von einem der vier anderen Blöcke kommen. Sein zweiter Eingang bleibt mit Block 03 verbunden.

## Drei Aufgaben

1. Starte die fehlerhafte Schaltung. 5 + 3 ergibt 9. Klicke einmal auf Block 01, um OR durch XOR zu ersetzen. Erst wenn die acht Eingangskombinationen und der Programmablauf stimmen, zählt die Mission. Mit »Weiter« übernimmt die nächste unberührte Mission die funktionierende Schaltung.
2. Finde heraus, warum der Dino bei A = 8 stehen bleibt. Ergänze OUT zwischen ADD 3 und HLT. Der Prozessor schreibt A im sechsten und OUT im neunten Takt. Ein direkt geladenes LDI 8 erfüllt die Aufgabe nicht.
3. Das 16-Byte-Spiel liest bei IN den Schieber ein. Stelle nacheinander 3, 8 und 12 ein und warte nach jeder Änderung, bis die Krone gezählt ist. Ein verfehltes Ziel kostet einen weiteren Schleifendurchlauf. »Frei bearbeiten« kopiert das Programm in den freien Modus. Dort kannst du die Zielwerte hinter SUB ändern und am PC verfolgen, wann die Schleife verlassen wird. Die Krone im freien Modus markiert unabhängig davon Feld 8.

| Adresse | Arbeit der CPU | Richtige Eingabe | Erster möglicher Abschluss |
| --- | --- | --- | --- |
| 0–4 | IN, ADD 1, OUT, SUB 4, JNZ 0 | 3 | Takt 15 |
| 5–9 | IN, ADD 1, OUT, SUB 9, JNZ 5 | 8 | Takt 30 |
| 10–14 | IN, ADD 1, OUT, SUB 13, JNZ 10 | 12 | Takt 45 |
| 15 | HLT | – | Takt 48 |

Das Spielprogramm verarbeitet die Eingaben, berechnet die Position und entscheidet über den Sprung zum nächsten Ziel. Der Browser stellt die Küste dar, liest den Regler und zählt die tatsächlich abgeschlossenen Runden. OUT liefert die unteren vier Bits für das Brückenfeld. Die höheren vier Bits bleiben im Register sichtbar.

## Experiment mit der Übertragsleitung

Repariere zuerst Block 01, sodass die Reihe XOR, XOR, AND, AND, OR lautet. Lass den Code der ersten Mission unverändert. Wähle unter „Leitung zu 05“ einen Ausgang. Beim Umstecken beginnt der Prozessor bei Takt 0. Ein erneuter Klick auf denselben Anschluss lässt ihn weiterlaufen.

| Anschluss an 05 | Fälle richtig | 5 + 3 in A | Feld des Dinos | 255 + 1 in 8 Bit | Übertrag |
| --- | --- | --- | --- | --- | --- |
| 01 | 6/8 | 8 | 8 | 0 | 1 |
| 02 | 3/8 | 252 | 12 | 84 | 0 |
| 03 | 6/8 | 4 | 4 | 252 | 0 |
| 04 | 8/8 | 8 | 8 | 0 | 1 |
| Offen | 6/8 | 4 | 4 | 252 | 0 |

**Warum reicht Feld 8 nicht?** Bei Anschluss 01 sehen beide Beispielrechnungen richtig aus. Wähle zweimal „Fehler zeigen“. Die Eingaben 010 und 100 erzeugen beide einen falschen Übertrag. Die Anzeige vergleicht den gemessenen Ausgang mit dem Soll. Die betreffende Tabellenzeile wird markiert. Stecke zurück auf 04. Am selben Eingang stimmt jetzt auch der Übertrag. Starte die CPU erneut.

Diese Auswahl verändert sämtliche acht Bitstellen. Ein offener Eingang ist im Modell logisch 0. Das Einzelsignal aus „Fehler zeigen“ bleibt für den Vergleich sichtbar, bis du ein Bit auswählst oder die Ansicht zurücksetzt.

## Ein Bit Gedächtnis

[Direkt zum Speicherbit](./index.html?lang=de#speicher). Die beiden Ansichten verwenden dasselbe Modell eines D-Flipflops mit Schreibfreigabe. Ein Druck auf den Taktknopf entspricht einer steigenden Flanke. Beim Umschalten von D oder WE allein bleibt Q erhalten.

| Versuch | D vor ↑ | WE vor ↑ | Q nach ↑ |
| --- | ---: | ---: | ---: |
| „Selbst schalten“ öffnen und „Speichertakt“ drücken | 1 | 1 | 1 |
| WE und D ausschalten und takten | 0 | 0 | 1 |
| Nur WE einschalten und erneut takten | 0 | 1 | 0 |

Die Anzeige zeigt die letzten sechs Flanken. Der Eingang D und die Schreibfreigabe WE auf der Platine gelten für den **nächsten** Takt. Der Verlauf zeigt für jede Flanke D und WE direkt davor und den gespeicherten Wert Q direkt danach. Der Handversuch und sein Neustart verändern das Programm nicht.

### Am TTK-8

Repariere für den folgenden Versuch zuerst Block 01 in der ersten Mission. Wähle „Am TTK-8“ und gehe mit „CPU-Takt“ durch das aktuelle Programm. D ist Bit 3 des Registers A, Q ist Bit 3 von OUT. Von rechts ab 0 gezählt hat dieses Bit den Wert 8. Die acht Zellen des Ausgaberegisters übernehmen den Wert von A gemeinsam, wenn der Prozessor OUT ausführt. Sonst halten sie ihren alten Wert.

| Nach Takt | A | OUT | Beobachtung |
| ---: | ---: | ---: | --- |
| 6 | 8 | 0 | D ist 1. Der Dino wartet, Q ist noch 0. |
| 8 | 8 | 0 | OUT ist entschlüsselt. WE ist 1, Q ist weiterhin 0. |
| 9 | 8 | 8 | OUT hat geschrieben. Q ist 1 und der Dino geht auf Feld 8. WE ist wieder 0. |
| 12 | 8 | 8 | HLT hält den Prozessor an. Die Ausgabe bleibt erhalten. |

Im freien Spiel mit diesem Programm testen, ob die Position erhalten bleibt, obwohl A bereits wieder 0 ist.

```asm
LDI 8
OUT
LDI 0
OUT
HLT
```

Der Dino bleibt von Takt 6 bis einschließlich Takt 11 auf Feld 8. In Takt 9 enthält A bereits 0. Erst der zweite OUT-Befehl in Takt 12 holt den Dino auf Feld 0 zurück. „CPU-Reset“ setzt den Zustand der aktuellen Mission zurück. Das unabhängige Handexperiment bleibt dabei erhalten. Beim Neuladen verschwinden beide Taktverläufe. Der Speicherplatz für Code und Schaltung bleibt unverändert.

## Was wird simuliert?

- Der Assembler, die Register, der Befehlsabruf und das Steuerwerk stammen aus dem [TTK-8](../TTK8.md). Für ADD und SUB läuft die Ausführung durch alle fünf gewählten Gatter pro Bit. Bei SUB wird der zweite Operand invertiert und der erste Übertrag auf 1 gesetzt.
- Die Wahrheitstabelle prüft Summe und Übertrag gegen die acht Sollwerte. Bei der korrekten Verdrahtung sind am letzten Gatter OR und XOR gleichwertig, weil die beiden Übertragspfade bei korrekten vorherigen Gattern nie gleichzeitig 1 sind. Eine einzige passende Summe reicht als Test nicht aus.
- A, B und Cᵢ am Schaltbild dienen zum Prüfen eines einzelnen Bits. Die Schalter ändern den Rechenzustand des Prozessors nicht. Die 8-Bit-Zeile zeigt den letzten Rechenschritt oder eine markierte Testrechnung. Beim Test 255 + 1 muss jedes Bit einen Übertrag liefern, das Registerergebnis ist 0 und C ist 1.
- Der CMOS-Inverter ist ein separates vereinfachtes Schaltermodell. Die Taktwahl steuert die Wiedergabe im Browser. Die Werkstatt modelliert keine physikalischen Verzögerungen. Für einen vollständigen Bau im Spiel fehlen noch frei verlegbare Leitungen, ein frei adressierbarer Speicher, Takt- und Steuerblöcke sowie die 3D-Welt.
- Jede Mission hält ihren eigenen Entwurf im Tab. Ein Wechsel der Lerntiefe oder der Sprache erhält den Maschinenzustand. Beim Bearbeiten wird die Ausführung zurückgesetzt. Nur »Speichern« schreibt Code, Gatter und Leitung dieses Entwurfs in den lokalen Platz `ttk-jarvis-blocks-v1`. Alte Entwürfe ohne Feld `wire` verwenden den bisherigen Anschluss 04. Ungültige Werte werden abgewiesen, bevor ein Entwurf im freien Spiel überschrieben wird. Die Hinweise laufen im Browser und benötigen keinen KI-Dienst.

## Prüfweg

Im Projektstamm ausführen.

```sh
node --test jarvis/*.test.cjs jarvis/blocks/*.test.cjs scripts/jarvis-review.test.cjs
node scripts/jarvis-review.cjs jarvis-blockwerkstatt-v1
```

Im Browser zusätzlich alle Missionen, Tastatursteuerung, Sprachwechsel, lokale Speicherfehler, Zurücksetzen und abgeschnittene Bedienelemente in hellen und dunklen Ansichten prüfen. Die drei Aufgaben sind zusammen ein durchgängiger Nutzerweg. Der Zieltermin im Zeitstrahl bleibt bis zur Abnahme bestehen.
