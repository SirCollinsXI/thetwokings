# Wilde Blutlinien · Smaragdküste

Mira trägt dich auf einem 200 Meter langen Weg an der Küste entlang, durch den Wald, über eine Holzbrücke und zum Leuchtturm. Beim ersten Ritt kannst du die Hände vom Gerät nehmen. Die fünf Bodenwellen sind eine Einladung zum Üben. An der Ziellinie siehst du die Zeit und wie oft du aktiv abgefedert hast.

Dieser erste 3D-Versuch hat keinen eigenen Spielstand. Die Tiere, Zeiten und Zuchtlinien aus dem [2D-Ritt](../dino-ritt/) bleiben getrennt. Dort gibt es die Stufen Spaziergang, Abenteuer und Wildtier sowie eine eigene Flugschule.

## Steuerung im Browser

| Bewegung | Maus und Tastatur | Handy oder Tablet |
| --- | --- | --- |
| Spur und Tempo | A/D und W/S. Ohne Eingabe folgt Mira dem Weg. | Linken Kreis seitlich oder vor und zurück ziehen. |
| Sprint | Umschalttaste | Sprint halten oder den Kreis ganz nach vorn ziehen. |
| Körpergewicht | Mit gedrückter linker Maustaste seitlich und vor oder zurück ziehen. Loslassen zentriert den Reiter. | Im Bild ziehen oder vor dem Ritt „Handy neigen“ wählen und kurz ruhig halten. Eine Drehung kalibriert die Neigung erneut. |
| Abfedern | Vor der Welle die Leertaste halten. Kurz vor dem Aufsetzen oder direkt danach loslassen. | „Aufstehen“ halten und bei Grün loslassen. |
| Kamera | Rechts ziehen zum Umschauen. C wechselt zwischen Seite und Verfolgung. | Kamerasymbol für die Seitenansicht. |
| Absteigen und Aufsitzen | E | Schaltfläche über dem Steuerkreis. |
| Pause | Escape | Pausensymbol. Dort kannst du auch neu starten. |

Die Neigung bleibt freiwillig. Erst wenn du „Handy neigen“ antippst, wird der Sensor angefordert. Der Ritt liest die Werte lokal. Nach einer Pause wählst du erneut, ob du mit Neigung weiterspielst. Ton ist beim Start aus.

## Drei Vergleiche

1. Reite die ersten Meter ohne Eingabe. Halte anschließend A oder D gedrückt und lehne den Reiter mit der Maus gegen die Bewegung. Achte auf den zeitlichen Versatz zwischen Reiter und Tier.
2. Nimm einmal die Mitte und einmal den trockenen rechten Rand zwischen Meter 85 und 103. Im Matsch sinkt das Tempo und die Spur wird schwerer zu halten.
3. Überquere die fünf Wellen bei Meter 44, 92, 123, 146 und 177. Vergleiche einen Ritt im Sitzen mit einem Ritt, bei dem du gezielt aufstehst und federst. Bloßes Gedrückthalten zählt nicht.

## Technik

Das 3D-Modell entsteht aus eigenen, prozedural erzeugten Geometrien. Die Füße tasten die Fahrbahn ab. Zwei verbundene Beinsegmente führen die Füße, Trägheit und Dämpfung steuern Körper und Reiter. Die Kamera berücksichtigt die Fensterform. Der Weg ist geführt, die Spurwahl ist seitlich begrenzt. Absteigen zeigt den Übergang in den Stand. Freies Herumlaufen, physische Stürze und bleibende Bodenverformungen sind noch offen.

Im Web läuft die Godot-Fassung aus `ride.gd` mit einem festen Zeitschritt von 1/60 s. Das unabhängige C++17-Modell in `core/ride.hpp` ist der erste Versuch für die spätere TTK-Engine. Der Browser lädt diese C++-Datei nicht. Der Test spielt dieselben Eingaben in beiden Implementierungen ab und vergleicht 16 Zustandswerte für jeden Schritt.

### Lokal prüfen

Im Ordner `prototypes/dino-kueste` mit Godot 4.7.2, Python 3 und einem C++17-Compiler ausführen.

```sh
python3 core/check.py
godot --headless --path . --script scene_test.gd
python3 pack.py
godot --headless --main-pack coast.zip --quit-after 10
```

Der Webstart nutzt dieselbe Godot-Laufzeit wie der Wehrgang unter `/das-wehr/` und den Bewegungssensor aus `../dino-ritt/sensor.js`. Starte den HTTP-Server im Repository-Stamm. Die automatisierten Browserprüfungen stehen in `browser.cjs`. Für den echten Neigungstest auf dem Handy eine HTTPS-Vorschau verwenden.

## Nächste Entscheidung

Vor dem Ausbau der Insel auf dem iPhone und dem Desktop vergleichen, ob die Bodenwellen rechtzeitig erkennbar sind, ob die Maus beim Gewichtswechsel ruhig zurückkehrt und ob Mira in der Kurve gut zu sehen bleibt. Bildrate, Eingabeverzögerung und Ladezeit auf echter Hardware getrennt erfassen. Erst danach über aktive Sturzphysik, verformbaren Schlamm, individuelle Tierreaktionen und eine Einbindung des C++-Kerns entscheiden.
