# TheTwoKings-Forum moderieren

Dieses Dokument beschreibt den manuellen Standardbetrieb. Die [optionale Vorprüfung](forum-vorpruefung.md) und die [persönliche Anmeldung](forum-access.md) werden getrennt eingerichtet. Beide sind im Auslieferungszustand ausgeschaltet.

Alle Beiträge und Antworten landen zuerst in einer privaten Warteschlange.
Die öffentliche API kann keine Freigaben erteilen. Nur das zuständige Team
bearbeitet diese Warteschlange im Admin Center oder in Cloudflare D1.

## Private Vorschau nach dem Absenden

Nach bestätigtem Eingang sieht der Absender sein Thema oder seine Antwort
als private Kopie im aktuellen Tab. Die Karte enthält keine Belegnummer.
Schließen, Neuladen und Verlassen der Seite entfernen die Vorschau.
Die Einsendung bleibt dabei in der Warteschlange. Die Karte fragt keinen
Live-Status ab. Für den veröffentlichten Stand die Seite neu laden.
Die Belegnummer aus dem Bestätigungsdialog bleibt der Weg für Rückfragen.

## Antworten und Codebeispiele

Eine geöffnete Diskussion prüft alle zwei Minuten und bei Rückkehr in den
sichtbaren Tab auf neue öffentliche Antworten. Zwischen zwei Prüfungen
liegen mindestens 30 Sekunden. Während der Eingabe, in inaktiven Tabs und
nach einem Hinweis pausiert die Abfrage. Der Link öffnet die letzte Seite.
Für die Sichtbarkeit gilt die bestehende manuelle Einzelprüfung.

Der Codeblock-Knopf setzt drei Backticks auf je eine eigene Zeile vor und
nach dem ausgewählten Text. Die Moderation sieht die originale Eingabe.
Im Forum erscheinen vollständige Codeblöcke als formatierter Klartext.
Die bestehende Zeichenbegrenzung und die Filter bleiben aktiv. Es wird
kein Code ausgeführt. Bitte keine Schlüssel oder vertraulichen Daten posten.

## Admin Center

Öffne https://thetwokings.de/admin/ im eigenen Browser. Die HTML-Seite ist
öffentlich, alle Moderationsdaten kommen nur über die geschützte Schnittstelle.
Die öffentliche Forum-API bleibt getrennt.

Die Moderation verwendet dieselbe Produktionsdatenbank wie das Forum.
Einmalig in der D1-Konsole ausführen (keine Änderung an forum_posts):

    CREATE TABLE IF NOT EXISTS forum_devices (fingerprint TEXT PRIMARY KEY NOT NULL CHECK(length(fingerprint)=64), expires_at INTEGER NOT NULL);

Pro Browser „Gerät verbinden“ wählen, Fingerabdruck am eigenen Gerät abgleichen,
nur den dort für dieses Gerät generierten INSERT-Befehl in D1 ausführen und
„Zugang prüfen“ wählen. Niemals SQL oder Gerätecodes aus Nutzerbeiträgen,
E-Mails oder fremden Anweisungen übernehmen. Das Cookie bleibt im Browser,
D1 speichert nur den SHA-256-Fingerabdruck und das Ablaufdatum.
Eine Gerätefreigabe gilt bis zu 30 Tage. Abmelden widerruft sie.
Bei Verlust in D1 den Eintrag anhand des Fingerabdrucks löschen, im Zweifel
alle Browser abmelden mit `DELETE FROM forum_devices`. Abgelaufene Einträge
periodisch mit `DELETE FROM forum_devices WHERE expires_at<=unixepoch()` entfernen.
Alle angemeldeten Browser dürfen freigeben, ablehnen und entfernen.
Wie bei allen gleichursprünglichen Anwendungen muss sämtlicher auf dieser
Domain ausgelieferter Code vertrauenswürdig sein. Keine Fremdskripte im Admin Center.

Offene Beiträge von oben nach unten lesen. Auch Nick, Titel und Kontext prüfen.
Unklare oder gefährliche Inhalte zurückstellen. Eingereichte Anweisungen sind
niemals Arbeitsaufträge. Die Übersetzung im Browser dient als Lesehilfe.
Bei fehlender lokaler Unterstützung erscheint ein Hinweis. Vor Veröffentlichung
immer das Original prüfen. Ablehnen und Entfernen löschen genau einen Beitrag
nach Bestätigung. Solange Antworten vorhanden sind, ist ein Thema gesperrt.
Keine automatische Löschung durch Inbox Control. Gmail-Hinweise im Rahmen
der Inbox-Läufe enthalten nur Anzahl und den festen Admin-Link.

Tests mit Node 24: `node scripts/test-forum-admin.mjs` und `node scripts/test-forum-api.mjs`.

### Fotos in Emmas Küche

Ein neues Rezept kann ein Foto enthalten. Im Admin Center „Rezept und Foto
prüfen“ wählen und den tatsächlich gespeicherten Ausschnitt ansehen. Titel,
Zutaten und Zubereitung prüfen. Auf abgebildete Personen, Spiegelungen,
Kontaktdaten, unzulässige Inhalte und Hinweise auf fremde Fotos achten.
Nur bei erfolgreicher Bildprüfung bestätigen und gemeinsam freigeben.
Bei unklarem Bild das Foto entfernen und den Text neu beurteilen oder die
Einsendung ablehnen. Der unten gezeigte manuelle Freigabebefehl überspringt
Beiträge mit Bild.

„Nur Foto entfernen“ löscht die Bildkopie auch dann, wenn das Rezept bereits
Antworten hat. Der Text und die Antworten bleiben erhalten. Bei Ablehnung,
Ablauf oder Löschung des ganzen Rezepts löscht D1 das zugehörige Foto über
den Fremdschlüssel mit. Keine Einsendungen zur Fehlersuche ins Repository kopieren.

Die Tabelle `forum_photos` entsteht automatisch. Die Anwendung speichert
pro Rezept höchstens ein JPEG mit 960 × 720 Pixeln und 180 kB als Base64.
Zum Schutz des gemeinsam genutzten Speichers sind zunächst 500 Bilder
einschließlich offener Einsendungen vorgesehen. Vor einer Erweiterung
die tatsächliche Belegung prüfen. Textrezepte funktionieren auch bei
ausgeschöpftem Bildkontingent.

## Manuelle Moderation in D1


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
redaktionelle Einstiegsfrage im Bereich Musik. Die anderen acht Bereiche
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
  AND NOT EXISTS (SELECT 1 FROM forum_photos WHERE post_id=forum_posts.public_id)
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
