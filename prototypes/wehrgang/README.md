# Inselwacht 3D · Der Wehrgang

[Browserprobe öffnen](https://thetwokings.de/prototypes/wehrgang/)

Der Wanderer will vom blauen Turm zur roten Fahne. Die Post muss unter der Verbindung hindurch oder vorher schon am anderen Ende der Straße ankommen. Beide Ziele zählen, die Reihenfolge ist frei.

## Handy

- Tippen baut oder stapelt. Mit einem Finger die Kamera drehen, mit zwei Fingern zoomen. Das Raster zeigt die Stapelhöhen von oben. Das Fadenkreuz stellt die Ausgangsansicht wieder her. Das Fragezeichen zeigt die Regeln.
- 24 Taler stehen zur Verfügung. Erde kostet 1, Stein und Holz je 2, Eisen 4. Abbau erstattet den Preis. Durch Beschuss verlorenes Material bleibt verbraucht.
- Der Pfeil nimmt Schritte zurück, auch den Schuss und die Fahrt. „Zum Bauplan“ holt nach dem Versuch den Stand vor der ersten Bewegung oder dem Beschuss zurück. Beim Neuladen beginnt ein neuer Versuch. Kein Konto, keine Speicherung auf einem Server.
- Auf dem Rechner sind Ziehen und Mausrad möglich. 1 bis 6 wählen die Werkzeuge. P rangiert, D fährt durch, Leertaste startet den Wanderer oder schaltet bei Bewegung die Zeitlupe um. F feuert, Z macht rückgängig, Y wiederholt den Schritt, M öffnet die Missionen und R setzt die Sicht zurück.

## Freies Spiel und geführte Missionen

Das Menü oben links bietet freies Bauen und drei zusätzliche Ziele. Ein Wechsel startet eine frische Runde. Die Prüfung wertet den tatsächlichen Weg des Wanderers aus. Ein geparktes Auto unter einer benutzten Brücke zählt deshalb als Brückenweg. Selbst wenn ein Sonderziel offen bleibt, behältst du den normalen Sieg für beide Figuren.

- [Zum Neigungstest mit fertigem Turm](https://thetwokings.de/prototypes/wehrgang/#plan=AABYEiHqKyN6mV). „Kippen“ auswählen. Die Umrisse zeigen die Landung. Türkis heißt, dass die Straße frei bleibt. Orange warnt vor einem Hindernis. Ein Tipp auf den Turm genügt.
- Optional auf „Handy neigen“ tippen, Sensorzugriff erlauben und das Gerät kurz ruhig halten. Erst nach dem Pfeil um etwa 20 Grad in die angezeigte Richtung neigen und einen Augenblick halten. Nach dem Kippen endet die Messung. Erneutes Tippen auf die Sensortaste bricht ab. Die Werte werden nur während der Aktion lokal ausgewertet. Bei mehreren Türmen hat pro Richtung der Turm an der Hauptquerung Vorrang. Die direkte Auswahl per Finger bleibt möglich.
- Über das Teilen-Symbol lässt sich der aktuelle Aufbau als kurzer Link mitnehmen. Der Link enthält Blöcke, Verbindungen und Materialverlust im URL-Fragment. Bei einem neuen Versuch stehen die Figuren wieder am Start. Die Auswertung beginnt von vorn. Beim Öffnen prüft das Spiel die Prüfsumme, Abmessungen, Materialien, Verbindungen, Stützen und das Budget. [Start mit zwei Dachstufen](https://thetwokings.de/prototypes/wehrgang/#plan=AABYBojX) und [Start mit fertigem Steg](https://thetwokings.de/prototypes/wehrgang/#plan=AABYEiHrHzH6ds).

## Drei Experimente

1. **Autodach.** Neben dem blauen Turm liegt schon Erde. Setze gegenüber neben dem roten Turm einen weiteren Block, direkt rechts von der Straße. Drücke „Parken“, dann „Wanderer“, dann „Durchfahrt“. Versuche es in anderer Reihenfolge. Die gelben Punkte zeigen einen gefundenen Weg.
2. **Kippbrücke.** Setze auf die vorhandene Erde vier Steine. Wähle „Kippen“ und tippe den Stapel an. Die unteren beiden Lagen bleiben stehen. Der Rest kippt zur Straße. Halten die oberen drei Blöcke zusammen, ergibt sich ein begehbarer Steg. Der gleiche Aufbau aus loser Erde versperrt die Straße.
3. **Belastungsprobe.** Beschieße die soeben gebaute Brücke vor dem ersten Start. Welche Stelle fehlt? Gehe zum Bauplan zurück und versuche es mit einer zweiten Stütze, die vor dem Kippen auf der anderen Seite der Straße gebaut wurde. Oder wähle Eisen an der Trefferstelle.

Eine Krone gibt es für beide Ziele. Eine weitere für höchstens zehn Taler bei den Tests. Die dritte gibt es, wenn vor jeder Fahrt und jedem Fußweg ein Pfeiler getroffen wurde und der Aufbau danach unverändert bleibt. Die Kanone ist optional. Die Lösung wird anhand der Wege und der Konstruktion geprüft, es gibt keine Liste zugelassener Baupläne.

## Spielmodell und Grenzen

Die Insel ist eine Godot-3D-Szene. Die Wegsuche auf der Oberseite der Blöcke arbeitet in vier Richtungen mit maximal zwei Höhenstufen pro Schritt. Auf der Fahrbahn darf der Wanderer nur über eine erhöhte Fläche, auch das geparkte Dach zählt. Die Post prüft ihren gesamten Fahrweg mit 1,65 Länge und 1,55 Höhe. Ihre Spur und die Schussrichtung sind fest. Die Aktionen laufen nacheinander.

Das Strukturmodell rechnet in diskreten Zellen. Ein Turm aus vier oder fünf Blöcken dreht sich über seinen Sockel zur Mitte. Beim Schwenken bestimmen Gewicht und Trägheit die Winkelbeschleunigung. Stein, Holz und Eisen bilden beim Auflegen feste Verbindungen, Erde trägt nur von unten. Ohne Stütze fällt eine verbundene Reihe gemeinsam, der liegende Steg kann die Straße blockieren. Der Schuss trifft links die zweite Lage, ersatzweise die erste. Kleine physikalische Splitter sind ein kurzlebiger Effekt. Dauernd wirksam sind die verbliebenen Bauklötze. Dies ist ein vereinfachtes Spielmodell mit festem Kippgelenk. Freie Bruchmechanik, Fahrzeuglenkung und eine allgemeine Statiksimulation sind nicht enthalten.

## Technik

Das Projekt lässt sich mit Godot 4.7.2 öffnen. Im Ordner laufen die Prüfungen mit folgenden Befehlen.

```sh
godot --headless --path . --script test.gd
godot --headless --path . --script scene_test.gd
godot --headless --path . --script blueprint_test.gd
node tilt_test.cjs
python3 pack.py
godot --headless --main-pack wehrgang.zip --quit-after 10
```

Der Webstart nutzt die vorhandene Godot-Laufzeit unter /das-wehr/ mit WebGL 2 und ein eigenes deterministisches ZIP. Zum Testen den Repository-Stamm über HTTP bereitstellen. Die Browserprüfung nutzt im Modus ?qa=1 die projizierten Positionen der Schaltflächen und sendet Touch-Ereignisse. Echte Mobilgeräte bitte gesondert testen. Die Nestschutz-Mission, V53 und deren Spielstände bleiben getrennt.
