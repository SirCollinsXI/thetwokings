# V53: iPhone-Absturz und wiederholter Audio-Neustart

## Gerätebefund vom 29.11.2026

Der Nutzer prüfte die Vorschau `df29a3fa` auf einem realen iPhone: Ton hängt, die Spielfigur läuft kurz los, anschließend meldet der Browser, auf dieser Seite sei wiederholt ein Problem aufgetreten. Der Geräteversuch ist fehlgeschlagen. Die vorherige WebKit-Wiederholung hatte bereits nach der Bewegung keine JavaScript-Antwort mehr geliefert und war beim Pausenmenü-Screenshot abgebrochen. Das ist kein belegter reiner Screenshotfehler.

V53 bleibt ein isolierter Prüfstand. Eine Gerätefreigabe folgt nicht aus grünen Desktop-Browsertests. `main`, Live-Seite und `codex/wehr-v54-handy-web` werden nicht geändert.

## Nachgewiesener Fehlerpfad

1. Beim Eintritt in die Wehr-Spielszene starten vier Wasser-/Umgebungsloops (`west_sound`, `east_sound`, `current_sound`, `creek_sound`). Der Walker hat kein separates Footstep-System.
2. `wehr._physics_process` setzt in jedem Physiktakt den `stream_paused`-Wert von sechs Audioplayern und synchronisiert zusätzlich die Dialogpause. Gleichbleibende Werte sind dabei üblich.
3. In Godot **4.7.2-stable** leitet `AudioStreamPlayerInternal::set_stream_paused` die Sample-Pause separat weiter. Der Zustandsvergleich im normalen Stream-Pfad schützt diesen zweiten Aufruf nicht. `AudioDriverWeb::set_sample_playback_pause` delegiert unmittelbar nach JavaScript.
4. Die ausgelieferte `SampleNode.pause(false)` ruft immer `_unpause()` und `_restart()` auf. Jeder Aufruf erzeugt eine neue `AudioBufferSourceNode` und kopiert den vollständigen PCM-Audiopuffer. Bereits laufende Quellen werden dabei nur getrennt, nicht gestoppt.
5. Beim Ersetzen bleibt zudem der `ended`-Listener an der vorherigen Quelle hängen. Ein verspätetes Ende dieser Quelle kann nochmals die aktuelle Wiedergabe neu starten.

Primärquellen des exakten Engine-Tags:

- [AudioStreamPlayerInternal](https://github.com/godotengine/godot/blob/4.7.2-stable/scene/audio/audio_stream_player_internal.cpp)
- [AudioServer](https://github.com/godotengine/godot/blob/4.7.2-stable/servers/audio/audio_server.cpp)
- [AudioDriverWeb](https://github.com/godotengine/godot/blob/4.7.2-stable/platform/web/audio_driver_web.cpp)
- [JavaScript-Sampletreiber](https://github.com/godotengine/godot/blob/4.7.2-stable/platform/web/js/libs/library_godot_audio.js)

Der Fehler ist mit dem tatsächlich ausgelieferten JavaScript reproduziert. Er ist ein konkreter Mechanismus für Audiostörungen und fortlaufende Allokationen. Ohne iPhone-Crashlog beweist er noch nicht, dass dies die einzige Ursache des Geräteabbruchs ist.

## Gezielte Korrektur

Die neue `engine-1b0e53e05581b69f.js` ergänzt gegenüber der vorigen Touchengine genau **105 Bytes**:

- `pause(enable)` normalisiert boolesche und numerische Werte und führt die Operation nur bei einem Zustandswechsel aus.
- `_restart()` entfernt den bisherigen `ended`-Listener, bevor die Quelle ersetzt wird.

Die Touchkamera-Korrektur bleibt bestehen. Spielpaket, WASM und Apple-Launcher sind unverändert. Beide bisherigen Engines und sämtliche bisherigen Downloadteile bleiben verfügbar. Der Integritätsprüfer erlaubt ausschließlich diese drei exakt abgegrenzten Änderungen gegenüber der Originalengine; alle 150 Sprachaufnahmen und die Speicher-/Laderessourcen bleiben bytegleich.

## Reproduzierbare Wirkungsprüfung

```sh
node scripts/test-wehr-v53-audio.cjs
node scripts/test-wehr-v53-input-bridge.cjs
python3 scripts/check-wehr-v53-assets.py
```

Der Audiotest führt die originale und die aktive `GodotAudio`-Implementierung in einem Web-Audio-Mock aus. Für einen einsekündigen Stereo-Testclip:

| Fall | Vorige Implementierung | Korrigierte Implementierung |
| --- | ---: | ---: |
| Start plus 100 gleiche Fortsetzen-Aufrufe | 101 Quellen / 101 Puffer | 1 Quelle / 1 Puffer |
| 100 gleiche Pause-Aufrufe | 100 Stop-Aufrufe | 1 Stop-Aufruf |
| Echtes Fortsetzen nach einer Pause | Wiederanlauf | Genau 1 zusätzliche Quelle |
| Verspätetes `ended` der ersetzten Quelle | Startet erneut | Keine Wirkung |

Auch numerische `0/1`, der Offset der ersten echten Pause/Fortsetzung, der normale nächste Schleifendurchlauf und das Ende eines Dialogclips werden geprüft. Diese Zähler sind keine Browser-RAM- oder iPhone-Spitzenmessung. Der separate bestehende Zeitversatz bei mehreren echten Pausezyklen wurde nicht pauschal mitkorrigiert.

Die Browserprüfung protokolliert zusätzlich tatsächliche Web-Audio-Puffer-/Quellenerzeugung, Audiouhr und Seiten-Heartbeat in einer laufenden Spielphase sowie während des Gehens. Sie hält keine Listen von Audiopuffern oder -quellen fest. Die Messergebnisse liegen bei den jeweiligen CI-Artefakten; ein physischer iPhone-Wiederholungstest bleibt erforderlich.

## Einordnung bekannter Enginefehler

[Godot #116750](https://github.com/godotengine/godot/issues/116750) beschreibt weitere iOS-Abstürze bei häufigem Sample-Playback. [PR #123996](https://github.com/godotengine/godot/pull/123996) enthält umfangreichere Sample-Treiberkorrekturen für Godot 4.8. Diese Berichte stützen den Untersuchungsbereich, ersetzen aber nicht den oben reproduzierten konkreten Pfad. Das ältere Worklet-Pooling aus [PR #107948](https://github.com/godotengine/godot/pull/107948) ist bereits in unserem Export vorhanden und wurde nicht erneut als vermeintlicher Fix eingebaut.
