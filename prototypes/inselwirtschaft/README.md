# Inselwirtschaft

Eigenständige Godot-Testszene zum Siedlungsablauf aus [#42](https://github.com/SirCollinsXI/thetwokings/pull/42). Die Testszene lässt sich über `/prototypes/inselwirtschaft/` im Querformat ausprobieren. Für den Webstart benötigt sie die Godot-Laufzeit aus dem Repository. Sie liest und schreibt keine Spielstände.

[Ideensammlung · Das Dorf nach dem Sturm](IDEEN.md) sammelt sechs offene Vorschläge zu Baumarten, Waldbränden und Stürmen, Bodenpflege, Balkenrettung, Aufgabenwechsel und Ausbildung.

## Ein Wald für mehrere Generationen

Auf der Holzfällerinsel stehen zwölf Bäume. Jeder liefert zwei Stämme. Der Holzfäller arbeitet nur bei Bedarf. Sobald ein Stumpf übrig bleibt, pflanzt die Försterin im grünen Hut dort frühestens im nächsten Takt einen Setzling. Pro Takt schafft sie eine Pflanzung, beginnend beim ältesten Stumpf. Auf der Anzeige siehst du die Zahl der Jungbäume und wann der erste ausgewachsen ist.

Ein Baum braucht **20 Takte** Wachstum, bei normalem Tempo etwa 13 Sekunden. Erst dann fließen zwei neue Stämme in den Waldbestand ein. Ein gestopptes Schiff hält den Wald nicht auf. **Pause** hält die gesamte Simulation an.

Probier den Unterschied aus. Schalte **Aufforsten** direkt nach dem Neustart aus. Sind die drei Häuser fertig, triff sie nacheinander und lass sie jeweils reparieren. Beim vierten Mal reicht das Holz nicht mehr. Schalte **Aufforsten** ein. Die Försterin holt die Pflanzungen nach und das Dorf kann sich erholen. Bereits gepflanzte Bäume wachsen auch weiter, wenn du das Nachpflanzen später abschaltest. Das Material für den Wall bleibt begrenzt.

Über **← Das Wehr** kommst du zurück. Die Dorfsimulation läuft als eigene Szene. Es gibt keinen Spielstandtransfer.

## Weitere Versuche

1. **Schiff stoppen**, sobald vier Stämme an Bord liegen. Der Wald liefert nur den offenen Bedarf an den Kai. Der Maurer baut weiter, der Zimmerer wartet.
2. **Schiff starten**. Drei Lieferungen reichen für drei Häuser. Sobald der Wall steht, hilft der Maurer am Haus.
3. **Haus treffen** und das Schiff wieder anhalten. Die Reparatur wartet auf vier neue Stämme. Mit **Einzelschritt** lässt sich der Übergang vom Schiff zum Bau Takt für Takt prüfen. **Weiter** setzt den automatischen Ablauf fort.
4. **Wall treffen** entfernt bis zu drei Steine oder Blöcke. Ist das Dorf fertig, hilft der Zimmerer. Nach zwei vollständigen Reparaturen sind die Reserven erschöpft. Beim nächsten Treffer bleibt die Lücke. **Neustart** setzt die Szene zurück.

Die Mengen sind Testwerte. Der Wald enthält zu Beginn 24 Stämme. Am Wall verbraucht jeder Bauarbeiter höchstens einen Block je Takt, zuerst Erde, dann Stein, dann Eisen. Treffer lösen definierte Schäden aus. Kanonenflug, physischer Einsturz, Speicherung und Einbindung in die 3D-Welt stehen aus.

## Lokal prüfen

Im Verzeichnis `prototypes/inselwirtschaft` mit Godot 4 und Python 3 ausführen.

```sh
godot --headless --script res://tests.gd
godot
python3 pack.py
godot --headless --main-pack dorf.zip --fixed-fps 2 --quit-after 80
```

Der Test prüft die Materialbilanz nach jedem Takt, beide Helferwechsel, angehaltene Fahrten, Wiederaufbau, erschöpfte Lager, den Neustart nach vollständiger Abholzung, das Nachwachsen über mehrere Generationen und die sieben Schaltflächen mit synthetischen Mausereignissen. Für die Webvorschau nach Änderungen `dorf.zip` mit `python3 pack.py` erneut erstellen. Es enthält die vier Laufzeitdateien und den leeren Godot-Klassenindex im Klartext.

Der Pull-Request-Test gleicht das ZIP mit den Quellen ab und prüft Pause, Schiffssteuerung, Einzelschritt, Neustart und Aufforstung in Chromium mit simuliertem Touch im Querformat. Bei der Veröffentlichung prüft der Test dieselben Eingaben auf TTK. Für einen lokalen Lauf den Repository-Stamm über `python3 -m http.server 8080 --bind 127.0.0.1` bereitstellen. In einem zweiten Terminal mit installiertem Playwright Core und Chromium `node prototypes/inselwirtschaft/browser.cjs` starten. Ein Test auf einem echten Smartphone steht separat aus.
