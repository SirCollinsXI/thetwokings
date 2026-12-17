# Inselwacht 3D · Der Wehrgang

[Browserprobe öffnen](https://prototype-wehrgang.wuesten-bogen-app.pages.dev/prototypes/wehrgang/)

Der Wanderer will vom blauen Turm zur roten Fahne. Die Post muss unter der Verbindung hindurch oder vorher schon am anderen Ende der Straße ankommen. Beide Ziele zählen, die Reihenfolge ist frei.

## Handy

- Tippen baut oder stapelt. Mit einem Finger die Kamera drehen, mit zwei Fingern zoomen. Das Raster zeigt die Stapelhöhen von oben. Das Fadenkreuz stellt die Ausgangsansicht wieder her. Das Fragezeichen zeigt die Regeln.
- 24 Taler stehen zur Verfügung. Erde kostet 1, Stein und Holz je 2, Eisen 4. Abbau erstattet den Preis. Durch Beschuss verlorenes Material bleibt verbraucht.
- Der Pfeil nimmt Schritte zurück, auch den Schuss und die Fahrt. „Zum Bauplan“ holt nach dem Versuch den Stand vor der ersten Bewegung oder dem Beschuss zurück. Beim Neuladen beginnt ein neuer Versuch. Kein Konto, keine Speicherung auf einem Server.
- Auf dem Rechner sind Ziehen und Mausrad möglich. 1 bis 6 wählen die Werkzeuge. P rangiert, D fährt durch, Leertaste startet den Wanderer oder schaltet bei Bewegung die Zeitlupe um. F feuert, Z macht rückgängig und R setzt die Sicht zurück.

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
python3 pack.py
godot --headless --main-pack wehrgang.zip --quit-after 10
```

Der Webstart nutzt die vorhandene Godot-Laufzeit unter /das-wehr/ mit WebGL 2 und ein eigenes deterministisches ZIP. Zum Testen den Repository-Stamm über HTTP bereitstellen. Die Browserprüfung nutzt im Modus ?qa=1 die projizierten Positionen der Schaltflächen und sendet Touch-Ereignisse. Echte Mobilgeräte bitte gesondert testen. Die Nestschutz-Mission, V53 und deren Spielstände bleiben getrennt.
