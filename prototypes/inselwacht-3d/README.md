# Inselwacht 3D · Rette das Ei

[Handy-Vorschau](https://prototype-inselwacht-3d.wuesten-bogen-app.pages.dev/prototypes/inselwacht-3d/)

Baue mit 30 Talern eine Verteidigung zwischen dem Rex und dem Ei. Drei goldene Wege durchziehen das Feld. Der Rex sucht vor jedem Anlauf die schwächste Stelle. Eine einzelne Lage lässt ihn passieren. Der äußere grüne Bereich ist für die Abstützung gedacht. Versuche nach dem ersten Sieg, mit weniger Talern auszukommen.

## Bedienung

- Tippen oder klicken setzt einen Block. Auf denselben Block tippen erhöht den Stapel bis auf vier Lagen. Abbau erstattet den obersten Block. Der gebogene Pfeil macht auch das Leeren rückgängig.
- Ziehen dreht und neigt die Kamera. Zwei Finger oder das Mausrad zoomen. Die Lupe zeigt beim Bauen das Feld von oben. Das Fadenkreuz bringt dich zurück zur Übersicht.
- Angriff testet den Entwurf. Das Tempo lässt sich bis zum Ende umschalten. Zeitlupe startet einen neuen Lauf mit gleichem Bauplan. Umbauen stellt die Mauer wieder her.
- 1 bis 4 wählen Werkzeug oder Material, Z macht eine Aktion rückgängig, R setzt die Kamera zurück. Die Leertaste startet und beendet einen Versuch.
- Der Bestwert gilt bis zum Neuladen. Kein Spielkonto, keine Datenbank, kein importierter Spielstand.

## Modell und Grenzen

Erste Mission auf einem dreidimensionalen 5×5-Raster. Der Rex wählt eine von drei geraden Anlauflinien. Ein Schichtenmodell bewertet Sockel, Schulterhöhe, Überlast, seitliche Verbindung und Stützung in Stoßrichtung. Der Rest des Ansturms wirkt auf die nächste Mauer. Die Spielwerte sind frei gewählt. Godot simuliert abgelöste Teile als RigidBody3D mit Schwerkraft und Bodenkontakt. Die Trefferentscheidung erfolgt in plan.gd. Trümmer können den Ausgang weder nachträglich ändern noch das Ei zerstören. Kein vollständiger Tragwerkslöser. Die Zeitlupe wiederholt die Entscheidung, die Bewegung einzelner Splitter kann abweichen.

Die 2D-Prüfungen laufen getrennt. Das Webspiel nutzt die bestehende, einsträngige Godot-Laufzeit in /das-wehr/ mit WebGL 2 und gzip. Es greift auf keine V53-Spieldaten zu. In Godot 4.7.2 direkt project.godot öffnen oder im Projektverzeichnis ausführen.

```sh
godot --headless --script test.gd
godot --headless --script scene_test.gd
python3 pack.py
godot --headless --main-pack insel3d.zip --quit-after 10
```

Der Browserlauf im Pull Request verwendet die echten Web-Dateien des Repositories und simulierte Berührungen in Chromium. Auf echten Geräten bleiben die Touch-Präzision, Abstände am Displayrand, Laufzeit, Wärme und Audiowiedergabe zu prüfen. Empfohlen sind Safari auf iOS sowie Chrome auf Android, jeweils in beiden Ausrichtungen.
