# Gezeitenbruch · Paket zum Leuchtturm

Ein Hafenlevel mit zwei wählbaren Wasserständen. `Gezeitenbruch.html` läuft als einzelne Datei im Browser. Es braucht keinen Server, kein Konto und keine externen Assets. Die Seite merkt sich die Bestzeiten beider Routen und den Goldschal bis zum Neuladen. Sie schreibt nichts in den Gerätespeicher. Die 3D-Hafenprobe bleibt unberührt.

## Runde spielen

**Ebbe** oder **Flut** startet am linken Kai. Über das Paket laufen, nach rechts springen und die rote Postbox am Leuchtturm erreichen. Drei goldene Marken sind optional.

| Route | Weg |
|---|---|
| Ebbe | Über die Pfähle zu den roten Fähnchen springen. |
| Flut | Die schwimmenden Kisten als Tritt nutzen. Auf der Fähre die Lauftaste loslassen. Wenn das gelbe Licht am Bug zum grünen Pfeil wird, zum rechten Bootsrand gehen und abspringen. |

Die Tide wird vor der Runde gewählt. Ein Wechsel startet die Runde neu. Innerhalb der Runde schwankt der Pegel leicht. Strömung bewegt die vertäuten Kisten, eine Landung drückt sie ins Wasser. Es gibt keinen durchgehenden Gezeitenzyklus. Das Boot legt nach dem Einsteigen ab und wartet am Ziel.

Die Richtung halten und mit dem zweiten Finger springen. Der erste Daumen kann dabei zwischen den Pfeiltasten hin und her gleiten. Am PC funktionieren Pfeiltasten oder A und D sowie die Leertaste. Esc pausiert, R startet neu. Nach einem Sturz geht es auf dem letzten erreichten Kai weiter. Die Zielkarte bietet eine Wiederholung oder den anderen Weg an.

## Zweite Runde

* Drei Rauten auf der Fortschrittsleiste zeigen, wo die Marken liegen. Ein kurzer Funkenring quittiert den Fund. Bei Flut kann man auf der zweiten Fähre senkrecht zur Marke hochspringen, während das Boot weiterfährt.
* Am Kai verstecken sich eine Krabbe und ein Seehund. Je nach Wasserstand tauschen sie die Plätze. Beide reagieren auf den Kurier und versperren keinen Sprung.
* Beim Einwurf hält die Zeit sofort an. Das Paket fliegt zur Postbox und der Leuchtturm leuchtet auf. Mit reduzierter Bewegung erscheint die Zielkarte sofort. Ein Neustart ist auch während der Animation möglich.
* Die Zielkarte zeigt die Bestzeit für diesen Weg. Wer bei Ebbe und bei Flut zustellt, trägt den Goldschal. Zweimal dieselbe Route zählt nur einmal. Die drei Marken bleiben eine freiwillige Herausforderung.

## Mit dem eigenen Schatten um die Wette

Nach der Zustellung startet **Gegen Schatten** ein Rennen gegen die eigene Bestzeit auf diesem Weg. **Nochmal** bleibt eine ganz normale Fahrt. Die erste Runde hat keine zusätzlichen Tasten.

1. Erst mit der ersten Bewegung startet der Schatten. Bei Flut beginnen Welle und Kisten in derselben Lage und mit derselben Geschwindigkeit wie beim Bestlauf. Die Fähre reagiert weiterhin nur auf den Spieler.
2. Der helle Kurier zeigt den Bestlauf. Bei Überlappung oder reduzierter Bewegung verschwindet er. Ein weißer Pfeil an der Fortschrittsleiste zeigt seine Position auch außerhalb des Bilds.
3. Die drei Fähnchen vergleichen die Zeiten beim ersten Erreichen des jeweiligen Kais. Ein Sturz löscht keine Zwischenzeit. Das Ziel zeigt den Vorsprung oder Rückstand zur bisherigen Bestzeit.
4. **↻** wiederholt das Rennen. **Pause → Solo weiter** blendet den Schatten ohne Neustart aus. Ein Routenwechsel beendet das Rennen.
5. Je Lauf belegt die Positionsspur 14.400 Bytes im Arbeitsspeicher. Sie startet mit 30 Messpunkten pro Spielsekunde. Nach zwei Minuten halbiert sich die Abtastrate, bei Bedarf wiederholt. Pro Weg bleibt nur der schnellste abgeschlossene Lauf bis zum Neuladen erhalten. Es gibt keine Übertragung.

## Messstand

| Prüfung | Ergebnis |
|---|---|
| Spielkern mit Node.js 24.24.0, `node test.cjs` | Bestanden. Je zehn Startphasen bei Ebbe und Flut. Beide Wege ohne Sturz beendet, alle Plattformen erreicht, beide Fährfahrten bei Flut durchlaufen. |
| Automatisch gesteuerte Runde bei Startphase null | Ebbe 21,37 s, Flut 27,37 s. Optimierte Eingaben, keine Aussage über die Spielzeit beim ersten Versuch auf einem Handy. |
| Sprungfenster, Sprungpuffer, Kistenlast, Strömung und Wiederaufsetzen | In der Simulation bestanden. Der Test vergleicht eine belastete und eine unbelastete Kiste und prüft das Zurücksetzen der Fähre. |
| Gleichzeitiges Laufen und Springen, Abbruch, Fokusverlust, Pause und Neustart | In Node mit nachgebildeten Eingaben und vereinfachter Browseroberfläche bestanden, einschließlich Daumenwechsel zwischen den Richtungstasten bei gehaltenem Sprung. |
| Alle Marken, Ziel und zweite Route | Zwei weitere simulierte Fahrten haben jeweils alle Marken erreicht. Die Zielsequenz wurde in Node getrennt mit vorgegebenen Zielsituationen geprüft. Zeitstopp, schneller Neustart, reduzierte Bewegung, Beibehaltung der besseren Zeit und Freischaltung nach beiden Routen bestanden. |
| Schattenrennen | Vier zusätzliche vollständige Fahrten, insgesamt 26. Bei gleichen Eingaben stimmen die Positionen aller Messpunkte, die drei Zwischenzeiten und die Zielzeit je Route trotz unterschiedlicher Wartezeit am Start überein. Fünf simulierte Minuten mit zweimaligem Verdichten der Spur, Sturz, Pause und Solo-Wechsel bestanden. |
| Chromium und WebKit | Für den konkreten Commit gilt der jeweilige PR-Prüflauf „Gezeitenbruch · mobiles Hafenlevel“. Die Datei allein belegt keinen erfolgreichen Browserlauf. |
| iPhone mit Safari, Android mit Chrome | Beide Geräteprüfungen stehen aus. |

## Browserprüfung wiederholen

Mit installiertem `playwright-core@1.56.1` und passenden Browsern im Modulpfad des Tests nacheinander `node browser.cjs chromium` und `node browser.cjs webkit` ausführen. Der Workflow installiert das Paket separat im temporären Verzeichnis.

Die Prüfung lädt die lokale HTML-Datei und unterbindet HTTP-Aufrufe. Sie prüft Zeichenfläche und Tastenpositionen bei 390 × 844 und 844 × 390 CSS-Pixeln sowie die Zieltasten bei 320 × 568 und 568 × 320. Beide Hauptformate durchlaufen beide Wege in jeweils anderer Reihenfolge. Auf der ersten Route wird zusätzlich gegen den Schatten gefahren. Ein einzelner Sprung erfolgt über Playwright-Touch. Bei den vollständigen Durchläufen erzeugt der Test gleichzeitige Pointer-Ereignisse und taktet die Browserbilder mit einer simulierten Uhr. Er verändert weder Position noch Spielstand. Geprüft werden der Richtungswechsel mit gehaltenem Sprung, die Markenleiste, der Zeitstopp, die Zielanimation, der Goldschal, der Neustart, das Zurücksetzen beim Neuladen und Fehler im Seitenskript. Diese Prüfung misst weder Bildrate noch Eingabeverzögerung auf echter Hardware.

Auf dem Vorschau-Branch prüft Chromium in GitHub Actions zusätzlich die öffentliche Pages-Adresse. Nur wenn die empfangene HTML-Datei bytegenau mit der getesteten Fassung übereinstimmt, wird sie im Browser ausgeführt. Weiterleitungen und zusätzliche Ressourcen werden blockiert. Der Test fährt bei Flut bis zum Leuchtturm und startet das Schattenrennen.

## Abnahme auf echten Handys

Je Gerät Modell, Betriebssystem und Browserversion festhalten. Beide Wege in Hoch- und Querformat ohne Erklärung spielen lassen. Pro Runde Zeit bis zur Zustellung, Stürze und unklare Stellen notieren.

1. Erkennt die Person das Paket, den ersten Landepunkt und die Richtung ohne Hilfe?
2. Lassen sich Laufrichtung und Sprung mit zwei Fingern gleichzeitig steuern? Bleiben die Landeflächen frei, auch bei eingeblendeter Browserleiste?
3. Behält die Figur ihre Position auf Kiste und Fähre? Bleiben die Bilder bei Fahrt und Absprung flüssig?
4. Lässt sich mit einem Daumen die Richtung wechseln, während der andere auf Sprung bleibt? Versteht man das Signal am Bug und den Sprung zur Marke?
5. Nach einem Sturz, einem App-Wechsel und einem Neustart dürfen keine Tasten hängen bleiben.
6. Beobachten, ob die Person freiwillig erneut startet, gegen den Schatten antritt oder den anderen Weg ausprobiert. Im Rennen prüfen, ob der helle Kurier hilft und die Zwischenzeiten verständlich sind.

Weitere Level und eine Store-Fassung bleiben bis zu diesen Tests offen.


## Optionale Bildraten-Diagnose

Die URL mit `?perf=1` öffnen. Während einer laufenden Runde zeigt die Ecke oben rechts die mittlere Animation-Frame-Rate, den längsten Frame-Abstand und die Anzahl der Abstände über 33,33 ms im jeweils letzten mindestens einsekündigen Messfenster. Ohne Parameter bleibt die Anzeige verborgen und die Stichprobenlogik deaktiviert. Pausen, Neustarts und Hintergrundzeit werden nicht in das nächste Fenster übernommen; der letzte Wert bleibt bei Pause/Ziel sichtbar, bis ein neuer Lauf startet. Werte sind Browser-Frame-Abstände (inklusive Scheduling), keine GPU-Zeit oder Eingabelatenz. Es werden keine Daten übertragen oder dauerhaft gespeichert. Die Node- und Browser-Prüfungen verwenden synthetische Zeitwerte zur Funktionsprüfung; sie belegen keine echte FPS auf einem Handy. Für Geräteabnahme je Route und Orientierung die Anzeige während der Fahrt protokollieren.

## Landefeedback auf Wasserplattformen

Ein stärkerer Aufprall auf Kiste oder Fähre erzeugt kurze, nach relativer Landegeschwindigkeit skalierte Pixelspritzer (bis zu sieben kleine Rechtecke, 0,42 s). Nur der jüngste Treffer wird gespeichert; keine Partikelliste, keine Zufallswerte und kein Eingriff in die Kollisions- oder Schattenlogik. Bei reduzierter Bewegung wird der Effekt nicht gezeichnet. Node-Regressionen prüfen harte Landungen auf beiden schwimmenden Plattformarten, weiche Landung, festen Kai und Neustart. Reale Geräte-FPS bleiben separat zu messen.

## Gemeinsame Sprungflanke (Touch und Tastatur)

Ein zusätzlicher Finger oder eine weitere Sprungtaste löst bei bereits gehaltenem Sprung keinen neuen Sprung aus. Erst das Loslassen aller aktiven Sprungeingaben aktiviert die nächste Sprungflanke. Node prüft zwei Touch-Pointer, wiederholte Pointer-Ereignisse, gemischte Tastatur-/Touch-Eingabe und erneutes Drücken; Chromium und WebKit prüfen die Mehrfingerfolge mit synthetischen Pointer-Ereignissen. Die bestehende Touch-/Hardware-Abnahme bleibt separat erforderlich.
