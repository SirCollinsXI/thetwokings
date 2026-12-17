# Inselwirtschaft

Eigenständige Godot-Testszene zum Siedlungsablauf aus [#42](https://github.com/SirCollinsXI/thetwokings/pull/42). Die Testszene lässt sich über `/prototypes/inselwirtschaft/` im Querformat ausprobieren. Für den Webstart benötigt sie die Godot-Laufzeit aus dem Repository. Sie liest und schreibt keine Spielstände.

## Versuch

1. **Schiff stoppen**, sobald vier Stämme an Bord liegen. Der Wald liefert nur den offenen Bedarf an den Kai. Der Maurer baut weiter, der Zimmerer wartet.
2. **Schiff starten**. Drei Lieferungen reichen für drei Häuser. Sobald der Wall steht, hilft der Maurer am Haus.
3. **Haus treffen** und das Schiff wieder anhalten. Die Reparatur wartet auf vier neue Stämme. Mit **Einzelschritt** lässt sich der Übergang vom Schiff zum Bau Takt für Takt prüfen. **Weiter** setzt den automatischen Ablauf fort.
4. **Wall treffen** entfernt bis zu drei Steine oder Blöcke. Ist das Dorf fertig, hilft der Zimmerer. Nach zwei vollständigen Reparaturen sind die Reserven erschöpft. Beim nächsten Treffer bleibt die Lücke. **Neustart** setzt die Szene zurück.

Die Mengen sind Testwerte. Der Wald enthält 24 Stämme. Am Wall verbraucht jeder Bauarbeiter höchstens einen Block je Takt, zuerst Erde, dann Stein, dann Eisen. Treffer lösen definierte Schäden aus. Kanonenflug, physischer Einsturz, Speicherung und Einbindung in die 3D-Welt stehen aus.

## Lokal prüfen

Im Verzeichnis `prototypes/inselwirtschaft` mit Godot 4 und Python 3 ausführen.

```sh
godot --headless --script res://tests.gd
godot
python3 pack.py
godot --headless --main-pack dorf.zip --fixed-fps 2 --quit-after 80
```

Der Test prüft die Materialbilanz nach jedem Takt, beide Helferwechsel, angehaltene Fahrten, Wiederaufbau, erschöpfte Lager und die sechs Schaltflächen mit synthetischen Mausereignissen. Für die Webvorschau nach Änderungen `dorf.zip` mit `python3 pack.py` erneut erstellen. Es enthält die vier Laufzeitdateien und den leeren Godot-Klassenindex im Klartext.

Der Pull-Request-Test gleicht das ZIP mit den Quellen ab und prüft Pause, Schiffssteuerung, Einzelschritt und Neustart in Chromium mit simuliertem Touch im Querformat. Für einen lokalen Lauf den Repository-Stamm über `python3 -m http.server 8080 --bind 127.0.0.1` bereitstellen. In einem zweiten Terminal mit installiertem Playwright Core und Chromium `node prototypes/inselwirtschaft/browser.cjs` starten. Ein Test auf einem echten Smartphone steht separat aus.
