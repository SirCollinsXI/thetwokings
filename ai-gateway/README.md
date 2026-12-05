# TheTwoKings AI Gateway V1 — geschlossener Mock-Pilot

Stand 02.12.2026 · kein produktiver KI-Dienst.

## Aufbau
Browser- oder Agenten-Anwendungen -> später authentifizierte, freigegebene Gateway-Anfragen -> Validierung -> atomare Kontingentreservierung -> austauschbarer Provider-Adapter -> strukturierter Bericht.
Die Cloudflare Pages Function POST /api/ai-gateway ist ohne vollständige Testkonfiguration nicht erreichbar (HTTP 404). Produktionshost thetwokings.de ist auch bei Fehlkonfiguration ausgeschlossen. In dieser Runde wird kein Browser-Client an die Route angeschlossen und kein API-Schlüssel erstellt.

Der einzige implementierte Adapter ist local-mock. OpenAI und Kimi stehen als nicht implementierte Adapter im Provider-Register; beide werden ausdrücklich abgelehnt. Kein ausgehender HTTP-Aufruf, keine reale Modellrechnung, keine automatische Freigabe. Die übrigen TheTwoKings-Projekte sind reservierte Anwendungsnamen, nicht freigeschaltete Operationen.

## Geschützte lokale/Preview-Testkonfiguration (später, nicht automatisch)
- Eine separate D1-Testdatenbank mit Binding AI_GATEWAY_DB, niemals die Grußwand-/Statistikdatenbank. Nur dort ai-gateway/migrations/0001_mock_usage.sql anwenden.
- TTK_AI_MODE=mock und TTK_AI_TEST_HOST exakt auf localhost oder den konkreten Preview-Host unter wuesten-bogen-app.pages.dev setzen; nicht auf die öffentliche Domain.
- TTK_AI_TEST_TOKEN als serverseitiges Secret mit mindestens 43 zufälligen Base64url-Zeichen, nur für einen autorisierten Testoperator. Nicht in GitHub-Dateien, Browser-JS, Links, Screenshots oder Chat eintragen. Kein öffentlicher Testclient; kein Cookie-Login.
- Vorschlag Testkontingent: TTK_AI_DAY_LIMIT=10, TTK_AI_MONTH_LIMIT=100, TTK_AI_PC_DAY_LIMIT=5, TTK_AI_PC_MONTH_LIMIT=50. Alle Werte sind verpflichtend und werden serverseitig validiert. Einheiten sind Mock-Anfragen, ausdrücklich keine Dollar oder Euro. UTC-Tages-/Monatswechsel.
- Secrets, Bindings und Datenbank müssen durch einen berechtigten Betreiber eingerichtet werden. Sie wurden durch diesen PR nicht angelegt. Bis dahin bleibt die Funktion gesperrt.

## Anfragen
POST mit application/json und Authorization: Bearer <operator test token>. Beispiel-Body ohne Geheimnisse: siehe example-request.json. Erlaubt ist nur pc-workshop / hardware-advice mit schemaVersion 1, Sprache de/en/zh, ausdrücklicher Mock-Zustimmung und dem bereits vorhandenen lokalen Hardwareprofil. Keine Rohdateien, fremden Felder oder clientseitigen Provider-Auswahl. Die Antworten sind sichtbar als simuliert / nicht kostenpflichtig gekennzeichnet und enthalten keine erfundenen Quellen, Benchmarks oder Preise.

## Kontingente und Datenschutz
Eine einzelne parametrisierte INSERT-SELECT-Anweisung prüft vier Obergrenzen (globaler Tag/Monat, Anwendungs-Tag/Monat) und reserviert bei Erfolg eine Mock-Einheit. Bei Datenbankfehlern keine Antwort des Adapters. Nur zufällige Request-ID, Zeit, Anwendung und Einheiten werden gespeichert; kein Hardwareprofil, IP, Secret oder generierter Inhalt. Die Route verwendet no-store und keine CORS-Freigabe. Anfragen mit fremdem Origin werden abgelehnt. Fehlermeldungen geben keine internen Details aus.
Das SQLite-Testledger ist ein erster funktionaler Nachweis; eine echte Cloudflare-D1-Parallelitäts- und Betriebsprüfung bleibt vor Freigabe erforderlich. Vor einem öffentlichen Pilot sind serverseitige Nutzeridentitäten, per-Nutzer-Kontingente, Turnstile/Rate-Limiting, Löschfristen, Datenschutz und Lasttests zu ergänzen.

## Testen
Node 22: node --test scripts/test-ai-gateway.mjs (SQLite-backed D1 shim, keine Netzverbindung zu KI-Diensten). Die Workflow-Checks testen auch Ablehnung unbekannter Felder, fehlende Einwilligung, falsche Token, Produktionshost, parallele Mock-Anfragen, Quoten und Datenbankausfall. Separat im Cloudflare-Preview prüfen, dass die Route ohne Konfiguration HTTP 404 liefert. Keine echte Provider-Integration testen, bevor ein eigenes Projekt, verifiziertes Guthaben, Kostenregeln und explizite Freigabe existieren.

## Nächste Schritte, nicht Teil dieses PR
1. Modell- und Anbieterpreise anhand offizieller Dokumentation überprüfen; dediziertes OpenAI-Projekt und optional Kimi-Zugang. Reale API-Schlüssel ausschließlich serverseitig.
2. Getrennte Adapter implementieren, Provider-Aufruf strikt begrenzen, maximale Ausgabe/Tool-Aufrufe und Preise konservativ in Mikro-USD reservieren; tatsächlichen Verbrauch aus vertrauenswürdigen Anbieterantworten abrechnen, Fehlerszenarien ohne ungesicherte Erstattung behandeln. Mock-Kontingent niemals als echtes Geldlimit verwenden.
3. Eigenständiges externes Consent-Schema mit konkreten Empfängern, Daten und Aufbewahrung; klare UI. Authentifizierung, Quoten je Nutzer, Bot-Schutz, Logging ohne Inhalte, Löschkonzept. Standardmäßig aus.
4. Geschützter End-to-End-Test zuerst nur PC-Werkstatt, dann getrennte Anwendungen für Wilsons Corner und Community. Keine autonomen Postings oder ungeprüften KI-Aussagen als Fakten. Keine öffentliche Freischaltung ohne Freigabe.

Cloudflare-Referenzen:
- https://developers.cloudflare.com/pages/functions/routing/
- https://developers.cloudflare.com/d1/worker-api/prepared-statements/
- https://developers.cloudflare.com/d1/sql-api/sql-statements/
