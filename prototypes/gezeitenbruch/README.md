# Gezeitenbruch - Hafenprobe 0.1

Ein eigenständiger Godot-4.7.2-Prototyp für den Spiele-Neuentwurf vom 7. Dezember 2026. Keine Änderung der vorhandenen Webspiele und kein Eintrag in die Live-Navigation.

## Zweck

Bewegung, eine physische Last, frei geworfene Gegenstände, die Wahrnehmung einer Wache, eine bewegte Fährplattform sowie Schatten/Materialien/Reflexionsverfahren gemeinsam prüfen. Die Hafenmission mit Mara, alternativen Zugängen und zwei Abschlüssen ist noch nicht enthalten.

## Starten

Die Datei `project.godot` in Godot 4.7.2 importieren und mit F6/F5 starten (Hauptszene `main.tscn`). Alternativ vom Terminal:

```bash
godot --path prototypes/gezeitenbruch
```

Standard: Forward+ für den PC. Für eine separate Compatibility-Probe:

```bash
godot --path prototypes/gezeitenbruch --rendering-method gl_compatibility
```

Falls ein Windows-Artefakt aus dem zugehörigen Workflow verfügbar ist: ZIP vollständig entpacken und `Gezeitenbruch.exe` starten. Ein erzeugter Windows-Export ist noch kein auf echter Windows-Hardware abgenommener Build. Die Anwendung ist nicht codesigniert; keine Schutzfunktionen abschalten, um sie zu starten.

## Bedienung

- Startknopf: Maus erfassen und Szene aktivieren.
- WASD/Pfeiltasten: bewegen. Maus: Blick. Shift: schneller laufen. Leertaste: springen.
- E nahe dem Wagen: Bremse lösen oder setzen. Mit der Figur gegen den Wagen laufen, um ihn zu schieben.
- F oder linke Maustaste halten und loslassen: physische Kugel werfen; Haltezeit verändert die Wurfstärke.
- R: Szene zurücksetzen. Esc: Pause/Maus freigeben.
- F3: technische Grafikangaben. F4: Wasserspiegelung für den Vergleich aus/an. F5: Hauptschatten aus/an.

Im ersten Ausschnitt ist eine Wache absichtlich sichtbar und hört ausreichend auffällige physische Kollisionen. Sie untersucht den gehörten Ort. Ihre Sicht wird durch reale Hindernisse geprüft. Die Fähre ist eine geführte bewegte Plattform; freie Bootssteuerung ist nicht enthalten.

## Tatsächlich vorhandene Systeme

- Eigene 3D-Kaianlage mit Planken, abgeschrägten Kanten, Fugen, Mauerwerk, Werftinnenraum, Leuchten, Seilen, Fässern und Leuchtturm. Wiederholte Details verwenden MultiMesh.
- Prozedurale Materialtexturen für Farbe, Normalen und Rauheit. Sie sind keine fotografisch aufgenommenen Assets.
- Dynamische Schattenkarten auf Lichtquellen; Renderer und Bildqualität müssen getrennt geprüft werden.
- Separater gespiegelter Viewport für die Wasserreflexion mit Ausschluss der Wasserfläche. Dies ist planare Rasterreflexion, kein Hardware-Raytracing.
- Forward+-SSR für passende opake Materialien und eine einmal erfasste ReflectionProbe für die Umgebung. Die Probe erfasst bewegte Gegenstände nicht laufend neu; dafür dient auf dem Wasser die zusätzliche Kamera.
- Physische Kugeln mit Schwerkraft, CCD und Kontaktimpulsen; Wagen mit Bremse; Figur und Lasten mit Körperkontakten; geführte Fähre mit Plattformgeschwindigkeit.
- Begrenzte Wachenwahrnehmung mit Routine, Untersuchung, Suche und Alarm.

## Ausdrücklich noch offen

- Hardware-Raytracing, gemessener Raytracing-Effekt auf einer geeigneten GPU.
- Fotorealistische Qualitätsabnahme; aktuell prozedurale technische Ausstattung und einfache Figuren.
- Echte Auftriebskräfte, durch Nutzlast veränderter Tiefgang und Strömung. Die Wasserwellen sind derzeit visuell. Die Fähre ist geführt.
- Präzises Clipping von Geometrie unterhalb der mittleren Wasserfläche im Reflexionspass; Spiegelbildfehler müssen visuell geprüft werden.
- Physische Winde: der Kran ist statische Kulisse.
- Vollständige Mission, Speichern, DE/EN/ZH, Touchbedienung und echte iPhone-Abnahme.

## Prüfungen

```bash
godot --headless --path prototypes/gezeitenbruch --editor --quit
godot --headless --path prototypes/gezeitenbruch --fixed-fps 60 --script simulation/simulation_checks.gd
godot --headless --path prototypes/gezeitenbruch --fixed-fps 60 --script tests/scene_checks.gd
godot --headless --path prototypes/gezeitenbruch --script tests/engine_capabilities.gd
```

Headless nutzt Dummy-Rendering. Eine angezeigte Einstellung `forward_plus` beweist dort keine tatsächliche GPU-Ausgabe. Grafiktests benötigen einen laufenden Grafiktreiber und eine gerenderte Aufnahme:

```bash
godot --path prototypes/gezeitenbruch -- --capture=/absolute/path/harbour.png
```

Die separate CI-Konfiguration rendert auf einem Software-Grafiktreiber. Dieser Nachweis prüft Start und Bildausgabe, aber weder Ziel-PC-Leistung noch iPhone-Kompatibilität. Teststatus und verbleibende Grenzen sind in `docs/validation.md` dokumentiert.

## Quellen der technischen Einordnung

- Godot Renderer: https://docs.godotengine.org/en/stable/tutorials/rendering/renderers.html
- Materialsystem: https://docs.godotengine.org/en/stable/tutorials/3d/standard_material_3d.html
- ReflectionProbe: https://docs.godotengine.org/en/stable/tutorials/3d/global_illumination/reflection_probes.html
- Experimentelles RenderingDevice-Raytracing: https://docs.godotengine.org/en/4.7/classes/class_renderingdevice.html

Alle Modelle und Materialgeneratoren dieses Prototyps sind für das Projekt neu erstellt. Vorbilder wie GTA und Metal Gear sind Qualitätsreferenzen; deren Assets oder Figuren sind nicht enthalten.
