# Inselwacht

Kurze Bauversuche auf der Vulkaninsel. Einstieg unter `/prototypes/inselwacht/` mit WebGL 2 und einem aktuellen Browser oder nativ mit Godot 4.7.2. Das Spiel hat keine Werbung, Konten oder Käufe.

## Freie Fahrt

[Direkt zu den Wegen](https://prototype-inselwacht-vulkani.wuesten-bogen-app.pages.dev/prototypes/inselwacht/?pfad=bruecke) oder über **Level → Freie Fahrt starten**. In der App öffnet dieselbe Schaltfläche den zweiten Pfad. Am Rechner wechselt **B** zwischen den Pfaden. Die zwölf Verteidigungsaufgaben und ihre Rekorde bleiben unabhängig spielbar.

1. **Die Treppe** führt über fünf Spalten zur hohen Flagge. Der Wanderer schafft zwei Blöcke Höhenunterschied je Schritt, aber keine Wasserlücke.
2. **Nach dem Schuss** übernimmt die zuvor gewonnene Treppe beim Weiterspielen. Ein Schuss vor dem Start verändert den Weg. Die kritische Stelle wird markiert. **Weg ändern** lädt den unbeschädigten Bauplan, den du mit dem zusätzlichen Budget verstärken kannst.
3. **Inselpost** ersetzt den Wanderer durch ein Postauto. Es braucht über die gesamte Strecke eine lückenlose, ebene Straße.
4. **Doppelt hält?** übernimmt die Straße. Zwei Treffer auf dieselbe Stelle können auch einen Stein schwächen. Ein gezielter Materialtausch mit **Abbau** kann die Überfahrt retten.

Im Modell hat jede Spalte eine Höhe zwischen null und fünf. Ein belegtes Feld zählt als begehbare Stütze, das Auto hat keine eigene Fahrwerkssimulation. Für den Treffer zählen dieselben Stützflächen, Materialwerte und Impulse wie auf der Verteidigungsseite. Die freiwillige Speicherung liest weiterhin die beiden bestehenden Schlüssel, Fortschritt und Rekorde von Freie Fahrt kommen als eigener Abschnitt hinzu.

## Erste Runde

Dreimal in die goldene Spalte tippen und **Mauer testen** wählen. Dann einen Block als Stufe davor setzen. Der Wanderer kann zwei Blöcke Höhenunterschied überwinden. Nach einem Durchbruch lässt sich derselbe Versuch noch einmal ansehen oder der unbeschädigte Bauplan ändern. **Abbau** erstattet den Preis des obersten Blocks. Zurück zum Bauen kommt man über die Materialwahl.

Über **Level** lässt sich ein früheres Ziel mit mehr Talern und neuem Material spielen. Nur der erste Erfolg in einer neuen Prüfung erhöht das Budget. Ein Rekord zählt die geringsten Baukosten beim Erfolg. Über **Fortschritt hier speichern** bleiben auf Wunsch freigeschaltete Level und Rekorde auf diesem Gerät. Die laufende Baustelle bleibt flüchtig. Jede Vorschau-Adresse hat ihren eigenen Browserspeicher.

Am Rechner setzen die Tasten 1 bis 5 die Spalte, M wechselt den Baustoff, X schaltet den Abbau um, Z nimmt einen Schritt zurück. Leertaste startet den Versuch. Escape führt zum Bau oder zur Levelwahl.

## Physik und Grenzen

- Seitliche Ansicht mit fünf mal fünf Plätzen. Die festen Simulationsschritte dauern 1/60 s. Masse, Reibung, Stoßübertragung, Kipphebel und die beiden Vulkanprofile stammen aus dem Inselprojekt. Für die kurze Spielrunde sind Impulse und Geschwindigkeiten abgestimmt.
- Stego, Trike und Rex haben verschiedene Impulse. Niedrige Spalten und anliegende Blöcke helfen gegen seitliche Treffer. Die lokale Kippschwelle hängt von Material am Kontakt, Seitenstützen und Höhe der Spalte ab. Über einem zerstörten Block rutscht der Rest der Spalte nach. Trümmer fliegen als Partikel. Freie 3D-Körper, Gebäudedächer und ein geschlossener Käfig sind noch offen.
- Das Floß schießt in berechneten Bögen auf das Ei. Risse schwächen die getroffene Stelle für den nächsten Angriff. In der Vorschau zeigen helle Punkte leichte, rote Punkte schwere Schüsse. Die letzten Aufgaben kombinieren beidseitige Mauern, Ausbruch, Nestschutz und Angriffswellen bis zur Vulkannacht.

## Prüfen

Im Projektordner ausführen.

```sh
godot --headless --path . --script test.gd
python3 pack.py
godot --headless --main-pack insel.zip --quit-after 10
```

Der Browser lädt nur die gemeinsame Godot-Laufzeit aus `/das-wehr/` und das reproduzierbare Klartextpaket `insel.zip`. Beim Austausch der Runtime Dateinamen und Kompatibilität prüfen. V53 und seine Spielstände bleiben unverändert.

Der Workflow prüft die Paketidentität, das Modell unter Godot 4.7.2, Touch-Eingaben im Chromium-Test, Bildschirmdrehung, freiwilliges Speichern, Neuladen und die Rückkehr mit Stein ins erste Level und die gesamte Kampagne bis zum Finale. Danach prüft er den Direktlink, beide Fehlschläge durch Beschuss, den Neuaufbau, den Baustofftausch und beide Fortschritte nach dem Neuladen. Der Android-Job exportiert eine eigenständige ARM64-Test-APK und prüft Signatur und Paketkennung. Er erzeugt für jeden Lauf einen temporären Testschlüssel. Ein neuer Build mit einem anderen Schlüssel ist kein Update über eine bestehende Testinstallation. Keine produktive Signatur, kein Store-Upload.

Offen bleiben insbesondere Temperatur und Bildrate auf echten Geräten, iPhone mit Safari, Android mit Chrome, Installation auf ARM64 und iOS-Export mit Xcode. Beim ersten Anspielen beobachten, ob die Stufe entdeckt wird und jemand freiwillig für einen günstigeren Sieg zurückkommt.
