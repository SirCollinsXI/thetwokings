# TheTwoKings · Analytics Center – Roadmap V1.0

Stand: 07.12.2026 · Tagesabschluss · Konzept, keine produktive Datenerhebung

## Ziel und Leitplanken

Die Plattform nach tatsächlicher Nutzung, freiwilligem Feedback und technischem Aufwand weiterentwickeln. Kein Werbetracking, keine individuellen Besucherprofile, keine unnötigen Einwilligungsbanner. Datenschutz durch Datensparsamkeit, nicht durch Umgehung einer erforderlichen Einwilligung. Kinder gehören zur möglichen Zielgruppe; besondere Schutzbedürfnisse berücksichtigen. Keine Bewertung oder Rangliste einzelner Lernender.

## Bestätigter Ausgangspunkt

- Restlicht V0.5 ist veröffentlicht. Der Musikplayer und die Lernstandsfunktion sollen nutzbar bleiben.
- Der Betreiber hat am 07.12.2026 die Auswahl **Enable, excluding visitor data in the EU** in der Cloudflare Web Analytics-Konfiguration für thetwokings.de gezeigt. Nach Cloudflare-Dokumentation gilt der Ausschluss anhand geschätzter IP-Geolokation für EWR, Großbritannien und Schweiz. Das betrifft RUM, nicht alle serverseitigen Cloudflare-Verarbeitungen. Kontoeinstellungen bleiben unverändert.
- [Datenschutz-Patch #76](https://github.com/SirCollinsXI/thetwokings/pull/76), Head `67672c9`: Functional browser storage, Wilson Trainer Checks und Homepage on Cloudflare Pages erfolgreich abgeschlossen. PR ist offen und im Entwurfsstatus; GitHub meldet ihn bei der letzten Abfrage als nicht mergefähig. Aktueller main `aef338d` weicht von der damaligen Basis ab. Ursache und Konflikte vor Veröffentlichung klären, nach Abgleich erneut testen. Kein Merge in diesem Dokumentationspaket.
- Vorhandene Cloudflare-Zonenstatistik bietet im Free-Tarif HTTP-Anfragen, Bandbreite, Unique Visitors (IP-basierte Näherung) und Anfragen nach Ländern. Cloudflare dokumentiert mindestens 30 Tage verfügbare Historie; konkrete Datenfelder/Abfragegrenzen hängen vom Datensatz und Tarif ab. Detaillierte Privacy-first HTTP Traffic Analytics mit HTML-Pageviews/Visits sind laut Anbieter den kostenpflichtigen Tarifen zugeordnet. Kein Upgrade beschlossen.
- Private Dashboard-Messwerte, Account-/Site-IDs, Screenshots und Zugangsdaten werden nicht in dieses öffentliche Repository übernommen.

## Short Term – 1–3 Tage (Planungshorizont)

1. PR #76 mit main abgleichen, Konflikte ohne Überschreiben anderer Projekte lösen. Speicher-, Musik-, Homepage-, Wilson- und betroffene Spielregressionen erneut ausführen. Vorschau DE/EN/ZH, Datenschutzlink, bestehende Lernstände und Player-Stop/Autostart prüfen. Echten iPhone-Test von Emulation unterscheiden. Nach Freigabe veröffentlichen und Live-Nachlauf prüfen.
2. Bestehende Cloudflare-Statistik als Ausgangswert: Domains > thetwokings.de > Analytics > Traffic, 30-Tage-Zeitraum. HTTP Requests, Datenübertragung und IP-basierte Unique Visitors separat dokumentieren. Zeitraum, Quelle, Zeitzone, Tarif, mögliche Verzögerungen und Filter notieren. Keine Roh-IP-Listen exportieren. Keine privaten Zahlen öffentlich einstellen.
3. Vollständiges Inventar aller Endgerätezugriffe (Cookies, Local/Session Storage, IndexedDB, Service Worker, externe Einbindungen), Hosting/Logs, RUM, Cloudflare Zaraz, APIs und Datenbanken. Zweck, Dauer, Rechtsgrundlage, Empfänger und notwendige Nutzerentscheidung je Funktion bewerten. Freiwillige öffentliche Beiträge/Bestenlisten gesondert behandeln. Datenschutzerklärung mit tatsächlicher Konfiguration abgleichen.

**Abnahme:** bestehender Datenschutz-Patch nach erneut bestandenen Prüfungen veröffentlicht; dokumentierte Baseline und offene Datenschutzpunkte; RUM-Ausschluss unverändert; keine neue Messung oder Tracker aktiviert.

## Mid Term – 1–4 Wochen (Planungshorizont)

Ein separat testbarer, zunächst nicht öffentlicher Statistik-Prototyp. Zuerst prüfen, welche Fragen die vorhandenen aggregierten Cloudflare-Daten ohne zusätzliche Verarbeitung beantworten. Zusätzliche Messung nur, wenn erforderlich, mit dokumentierter rechtlicher Bewertung und ausdrücklicher Projektfreigabe. Kein neuer Browser-Speicher, keine Geräte-ID, kein Fingerprinting, keine IP-Hashes, keine gespeicherten Besucher-IP-Adressen in der eigenen Statistikdatenbank. Keine Session-Verknüpfung oder individuellen Bewegungsprofile.

### Messgrößen (nicht miteinander verwechseln)

| Metrik | Definition / Grenze |
|---|---|
| HTTP Requests | Anfragen einschließlich Assets, Audio, APIs, Bots, Tests; keine Besucherzahl. |
| Unique Visitors (Cloudflare) | IP-basierte Näherung nach Anbieterdefinition; keine identifizierten Menschen, nicht über Zeiträume addieren. |
| Seiten-/Projektaufrufe | Erfolgreiche HTML-Auslieferungen an fest definierte Projektrouten; Reloads zählen erneut; Overlay-Host/iframe dürfen nicht doppelt als Projektaufruf zählen. Caches, Direktaufrufe und Unterseiten berücksichtigen. Keine Garantie menschlicher Sichtung. |
| Spiel-/Missionsstart | Bewusst gestartete Aktion; ein HTML-Request belegt keinen Start. Nur aus bereits vorhandener funktionaler Serveraktion ableiten oder eine separate minimale Ereignismessung nach Prüfung und Freigabe vorsehen. |
| Downloadanfrage | Anfrage an einen definierten Downloadpfad, ggf. serverseitiger Redirect; kein Beleg vollständigen Transfers oder Installation. Externe GitHub-Downloads ggf. getrennt aus deren aggregierten Daten. |
| Musik | MP3-Requests/Range-Anfragen sind keine abgespielten Songs. Autostart und bewusstes Play unterscheiden, falls spätere rechtlich geprüfte Messung überhaupt nötig ist. |
| Freiwilliges Feedback | Anzahl eingegangener Beiträge; keine Verknüpfung mit Analytics-Ereignissen. |

Projektkatalog: Wilsons Learning Corner/Bildtrainer, Spritzguss-Lernlabor, Das Wehr – Dino-Insel, Spielesammlung/Seekarte, JARVIS PC-Werkstatt, Music Lounge und Comic-Werkstatt. Feste Projekt- und Ereignisschlüssel; keine freien URLs, Suchparameter, Referrer, User-Agent-Strings oder Formulareingaben in der Statistikdatenbank.

### Technische Konzeptentscheidung (noch nicht implementiert)

- Kandidat: Cloudflare Pages/Workers und separate D1-Datenbank. Prüfen, ob HTTP-Traffic-Daten bereits ausreichen; Middleware/Cache-Wege und Kosten messen, nicht pauschal alle Asset-Requests an Functions umleiten.
- Minimaler Datenvertrag: `day_utc, project_key, metric_key, count`. Atomarer Zähler je Schlüssel. Nur aggregierte Zähler; keine Ereignis-Rohdatentabelle. UTC als Speicherzeit, ausgewählte Anzeigezeitzone kenntlich machen.
- Bot-/Testfilter: bekannte Testläufe ausschließlich in Preview oder eigener Testdatenbank; erkennbare technische Zugriffe ausschließen, Grenzen der Erkennung angeben. Ohne Identifikatoren keine zuverlässige Personendeduplizierung oder vollständige Bot-Erkennung behaupten.
- Aufbewahrungsvorschlag: Tagesaggregate maximal 90 Tage, danach löschen; ggf. gröbere Monatsaggregate für Langzeitvergleiche erst nach dokumentierter Prüfung der Anonymität, Aussagekraft und Aufbewahrung. Kleine Gruppen nicht unnötig weiter aufschlüsseln.
- Privater Adminbereich mit serverseitig geprüftem Cloudflare Access oder gleichwertiger Authentifizierung; keine öffentlichen Statistik-APIs, keine Tokens im Browser, keine Datenbankdetails in öffentlichen Logs. Eine notwendige Admin-Anmeldung getrennt von öffentlichen Besuchern bewerten.
- Fehlerfall: Statistik darf Seiten, Spiele und Musik nicht blockieren. Quoten, Missbrauchsschutz, Zählergenauigkeit, Race Conditions und Auswirkungen auf Antwortzeit/Cache testen.
- Rechtliche Freigabe vor Produktionsmessung: § 25 TDDDG (Endgerätezugriffe), DSGVO (insb. Zweck, Rechtsgrundlage, Datenminimierung, Transparenz, Auftragsverarbeitung, Drittlandtransfer, Löschung und ggf. Interessenabwägung). Auch serverseitig verarbeitete IP-Adressen können personenbezogen sein, selbst wenn eigene Zähler sie nicht speichern. Keine pauschale Aussage „cookie-frei = einwilligungsfrei“. Keine zusätzliche Ereignismessung vor der Prüfung.
- Abnahme mit synthetischen Testdaten: bekannte Zählermengen, Parallelzugriffe, Test-/Bot-Abgrenzung, Overlay-Navigation, Reload, Fehlerfälle, Zugriffsschutz, Löschfrist, DE/EN/ZH. Keine realen Nutzerereignisse im Prototyp.

**Abnahme:** Rechts- und Datenschutzbewertung dokumentiert, private Vorschau und Datenmodell geprüft, Zählgrenzen transparent, keine Produktivaktivierung ohne Freigabe.

## Long Term – 1–3 Monate (Planungshorizont)

- Privates dreisprachiges Dashboard (DE/EN/ZH): Zeitreihen, Projekte, Metrikdefinitionen, Vergleichszeitraum, Datenquelle und Filter sichtbar; keine fiktiven Werte als Messungen anzeigen.
- Wöchentlicher Bericht mit Nutzungsänderungen, freiwilligem Feedback, offenen Fehlern und Entwicklungsaufwand. An vorhandenen TheTwoKings-Arbeitsplan anschließen; keine zusätzliche Automation aktiviert.
- Monats-/Jahresvergleich nur mit rechtlich und technisch geeigneten aggregierten Daten; fehlende historische Daten nicht rückwirkend erfinden.
- Produktentscheidungen aus Nutzung plus Qualität, Lernwert und Feedback ableiten; nicht allein nach Klickzahlen optimieren.
- Kosten, Retention, Zugriffsschutz, Datenschutz und Messqualität wiederkehrend kontrollieren.

**Abnahme:** Freigegebenes privates Dashboard und nachvollziehbare aggregierte Reports; dokumentierte Datenqualität und Löschregeln, kein individuelles Nutzertracking.

## Quellen (Stand 07.12.2026)

- [Cloudflare Zone Analytics](https://developers.cloudflare.com/analytics/account-and-zone-analytics/zone-analytics/) – Free/Pro-Metriken und Unterschiede.
- [Cloudflare Analytics FAQ](https://developers.cloudflare.com/analytics/faq/about-analytics/) – IP-basierte Besucher-Näherung und Abweichungen.
- [Cloudflare RUM beacon](https://developers.cloudflare.com/web-analytics/get-started/rum-beacon/) – RUM-Ausschluss EWR/GB/CH und Browserdaten.
- [Cloudflare 30-day analytics changelog](https://developers.cloudflare.com/changelog/post/2026-10-02-30-days-analytics-on-every-plan/) – Historie und Datensatzgrenzen.
- [§ 25 TDDDG](https://www.gesetze-im-internet.de/ttdsg/__25.html) – Endgerätezugriffe und Ausnahmen.
- [DSGVO](https://eur-lex.europa.eu/eli/reg/2016/679/oj) – Rechtsgrundlage, Grundsätze, Transparenz und weitere Pflichten.

## Änderungsstatus

Dieses Paket dokumentiert ausschließlich den Plan. Keine Änderungen an der Live-Website, keine Cloudflare-Einstellungen, keine neue Datenbank, keine Tracking-Route, keine Messung, kein Upgrade oder Merge. Die Zeiträume sind Priorisierungs- und Planungshorizonte, keine zugesagten Liefertermine. 
