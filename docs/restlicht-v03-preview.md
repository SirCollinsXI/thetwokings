# Restlicht – V0.3 (Release)

Sechs vom Projektinhaber freigegebene Titel, DE/EN/ZH, neue künstlerische Namen. Die sechs MP3s und das Originalcover wurden aus den lokal geprüften Dateien byteidentisch rekonstruiert. SHA-256, Dateigrößen und Git-Hashes wurden vor dem Mediencommit geprüft. Keine Masterdateien, Transferteile oder Transfer-Workflows in diesem PR.

## Abnahme vor Freigabe am 07.12.2026

- Cloudflare-Vorschau für den Mediencommit 6f3f239 erfolgreich.
- Projektinhaber meldete „Läuft! Nice!“ und erteilte anschließend ausdrücklich die Live-Freigabe.
- Release-Patch: sichtbarer Einstieg mit Cover auf der Startseite, Navigation und Footer, DE/EN/ZH, Vorschauhinweise entfernt. Andere Bereiche bleiben unverändert.
- Der lokale Player-Logiktest war eine Simulation. Ein unabhängiger vollständiger Desktop-/iPhone-Safari-Test und ein HTTP-Range-Test konnten nicht bestätigt werden. Produktions-Deployment und Live-URLs nach Merge kontrollieren.

- Die erste Integrationsfassung unterbrach die geprüfte Reihenfolge Lernlabor → Dino-Insel → Projektübersicht. Die Musikkachel wurde hinter die Projektübersicht verschoben; der bestehende Test blieb unverändert. Ergänzt: Chromium-Regressionstest für Startseitenlinks, Cover, sechs Titel und Wiedergabe/Pause/Seek.
