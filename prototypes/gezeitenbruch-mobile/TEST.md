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

## Messstand

| Prüfung | Ergebnis |
|---|---|
| Spielkern mit Node.js 24.24.0, `node test.cjs` | Bestanden. Je zehn Startphasen bei Ebbe und Flut. Beide Wege ohne Sturz beendet, alle Plattformen erreicht, beide Fährfahrten bei Flut durchlaufen. |
| Automatisch gesteuerte Runde bei Startphase null | Ebbe 21,37 s, Flut 27,37 s. Optimierte Eingaben, keine Aussage über die Spielzeit beim ersten Versuch auf einem Handy. |
| Sprungfenster, Sprungpuffer, Kistenlast, Strömung und Wiederaufsetzen | In der Simulation bestanden. Der Test vergleicht eine belastete und eine unbelastete Kiste und prüft das Zurücksetzen der Fähre. |
| Gleichzeitiges Laufen und Springen, Abbruch, Fokusverlust, Pause und Neustart | In Node mit nachgebildeten Eingaben und vereinfachter Browseroberfläche bestanden, einschließlich Daumenwechsel zwischen den Richtungstasten bei gehaltenem Sprung. |
| Alle Marken, Ziel und zweite Route | Zwei weitere simulierte Fahrten haben jeweils alle Marken erreicht. Die Zielsequenz wurde in Node getrennt mit vorgegebenen Zielsituationen geprüft. Zeitstopp, schneller Neustart, reduzierte Bewegung, Beibehaltung der besseren Zeit und Freischaltung nach beiden Routen bestanden. |
| Chromium und WebKit | Für den konkreten Commit gilt der jeweilige PR-Prüflauf „Gezeitenbruch · mobiles Hafenlevel“. Die Datei allein belegt keinen erfolgreichen Browserlauf. |
| iPhone mit Safari, Android mit Chrome | Beide Geräteprüfungen stehen aus. |

## Browserprüfung wiederholen

Mit installiertem `playwright-core@1.56.1` und passenden Browsern im Modulpfad des Tests nacheinander `node browser.cjs chromium` und `node browser.cjs webkit` ausführen. Der Workflow installiert das Paket separat im temporären Verzeichnis.

Die Prüfung lädt die lokale HTML-Datei und unterbindet HTTP-Aufrufe. Sie prüft Zeichenfläche und Tastenpositionen bei 390 × 844 und 844 × 390 CSS-Pixeln. Beide Formate durchlaufen beide Wege in jeweils anderer Reihenfolge. Ein einzelner Sprung erfolgt über Playwright-Touch. Bei den vollständigen Durchläufen erzeugt der Test gleichzeitige Pointer-Ereignisse und taktet die Browserbilder mit einer simulierten Uhr. Er verändert weder Position noch Spielstand. Geprüft werden der Richtungswechsel mit gehaltenem Sprung, die Markenleiste, der Zeitstopp, die Zielanimation, der Goldschal, der Neustart, das Zurücksetzen beim Neuladen und Fehler im Seitenskript. Diese Prüfung misst weder Bildrate noch Eingabeverzögerung auf echter Hardware.

## Abnahme auf echten Handys

Je Gerät Modell, Betriebssystem und Browserversion festhalten. Beide Wege in Hoch- und Querformat ohne Erklärung spielen lassen. Pro Runde Zeit bis zur Zustellung, Stürze und unklare Stellen notieren.

1. Erkennt die Person das Paket, den ersten Landepunkt und die Richtung ohne Hilfe?
2. Lassen sich Laufrichtung und Sprung mit zwei Fingern gleichzeitig steuern? Bleiben die Landeflächen frei, auch bei eingeblendeter Browserleiste?
3. Behält die Figur ihre Position auf Kiste und Fähre? Bleiben die Bilder bei Fahrt und Absprung flüssig?
4. Lässt sich mit einem Daumen die Richtung wechseln, während der andere auf Sprung bleibt? Versteht man das Signal am Bug und den Sprung zur Marke?
5. Nach einem Sturz, einem App-Wechsel und einem Neustart dürfen keine Tasten hängen bleiben.
6. Beobachten, ob die Person nach der Zustellung freiwillig erneut startet oder den anderen Weg ausprobiert.

Weitere Level und eine Store-Fassung bleiben bis zu diesen Tests offen.
