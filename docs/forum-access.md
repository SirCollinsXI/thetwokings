# Admin Center mit Cloudflare Access

Diese Option ersetzt die manuelle 30-Tage-Freischaltung des Browsers für eine einzelne Person. Die Anmeldung allein aktiviert keine automatische Freigabe. Fotos prüft immer das Team. Die 30-Tage-Frist für offene Einsendungen bleibt bestehen. Der Benachrichtigungsdienst erhält keine Moderationsrechte.

## Einrichtung

Solange alle vier unten genannten Variablen fehlen, bleibt die bisherige Geräteanmeldung aktiv. Die Option erfordert eine separat eingerichtete Cloudflare-Access-Anwendung und ein erneutes Deployment der Pages Functions. Lokale Tests schalten sie nicht ein.

1. In der D1-Datenbank für `PUBLIC_TRACES_DB` einmal die folgende Tabelle anlegen. Sie hält für diese eine Identität höchstens einen Zeitstempel. Sie enthält weder Adressen noch Anmeldedaten.

   ```sql
   CREATE TABLE IF NOT EXISTS forum_access_logout (
     id INTEGER PRIMARY KEY CHECK(id=1),
     blocked_through INTEGER NOT NULL
   );
   ```

2. In Zero Trust eine eigene selbst gehostete Access-Anwendung für die Admin-Seite mit ihren Unterpfaden und den API-Pfad anlegen. Beide brauchen dasselbe Audience-Tag. Die Einträge müssen `thetwokings.de/admin`, `thetwokings.de/admin/`, alle Ressourcen unter `/admin/` und `thetwokings.de/api/forum-admin` abdecken. Die öffentliche Schnittstelle `/api/forum` bleibt frei. Die Produktionsdomain ist in der API fest vorgegeben. Vorschau-Domains werden abgewiesen.
3. Ausschließlich den Anmeldeweg [One-time PIN](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/) aktivieren. Eine einzige Allow-Regel mit **Include → Emails** für exakt die gewählte Adresse und **Require → Login Methods → One-time PIN** verwenden. Keine weiteren Freigaben, Bypass-Regeln oder Servicezugänge. Die [Anmeldemethode](https://developers.cloudflare.com/cloudflare-one/access-controls/policies/common-policies/) wird von der Access-Regel erzwungen. Aus dem Anwendungs-JWT allein geht der benutzte Anmeldeweg nicht sicher hervor.
4. Eine kurze Sitzung, etwa 30 Minuten, einstellen. Die API weist Token mit mehr als einer Stunde Laufzeit ab. Die globale Access-Sitzung und abweichende Richtliniendauern ebenfalls prüfen. Eine noch gültige globale Sitzung kann am Gateway eine erneute Anmeldung ohne neuen Code erlauben. Die Forum-API selbst stellt im Access-Modus keine neuen Sitzungen aus.
5. Die vier Werte nur privat für die Produktionsumgebung der Pages Functions setzen und gemeinsam bereitstellen. Keine Anmeldedaten in HTML, Browsercode, Repository oder Protokolle schreiben.

| Umgebungsvariable | Wert |
|---|---|
| `FORUM_ADMIN_AUTH` | `access` |
| `FORUM_ACCESS_TEAM` | Nur der Teamname vor `.cloudflareaccess.com`, in Kleinbuchstaben, ohne URL oder Pfad |
| `FORUM_ACCESS_AUD` | Das Anwendungstag aus den erweiterten Access-Einstellungen, 64 kleine Hex-Zeichen |
| `FORUM_ACCESS_EMAIL` | Dieselbe einzelne vollständige Adresse wie in der Allow-Regel. Groß- und Kleinschreibung sind gleichwertig, Aliase bleiben getrennt |

## Prüfung und Abmeldung

Die API prüft bei jedem Aufruf die [signierte Anwendungsbestätigung](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/) aus dem Header `Cf-Access-Jwt-Assertion`. Nur RS256 mit einem Schlüssel des fest konfigurierten Teams, gültigem Zeitfenster, genau dieser Anwendung und angemeldeter Person wird akzeptiert. Der öffentliche Schlüsselsatz bleibt bis zu fünf Minuten im Speicher. Bei unbekannter Schlüsselkennung ist nach 30 Sekunden ein früherer Abruf möglich. Fehler bei der Konfiguration, Schlüsselabfrage oder Datenbank lassen keine Geräteanmeldung als Ersatz zu.

**Abmelden** sperrt lokal bereits ausgestellte Token dieser Person und Token, die bis einschließlich 30 Sekunden danach ausgestellt werden. Danach führt die Oberfläche zu [Cloudflares Abmeldung](https://developers.cloudflare.com/cloudflare-one/access-controls/access-settings/session-management/). Diese beendet die Access-Sitzung der Person auch für andere Anwendungen desselben Teams. Für eine erneute Anmeldung die Sperrfrist abwarten. Bei einem Abbruch des zweiten Schritts die Abmeldung unter `https://thetwokings.de/cdn-cgi/access/logout` abschließen. Ein bloßes Schließen des Tabs meldet niemanden ab.

Zur Abnahme in einem privaten Browserfenster den Login auf der Admin-Seite, die Sperre einer anderen Adresse, die normale Warteschlange und die Abmeldung mit anschließendem Neuladen prüfen. Auf der öffentlichen Forumseite darf kein Login erscheinen. Schreibtests gehören in eine isolierte Umgebung. Eingereichte Texte, Bilder, Codes oder Tokens dürfen nicht in Testberichte gelangen.

Für die Rückkehr zur Geräteanmeldung zuerst alte Geräteberechtigungen in D1 prüfen. Während Access aktiv ist, bleiben diese ungenutzt, aber vorhandene Einträge können bis zum ursprünglichen Ablauf wieder greifen. Alle vier Variablen gemeinsam entfernen und neu bereitstellen. Den Zugangsschutz am Gateway erst nach einer kontrollierten Prüfung anpassen.

## Lokale Tests mit Node.js 24

```sh
node scripts/test-forum-access.mjs
node scripts/test-forum-admin.mjs
node scripts/test-forum-api.mjs
```

Der Access-Test nutzt neu erzeugte RSA-Schlüssel, synthetische Anwendungs-Token, eine Datenbank im Arbeitsspeicher und eine lokale Antwort auf die Schlüsselabfrage. Er prüft unter anderem die Zurückweisung einer falschen Anwendung oder Adresse, die Abmeldung während einer Entscheidung, gesperrte Geräte-Cookies und die erforderliche Fotobestätigung. Ein echter OTP-Login und die Einstellungen am Cloudflare-Gateway sind gesondert zu prüfen.
