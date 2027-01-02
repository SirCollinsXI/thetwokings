# Wilde Blutlinien · Holstein

Die bisherige [Zuchtansicht](../wilde-blutlinien/index.html) und der neue [3D-Hof](../wilde-blutlinien/hof/index.html) teilen sich dieselbe Vererbung aus `herd.js`. Beide laufen direkt im Browser. Es gibt keine externen Abhängigkeiten, keine Anbindung an die Startseite und keinen Zugriff auf bestehende Spielstände. Die laufende Partie endet beim Neuladen.

## Spielprobe

Drei Anpaarungen führen von der Stammkuh zur dritten Tochtergeneration. In jeder Generation stehen vier neue Bullen zur Auswahl. Die Prognose zeigt das gerundete Elternmittel pro Zuchtwert. Die Sicherheit bestimmt die mögliche Streuung. Nach einem Zeitsprung zur ersten Laktation erhält die Tochter acht sichtbare lineare Merkmale. Ihre Einstufung ergibt sich aus den Abständen zum jeweiligen Spielideal. Der Tipp des Spielers hat nur Einfluss auf die Trefferzahl.

Alle Namen, Werte, Sicherheiten und Einstufungen sind fiktiv. Die vereinfachte Bewertung dient dem Spiel. Sie bildet kein offizielles Zuchtverfahren ab.

## Automatische Prüfung

`node scripts/test-holstein.mjs` lief mit Node.js 24.24.0 erfolgreich durch.

| Prüfung | Ergebnis |
| --- | --- |
| Alle 64 Bullenfolgen je Saison | Saison 1 hat 10 Gewinnwege, Saison 2 hat 3. |
| Vererbung und Herdbuch | Mutter und Vater stimmen. Elternwerte bleiben unverändert. Prognose und Streuung liegen in den vorgesehenen Grenzen. |
| Merkmale und Einstufung | Jeweils zwei Merkmale pro Bereich auf der Skala 1–9. Die Punktzahl entspricht 90 abzüglich 3 je Schritt Abstand vom Ideal. |
| Ablauf mit simulierten DOM-Elementen | Sieg, Niederlage, Gleichstand beim Tipp, falsche Tipps ohne Wertungsänderung, Wiederholung, Saisonwechsel und Neustart bestanden. |

## Im Browser nachspielen

1. In Saison 1 nacheinander Deich I, Klint II und Flut III wählen und jeweils anpaaren. Nach dem Zeitsprung zuerst Körper, dann Euter und zuletzt Milchtyp oder Fundament antippen.
2. Die dritte Generation erreicht in der Reihenfolge Milchtyp, Körper, Fundament und Euter **84 / 90 / 84 / 90**. Das Herdbuch enthält vier Tiere. Drei richtige Tipps werden gesondert angezeigt.
3. Die Saison wiederholen und dreimal die Nord-Linie wählen. **81 / 84 / 78 / 78** verfehlt das Ziel. In die zweite Saison wechseln und einen Neustart bestätigen. Im Herdbuch darf nur Alma verbleiben.

Die automatischen Tests simulieren Teile der Oberfläche. Auf echten Geräten sind die Lesbarkeit der Merkmalsleisten und die Bedienung von Herdbuch, Schließen und Neustart in iPhone/Safari und Android/Chrome noch zu prüfen. Für die Spielabnahme bleibt offen, ob die Trennung von Zuchtwert, Merkmal und Einstufung ohne Erklärung verständlich ist.

## Hof am Deich

In [der Weideansicht](../wilde-blutlinien/hof/index.html) mit WASD oder Richtungstasten gehen und durch Ziehen den Blick ändern. Die Kreistaste stellt die Sicht auf die Kuh wieder her. Tier oder Stammbaum wählen und zwischen Mutter, Vaterangaben und Tochter wechseln. Bei deaktiviertem WebGL bleibt die Planung spielbar und die klassische Ansicht verlinkt.

Sieben Taler reichen für drei Anpaarungen. Nord kostet einen, Klint und Flut jeweils zwei, Deich drei Taler. Für jede offene Anpaarung wird mindestens ein Taler reserviert. Die Zuchtwerte zeigen Elternmittel und Streuung. Die Merkmalsbewertung erscheint erst nach dem Tipp. Der Spielstand existiert nur in der laufenden Ansicht.

* Saison 1 mit Deich, Klint und Flut spielen. Körper, Euter und Fundament tippen. Vor jeder Einstufung im Stammbaum prüfen, dass die vier Noten offen sind. Erwartet sind drei Treffer, ein erreichtes Zuchtziel und keine Resttaler.
* Mit Deich, Deich starten. Für Generation drei bleibt nur Nord wählbar. Saison abschließen und neu starten. Die Budgetgrenze muss eine vollständige Runde erlauben.
* Kameradrehung, Tierwechsel, Tastatur, Abbruch einer Touchbewegung, Fokusrückkehr und Sichtbarkeit des Tiers auf Geräten beurteilen. Ein Browser mit Touchsimulation belegt keine reale Bildrate auf dem Handy.
