# Gezeitenbruch - Hafenprobe 0.2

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
- F2: Grafikmenü mit drei Profilen, Fenstergröße, Spiegelung und Schatten. Das Menü pausiert auch freie Physikkörper.
- F3: Grafikadapter, tatsächliche Renderauflösung, Profil und FPS. F4: Wasserspiegelung aus/an. F5: Hauptschatten aus/an.
- F6: automatische Messfahrt mit 3 Sekunden Vorlauf und 20 Sekunden Aufzeichnung. Sie setzt die Hafenprobe zurück; Wache und Fähre bewegen sich weiter. Esc bricht ab. Fokusverlust oder Fenstergrößenänderung brechen ebenfalls ab, damit keine vermischten Messungen entstehen.
- F7: Ordner der lokal gespeicherten JSON-Messberichte öffnen. Die Anwendung lädt keine Berichte hoch.
- F11: zwischen Vollbild und Fenster wechseln.

## Grafikprofile und erster RTX-2060-Test

| Profil | Wasserreflexion relativ zur Renderauflösung | Lokale Schatten | Hauptschatten-Reichweite | Zusätzliche Effekte |
| --- | --- | --- | --- | --- |
| Flüssig | 35 % je Achse | maximal 1 | 32 m | keine SSAO/SSR, kein MSAA |
| Ausgewogen | 50 % je Achse | maximal 2 | 48 m | SSAO bei Forward+, 2× MSAA |
| Detail | 75 % je Achse | maximal 4 | 64 m | SSAO und SSR bei Forward+, 4× MSAA |

Die eigentliche Wasserspiegelung bleibt in allen Profilen verfügbar. Die Prozentwerte beziehen sich auf jede Bildachse, nicht auf den Anteil der Pixelzahl. Lampen werden nach Kameranähe priorisiert; das Innenlicht benötigt seinen Schatten, damit es nicht durch Wände scheint. Hauptlichtschatten und Wasserreflexion können einzeln verglichen werden. Die drei Profile ändern keine Physikregeln. Profil, Spiegelung und Hauptschatten werden lokal für den nächsten Start gespeichert.

Zielhardware laut Nutzer: RTX 2060, vorläufige Speicherplanung 6 GB. Das Entwicklungsziel für diese kleine Szene ist Full HD mit möglichst stabilen 60 FPS im regulären Modus. Es gibt noch keine Messung auf Philipps tatsächlichem Rechner und keinen implementierten Raytracing-Effekt.

Für einen ersten Vergleich: **F2 → Ausgewogen → 1920 × 1080 → Messfahrt starten**. Danach zum Vergleich dasselbe mit **Flüssig** wiederholen. Die Auflösung während der Messung unverändert lassen. Ergebnisse liegen unter Windows im benutzereigenen Datenordner `TheTwoKings/Gezeitenbruch/benchmarks`; F7 öffnet den richtigen Ort ohne manuelle Pfadsuche.

Ein Bericht enthält Adapter, CPU-Bezeichnung, Betriebssystem, Godot-Version, Profil, Auflösung, VSync-Einstellung, mittlere FPS, 95./99. Perzentil der Bildzeiten und lange Einzelbilder. Bildzeiten stammen aus echten Zeitabständen zwischen Prozessframes; sie sind kein PresentMon-Mitschnitt. GPU-Zeiten werden pro Haupt-/Spiegelansicht getrennt erfasst und nur bei vollständiger Verfügbarkeit summiert. Nicht verfügbare Werte bleiben `null`. Die Speicherzahl ist eine Engine-Nutzungsanzeige, keine Messung der gesamten installierten VRAM-Kapazität. Die Raytracing-Fähigkeitsabfrage bestätigt gegebenenfalls nur API-Unterstützung, keinen eingebauten Effekt.

Im ersten Ausschnitt ist eine Wache absichtlich sichtbar und hört ausreichend auffällige physische Kollisionen. Sie untersucht den gehörten Ort. Ihre Sicht wird durch reale Hindernisse geprüft. Die Fähre ist eine geführte bewegte Plattform; freie Bootssteuerung ist nicht enthalten.

## Tatsächlich vorhandene Systeme

- Eigene 3D-Kaianlage mit Planken, abgeschrägten Kanten, Fugen, Mauerwerk, Werftinnenraum, Leuchten, Seilen, Fässern und Leuchtturm. Wiederholte Details verwenden MultiMesh.
- Prozedurale Materialtexturen für Farbe, Normalen und Rauheit, versetzt gestoßene Bohlen, ruhigere Mikronormalen, lokale Feuchtigkeits-/Algenränder und unterschiedlich aufgebaute Hintergrundhäuser. Sie sind keine fotografisch aufgenommenen Assets.
- Dynamische Schattenkarten auf Lichtquellen; Renderer und Bildqualität müssen getrennt geprüft werden.
- Separater gespiegelter Viewport für die Wasserreflexion mit Ausschluss der Wasserfläche. Dies ist planare Rasterreflexion, kein Hardware-Raytracing.
- Forward+-SSR im Detailprofil für passende opake Materialien und eine einmal erfasste ReflectionProbe für die Umgebung. Die Probe erfasst bewegte Gegenstände nicht laufend neu; dafür dient auf dem Wasser die zusätzliche Kamera.
- Mehrskalige Wasserwellen, feinere Oberflächennormalen und begrenzte Fresnel-Reflexion. Das vorher doppelte Addieren der Umgebungsspiegelung wurde entfernt. Kleine Kontaktwellen und Schaumbereiche sind für diesen Kai gestaltet; keine allgemeine Strömungs- oder Ufererkennung.
- Gegliederte Figuren mit Mantel, Gelenken, Stiefeln und Rucksack sowie zusätzlicher Fährschmuck. Die Animation bleibt prozedural; keine Motion-Capture- oder Fuß-IK-Abnahme.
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
godot --headless --path prototypes/gezeitenbruch --fixed-fps 60 --script tests/graphics_checks.gd
godot --headless --path prototypes/gezeitenbruch --script tests/water_checks.gd
godot --headless --path prototypes/gezeitenbruch --script tests/engine_capabilities.gd
```

Headless nutzt Dummy-Rendering. Eine angezeigte Einstellung `forward_plus` beweist dort keine tatsächliche GPU-Ausgabe. Grafiktests benötigen einen laufenden Grafiktreiber und eine gerenderte Aufnahme:

```bash
godot --path prototypes/gezeitenbruch -- --capture=/absolute/path/harbour.png --capture-suite
```

Die Capture-Suite nimmt die normale Ansicht, denselben Wasserblick mit Spiegelung aus/an und das Grafikmenü auf. Für den Wasservergleich stehen Kamera und Wellenzeit still. Die separate CI-Konfiguration rendert auf einem Software-Grafiktreiber. Sie führt auch die vollständige Messbericht-Funktion aus und markiert die Ergebnisse ausdrücklich als Software-Renderdaten. Dieser Nachweis prüft Start und Bildausgabe, aber weder Ziel-PC-Leistung noch iPhone-Kompatibilität. Teststatus und verbleibende Grenzen sind in `docs/validation.md` dokumentiert.

## Quellen der technischen Einordnung

- Godot Renderer: https://docs.godotengine.org/en/stable/tutorials/rendering/renderers.html
- Materialsystem: https://docs.godotengine.org/en/stable/tutorials/3d/standard_material_3d.html
- ReflectionProbe: https://docs.godotengine.org/en/stable/tutorials/3d/global_illumination/reflection_probes.html
- Experimentelles RenderingDevice-Raytracing: https://docs.godotengine.org/en/4.7/classes/class_renderingdevice.html

Alle Modelle und Materialgeneratoren dieses Prototyps sind für das Projekt neu erstellt. Vorbilder wie GTA und Metal Gear sind Qualitätsreferenzen; deren Assets oder Figuren sind nicht enthalten.
