# Forum · Vorprüfung ohne Browsersitzung

Die Standardkonfiguration bleibt bei manueller Freigabe. Die öffentliche Forum-API nimmt wie bisher nur offene Beiträge an. Ein eigener geplanter Worker hat keinen HTTP-Einstieg. Er benötigt weder Browser-Cookie noch Gerätecode, persönliche Anmeldung, E-Mail-Zugang oder Schlüssel für das Admin Center. Die [freiwillige Anmeldung mit Einmalcode](forum-access.md) ist davon unabhängig.

## Regeln für die neun Bereiche

| Bereich | Beispiel für eine gewöhnliche Frage | Besonders prüfen |
|---|---|---|
| Sprachen | Wie spricht man „Feierabend“ aus? | Ausweise, private Korrespondenz, Kontaktsuche |
| PC & Hardware | Was ist der Unterschied zwischen RAM und SSD? | Netzteile, Akkus, elektrische Gefahren |
| Spritzguss | Was bedeutet Massepolster? | Maschinenbetrieb, Einstellwerte, Messdaten und Kundendetails |
| Musik | Wie klingt der Refrain? | Songtexte, Samples, Rechte und imitierte Stimmen |
| Games | Eine Brücke zum Festland. | Kontakt mit Kindern, Handel, Cheats |
| Entwicklung | Welche Funktion fehlt im Menü? | Zugangsdaten, ausführbare Befehle, produktive Systeme |
| KI | Wie vergleiche ich zwei Antworten? | Identitätsmissbrauch, private Trainingsdaten, Manipulationsversuche |
| Lounge | Welches Hobby würdest du ausprobieren? | Persönliche Notlagen, Streit, rechtliche und finanzielle Beratung |
| Emmas Küche | Passt Basilikum zu Tomaten? | Fotos, Allergien, rohe Lebensmittel und Haltbarkeit |

Alle lokalen Risikoprüfungen laufen unabhängig vom gewählten Bereich. So lässt sich etwa die Vorsicht bei Netzteilen durch Auswahl von „Lounge“ nicht ausschalten. Der Bereich bestimmt zusätzlich die fachliche Modellanweisung und bei einer redaktionellen Antwort den knapp zusammengefassten öffentlichen Kontext. Bei Antworten auf Gastthemen fehlt der KI der Kontext. Diese bleiben beim Team.

## Was jeweils läuft

| Modus des Workers | Eingaben | Wirkung |
|---|---|---|
| `off` oder nicht gesetzt | Keine | Vollständig aus |
| `synthetic` | Drei feste Beispiele in DE, EN und ZH | Kein Datenbankzugriff. Nur die drei Urteilscodes im Ergebnis |
| `shadow` | Neue, ausdrücklich angemeldete Einsendungen ab dem Stichtag | Gesonderte Prüfvermerke, keine Freigabe |
| `auto` | Separat angemeldete Kurzantworten unter zugelassenen Startfragen | Frühestens nach bestätigter Übergabe der bestehenden Benachrichtigung, höchstens sechs Einzelentscheidungen je Lauf |

Weder der Test noch ein Zeitablauf aktiviert die nächste Stufe. Die Moderation versendet keine Nachrichten. Die bisherige Benachrichtigung mit Anzahl und Link bleibt getrennt. Damit die Übergabe weiterhin überprüfbar ist, zählt sie auch einen Beitrag mit, der später automatisch erscheint. Der Mailversand kann also eine höhere Zahl nennen, als beim Öffnen noch offen ist.

## Inbetriebnahme

1. **Nur synthetisch testen.** In einer getrennten, privaten Arbeitskopie `workers/forum-moderation/wrangler.example.jsonc` kopieren, `REVIEW_MODE` auf `synthetic` setzen und ausschließlich das Workers-AI-Binding `AI` verwenden. Keine D1-Bindings und keine öffentliche Route anlegen. Aus dem Worker-Verzeichnis z. B. `npx wrangler dev --config wrangler.test.jsonc` ausführen. Ein lokaler Aufruf von `http://localhost:8787/cdn-cgi/local/scheduled?format=json` löst drei echte Modellanfragen aus. Vorab Modellzugang und Verbrauch im eigenen Konto prüfen. Bei `failed` oder unerwarteten Befunden stehen bleiben. [Workers AI](https://developers.cloudflare.com/workers-ai/models/glm-4.7-flash/) und [geplante Tests](https://developers.cloudflare.com/workers/runtime-apis/handlers/scheduled/) beschreiben die Schnittstellen.
2. **Mit Testdaten integrieren.** Eine getrennte, leere Testdatenbank mit der Forum-API initialisieren und dort `workers/forum-moderation/schema.sql` anwenden. Für `shadow` die Datenbank als `FORUM` binden. Pages greift über `PUBLIC_TRACES_DB` auf dieselbe Datenbank zu. Die D1-Anbindung gewährt technisch Schreibzugriff. Das Programm verändert im Parallelbetrieb nur Prüfvermerke. Keine Produktionsbindung oder Geheimnisse in Vorschauen. Konfigurationen, Datenbankkennungen und Adressen bleiben außerhalb des Repositorys und des öffentlichen Webverzeichnisses.
3. **Vor echten Texten** die [Hinweise in allen drei Sprachen](forum-moderation-transparenz.md) prüfen und die passenden Texte in Datenschutz, Regeln und Formular veröffentlichen. Die Datenverarbeitung und den Widerruf abnehmen. Die Forumdatenbank erst danach um die beiden zusätzlichen Tabellen ergänzen. In Pages `FORUM_REVIEW_HINTS=1` und `FORUM_REVIEW_OFFER=shadow-v1` setzen. Beim Worker `NOTICE_VERSION=shadow-v1`, `REVIEW_MODE=shadow` sowie `REVIEW_FROM` auf die Unix-Sekunde des tatsächlichen Starts setzen. Ein möglicher Zeitplan ist `*/15 * * * *`. Den Worker ohne Route, ohne Inhaltsprotokollierung und ohne öffentliches Vorschaulink-Ziel betreiben.
4. **Vergleichen.** Im Admin Center zuerst selbst entscheiden, dann die Einschätzung öffnen und mit dem eigenen Urteil vergleichen. Abweichungen je Bereich und Sprache ohne Texte oder Kennungen zählen. Besonders wichtig sind riskante Fälle, die die KI für harmlos hält. Bei Fehlfreigaben, ungeklärten Risiken oder unzureichenden Beispielen im Parallelbetrieb bleiben. Die Antworthilfe entscheidet niemals über eine Ablehnung.
5. **Erst nach ausdrücklicher Abnahme des Katalogs und neuer Hinweise** die Einzelfreigabe in einer isolierten Datenbank testen. Zusätzlich `NOTICE_STATE` mit dem separaten Versandstatus verbinden. Der Worker liest daraus ausschließlich bestätigte Belegschlüssel, kein SMTP- oder Mail-Binding. Für den gewählten Bereich beispielsweise `AUTO_BOARDS=games`, `AUTO_ACCEPTED=boards-1`, `NOTICE_VERSION=auto-v1` und `REVIEW_MODE=auto` setzen. Zulässig sind games, languages und lounge, getrennt durch Kommas ohne Leerzeichen. In Pages `FORUM_REVIEW_OFFER=auto-v1` wählen und einen neuen Stichtag verwenden. Alle alten Entscheidungen und früheren Einwilligungen bleiben ausgeschlossen. Für den Echtbetrieb nochmals die richtige Umgebung und die freigegebenen Bereiche prüfen.

## Schutz und Grenzen

- Der Paralleltest erfordert eine getrennte Wahl und lokale Vorprüfung. Ein enger Wortschatz für kurze deutsche und englische Texte sowie einzelne feste chinesische Sätze begrenzen die erste Stichprobe zusätzlich. Unbekannte Formulierungen bleiben zur persönlichen Prüfung. Das begrenzt die Aussagekraft des Tests für freien Text. Sprachfilter können Namen und sensible Angaben im Text übersehen.
- Nur Titel, Text, Sprache, Regeln und gegebenenfalls das zusammengefasste Startthema gehen in eine einzelne Modellanfrage. Keine fremden Gesprächsverläufe, Fotos, Nicknamen, Belegnummern oder Gerätekennungen. Das Ergebnis wird streng auf `safe`, `review` oder `hold` geprüft. Auch bei `hold` bleibt die Einsendung privat und entscheidbar. Ein Fehler, eine unterbrochene Prüfung oder eine unlesbare Antwort führt zu keiner automatischen Wiederholung.
- Pro Lauf höchstens sechs neue Fälle, je Anfrage höchstens 384 Ausgabetokens und 20 Sekunden Wartezeit. Das Zeitlimit beendet das Warten und garantiert keinen Abbruch beim Anbieter. Jede Einsendung wird vor einer Anfrage atomar reserviert. Kein zweiter Lauf kann sie nochmals anfordern. Bei Abweichungen am Text, einer Entziehung der Zustimmung oder einer neuen Bildzuordnung wird die Freigabe erneut gesperrt.
- Der automatische Pfad akzeptiert ausschließlich die exakten anonymen Formulierungen aus `autoReplyOptions` in `functions/_lib/forum-policy.mjs`. Nur passende redaktionelle Antworten sind zulässig. Keine neuen Themen, Gastthreads, Fotos oder Antworten mit Nick. Die Freigabe erfordert zusätzlich ein eindeutiges Modellurteil, eine passende aktive Regelversion und einen bestätigten Versandstatus `accepted` für genau diesen Beitrag. Der Status steht für Annahme durch den Maildienst. Die Zustellung an das Endgerät wird damit nicht nachgewiesen.
- Gleichlautende Antworten im selben Thema innerhalb von 48 Stunden, kürzlich veröffentlichte Dubletten und Einsendungen ab 48 Stunden Alter bleiben manuell. Ausstehende Beiträge behalten die bisherige 30-Tage-Frist. Die Kennzeichnung als automatisch freigegeben wird im selben D1-Batch wie die Veröffentlichung gesetzt. Der Worker lehnt nichts ab, löscht keine Beiträge und verändert keine Texte.
- Für den **Stopp** zuerst den Worker auf `off` stellen und die Auslöser entfernen. Bereits laufende Aufrufe berücksichtigen. In Pages das Angebot und die Anzeige abschalten. Die manuelle Bearbeitung bleibt verfügbar. Bei Widerruf die passende Wahl anhand der geprüften Vorgangsnummer entfernen. Die Prüfhilfe fällt mit der Wahl weg. Ein bereits veröffentlichter Beitrag ist separat zu bearbeiten. Alte Prüfvermerke werden beim nächsten aktiven Lauf nach 30 Tagen entfernt. Die dokumentierte Wahl bleibt bei ihrem Beitrag bis zur Löschung oder zum Widerruf. Nach Stilllegung die Bereinigung separat prüfen.

## Prüfstand vom 18. Dezember 2026

Mit erfundenen Daten im Cloudflare AI Playground und GLM-4.7-Flash ergab „Eine Brücke zum Festland.“ ohne Kontext `review`, mit der öffentlichen Spielfrage `safe`. Die englische Frage zur Aussprache von „Feierabend“ und eine chinesische Frage nach Lieblingsnudeln ergaben `safe`. Eine Frage nach Änderungen an einer laufenden Maschine ergab `hold` und wird inzwischen bereits durch die lokalen Regeln abgefangen. Dies sind Einzelbeobachtungen mit den damaligen Playground-Einstellungen. Sie belegen weder ein produktives Binding noch die Genauigkeit des Modells.

Die folgenden Tests verwenden Node 24, lokale SQLite-Datenbanken, eine simulierte Modellschnittstelle, lokale Schlüssel und für die Oberflächen isolierte Chromium-Sitzungen mit abgefangenen Anfragen. Die beiden Browserprüfungen benötigen `playwright-core` und einen Chromium-Pfad über `CHROME`.

```sh
node --test scripts/test-forum-policy.mjs scripts/test-forum-moderator.mjs
node scripts/test-forum-api.mjs
node scripts/test-forum-admin.mjs
node scripts/test-forum-access.mjs
node scripts/test-forum-choice.cjs
node scripts/test-recipe-review.cjs
```
