# Wilsons Corner · Spritzguss-Lernlabor V0.4 — Parallel-Designs

**Status:** Separater Auszubildenden-Prototyp / Cloudflare-Pages-Branch-Vorschau. Nicht Teil der produktiven Website.

## Start
Öffne `index.html` in einem aktuellen Browser (auch ohne Internet möglich). Online-Vorschau über einen eigenen Cloudflare-Preview-Branch.

## Zwei Erscheinungsbilder
- **Klassisch (Standard):** ruhige dunkelgrüne Palette, Gold-Akzente.
- **Kontrast:** kräftige Signalfarben zur Hervorhebung von Bauteilen und Bedienelementen.
- Umschalten ändert nur den visuellen Stil. Lernstand und Sprache bleiben erhalten. Die Designwahl wird lokal gespeichert.

**Hinweis zum Original:** Die private V0.1 unter `https://wilson-spritzguss-lab.sircollinsx2.chatgpt.site` bleibt eine **getrennte** App. Der klassische Stil der V0.4 ist farblich angenähert und kein pixelidentischer Klon. Browserdaten können zwischen verschiedenen Hosts nicht automatisch synchronisiert werden.

## Inhalt / Didaktik
- 5 Stationen: Bauteile finden (6) → Materialweg (4) → Zyklusphasen (6) → Fachwörter mit Artikel (3) → Verständnisfragen (2)
- DE / EN / 简体中文, Pinyin bei Vokabeln, lokale Lernstandspeicherung, zweiter Eingabeversuch
- Dreh- und zoombares 3D-Schnittmodell als Canvas-Software-Renderer, nicht von WebGL abhängig
- Für 5–10 Minuten ausgelegt, ohne Zeitlimit. Fachlich vereinfachter Simulator, keine Maschinenanleitung.

## Tests
- Automatisiert in Chromium im iPhone-Viewport und am Desktop: Designwechsel, Lernstand, alle fünf Phasen, Sprachwechsel, Touch-Zielgrößen, keine JS-Ausnahmen
- Echtes iPhone/Safari und Audio bleiben gesonderte Abnahmetests.

## Sicherheit & Deployment
- Keine Drittbibliothek, kein Tracking, keine Netzwerkanfragen aus der Anwendung
- Nur neue Dateien im Ordner `prototypes/wilson-spritzguss/` auf einem **separaten Branch**. Keine Änderungen an `main`, Dino-Insel oder bestehendem Wilson-Trainer.