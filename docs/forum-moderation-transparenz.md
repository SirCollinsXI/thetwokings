# Moderation im Forum · Hinweise für den Paralleltest

**Stand 18. Dezember 2026** · Diese Fassung beschreibt nur den freiwilligen Test `shadow-v1`. Das Team trifft jede Entscheidung. Eine Änderung dieser Texte allein startet keine Datenverarbeitung.

## Veröffentlichte Texte und Formular

Die maßgeblichen Fassungen stehen in [Abschnitt 15 der Datenschutzerklärung](../datenschutz.html#forum) und bei den [Forumregeln](../nutzungsregeln.html#forum). Beide Seiten haben die Sprungmarken `#forum`, `#forum-en` und `#forum-zh`. Die freiwillige Auswahl steht unter `reviewShadow` in [forum/words.mjs](../forum/words.mjs). Die Einwilligungen zur Veröffentlichung und zu Rezeptfotos bleiben davon getrennt.

Die freiwillige Auswahl bleibt anfangs leer. Ein geänderter Entwurf erfordert eine neue Auswahl. Das Absenden bleibt ohne KI-Einwilligung möglich. Im Test bitten wir unter 16-Jährige, auf die Teilnahme am KI-Test zu verzichten. Weder der Hinweis noch ein Textfilter sind ein Altersnachweis. Bei Angeboten, die sich direkt an Kinder richten, die Voraussetzungen von Art. 8 DSGVO gesondert beurteilen. Keine Geburtsdaten in Beiträgen oder Protokollen erfassen.

## Was wann verarbeitet wird

| Daten | Zweck und Speicherfrist |
|---|---|
| Beitrag und optionales Foto | Manuelle Prüfung und Veröffentlichung nach Einwilligung. Offene Einsendungen laufen nach 30 Tagen ab. Beim nächsten Zugriff wird aufgeräumt. Ablehnungen werden bei der Prüfung gelöscht. |
| Version und Zeitpunkt der zusätzlichen Wahl | Nachweis in `forum_review_choices` bis zum Widerruf oder bis der zugehörige Beitrag gelöscht wird. Die bisherige Freigabe zur Veröffentlichung bleibt unabhängig. |
| Zusätzlicher Prüfvermerk | Regelversion, Zeitpunkt, Grund, Ergebnis und Prüfwert in `forum_review_hints`. Löschung beim nächsten aktiven Bereinigungslauf nach 30 Tagen oder zuvor beim Löschen der Wahl oder des Beitrags. Bei Stilllegung separat aufräumen. |
| Vergleich der Moderationsergebnisse | Nur interne Tageswerte je Bereich, ohne Beiträge, Nicks, Fotos oder Beitragskennungen. Die letzten 30 UTC-Kalendertage einschließlich heute ab Einführung. Bereinigung bei der nächsten erfassten Entscheidung oder beim Aufruf der Übersicht. Das aktuelle Verbesserungsziel bleibt davon unabhängig. |
| Benachrichtigung | Nur Anzahl und Link im Text der Gmail-Nachricht. Separater Prüfwert aus der Beitragskennung und Versandstatus für die Vermeidung doppelter Benachrichtigungen. Löschung im nächsten Versandlauf nach 31 Tagen. |
| Geschützter Teamzugang | Persönliche Gerätefreigaben gelten bis zu 30 Tage. Der optionale Einmalcode geht ausschließlich an das festgelegte Gmail-Konto. Er gilt im anfragenden Browser 10 Minuten ab Anforderung bei höchstens 5 Prüfversuchen. Die Sitzung gilt maximal eine Stunde. D1 speichert Prüfwerte, Zeitangaben, Status und Versuchszähler, keinen Klartext-Code. Der nächste aktive Lauf des Anmeldedienstes entfernt abgelaufene Sitzungen und Anfragen ab einem Alter von 24 Stunden. Der Besucherzugang bleibt frei. |

## Einwilligung und Widerruf

1. Nur für neue Einsendungen mit passender Version und aktivem Stichtag prüfen. Beim ersten Anlegen verbindet der Server die Wahl mit der neuen Beitragskennung. Ein erneuter Versuch mit derselben Vorgangsnummer kann die ursprüngliche Wahl nicht ergänzen oder ändern.
2. Die Bereichsregeln gelten für die Warteschlange. Im KI-Test sind nur risikoarme Kurztexte ohne Foto und ohne Nick vorgesehen. Im ersten Durchlauf begrenzen ein kleiner deutscher und englischer Wortschatz sowie ausgewählte chinesische Formulierungen die Stichprobe. Für Gastantworten auf andere Gastbeiträge fehlt der Kontext. Diese bleiben beim Team.
3. Nur Text, gegebenenfalls Titel, Sprache, Bereichsregeln und gegebenenfalls der Sinn der öffentlichen Startfrage dürfen an Workers AI gehen. Keine privaten Gesprächsverläufe, Kennungen oder Bilder. Kein Inhaltsprotokoll, keine Zwischenspeicherung und keine Weiterleitung an weitere Modellanbieter konfigurieren. Der Anbieter kann technische Metadaten speichern. Es gibt keine Zusage, dass Daten ausschließlich innerhalb der EU verarbeitet werden.
4. Anfragen über das private Formular oder die Kontaktadresse anhand der privaten Vorgangsnummer zuordnen. Bei isoliertem Widerruf nur die zugehörige Wahl entfernen und die Löschung des verknüpften Vermerks prüfen. Künftige Verarbeitung für den KI-Test endet damit. Einen bereits veröffentlichten Beitrag oder ein Foto auf gesonderten Wunsch bearbeiten. Bereits gebildete Summen ohne Kennungen lassen sich nicht anhand der Vorgangsnummer zuordnen.

## Vor der Aktivierung und beim Betrieb

- Für Einrichtung und Betrieb gilt der [technische Prüfplan](forum-vorpruefung.md). Die Pages-Funktion nutzt die Bindung `FORUM_AI` und die Tabelle `forum_review_runtime`. Die Vorprüfung erfolgt pro Einsendung. Den früheren separaten Moderationszeitplan ausgeschaltet lassen. Den echten Modellzugriff zuerst getrennt anhand künstlicher Daten prüfen. Keine echten Beiträge oder Fotos im Playground verwenden.
- Aktuelle vertragliche Bedingungen, internationale Übermittlungen, Interessenabwägung für Zugangsschutz und Benachrichtigung, Schutz von Kindern und den Weg für Widerrufe beim Betreiber prüfen. Diese Dokumentation ist keine rechtliche Freigabe.
- Kontrollieren, dass die drei Sprachfassungen vor dem Absenden erreichbar sind und zum tatsächlich angebotenen Modus passen. Nur `shadow-v1` verwenden. Die Wahl darf weder vorangekreuzt noch Bedingung für die Veröffentlichung sein. Ein Formular ohne Wahl bleibt beim bisherigen Ablauf.
- Bereits bestehende Automationen zur Forumsfreigabe abgleichen, damit im Test keine konkurrierende automatische Entscheidung erfolgt. Die Benachrichtigungen bleiben getrennt. Innerhalb des Paralleltests führen auch positive KI-Befunde niemals zur automatischen Freigabe.
- Für einen späteren anderen Modus sind eine getrennte Abnahme, aktualisierte Hinweise und gegebenenfalls eine neue ausdrückliche Wahl erforderlich. Das bestehende Einverständnis gilt nur für den Paralleltest.

## Prüfgrundlagen

- [DSGVO, insbesondere Art. 5 bis 8, 12, 13 und 44 bis 46](https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX%3A32016R0679)
- [EDSA zur Einwilligung](https://www.edpb.europa.eu/documents/guideline/guidelines-052020-on-consent-under-regulation-2016679_en)
- [Cloudflare zu Datenverarbeitung und Ausnahmen bei Workers AI](https://developers.cloudflare.com/workers-ai/platform/data-usage/)
- [Cloudflare zur Übermittlung in andere Länder, Abschnitt 6](https://www.cloudflare.com/cloudflare-customer-dpa/)
- [Anmeldeprüfung](../functions/_lib/forum-mail-login.mjs) und [Versand und Bereinigung](../workers/forum-moderation/send-login.mjs)

## Archiv · gesperrter Vorschlag für eine spätere Einzelfreigabe

**Kein Bestandteil des aktuellen Angebots.** Nur nach gesonderter Abnahme der Katalogvariante. Den Satz zur ausnahmslosen Teamprüfung durch den folgenden Text ersetzen. Den gleichen Hinweis in Abschnitt 15 und vor der Einwilligung zeigen. Hinweise zum Paralleltest entfernen.

**DE** Nur wenn du gesondert zustimmst, kann eine neue Kurzantwort auf eine Startfrage ohne vorherige persönliche Prüfung erscheinen. Dafür muss sie genau einem freigegebenen Wortlaut entsprechen und alle Prüfungen bestehen. Cloudflare Workers AI prüft dazu den Antworttext anhand der Sprache und der Regeln des Bereichs. Das System prüft jede Antwort einzeln. Beiträge mit Nicknamen oder Fotos, andere Texte und Zweifelsfälle prüft das Team. Es gibt keine automatische Ablehnung.

**EN** Only with your separate consent can a new short reply to a team prompt appear without prior human review. It must match approved wording exactly and pass all checks. Cloudflare Workers AI assesses the reply text using its language and the rules for the category. The system checks each reply separately. The team reviews posts with nicknames or photos, all other texts and any uncertain cases. No post is rejected automatically.

**中文** 仅当你另行同意，且你对团队发起的问题所作的新简短回复与预先核准的用语完全一致，并通过全部检查时，系统才可逐条自动发布，无需事先人工审核。Cloudflare Workers AI 会根据语言和版块规则评估回复正文。含昵称或照片的投稿、其他文字以及存疑内容都由团队人工审核。系统不会自动驳回投稿。

| Sprache | Zusätzliche freiwillige Auswahl, anfangs leer |
|---|---|
| DE | Freiwillig · Ich erlaube die Prüfung dieser Kurzantwort durch Cloudflare Workers AI und die automatische Veröffentlichung ohne vorherige Prüfung durch das Team, wenn der Wortlaut genau zur freigegebenen Liste passt und alle Prüfungen bestanden sind. Sonst prüft das Team. Ich kann jederzeit widerrufen. |
| EN | Optional · I agree to Cloudflare Workers AI checking this short reply and to automatic publication without prior human review if it exactly matches approved wording and passes all checks. Otherwise the team reviews it. I can withdraw consent at any time. |
| 中文 | 自愿选择 · 我同意由 Cloudflare Workers AI 辅助审核本条简短回复。若与团队预先核准的用语完全一致并通过全部检查，我同意系统无需事先人工审核即可发布。其他情况由团队审核。我可以随时撤回同意。 |
