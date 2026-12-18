# Das Moderationsdashboard im Admin Center

Nach der Anmeldung öffnet das Dashboard die Übersicht für alle neun Forenbereiche. Die Zeilen lassen sich einzeln aufklappen. Ein Ziel oder ein neuer PDCA-Schritt verändert ausschließlich den Arbeitsstand im gewählten Bereich. Die Berechtigungen, Prüfregeln und Freigaben bleiben dabei unverändert.

## Was wird gezählt?

Die Auswertung berücksichtigt den heutigen UTC-Kalendertag und die 29 vorangegangenen UTC-Kalendertage. Sie beginnt frühestens mit der Einrichtung der Statistik. Wegen der unterschiedlichen Zählzeitpunkte kann es für einen Bereich an einem Tag mehr Entscheidungen als neue Beiträge geben.

| Wert | Bedeutung |
|---|---|
| Offen | Tatsächlich offene Einsendungen innerhalb ihrer 30-Tage-Frist, einschließlich älterer Fälle aus der Zeit vor der Einrichtung |
| Eingänge | Themen und Antworten nach Eingangsdatum. Im Admin Center abgelehnte oder nachträglich entfernte Beiträge zählen weiterhin zum damaligen Eingangstag |
| Entscheidungen | Erfolgreiche Freigaben und Ablehnungen im Admin Center nach Entscheidungsdatum. Das spätere Entfernen eines veröffentlichten Beitrags oder Fotos ist keine weitere Entscheidung |
| KI-Vergleiche | Entscheidungen mit passendem Paralleltest, unverändertem Text, passender Regelversion und gültiger Zusatzwahl |
| KI-Ausfälle | Beim Entscheiden lag ein passender Prüfvermerk mit technischem Fehler vor. Fehlende oder noch laufende Prüfungen gehören hier nicht dazu |

Die beiden Achsen der Vergleichstabelle zeigen getrennt, wie die KI einen Text bewertete und wie das Team entschied. „Vorsicht“ bündelt einen Warnhinweis und eine Bitte um genauere Durchsicht. Das ist keine Ablehnung. Ein Warnhinweis kann auch dann hilfreich gewesen sein, wenn das Team den Beitrag freigab. Umgekehrt verdient ein vom Team abgelehnter Beitrag mit unauffälligem KI-Urteil besondere Aufmerksamkeit. Eine abweichende Entscheidung allein belegt noch keinen Modellfehler.

Die Stichprobe umfasst nur freiwillig teilnehmende und vom Vorfilter zugelassene Texte. Ohne Vergleichsfälle bleibt die Qualität der KI offen. Es wird keine allgemeine Trefferquote aus einer solchen Auswahl abgeleitet. Die Auswertung zählt Entscheidungen am geschützten Admin-Endpunkt. Direkte Datenbankeingriffe und etwaige spätere automatische Freigaben außerhalb dieses Endpunkts sind darin nicht als Teamentscheidungen enthalten.

## PDCA für einen Bereich

1. **Plan** · Wähle ein Ziel. Bei auffälligen Abweichungen bietet sich „Risiken früher erkennen“ an.
2. **Do** · Probiere einen erfundenen Testfall aus. Für Spritzguss eignen sich zum Beispiel eine Begriffsfrage und eine Frage zu Eingriffen an laufenden Maschinen. Markiere den Test erst anschließend als durchgeführt.
3. **Check** · Prüfe die Fälle in der Tabelle und die Ergebnisse der gezielten Tests. Berücksichtige Stichprobengröße und Ausfälle.
4. **Act** · Leite eine konkrete Verbesserung ab, teste die geänderte Regel getrennt und schließe den Zyklus ab. Der Bereich kehrt danach ohne ausgewähltes Ziel zu Plan zurück.

Bei konkurrierenden Änderungen gewinnt der zuerst gespeicherte Schritt. Nach einer Konfliktmeldung den aktuellen Arbeitsstand neu laden. Die Versionsnummer jeder Kategorie bleibt auch über das Ende eines Zyklus hinaus eindeutig.

## Einrichtung und Datensparsamkeit

Für die Statistik die bestehende Forumdatenbank zunächst um `workers/forum-moderation/schema.sql` ergänzen. Anschließend `workers/forum-moderation/pdca.sql` anwenden. Beide Dateien können wiederholt angewendet werden. Der ursprüngliche Messbeginn bleibt erhalten. Ohne vollständiges Schema zeigt das Dashboard nur den offenen Bestand. Es erzeugt keine erfundenen Werte oder rückwirkenden KI-Vergleiche. Eine verfügbare Statistik allein belegt keinen laufenden KI-Dienst. Für die [gesonderte Betriebsfreigabe](forum-vorpruefung.md) werden zusätzlich die Tabelle `forum_review_runtime`, das Binding `FORUM_AI` und eine erfolgreiche dreisprachige Probe benötigt.

- `forum_pdca_daily` enthält pro UTC-Tag, Bereich und Messwert nur eine Anzahl. Überalterte Tagessummen werden beim nächsten Dashboard-Aufruf oder gezählten Moderationsschritt bereinigt.
- `forum_pdca_cycles` enthält den Beginn der Messung und pro bearbeitetem Bereich das aktuelle feste Ziel, eine fortlaufende Revision und den Zeitpunkt der letzten Änderung. Daraus wird der aktuelle Schritt bestimmt.
- Die Statistik enthält keine Beiträge, Namen, Bilder, Belegnummern oder Anmeldedaten. Die API liefert dem Dashboard nur aggregierte Werte und den Arbeitsstand. Die ursprüngliche Prüfentscheidung wird zusammen mit der unmittelbar vorherigen Datensicht in einer Transaktion verarbeitet. Erst nach erfolgreicher Entscheidung werden Summen fortgeschrieben. Scheitert diese gesonderte Zählung, bleibt die Entscheidung gültig und die Statistik kann unvollständig sein. Ein direkter Eingriff in D1 kann ebenfalls zu Lücken führen.
- Die Zeitreihe und der Arbeitsstand stehen ausschließlich nach erfolgreicher Anmeldung über die bestehende interne API zur Verfügung. Beim Laden und Speichern wird die Berechtigung erneut in der jeweiligen Datenbankoperation geprüft.

## Lokale Prüfung

```sh
node --test scripts/test-forum-pdca.mjs
node scripts/test-forum-admin.mjs
node scripts/test-forum-access.mjs
node scripts/test-forum-pdca.cjs
```

Die API-Tests verwenden ausschließlich synthetische Fälle und SQLite im Arbeitsspeicher. Für die Oberflächenprüfung werden Chromium und `playwright-core` benötigt. Bei Bedarf `CHROME` auf die lokale ausführbare Datei setzen.
