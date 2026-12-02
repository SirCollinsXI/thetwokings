# Phils PC-Werkstatt 2.0 — Entwicklungsvorschau, 02.12.2026

## Stand dieser Runde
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
