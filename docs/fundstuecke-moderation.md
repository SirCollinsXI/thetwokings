# Fundstücke moderieren

Öffne im Cloudflare-Dashboard das Pages-Projekt für TheTwoKings.de und unter **Settings → Bindings** die Produktionsbindung `PUBLIC_TRACES_DB`. Öffne deren D1-Datenbank unter **Storage & databases → D1 → Console**. Nur Kontomitglieder mit Leserecht für diese Datenbank können den Eingang auslesen. Freigabe und Löschung benötigen Schreibrecht. Die Pages-Function legt ihre eigene Tabelle beim ersten Zugriff an. Exporte der Warteschlange enthalten private Einreichungen.

## Eingang auf einem Deployment prüfen

Rufe auf genau der zu prüfenden Adresse `/api/fundstuecke?lang=de` auf. Die Antwort muss JSON enthalten. `available: true` bestätigt, dass der Feed seine Moderationstabelle erreicht. `available: false` lässt die redaktionellen Beispiele lesbar, während die Warteschlange auf diesem Deployment nicht erreichbar ist. Eine HTML-Startseite an dieser Adresse weist auf einen Stand vor Einführung der Function oder eine falsche Route hin.

Cloudflare verwaltet die Bindungen für Preview und Production getrennt. Für einen schreibfähigen Vorschautest wähle im Pages-Projekt unter **Settings → Bindings** die Umgebung **Preview**, binde dort eine eigene Test-D1 unter `PUBLIC_TRACES_DB` und deploye den betreffenden Branch erneut. Prüfe den Feed auf der neuen Deployment-Adresse. Die öffentliche Website verwendet weiterhin die Production-Bindung. Formular-, Freigabe- und Löschtests laufen im automatischen Browserdurchlauf mit einer isolierten Datenbank. [Cloudflare-Dokumentation](https://developers.cloudflare.com/pages/functions/bindings/)

## Eingang lesen

```sql
SELECT request_key, public_id, datetime(submitted_at,'unixepoch') AS eingang_utc,
       place, language, observation, kind, consent_version
FROM discoveries
WHERE published_at IS NULL AND submitted_at > unixepoch() - 2592000
ORDER BY submitted_at;
```

Passt der Hinweis zum Ort, lässt er sich ausprobieren und darf der Text öffentlich erscheinen? Prüfe insbesondere persönliche Angaben, fremde Inhalte und beleidigende Aussagen. Die Angabe zu Mensch oder KI ist eine freiwillige Selbstauskunft. Leere Angaben bleiben leer. Datum und Vorgangsnummer des Eingangs bleiben im Betreiberbereich.

## Freigeben und ansehen

Kopiere die private Vorgangsnummer aus der geprüften Zeile in die folgende Abfrage. Kontrolliere, dass genau eine Zeile geändert wurde.

```sql
UPDATE discoveries SET published_at = unixepoch()
WHERE request_key = 'VORGANGSNUMMER' AND consent_version = 1
  AND published_at IS NULL AND submitted_at > unixepoch() - 2592000;
```

Das Fundstück ist danach unter `/fundstuecke/OEFFENTLICHE-ID?lang=de` erreichbar. Der Wert für OEFFENTLICHE-ID steht in `public_id`. Der Feed `/api/fundstuecke?lang=de` zeigt die Teambeiträge und bis zu 100 der zuletzt freigegebenen Gastbeiträge. Ältere Beiträge bleiben über ihre Adresse erreichbar. `en` und `zh` wechseln die Sprache der Seite; Gastbeiträge tragen ihre Originalsprache. Unter `/api/fundstuecke?lang=de&id=OEFFENTLICHE-ID` ist derselbe freigegebene Beitrag als JSON abrufbar.

## Ablehnen oder auf Wunsch entfernen

Der Besucher kann die private Vorgangsnummer oder nach Freigabe den öffentlichen Link angeben. Ordne den Eintrag genau zu und lösche nur diese Zeile.

```sql
DELETE FROM discoveries WHERE request_key = 'VORGANGSNUMMER';
```

Mit einem öffentlichen Link kannst du stattdessen `WHERE public_id = 'OEFFENTLICHE-ID'` verwenden. Der Beitrag verschwindet aus Feed und Detailseite. Wartende Einträge verfallen nach 30 Tagen; Feedaufrufe und Einreichungen räumen abgelaufene Einträge auf. Der Eingang begrenzt neue Vorschläge auf insgesamt zehn pro Minute, 100 pro Tag und 150 in der Warteschlange. Alte Grußkarten, private Nachrichten und Browsernotizen durchlaufen diesen Kanal nur als eigenständig neu eingereichte Vorschläge.
