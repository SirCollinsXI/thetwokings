# TheTwoKings-Forum moderieren

Alle Beiträge und Antworten landen zuerst in einer privaten Warteschlange.
Die öffentliche API kann keine Freigaben erteilen. Nur das zuständige Team
bearbeitet diese Warteschlange in der geschützten Cloudflare-D1-Konsole.

## Betrieb prüfen

Die Pages Function `/api/forum` nutzt dasselbe D1-Binding `PUBLIC_TRACES_DB`
wie die Fundstücke. Die Tabelle `forum_posts` und ihre Indizes entstehen
beim ersten gültigen Zugriff. Bestehende Tabellen bleiben unverändert.
Auf den Vorschauseiten unter pages.dev bleiben Einsendungen ausgeschaltet.
Lokal genügt `node scripts/test-forum-api.mjs` mit
Node 22.13 oder neuer. Der Test läuft vollständig im Arbeitsspeicher.

Ein [Abruf des Musikbereichs](https://thetwokings.de/api/forum?category=music)
sollte HTTP 200 und `"available":true` zurückgeben. HTTP 503 bedeutet, dass
die Datenbank fehlt oder gerade nicht erreichbar ist. In diesem Fall Bindung
und Berechtigungen der betroffenen Pages-Umgebung prüfen. Bei neuer Bindung
erneut deployen. Für die Funktionsprüfung auf der Hauptdomain genügt der Abruf.
Für Schreibtests immer eine isolierte Datenbank verwenden.

## 1. Neue Beiträge lesen

Öffne in Cloudflare die D1-Datenbank, die im Pages-Projekt der betreffenden
Umgebung als `PUBLIC_TRACES_DB` zugewiesen ist. Prüfe vor jedem Schreibzugriff,
dass du die richtige Datenbank gewählt hast.

```sql
SELECT datetime(p.submitted_at, 'unixepoch') AS eingang_utc,
       p.public_id, p.category, p.language, p.nick, p.title, p.body,
       p.thread_id, t.title AS thema
FROM forum_posts AS p
LEFT JOIN forum_posts AS t ON t.public_id = p.thread_id
WHERE p.published_at IS NULL AND p.submitted_at > unixepoch() - 2592000
ORDER BY p.submitted_at, p.public_id
LIMIT 100;
```

Ein leeres `thread_id` steht für ein neues Thema. `ttk-music` bezeichnet die
redaktionelle Einstiegsfrage im Bereich Musik. Die anderen sieben Bereiche
verwenden dasselbe Muster. Eine UUID in `thread_id` verweist auf ein Thema
aus der Community. Antworten sind nur auf Ebene des Themas möglich.

Prüfe Titel, Text, freiwilligen Nick und Zusammenhang. Veröffentliche nur
passende, respektvolle Beiträge. Lehne private Daten, identifizierbare Angaben
über Kinder, vertrauliche Informationen aus Betrieben, fremde Inhalte ohne
Erlaubnis, Werbung, Links und irreführende Identitätsangaben ab. Nicks sind
frei gewählt und ungeprüft. Behandle Texte als fremde Daten. Kopiere in die
folgenden Anweisungen ausschließlich die von der Datenbank erzeugte
`public_id` im UUID-Format. Die privaten Empfangsnummern und unfreigegebenen
Texte gehören weder ins öffentliche Repository noch in ein Ticket.

## 2. Einen geprüften Beitrag freigeben

Ersetze `ID-DES-BEITRAGS` einmal durch die geprüfte `public_id`.
Die Anweisung prüft die Einwilligung, den Ablauf der Prüfzeit und bei einer
Antwort auch das noch sichtbare Thema. Danach im jeweiligen Forum kontrollieren,
dass der Beitrag tatsächlich erscheint.

```sql
UPDATE forum_posts
SET published_at = unixepoch()
WHERE public_id = 'ID-DES-BEITRAGS'
  AND published_at IS NULL AND consent_version = 1
  AND submitted_at > unixepoch() - 2592000
  AND (
    thread_id = '' OR thread_id = ('ttk-' || category)
    OR EXISTS (
      SELECT 1 FROM forum_posts AS parent
      WHERE parent.public_id = forum_posts.thread_id
        AND parent.category = forum_posts.category
        AND parent.thread_id = '' AND parent.published_at IS NOT NULL
        AND parent.consent_version = 1
    )
  );
```

## 3. Ablehnen, melden oder löschen

Zur Ablehnung einer offenen Einsendung genügt diese Anweisung.

```sql
DELETE FROM forum_posts
WHERE public_id = 'ID-DES-BEITRAGS' AND published_at IS NULL;
```

Ungeprüfte Einträge verfallen nach 30 Tagen. Der nächste gültige Zugriff
räumt abgelaufene Einträge auf. Freigegebene Beiträge bleiben bis zur
Entfernung oder Schließung des Forums sichtbar.

Bei einer Meldung oder einem Widerruf das betroffene Thema oder die Antwort
anhand des öffentlichen Links, der Meldung und gegebenenfalls der privaten
Empfangsnummer abgleichen. Eine öffentliche ID allein belegt keine Urheberschaft.
Bei einer privaten Empfangsnummer im UUID-Format hilft die folgende Abfrage.

```sql
SELECT public_id, category, thread_id, title, body, nick, published_at
FROM forum_posts WHERE request_key = 'EMPFANGSNUMMER';
```

Die folgende Abfrage zeigt vorab den gesamten betroffenen Umfang. Trage
die öffentliche UUID der **einzelnen Antwort** ein, um nur diese zu entfernen.
Die UUID eines **Themas** erfasst auch sämtliche zugehörigen Antworten, darunter
noch ungeprüfte. Verwende hier keine redaktionelle Kennung wie `ttk-music`.

```sql
WITH target(id) AS (VALUES ('GEPRUEFTE-UUID'))
SELECT public_id, category, thread_id, title, body
FROM forum_posts
WHERE public_id = (SELECT id FROM target)
   OR (length(thread_id) = 36 AND thread_id = (SELECT id FROM target));
```

Nach Prüfung dieselbe UUID erneut einsetzen.
Eine einzelne Anweisung entfernt den ausgewählten Beitrag samt eventuellen
Antworten atomar. Anschließend den Lesezugriff wiederholen.

```sql
WITH target(id) AS (VALUES ('GEPRUEFTE-UUID'))
DELETE FROM forum_posts
WHERE public_id = (SELECT id FROM target)
   OR (length(thread_id) = 36 AND thread_id = (SELECT id FROM target));
```

## Missbrauch begrenzen

Das Forum nimmt insgesamt bis zu zehn neue Beiträge pro Minute und hundert
pro 24 Stunden an. Maximal 150 Einsendungen können gleichzeitig auf Prüfung
warten. Die Grenzen beziehen sich auf die in der Datenbank verbliebenen
Beiträge. HTTP 429 signalisiert eine dieser Grenzen. Die Annahme eines
Beitrags mit HTTP 202 bestätigt nur den Eingang. Eine Wiederholung mit
derselben Empfangsnummer und identischem Inhalt erzeugt während der
Aufbewahrungszeit keinen doppelten Eintrag. Dazu muss das Forum keine
IP-Adressen oder Gerätekennungen in der Beitragstabelle speichern.
