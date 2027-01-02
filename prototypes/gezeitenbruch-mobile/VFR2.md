# Gezeitenbruch · VFR 2.4 — Feel the Physics

## Probefahrt

[In Thann starten](./VFR.html?lang=de&enter=scenic&godot=1) · [Bei Pete abstimmen](./VFR.html?lang=de&enter=scenic&pit=1) · [Kurvenvergleich ansehen](./VFR2-Kurvenvergleich.mp4)

Der Film zeigt zwölf Sekunden derselben simulierten Fahrt. Links zeichnet der Pixelrenderer aus #175, rechts der neue Renderer. Die gemeinsame Bewegung macht Kamerahöhe, Blickführung und Horizont vergleichbar. Die Aufnahme ist stumm. Sie wird beim Spielen nicht geladen.

- Mit dem Auge oder C durch die vier Vorwärtsansichten schalten. Den Spiegel oder B für den Rückblick halten. Im Menü „Lenkung & Helm“ lassen sich Totzone, Empfindlichkeit, Helmneigung bis 35° und Randunschärfe ändern.
- Bei Pete vor der Abfahrt das Fahrwerk auswählen. Alternativ im Streckenmenü unter „Pete“ Setup A und B vergleichen, eine Testfahrt starten oder die Weststrecke wählen. Die Zeiten werden pro Variante und Konfiguration lokal gespeichert.
- Auf der Ideallinie steht Grün für Gas, Gelb für Gas weg, Orange für Vorbereitung, Rot für Bremsen, Blau für den Apex und Violett für den Ausgang. Bei drei sauberen Kurven in Folge erscheint die Tasse. Antippen aktiviert acht Sekunden zusätzliche Hinweise. Die Uhr läuft weiter.
- Am Ziel „Beste Kurve“ öffnen. Eine separate Simulation spielt die Lenk- und Gasbefehle erneut ab. Die Grafik darunter vergleicht Sollspur und gefahrene Linie. Der eigene Geist wird in der Reisefahrt lokal gespeichert. Die Aufzeichnung ist auf zehn Minuten begrenzt.
- Die letzte Gondel ist eine optionale Vier-Minuten-Wertung. Bei Verspätung ist die Aufgabe verfehlt, die Geschichte geht weiter. Die Originalfahrten für die Ranglisten v2 und v3 bleiben getrennt.

## Technik

Das 120-Hz-Modell in vfr-core.js führt die Simulation für die Reise. Die Daten für Masse, Radstand und Übersetzungen stammen aus [Hondas RC36-Tabelle](https://global.honda/jp/news/1990/2900220v.html). Das Drehmoment ist eine Näherung für die [Exportversion](https://www.2ri.de/Bikes/Honda/1990/VFR750F?part=Doc). Reifen, Dämpfung, Fahrergewicht, Kontaktgeometrie und die sechs Kurvenradien sind Spielparameter. Godot 4.8 verarbeitet Straßenmesh, Perspektive, Federimpulse und Oberflächen. Der WebGL-Ausfall führt zur Pixelansicht. Die Spielphysik läuft dabei weiter.

Die Route ist eine verdichtete Spielwelt. Die Westvariante verändert die Autobahnkulisse, Verkehr und Seitenwind. Der Verkehr nutzt feste Einfahrpunkte, danach Abstandsregelung, Zieltempo und Spurentscheidungen. Die Linie prognostiziert freie Korridore. Sie blendet bei erkannten Blockaden ein Stoppsignal ein. Es gibt keine Garantie für konfliktfreie Manöver.

Der lokale Audiomischer verwendet die bestehende V4-Bank und zwei kurze, bearbeitete ElevenCreative-Samples vom 28.12.2026 für Knie und Ellenbogen (PNuTnx52z3Im0SIsiyEt und C2JrtUrBEA6G0MpgwSrf). Metallkontakt, Fahrtwind, Gegenüberholungen, Hall und Espresso werden getrennt gemischt. Keine Musikänderungen. Die Bilder aus #175 bleiben unverändert.

Der Slalom übernimmt verstellbare Eingaben, Linienführung, Neigung, dynamische Perspektive, lokalen Geist und fünf Zeitabschnitte. 16 Tore, zwei Sekunden je Fehltor. Bei reiner Schussfahrt werden im Test acht Tore verpasst.

## Messprotokoll vor 2.3.1

Die Zeiten sind reproduzierbare Eingabeprofile, keine menschlichen Rekorde. Bewertet werden Rohzeit plus 6 s pro Kontakt, 5 s pro verfehlter Kurve und 2 s beim Eintritt in den Randbereich.

| Profil | Fahrt in s | Strafen in s | Gesamt in s | Sauber | Kontakte |
|---|---:|---:|---:|---:|---:|
| Vollgas geradeaus | 199,72 | 76 | 275,72 | 0/6 | 6 |
| Einstieg | 274,65 | 0 | 274,65 | 6/6 | 0 |
| Kontrolliert | 238,83 | 0 | 238,83 | 6/6 | 0 |
| Ideallinie | 182,70 | 0 | 182,70 | 6/6 | 0 |
| Aggressiv | 146,55 | 48 | 194,55 | 0/6 | 3 |
| Experte | 169,46 | 0 | 169,46 | 6/6 | 0 |

Vorher kam das Vollgasprofil nach 185,92 s an, die kontrollierte Fahrt bei 165 km/h Zieltempo auf der Geraden und 78 km/h vor den Kurven nach 237,03 s. Jetzt liegt die kontrollierte Fahrt 36,89 s vor Vollgas. Der Abstand zum Einsteiger beträgt nur 1,07 s. Diesen Wert bei echten Fahrten erneut prüfen.

### Reproduktion im Spielordner

- `node test.cjs` einschließlich `dynamics-test.cjs` prüft unter anderem die sechs Fahrten, 30/60/120-Hz-Eingabebündel, Apex, Wiederüberholen, 280 neben 130 km/h, Federung, Kontakte, Espresso, Speicherung und Ranglisten.
- `node browser.cjs chromium` und `node browser.cjs webkit` prüfen die Kampagne einschließlich Kamera, Audio, Slalom und Millisekundenmessung der Reflektoren im Pixelrenderer.
- `node godot-test.cjs chromium` prüft das optionale Laden, Bildbestätigung und den WebGL-Ausfall. `node optics-test.cjs chromium` prüft 50, 100, 130, 150, 180, 200 und 225 km/h an fünf aufeinanderfolgenden Pfosten. Dabei werden Position und Tempo auf einem virtuellen Prüfstand vorgegeben. Die fahrdynamische Gegenprobe erfolgt separat mit `post-test.cjs`. Alle 70 Kombinationen lagen unter 2 % Abweichung. Größte Abweichung rund 0,51 % bei 130 km/h. Beide Rückblicke verwenden den gemeinsamen Spiegelrenderer.
- `node pit-test.cjs chromium` prüft fünf mobile Layouts, schnelle Ansichtwechsel, zwei gleichzeitige Eingaben, Probefahrt, Wiedergabe und Neustart. Lokaler Chromium-Lauf mit eingebundenen Dateien und stummer Wiedergabe etwa 180–192 ms bis zum Ladeereignis, 9,54 MiB gemeldeter JS-Heap nach dem Neustart und rund 55 kB lokaler Speicher. Einzelmessung, ohne GPU-Speicher und ohne Gerätebenchmark. Die Vorschau lieferte das optionale Godot-Paket bei einer Einzelmessung in 3,19 s aus.
- Auf echten iPhones und iPads bleiben Safari-Audiofreigabe, Doppeltippen, Komfort in Schräglage, thermische Stabilität und Bildraten über eine ganze Fahrt offen.


## VFR 2.2 — Feel the Speed

- In der Reisefahrt liegen kontrastierende Kies-/Bankettstrukturen alle 6,25 Spielmeter und versetzte Grasbüschel alle 12,5 Meter im Raum. Die gemeinsame Projektion verankert sie auf dem Boden im Pixelrenderer und auf der optionalen Godot-Straße. Am Tunnel, auf Brücken und dem westlichen Viadukt werden sie ausgespart. Bei niedriger Detailstufe oder reduzierter Bewegung bleibt die gröbere Bankettstruktur.
- Der Prüfstand in `post-test.cjs` zählt tatsächliche Kiespixel am rechten Bildrand bei 50/100/150/200/225 km/h und prüft alle vier Vorwärtskameras bei niedriger und hoher Detailstufe sowie die Abwesenheit des Banketts im Tunnel. Die bestehende 50-m-Reflektormessung und Tunnelprüfung bleiben bestehen.
- Bei 100 km/h passiert das Motorrad rund 4,44 Bankettreferenzen pro Sekunde, bei 200 km/h 8,89. Keine Änderung von Tempo, Strecke, Fahrphysik, Kollisionen, Speicherständen oder Ranglisten. Das tatsächliche Geschwindigkeitsgefühl und die Bildrate auf dem iPhone bleiben separat abzunehmen.

## VFR 2.3 — Verkehr und Tunnelklang

In der Reisefahrt verwenden Lkw und Motorräder eigene Vorbeifahrtgeräusche. Bei Pkw bleibt der bisherige Klang erhalten. Die Annäherung steuert Einsatzzeit und Wiedergabegeschwindigkeit, die Fahrspur die Stereoposition. Die zusätzliche Datei lädt beim Freischalten des Tons parallel. Bei Ausfall bleibt die bisherige Vorbeifahrt aus der erweiterten Motorbank verfügbar, bei Ausfall beider Dateien bleibt das gefilterte Rauschen. Im Tunnel bleibt der direkte Fahrtwind bei 90 % Amplitude. Hall und Windschatten sind separate Effekte.

ElevenCreative / ElevenLabs SFX v3, Flow Xuz7dAuwaAfFlr8OqC9P, Datei `vfr-pass.mp3` (24 kHz mono, 80 kbit/s). Ausschnitte mit Hochpass, Pegelanpassung und Ein-/Ausblendung, beim Motorrad zusätzlich Höhenanhebung.

| Fahrzeug | Generation | Rohschnitt ab | Position in Bank | Dauer | Spitzenfenster ab Clipstart |
|---|---|---:|---:|---:|---:|
| Lkw | c7qaKB7gmikJrykCytwX | 0,65 s | 0,10 s | 2,70 s | 1,24 s |
| Motorrad | 6RVmAWYkCY6tjnoBcfOx | 1,92 s | 3,00 s | 2,10 s | 0,92 s |

`node vfr-sound-test.cjs chromium` und `node vfr-sound-test.cjs webkit` prüfen unter anderem das direkte Windsignal mit 44,1 kHz sowie drei Fahrzeugbegegnungen bei 48 kHz mit und ohne Zusatzdatei. Hörtest auf dem iPhone offen.

## 2.3.1 — Lenkung und Traktion in der Reisefahrt

Die Schräglage der Figur kann 60° erreichen. Bisher genügte diese Pose, um selbst auf gerader, trockener Straße den Antrieb zu unterbrechen und Schlupf zu melden. Ab 85 % der verfügbaren Seitenhaftung nähert sich der modellierte Lenkanteil nun weich der Haftgrenze an. Die Anforderung aus Geschwindigkeit und Kurvenradius bleibt ungekürzt. Bei Schlupf oder haftungsbedingtem Tempoverlust unter Gas zeigt die Statuszeile die Haftgrenze und den geglätteten Gaswert an. Verkehrswarnungen und Fahrbahnrand haben Vorrang.

Vergleich in `dynamics-test.cjs` mit einer Sekunde Vollgas, drittem Gang, ohne Verkehr, aus 110 km/h am ersten Scheitelpunkt: voller Lenkeinschlag zuvor 112,42 km/h, jetzt 122,54 km/h. 70 % Lenkeinschlag weiterhin 122,95 km/h. Bei 150 km/h am selben Punkt sinkt das Tempo mit vollem Lenkeinschlag auf 144,80 km/h. Das sind Spielmessungen. Die Kalibrierung ist keine Referenz für reale Motorräder.

Die sechs Profile ergeben jetzt inklusive Strafen 275,72 / 274,65 / 238,38 / 180,93 / 191,55 / 167,43 s in obiger Reihenfolge. Alte lokale Reisefahrtzeiten und Geister bleiben erhalten, sind aber nur bedingt vergleichbar. Die Ranglistenfahrten v2 und v3 verwenden weiter ihre bisherige Physik.

## 2.4 — Feel the Physics

Nur Reisefahrt. Die Simulation behält 120 Hz bei. Spielparameter sind 48 % statische Vorderachslast und 0,53 m effektive Schwerpunktshöhe. Lastwechsel verteilen die Kraftreserve auf beide Räder, der Antrieb nutzt das Hinterrad. Die Bremse fordert zunächst 72 % vorne an und verteilt bei Bedarf um. Der Lenkanteil der Seitenkraft sättigt ab 68 % weich, die Anforderung aus dem Kurvenradius bleibt erhalten. Das Schlupfsignal schätzt den nicht übertragbaren Anteil der Kraft. Raddrehzahlen und eine reale Reifenkurve werden nicht simuliert.

Der erste Lenkimpuls reagiert bei 65 km/h schneller als bei 200 km/h. Loslassen und Gegenlenken bleiben direkt. Profillängswellen und Querfugen erreichen das Hinterrad um den Radstand verzögert. Die Verfolgerkamera folgt der gedämpften Nickbewegung. Die Physik bleibt bei reduzierter Bewegung aktiv, zusätzliche Kamerabewegung und Partikel entfallen.

Der Geschwindigkeitsverlust bei Kontakt folgt der relativen Geschwindigkeit und der seitlichen Überdeckung. Je nach Seite gibt es einen Impuls vom anderen Fahrzeug weg. Das ist eine Spielannäherung mit unveränderter Zeitstrafe von 6 Sekunden je Kontakt. Die beiden Verfolgeransichten nutzen maximal 48 wiederverwendete Partikel für Funken, Kies, Gischt und Schlupf. Reifenrauschen entsteht aus dem bereits geladenen Rauschsignal. Keine neuen Mediendateien.

Prüfungen mit node dynamics-test.cjs und vfr-stages-test.cjs sowie browser.cjs je Browser. Volle Lenkung im 110-km/h-Test ergibt 122,76 km/h, der 150-km/h-Test 144,51 km/h. Zeiten inklusive Strafen in der bisherigen Profilreihenfolge 275,90 / 274,68 / 238,45 / 181,22 / 192,32 / 167,62 s. Alte lokale Bestzeiten und Geister bleiben erhalten und sind eingeschränkt vergleichbar. Die Ranglisten bleiben separat. Bildrate, Wärmeentwicklung und Bediengefühl auf echten Mobilgeräten bleiben offen.
