# Prüfstand - Hafenprobe 0.2

Stand: 07.12.2026. Dieser Prototyp ist ein früher technischer Nachweis, kein abgenommenes neues Hauptspiel. Der neue Code wird im zugehörigen PR #75 geprüft; das genaue CI-Ergebnis steht am jeweiligen Commit.

## Änderungen 0.2

Überarbeitetes Wasser (begrenzte Planarreflexion, mehrskalige Wellen, gestaltete Kaikontakte), weniger unruhige Materialien, versetzte Bohlen, Fassadendetails und unterschiedliche Hafenhäuser. Figuren besitzen jetzt gegliederte runde Körperformen; ihre Kollisionsmaße bleiben erhalten. Die drei Grafikprofile steuern Reflexionsauflösung, Schattendistanz, Zahl lokaler Schatten und Posteffekte. Menüs pausieren die gesamte physische Simulation. Eine automatische Messfahrt zeichnet lokale Berichte auf, mit getrennten Zeitangaben für Haupt- und Reflexionsansicht und offen ausgewiesenen fehlenden Messwerten.

Zielkarte ist die vom Nutzer genannte RTX 2060. Full HD / 60 FPS ist ein Entwicklungsziel, kein nachgewiesenes Ergebnis. 6 GB sind eine vorsichtige Speicherannahme, nicht ausgelesene Hardware. Der neue Windows-Build muss auf dem tatsächlichen Gerät ausprobiert werden. Hardware-Raytracing wird weiterhin nicht gerendert.

Lokal sind 83 Prüfungen bestanden: 23 Simulation, 10 gemeinsame Szene, 15 Grafik-/Menü-/Messfunktionen und 35 Wasser-/Projektions-/Auflösungsprüfungen. Diese Anzahl ist kein Nachweis einer Bildrate oder fotorealistischen Darstellung.

Beim tatsächlichen Full-HD-Berichtstest auf Commit cfcb0f73a5084413ea6e1f5649b2e5f3e342d923 wurde eine Größenabweichung entdeckt: Godot 4.7.2 liefert für die Root-Window-Textur bei Canvas-Items-Stretch eine nochmals skalierte Größe. Ein Full-HD-Fenster wurde deshalb als 2880 × 1620 gemeldet, und seine Spiegelansicht unnötig groß gewählt. Der gemeinsame Helfer `graphics/viewport_pixels.gd` rekonstruiert die Renderzielgröße aus logischer Größe und Stretch; SubViewports verwenden ihre eigene Pixelgröße. Tests decken auch Letterboxing und eine reduzierte interne Viewport-Auflösung ab. Der CI-Bericht prüft abschließend 1920 × 1080 gegen ein tatsächlich zurückgelesenes Bild und 960 × 540 für die 50-%-Reflexion. Die Logprüfung benötigt kein auf dem Runner möglicherweise fehlendes Suchprogramm mehr.

| Bereich | Tatsächlicher Stand |
| --- | --- |
| GDScript und Szenenaufbau | Godot 4.7.2 verfügbar; Architektur und Simulation instanziiert. |
| Simulierte Bewegung und Kontakte | 23 isolierte Headless-Prüfungen einschließlich gesperrter Eingaben bei weiterlaufender Welt. Ergebnisprotokoll gehört zum konkreten Commit/Workflow. |
| Gemeinsame Szene | Zusätzliche Integration prüft Bodenhöhe, Wasser-Viewport, Kameraebene und Schattenschalter. Diese Prüfungen erzeugen kein GPU-Bild. |
| PBR und Schatten | Version 0.1 tatsächlich in beiden Rendererpfaden ausgegeben und gesichtet. Die neue Gestaltung braucht dieselbe konkrete Bildprüfung. Lokal weiterhin Dummy-Rendering. |
| Wasserspiegelung | Zusätzlicher gespiegelter Viewport implementiert; dessen Shader/Projektion benötigen eine gerenderte Prüfung. |
| SSR | Nur im Detailprofil für Forward+ konfiguriert. Für Compatibility kein entsprechendes Qualitätsversprechen. |
| Hardware-Raytracing | Nicht implementiert. Die Fähigkeit der Ziel-GPU ist noch unbekannt. |
| Wasserphysik | Visuelle Wellen; echte Auftriebskräfte und Nutzlast-/Tiefgangänderung sind offen. |
| Kran und Winde | Statische Ausstattung, kein interaktiver Windennachweis. |
| Audio | Kontakt-Ereignisse steuern Wahrnehmung; noch keine hörbaren Materialaufnahmen. |
| Windows | Ein möglicher CI-Export ist eine Buildprüfung. Ausführung auf dem echten Ziel-PC noch offen. |
| iPhone und Touch | Noch nicht implementiert oder auf einem echten Gerät geprüft. |
| Fotorealismus | Nicht abgenommen. Prozedurale Ausstattung und gegliederte Figuren bilden die technische Probe. |

## Vorheriger belegter Bild- und Buildstand

CI-Lauf [47910582597](https://github.com/SirCollinsXI/thetwokings/actions/runs/47910582597) auf Commit a75216b579985a2c8ad09109b9e0ff584bc74292 erzeugte erfolgreich Compatibility- und Forward+-Bilder sowie einen Windows-Export. Beide Bilder wurden gesichtet. Sichtbare Schwächen waren zu helles Wasser, zu unruhige Materialoberflächen und kantige Platzhalterfiguren; diese sind Anlass für 0.2. Ein erfolgreicher Export belegt weiterhin keine Ausführung auf Windows.

## Konkrete Umgebungsgrenze

Die lokale Laufzeit verwendet im Headless-Modus Dummy-Rendering ohne Grafikadapter. Ein eigener Xorg-Test scheiterte an nicht erlaubten Unix-Sockets. Es wurden keine vorhandenen Sitzungen verändert. Daher werden keine Headless-Bildraten, Shaderdateien oder aktivierten Effektparameter als Grafiknachweis ausgegeben.

Die separate GitHub-Actions-Prüfung versucht eine tatsächliche Bildausgabe mit Software-OpenGL sowie einen zusätzlichen Forward+-Versuch. Die Protokolle müssen je Verfahren gelesen werden. Ein erfolgreicher Software-Render belegt keine 60 FPS auf dem Ziel-PC und kein Hardware-Raytracing. Bilder werden erst nach Sichtung als visuell geprüft bezeichnet.

Erster CI-Lauf 47909505813: alle 30 Physik-/Szenenprüfungen erfolgreich. Mesa llvmpipe startete als tatsächlicher OpenGL-Renderer, aber die Aufnahme nach 90 Frames erreichte das Zeitlimit von 180 Sekunden. Daher kein bestandener Bildnachweis. Die reine Aufnahmeprüfung wird auf zwölf Frames begrenzt und mit Start-/Frame-Markierungen versehen, um Renderkosten und Initialisierungsprobleme unterscheiden zu können. Dieser Lauf ist kein Leistungsergebnis für eine echte GPU.

## Bekannte visuelle Grenzen

Planare Reflexion verwendet eine mittlere Wasserfläche und eine zusätzliche Ansicht. Die kleinen Wellen verzerren die Aufnahme. Der erste Stand hat noch keine allgemeine oblique Clip-Ebene für unter Wasser liegende Geometrie; Pfähle und Kaikanten sind deshalb gezielt zu prüfen. Die ReflectionProbe ist statisch aufgenommen und ergänzt nur die Umgebungsreflexion.

## Grafikvertrag für nächste Abnahme

1. Bewegte Figur und Last erzeugen zusammenhängende, stabile Schatten.
2. Stein, Holz, Eisen, Stoff und Wasser besitzen sichtbar unterschiedliche Rauheit und Lichtreaktion.
3. Ein bewegter Gegenstand erscheint passend in der Wasserspiegelung, auch bei ungünstigem Hauptkameraausschnitt.
4. Wasser zeigt konsistente Wellen, Blickwinkelabhängigkeit, saubere Uferkontakte und nachvollziehbare Reflexionsgrenzen.
5. Wasserkräfte und Beladung werden separat als Physiknachweis geprüft.
6. Raytracing bleibt ein eigener offener Nachweis: geeignete GPU, konkrete Implementierung, Vergleich aus/an und gemessene Kosten.
