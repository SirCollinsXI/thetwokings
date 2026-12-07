# Prüfstand - Hafenprobe 0.1

Stand: 07.12.2026. Dieser Prototyp ist ein früher technischer Nachweis, kein abgenommenes neues Hauptspiel.

| Bereich | Tatsächlicher Stand |
| --- | --- |
| GDScript und Szenenaufbau | Godot 4.7.2 verfügbar; Architektur und Simulation instanziiert. |
| Simulierte Bewegung und Kontakte | 20 isolierte Headless-Prüfungen durchlaufen. Ergebnisprotokoll gehört zum konkreten Commit/Workflow. |
| Gemeinsame Szene | Zusätzliche Integration prüft Bodenhöhe, Wasser-Viewport, Kameraebene und Schattenschalter. Diese Prüfungen erzeugen kein GPU-Bild. |
| PBR und Schatten | Im Code konfiguriert; lokale visuelle Abnahme nicht möglich. |
| Wasserspiegelung | Zusätzlicher gespiegelter Viewport implementiert; dessen Shader/Projektion benötigen eine gerenderte Prüfung. |
| SSR | Nur für Forward+ konfiguriert. Für Compatibility kein entsprechendes Qualitätsversprechen. |
| Hardware-Raytracing | Nicht implementiert. Die Fähigkeit der Ziel-GPU ist noch unbekannt. |
| Wasserphysik | Visuelle Wellen; echte Auftriebskräfte und Nutzlast-/Tiefgangänderung sind offen. |
| Kran und Winde | Statische Ausstattung, kein interaktiver Windennachweis. |
| Audio | Kontakt-Ereignisse steuern Wahrnehmung; noch keine hörbaren Materialaufnahmen. |
| Windows | Ein möglicher CI-Export ist eine Buildprüfung. Ausführung auf dem echten Ziel-PC noch offen. |
| iPhone und Touch | Noch nicht implementiert oder auf einem echten Gerät geprüft. |
| Fotorealismus | Nicht abgenommen. Prozedurale Ausstattung und einfache Figuren bilden die technische Probe. |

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
