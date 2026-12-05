# Phils PC-Werkstatt 2.0 — Entwicklungsvorschau, 02.12.2026

## Rückblick auf JARVIS v5 Pro und Stand im Dezember

Die historische HTML-Fassung „JARVIS Strategic Control Center v5.0 Pro“ vom Juli 2026 enthielt sortierbare CPU- und GPU-Listen, Herstellerfilter, Drei- und Sechsjahresvergleiche, Diagramme und einen CSV-Export. Ihre Auslastungsanzeige bezog Messwerte vom lokalen JARVIS-Dienst des Rechners. Preise, Indizes und die damaligen Marktannahmen standen im HTML. Solche Vergleichsfunktionen lassen sich weiterhin im Browser umsetzen. Für die spätere Produktberatung braucht es gesondert gepflegte Hardwaredaten und nachvollziehbare Zeitstände. Live-Messwerte setzen eine freiwillig verbundene lokale Datenquelle voraus.

Die heutige Werkstatt bietet wieder einen freiwilligen Windows-Download mit Quelltext, einen lokalen Import für JARVIS-Berichte und DxDiag-XML, sowie den Vergleich mit eigenen Energie-, Preis- und Leistungswerten. Die ursprüngliche Vorschau vom 2. Dezember ist unten dokumentiert.

## Stand am 2. Dezember
- Lokale manuelle Eingabe, Windows-Bordmittel-Anleitung und regelbasierter Erstcheck, DE/EN/zh.
- PowerShell-Download nicht mehr in der Werkstatt angeboten. Bereits vorhandene JSON-Berichte können optional lokal eingelesen werden; keine neue Ausführung nötig.
- Der lokale Erstcheck ist keine KI-Beratung und bestätigt keine Kompatibilität, FPS oder konkreten Kaufpreise. Eingaben bleiben im Arbeitsspeicher der Seite.
- Sieben gleichartig erhobene deutsche Preisstichproben vom 15.11.2026, publiziert 16.11.: https://www.3dcenter.org/artikel/speicherkrise-preisindex-november-2026
- Datenkopien in preisdaten.json und preisradar.html identisch; 258 Beobachtungen. Stanford-US-Daten bleiben bis September 2026, Rohdaten-Download in diesem Durchlauf nicht abrufbar. Kein Dezember-Messpunkt erfunden.

## KI-Schnittstelle (Vertrag, noch keine externe API aktiv)
Der lokale Advisor erzeugt mit profile() einen explizit erlaubten Datensatz schemaVersion 1. Felder: goal, usage, symptom, resolution, optionale cpu/gpu/board/storage/psu/caseModel (je max. 160 Zeichen), budget, ram, ramSpeed, gpuLoad, ramLoad (begrenzte numerische Werte). Unbekannte Felder und leere Messwerte entfallen. Kein Rohbericht und keine Seriennummern.
Geplantes POST /api/pc-beratung akzeptiert zusätzlich consentVersion, Sprache und Anti-Bot-Token. Antwort: summary, findings[], missing[], checks[], options[], sources[], limitations[], generatedAt; jede Kompatibilitätsaussage unterscheidet bestätigt / unklar / Konflikt und verlangt Herstellerquelle. Die KI darf nicht geprüfte Marktdaten oder FPS erfinden.

Vor Aktivierung zwingend:
1. Tatsächlich verfügbares API-Guthaben und Modell-/Toolpreise überprüfen, dediziertes API-Projekt und Secret auf Cloudflare anlegen; kein Schlüssel in Browser, Repository, Logs oder Chat.
2. Eigenständige serverseitige Feature-Freigabe, kurze Request-/Output-Limits, strikte Schema- und Sprachvalidierung, gleichzeitige Anfragen begrenzen, Turnstile prüfen, serverseitiges globales und nutzerspezifisches Kontingent. Atomare Kostenreservierung vor jeder Anfrage in D1 oder Durable Object, Fail-closed bei Fehlern; Budgetwarnung alleine genügt nicht. Zunächst geschützte Testumgebung, keine öffentliche Freischaltung.
3. Vor externem Versand sichtbar exakt die Daten und Anbieter nennen, ausdrückliche Zustimmung; Datenschutzerklärung und Aufbewahrung prüfen. Nur notwendige Hardwarefelder, keine Rohdateien.
4. Quellengebundene Hardwaredaten und Regeln separat aufbauen: CPU/Sockel/BIOS, RAM, GPU-Abmessungen, Netzteilanschlüsse, Herstellerdaten und Benchmarks. Preise je Markt/Datum/Methodik. Keine geschätzten Bottleneck-Prozentwerte.
5. API-Ausfall muss den lokalen Erstcheck unberührt lassen; strukturierte Antwort prüfen, klare Fehlermeldung. Kosten-/Abuse-, Privacy-, Sprach- und mobile Browser-Tests vor Veröffentlichung.

In diesem PR bewusst keine serverseitige Route, kein API-Secret, keine kostenpflichtige Anfrage und keine Aktivierung. Der Datenvertrag und die lokale UI sind Vorbereitung, kein fertiges AI Gateway.

## Ergänzung 02.12.2026 – Markt und Langzeitvergleich
- 47 abgeschlossene Monate je 4 feste Produktspezifikationen (DDR5 32GB/6000, DDR4 32GB/3200, NVMe 1TB/2TB) aus MemRadar Build-Cost Index, Seite regeneriert 02.12.2026. Aggregierte Daten laut https://memradar.com/data/ mit Quellenangabe frei nutzbar. Keine Produkt-Einzelpreishistorien übernommen. Stichprobenumfang je Punkt, nominale USD und eigener Index Januar 2023 = 100. Insgesamt 446 Datensätze inklusive historisch ausgeschlossener Punkte.
- Stanford-Roh-CSV https://dam.stanford.edu/assets/memory-prices/memory-prices.csv erneut über Web/Download nicht abrufbar. Die 5-Jahres-Archivreihe bleibt unverändert bis September 2026; kein künstlicher DDR5-Start 2021. Der neue Vergleich ist bewusst separat. Dezember ist noch kein vollständiger Monat.
- TrendForce (Taiwan, englische .com- und vereinfachte chinesische .cn-Fassung) Prognosen 25./27.11.2026 und HBM-Bericht 02.12.2026: DRAM-Knappheit mit möglicherweise nachlassenden Steigerungen; NAND potenziell entspannter; kein pauschaler Chip-Preisanstieg behauptet. Erreichbarkeit aus dem Festland nicht verifiziert.
- Alte Datumsangaben im Preisradar-Kopf und CSV-Dateinamen korrigiert, Übersetzungen sowie Daten- und Browsertests ergänzt.
