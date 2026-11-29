# V53: native Kamera- und Spielstandprüfung

Prüfdatum: 29.11.2026. Gegenstand ist ausschließlich V53 mit dem Spielpaket aus
[PR #40](https://github.com/SirCollinsXI/thetwokings/pull/40), Commit
`78e5c2eada1b36351d0b4e92b90b046f9c850dae`, Manifest
`assets-4dcc31991cae3cc4.js`. Der kombinierte Patch behält zusätzlich den
speicherschonenden Launcher aus [PR #41](https://github.com/SirCollinsXI/thetwokings/pull/41).

## Befund

Das unveränderte PR40-Spielpaket wurde mit der vorhandenen nativen Runtime
`4.7.2.stable.official.ed1daf0bf` geprüft. Der Test lädt die echte `wehr.tscn`, den
Autoload `MobileHUD` und den echten `Walker`; er ersetzt diese Komponenten nicht
durch Nachbildungen. Die Touch-Erkennung wird für die native Headless-Umgebung
aktiviert. `Input.parse_input_event()` und `Input.flush_buffered_events()` liefern
die Eingaben durch Godots Eingabesystem. Die Spielerphysik wird angehalten, um
Kamerawinkel unabhängig von Kollisions- und Laufzeitunterschieden zu messen.

Die Fenstergröße 844 × 390 ergibt bei `canvas_items`/`expand` einen logischen
Viewport von 1947 × 900. Der linke Finger gehört dem Joystick, der rechte dem Blick.
Bei abwechselnden Bewegungen beider Finger bleiben die relativen Ereigniswerte
absichtlich falsch: Sie entsprechen dem Wechsel des Index innerhalb von
`changedTouches` im Web-Callback. Die Positionsverfolgung aus PR #40 muss damit
trotzdem korrekt arbeiten.

| Prüfung | Beobachtetes Ergebnis |
| --- | --- |
| Joystickbewegungen zwischen den Blickbewegungen | Keine Änderung des Kamerawinkels |
| Vier Blickbewegungen zu je 22 CSS-Pixeln | −0.11165241897106, −0.22330510616302, −0.33495780825615, −0.44661048054695 rad |
| Erwartung nach 88 CSS-Pixeln | −88 × 1947/844 × 0.0022 = −0.44661042654028 rad |
| Spielstand schreiben und mit `sami_checkpoint.load_slot()` lesen | −0.44661048054695 rad unverändert |
| Auswertung derselben Datei mit dem JavaScript-Parser des Browsertests | −0.4466104805469513 rad |
| Nach Laden: neuer Blickfinger, weitere 82 CSS-Pixel | −0.862770318984985 rad; Winkelprüfung bestanden |

Der reproduzierbare Begleittest prüft zusätzlich das Loslassen beider Finger,
das Laden über die echte Spielszenenfunktion und einen neuen Blickfinger mit
82 CSS-Pixeln Bewegung. Alle Prüfungen verwenden einen frischen Testdatenordner.
Der Test verweigert den Start bei vorhandenen `.save`, `.bak` oder `.new` Dateien.

## Ausführen

Voraussetzungen: Godot 4.7.2, Python 3 und optional Node.js für den unabhängigen
Save-Parser. Die folgenden Befehle werden im Repository-Hauptverzeichnis auf
Linux ausgeführt. Sie schreiben weder Spielpakete noch Nutzerprofile um.

```bash
native_root=$(mktemp -d /tmp/wehr-v53-native.XXXXXX)
python3 - "$native_root/v53.pck" <<'PY'
import importlib.util
from pathlib import Path
import re
import sys

spec = importlib.util.spec_from_file_location("wehr_assets", "scripts/check-wehr-v53-assets.py")
assets = importlib.util.module_from_spec(spec)
spec.loader.exec_module(assets)
directory = Path("das-wehr")
manifest_name = re.search(r'src="(assets-[0-9a-f]+\.js)"', (directory / "index.html").read_text())[1]
manifest = assets.read_manifest(directory, manifest_name)
package = assets.join_asset(directory, manifest["index.pck"])
Path(sys.argv[1]).write_bytes(package)
print(manifest_name, len(package), "bytes")
PY
XDG_DATA_HOME="$native_root/data" DINO_NATIVE_TEST_DATA="$native_root/data" \
  godot --headless --main-pack "$native_root/v53.pck" \
  --script "$PWD/scripts/test-wehr-v53-native.gd"
```

Das Zusammenfügen verwendet ausschließlich die Python-Standardbibliothek und
den vorhandenen Asset-Prüfer. Dieser prüft Hashnamen, Teilgrößen und Gesamtgröße.
Die aktive Manifestreferenz wird aus `das-wehr/index.html` gelesen. Um ausdrücklich
PR #40 zu prüfen, kann `manifest_name` stattdessen auf
`"assets-4dcc31991cae3cc4.js"` gesetzt werden. Das Testergebnis endet mit
`V53 native PASS` und einem JSON-Datensatz; eine fehlgeschlagene Prüfung beendet
Godot mit Status 1.

Unabhängige Auswertung der erzeugten Save-Datei mit der Logik aus dem Browsertest:

```bash
node - "$native_root/data" <<'JS'
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
function files(root) {
  return fs.readdirSync(root, {withFileTypes: true}).flatMap(entry => {
    const target = path.join(root, entry.name);
    return entry.isDirectory() ? files(target) : [target];
  });
}
const targets = files(process.argv[2]).filter(name => name.endsWith('/dino-expedition.save'));
assert.equal(targets.length, 1);
const bytes = fs.readFileSync(targets[0]);
assert.deepEqual(crypto.createHash('sha256').update(bytes.subarray(32)).digest(), bytes.subarray(0, 32));
const key = bytes.indexOf('yaw', 32);
assert.ok(key >= 0);
const tag = (key + 'yaw'.length + 3) & ~3;
assert.equal(bytes[tag], 3);
const yaw = (bytes.readUInt32LE(tag) & 65536) ? bytes.readDoubleLE(tag + 4) : bytes.readFloatLE(tag + 4);
assert.ok(Math.abs(yaw - (-88 * 1947 / 844 * 0.0022)) < 0.00001);
console.log('V53 independent save parser PASS', {yaw});
JS
```

## Grenzen und Zuordnung des Workflowfehlers

Dieser native Test belegt die korrekte Fingerzuordnung, Winkelberechnung und
Spielstandauswertung des PR40-Pakets. Er misst weder die WebAssembly-Ausführung
noch einen Browserstart, WebGL, echtes gleichzeitiges Laufen, Apples
Speicherverbrauch oder die Bedienung eines physischen iPhones. Dafür sind die
separaten Chromium- und WebKit-Prüfungen maßgeblich. Der Native-Lauf darf eine
fehlgeschlagene Browserprüfung nicht ersetzen.

Im fehlgeschlagenen [PR40-Workflow](https://github.com/SirCollinsXI/thetwokings/actions/runs/46147870689)
betrug der gemessene 88-Pixel-Winkel `−0.8932209014892578` rad, nahezu exakt das
Doppelte des richtigen Werts. Die native Prüfung erklärt diese Browserabweichung
noch nicht. Der Save-Pfad enthält keine Verdopplung: `wehr.save_wehr_checkpoint()`
schreibt direkt `player.rotation.y`; der Ladepfad setzt denselben Wert wieder ein.
Die bestehende Browsertoleranz von 0.015 rad wird nicht erweitert.

Der zuvor untersuchte native Vollszenenlauf meldete beim Beenden sieben bestehende
`ObjectDB`-Instanzen. Das ist eine Grenze der Headless-Beendigung dieses Spiels;
die Winkel- und Save-Assertions waren erfolgreich. Es wird daraus keine
Aussage über browserseitige Speicherverluste abgeleitet.

## Quellen der technischen Zuordnung

- [Godot 4.7.2: `DisplayServerWeb::_touch_callback`](https://github.com/godotengine/godot/blob/4.7.2-stable/platform/web/display_server_web.cpp)
  verwendet `touches[i]` für die relative Bewegung; `i` bezeichnet die Position in
  den geänderten Touchpunkten, während das Ereignis die eigentliche Finger-ID trägt.
- [Godot 4.7.2: Eingabeemulation](https://github.com/godotengine/godot/blob/4.7.2-stable/core/input/input.cpp)
  kennzeichnet synthetische Mauseingaben mit `DEVICE_ID_EMULATION`; das Spiel
  berücksichtigt diese Kennzeichnung.
- [Godot 4.7.2: GDScript-Tokenizerformat](https://github.com/godotengine/godot/blob/4.7.2-stable/modules/gdscript/gdscript_tokenizer_buffer.cpp)
  wurde für die lesende Untersuchung der exportierten `.gdc`-Skripte verwendet.
- Die tatsächlichen Spielskripte stammen unverändert aus den über PR #40
  versionierten Paketdateien; die nativen Tests laden genau diese Ressourcen.
