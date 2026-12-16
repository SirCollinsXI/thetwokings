# Gezeitenbruch · Paket zum Leuchtturm

Ein Hafenlevel mit zwei wählbaren Wasserständen. `Gezeitenbruch.html` läuft als einzelne Datei im Browser. Es braucht keinen Server, kein Konto und keine externen Assets. Das Spiel speichert keine Daten. Die 3D-Hafenprobe bleibt unberührt.

## Runde spielen

**Ebbe** oder **Flut** startet am linken Kai. Über das Paket laufen, nach rechts springen und die rote Postbox am Leuchtturm erreichen. Drei goldene Marken sind optional.

| Route | Weg |
|---|---|
| Ebbe | Über die Pfähle zu den roten Fähnchen springen. |
| Flut | Die schwimmenden Kisten als Tritt nutzen. Auf der Fähre die Lauftaste loslassen. Am Ende der Fahrt zum rechten Bootsrand gehen und abspringen. |

Die Tide wird vor der Runde gewählt. Ein Wechsel startet die Runde neu. Innerhalb der Runde schwankt der Pegel leicht. Strömung bewegt die vertäuten Kisten, eine Landung drückt sie ins Wasser. Es gibt keinen durchgehenden Gezeitenzyklus. Das Boot legt nach dem Einsteigen ab und wartet am Ziel.

Die Richtung halten und mit dem zweiten Finger springen. Am PC funktionieren Pfeiltasten oder A und D sowie die Leertaste. Esc pausiert, R startet neu. Nach einem Sturz geht es auf dem letzten erreichten Kai weiter. Die Zielkarte bietet eine Wiederholung oder den anderen Weg an.

## Messstand

| Prüfung | Ergebnis |
|---|---|
| Spielkern mit Node.js 24.24.0, `node test.cjs` | Bestanden. Je zehn Startphasen bei Ebbe und Flut. Beide Wege ohne Sturz beendet, alle Plattformen erreicht, beide Fährfahrten bei Flut durchlaufen. |
| Automatisch gesteuerte Runde bei Startphase null | Ebbe 21,37 s, Flut 27,37 s. Optimierte Eingaben, keine Aussage über die Spielzeit beim ersten Versuch auf einem Handy. |
| Sprungfenster, Sprungpuffer, Kistenlast, Strömung und Wiederaufsetzen | In der Simulation bestanden. Der Test vergleicht eine belastete und eine unbelastete Kiste und prüft das Zurücksetzen der Fähre. |
| Gleichzeitiges Laufen und Springen, Abbruch, Fokusverlust, Pause und Neustart | In Node mit nachgebildeten Eingaben und vereinfachter Browseroberfläche bestanden. |
| Chromium und WebKit | Für den konkreten Commit gilt der jeweilige PR-Prüflauf „Gezeitenbruch · mobiles Hafenlevel“. Die Datei allein belegt keinen erfolgreichen Browserlauf. |
| iPhone mit Safari, Android mit Chrome | Beide Geräteprüfungen stehen aus. |

## Browserprüfung wiederholen

Mit installiertem `playwright-core@1.56.1` und passenden Browsern im Modulpfad des Tests nacheinander `node browser.cjs chromium` und `node browser.cjs webkit` ausführen. Der Workflow installiert das Paket separat im temporären Verzeichnis.

Die Prüfung lädt die lokale HTML-Datei und unterbindet HTTP-Aufrufe. Sie prüft Zeichenfläche und Tastenpositionen bei 390 × 844 CSS-Pixeln für Ebbe und 844 × 390 für Flut. Ein einzelner Sprung erfolgt über Playwright-Touch. Bei den vollständigen Durchläufen erzeugt der Test gleichzeitige Pointer-Ereignisse und taktet die Browserbilder mit einer simulierten Uhr. Er verändert weder Position noch Spielstand. Geprüft werden Zustellung, Neustart und Fehler im Seitenskript. Diese Prüfung misst weder Bildrate noch Eingabeverzögerung auf echter Hardware.

## Abnahme auf echten Handys

Je Gerät Modell, Betriebssystem und Browserversion festhalten. Beide Wege in Hoch- und Querformat ohne Erklärung spielen lassen. Pro Runde Zeit bis zur Zustellung, Stürze und unklare Stellen notieren.

1. Erkennt die Person das Paket, den ersten Landepunkt und die Richtung ohne Hilfe?
2. Lassen sich Laufrichtung und Sprung mit zwei Fingern gleichzeitig steuern? Bleiben die Landeflächen frei, auch bei eingeblendeter Browserleiste?
3. Behält die Figur ihre Position auf Kiste und Fähre? Bleiben die Bilder bei Fahrt und Absprung flüssig?
4. Nach einem Sturz, einem App-Wechsel und einem Neustart dürfen keine Tasten hängen bleiben.
5. Beobachten, ob die Person nach der Zustellung freiwillig erneut startet oder den anderen Weg ausprobiert.

Weitere Level und eine Store-Fassung bleiben bis zu diesen Tests offen.
