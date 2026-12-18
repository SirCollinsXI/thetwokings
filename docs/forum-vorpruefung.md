# Forum · Vorprüfung ohne Browsersitzung

Im Parallelbetrieb bleibt jede Entscheidung beim Team. Die Forum-API legt neue Beiträge in die manuelle Warteschlange. Die Pages-Funktion kann geeignete Beiträge mit gesonderter Einwilligung nach der Annahme prüfen. Sie braucht dazu weder Browser noch Gerätefreigabe. Der [persönliche E-Mail-Zugang](forum-mail-login.md) und die [Auswertung im Admin Center](forum-pdca.md) sind getrennt davon eingerichtet.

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

## Inbetriebnahme auf Pages

1. **Vorbereiten.** In einer leeren Testinstallation die regulären Forumtabellen initialisieren. Die [Hinweise in allen drei Sprachen](forum-moderation-transparenz.md), den Widerruf, die Länder der Datenverarbeitung und die Aufbewahrung prüfen. Nur in der freigegebenen Umgebung die Dateien `schema.sql`, `pdca.sql` und `runtime.sql` aus `workers/forum-moderation/` in dieser Reihenfolge auf die Forumdatenbank anwenden. Alle drei lassen sich wiederholt einspielen. Der Startzustand ist `off`. Die optionale Einrichtung der Mail-Anmeldung erfolgt getrennt.
2. **Verbinden.** In der Produktionsumgebung der Website die Forumdatenbank als `PUBLIC_TRACES_DB` beibehalten, Workers AI als `FORUM_AI` binden und den geprüften Stand bereitstellen. Keine Produktionsbindung oder Geheimnisse in Vorschauen. Das Konto und die Modellnutzung vor der Probe auf verfügbares Kontingent prüfen. Das Programm bestellt keinen Tarif. [Modellinformationen bei Cloudflare](https://developers.cloudflare.com/workers-ai/models/glm-4.7-flash/).
3. **Probelauf.** Die erste Anweisung unten ausführen. Anschließend die Forumsübersicht über die Hauptdomain öffnen. Der nächste erfolgreiche GET der Forum-API reserviert die Probe genau einmal und startet drei parallele Modellanfragen mit erfundenen deutschen, englischen und chinesischen Eingaben. Die zweite Anweisung zeigt die drei Ergebnisse und den Zeitpunkt. Nur bei `passed` und dreimal `safe` fortfahren. Bei `checking` auf die Antwort warten. Bei einem Abbruch oder Fehler die Ursache prüfen und nach Behebung den Zustand bewusst über `off` zurücksetzen. Kein automatischer Wiederholungsversuch.

```sql
UPDATE forum_review_runtime SET state='probe' WHERE id=1 AND state='off';
SELECT state,de,en,zh,tested_at FROM forum_review_runtime WHERE id=1;
```

4. **Parallelbetrieb starten.** Erst nach Prüfung der Ergebnisse, der veröffentlichten Hinweise und der manuellen Warteschlange die folgende separate Anweisung ausführen. Die Zustimmung bleibt standardmäßig leer. Kontrollieren, dass die Auswahl freiwillig ist, dass das Dashboard den richtigen Zustand zeigt und dass die regulären Meldungen weiter funktionieren.

```sql
UPDATE forum_review_runtime SET state='shadow',started_at=unixepoch()
WHERE id=1 AND state='passed' AND de='safe' AND en='safe' AND zh='safe';
```

5. **Vergleichen.** Im Admin Center zuerst ein eigenes Urteil bilden und dann den Hinweis aufklappen. Im Dashboard Fälle mit unauffälligem KI-Urteil und Ablehnung durch das Team vorrangig besprechen. Die Ziele und den Fortschritt im jeweiligen Bereich festhalten. Externe Dienste dürfen während des Vergleichs keine unabhängigen Freigaben vornehmen.
6. **Anhalten.** `UPDATE forum_review_runtime SET state='off' WHERE id=1` stoppt neue Prüfungen. Bereits laufende Anfragen können noch beim Anbieter eintreffen. Rückstände bei Stilllegung fristgerecht aufräumen. Das Forum bleibt manuell nutzbar. Ohne nutzbares Binding oder Betriebsstatus wird keine neue KI-Einwilligung angeboten.

Der Parallelbetrieb verarbeitet im Hintergrund nur die jeweils neu eingegangene Einsendung. Es gibt keinen Sammellauf für Altbeiträge. Die getrennte Benachrichtigung enthält nur die Anzahl und den Link. Für diese Betriebsart keinen zusätzlichen Moderations-Worker und keinen Moderationszeitplan aktivieren. Der experimentelle, separat getestete Zeitplan im Worker-Verzeichnis bleibt aus. Weder ein PDCA-Schritt noch ein Zeitablauf noch eine Umgebungsvariable kann die produktive Forum-API auf automatische Veröffentlichung umstellen. Eine spätere Änderung erfordert eine eigene Entscheidung, aktualisierte Hinweise und neue Einwilligungen.

## Schutz und Grenzen

- Der Paralleltest erfordert eine getrennte Wahl und lokale Vorprüfung. Ein enger Wortschatz für kurze deutsche und englische Texte sowie einzelne feste chinesische Sätze begrenzen die erste Stichprobe zusätzlich. Unbekannte Formulierungen bleiben zur persönlichen Prüfung. Das begrenzt die Aussagekraft des Tests für freien Text. Sprachfilter können Namen und sensible Angaben im Text übersehen.
- Nur Titel, Text, Sprache, Regeln und gegebenenfalls das zusammengefasste Startthema gehen in eine einzelne Modellanfrage. Keine fremden Gesprächsverläufe, Fotos, Nicknamen, Belegnummern oder Gerätekennungen. Das Ergebnis wird streng auf `safe`, `review` oder `hold` geprüft. Auch bei `hold` bleibt die Einsendung privat und entscheidbar. Ein Fehler, eine unterbrochene Prüfung oder eine unlesbare Antwort führt zu keiner automatischen Wiederholung.
- Pro neuer Einsendung höchstens eine Modellanfrage, je Anfrage höchstens 384 Ausgabetokens und 20 Sekunden Wartezeit. Das Zeitlimit beendet das Warten und garantiert keinen Abbruch beim Anbieter. Jede Einsendung wird vor einer Anfrage atomar reserviert. Kein zweiter Lauf kann sie nochmals anfordern. Bei Abweichungen am Text, einer Entziehung der Zustimmung oder einer neuen Bildzuordnung wird die Freigabe erneut gesperrt.
- Die Betriebsart `shadow` hat keinen Pfad zur Veröffentlichung. Die vorhandenen Versuchsfunktionen für `auto-v1` sind von der produktiven Pages-Funktion getrennt. Es werden weder Einwilligungen dafür eingeholt noch Beiträge aus dem Paralleltest übernommen.

## Prüfstand vom 18. Dezember 2026

Mit erfundenen Daten im Cloudflare AI Playground und GLM-4.7-Flash ergab „Eine Brücke zum Festland.“ ohne Kontext `review`, mit der öffentlichen Spielfrage `safe`. Die englische Frage zur Aussprache von „Feierabend“ und eine chinesische Frage nach Lieblingsnudeln ergaben `safe`. Eine Frage nach Änderungen an einer laufenden Maschine ergab `hold` und wird inzwischen bereits durch die lokalen Regeln abgefangen. Dies sind Einzelbeobachtungen mit den damaligen Playground-Einstellungen. Sie belegen weder ein produktives Binding noch die Genauigkeit des Modells.

Die folgenden Tests verwenden Node 24, lokale SQLite-Datenbanken, eine simulierte Modellschnittstelle, lokale Schlüssel und für die Oberflächen isolierte Chromium-Sitzungen mit abgefangenen Anfragen. Die Browserprüfungen benötigen `playwright-core` und einen Chromium-Pfad über `CHROME`.

```sh
node --test scripts/test-forum-policy.mjs scripts/test-forum-moderator.mjs scripts/test-forum-pdca.mjs scripts/test-forum-mail-login.mjs
node scripts/test-forum-api.mjs
node scripts/test-forum-admin.mjs
node scripts/test-forum-access.mjs
node scripts/test-forum-choice.cjs
node scripts/test-recipe-review.cjs
node scripts/test-forum-pdca.cjs
node scripts/test-forum-mail.cjs
```
