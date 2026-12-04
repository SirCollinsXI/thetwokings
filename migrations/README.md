# Tageszählung der Grußwand aktivieren

Die Pages Functions `/api/spuren` und `/api/gastgruesse` nutzen das D1-Binding `PUBLIC_TRACES_DB`. Die Tageszählung speichert ausschließlich gemeinsame Summen. Die direkte Einreichung von Gastgrüßen verwendet in derselben Datenbank eine eigene Tabelle und eine Moderationswarteschlange. [Gastgrüße prüfen und freigeben](../docs/grusswand-moderation.md).

1. Öffne im [Cloudflare-Konto die D1-Datenbanken](https://dash.cloudflare.com/208ba82aaa519349e8de5d010e62629a/workers/d1). Wähle die bereits für diese Wand eingerichtete Datenbank oder lege eine neue D1-Datenbank an. Ein möglicher Name ist `thetwokings-grusswand`.
2. Öffne das [Pages-Projekt thetwokings](https://dash.cloudflare.com/208ba82aaa519349e8de5d010e62629a/pages/view/thetwokings). Wähle in **Settings → Bindings** die Umgebung **Production** und füge ein D1-Datenbank-Binding hinzu. Verwende als Variablennamen exakt `PUBLIC_TRACES_DB` und wähle die Datenbank aus Schritt 1.
3. Speichere das Binding und deploye den aktuellen Produktionsstand erneut. Der erste gültige Abruf der Wand legt die Tabelle und die Startzeile bei Bedarf an. Eine vorhandene Tageszählung läuft weiter. Das manuell ausführbare Schema steht in [0002_public_trace_day.sql](0002_public_trace_day.sql).
4. Öffne die [Leseansicht der API](https://thetwokings.de/api/spuren). Eine erfolgreiche Antwort liefert HTTP 200, das Berliner Tagesdatum und die gemessenen Summen für `wave`, `star` und `crown`. Dann lädt [die Grußwand](https://thetwokings.de/?lang=de#grusswand) dieselben Zahlen. Der Aufruf der Leseansicht fügt kein Zeichen hinzu. Die [API für Gastgrüße](https://thetwokings.de/api/gastgruesse) liefert HTTP 200 und eine Liste geprüfter Karten. Bei einer neuen Datenbank ist diese Liste leer.

Bei HTTP 503 dieselbe Produktionsumgebung, das Binding, das Deployment und die Erreichbarkeit der Datenbank prüfen. Schema- und Berechtigungsfehler können dieselbe öffentliche Antwort auslösen. Für Browser- und Veröffentlichungstests mit Testzeichen ist eine getrennte Preview-Datenbank vorgesehen.

[Cloudflare-Dokumentation zu D1-Bindings und erneutem Deployment](https://developers.cloudflare.com/pages/functions/bindings/#d1-databases)

## Ideen ans Team lesen

Das Onlineformular unter `/#mitgestalten` schreibt in die Tabelle `team_ideas` derselben D1-Datenbank. Der Dienst legt Tabelle und Zeitindex beim ersten gültigen Zugriff an. `GET /api/ideen` liefert ausschließlich den Betriebsstatus. Der Freitext ist nur in der geschützten D1-Konsole für das zuständige Team zugänglich. Die Vorgangsnummer aus der Sendebestätigung entspricht `request_key`.

```sql
SELECT datetime(submitted_at, 'unixepoch') AS eingang_utc,
       section, language, suggestion, allow_publication, request_key
FROM team_ideas
WHERE submitted_at > unixepoch() - 90 * 86400
ORDER BY submitted_at DESC
LIMIT 100;
```

Über die Spielmenüs ist der jeweilige Bereich vorausgewählt: `piratenjagd`, `wuestenbogen`, `inselpfad` (Dino-Kurier) und `das-wehr`. Mit der folgenden Abfrage siehst du die Rückmeldungen zu den Spielen und die allgemeinen Spielideen. Öffne dafür die im Produktionsprojekt bei `PUBLIC_TRACES_DB` angegebene Datenbank in der [D1-Konsole](https://dash.cloudflare.com/208ba82aaa519349e8de5d010e62629a/workers/d1). Zugriff benötigen nur die Personen, die Feedback bearbeiten.

```sql
SELECT datetime(submitted_at, 'unixepoch') AS eingang_utc,
       section, suggestion, language, allow_publication
FROM team_ideas
WHERE section IN ('spiele', 'piratenjagd', 'wuestenbogen', 'inselpfad', 'das-wehr')
  AND submitted_at > unixepoch() - 90 * 86400
ORDER BY submitted_at DESC
LIMIT 100;
```

Ältere persönliche Piraten-Spuren liegen im jeweiligen Besucherbrowser. Sie sind über den Spiele-Merkzettel auf der Homepage erreichbar. Das Team kann sie erst lesen, wenn der Verfasser sie selbst als neue Rückmeldung einsendet.

Der Wert 0 in `allow_publication` bedeutet teamintern. Nur bei Wert 1 darf das Team den sachlichen Vorschlag nach Prüfung, Entfernung persönlicher Angaben und Übersetzung in `feedback-freigaben.js` auf die öffentliche Ideenwand übernehmen. Eine direkte Einsendung erscheint dort nie automatisch. Zur gezielten Löschung die vollständige Vorgangsnummer des betroffenen Eintrags verwenden. Ein bereits redaktionell veröffentlichter Vorschlag muss separat aus der Freigabeliste entfernt werden.

```sql
DELETE FROM team_ideas WHERE request_key = 'VOLLSTÄNDIGE-VORGANGSNUMMER';
```

Beim nächsten Aufruf des Ideendienstes werden Einsendungen ab 90 Tagen gelöscht. Die Gesamtgrenze beträgt zehn neue Ideen pro Minute und hundert pro 24 Stunden. Dafür werden keine IP-Adressen oder Gerätekennungen in der Ideentabelle benötigt. Für einen Produktionstest genügt der Abruf des Betriebsstatus. Schreibtests gehören in die isolierte Testdatenbank.
