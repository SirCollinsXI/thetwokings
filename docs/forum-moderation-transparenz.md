# Forum · Hinweise zur Moderation

**Entwurf für die spätere Abnahme · 18.12.2026 · keine Änderung am laufenden Forum**

Standard bleibt die **manuelle Einzelprüfung durch das Team**. Nur die tatsächlich aktive Variante verwenden. Die Hinweise gelten jeweils für neue Einsendungen ab dem Wechsel. Frühere Einsendungen bleiben im bisherigen Verfahren.

## 1. Probe mit erfundenen Beispielen

Nur künstliche Texte in einer getrennten Testumgebung verwenden. Keine Kopien echter Beiträge, Fotos, Datenbankauszüge oder Nachrichten einspielen. Der Test veröffentlicht nichts. Die bestehenden Seiten bleiben unverändert.

| Sprache | Unveränderter Satz in den Forumregeln |
|---|---|
| DE | Das Team prüft jedes Thema und jede Antwort vor der Veröffentlichung. |
| EN | The team reviews each topic and reply before publication. |
| 中文 | 每个主题和每条回复都需团队审核后才能发布。 |

## 2. Parallelprüfung neuer Einsendungen

Den bisherigen Satz in den Forumregeln beibehalten. Den folgenden Text direkt dahinter und als kurzen Hinweis vor dem Absenden ergänzen. Im Datenschutz unter Abschnitt 15 den Zweck des Vergleichs nennen.

**DE** Wir testen feste Regeln für die Moderation. Dazu vergleichen wir bei neuen Beiträgen die Einschätzung der Forumssoftware mit der Entscheidung des Teams. Nur das Team entscheidet über die Veröffentlichung. Das System lehnt keinen Beitrag automatisch ab.

**EN** We are testing a set of moderation rules. For new submissions, we compare the forum software’s assessment with the team’s decision. Only the team decides what to publish. The system never rejects a submission automatically.

**中文** 我们正在测试一套固定的审核规则。对于新提交的内容，我们会将论坛程序的判断与团队的审核结果进行比较。是否发布由团队决定，系统不会自动驳回投稿。

### Optionaler Zusatz für Cloudflare Workers AI

Nur nach gesonderter Freigabe und nur im Parallelbetrieb. Ohne diesen Zusatz bleibt es beim lokalen Regelvergleich innerhalb der Forumssoftware. Die folgenden Absätze gehören in Abschnitt 15. Die freiwillige Auswahl gehört getrennt von der Einwilligung in die Veröffentlichung und der Fotoeinwilligung ins Formular.

**DE** Wenn du zustimmst, testen wir bei Texten, die unsere Regeln als risikoarm einstufen, zusätzlich eine Einschätzung durch Cloudflare Workers AI. Cloudflare erhält dafür Text, gegebenenfalls Titel, Sprache und die Regeln für den gewählten Bereich. Fotos, Nicknamen und Kennungen senden wir der KI nicht. Jede Anfrage erfolgt einzeln und ohne Gesprächsverlauf. Die KI entscheidet weder über Veröffentlichung noch Ablehnung. Du kannst deinen Beitrag auch ohne KI-Prüfung einreichen.

**EN** If you agree, we also test an assessment by Cloudflare Workers AI for text our rules classify as low risk. Cloudflare receives the text, any title, the language and the rules for the selected category. We exclude photos, nicknames and identifiers. Each request is separate and includes no conversation history. The AI cannot approve or reject a post. You can submit without an AI check.

**中文** 只有在你同意后，我们才会对规则初步判断为低风险的文字使用 Cloudflare Workers AI 进行辅助评估。我们向 Cloudflare 发送正文、标题（如有）、语言和所选版块的规则。不会向 AI 发送照片、昵称、识别码或对话历史。每次请求独立处理。AI 无权决定发布或驳回。即使不同意使用 AI，你也可以投稿。

| Sprache | Zusätzliche freiwillige Auswahl, anfangs leer |
|---|---|
| DE | Freiwillig · Ich erlaube Cloudflare Workers AI, meinen Text und ggf. den Titel für einen Moderationstest zu prüfen. Nur das Team entscheidet. Auch ohne Zustimmung kann ich posten. Ich kann jederzeit widerrufen. |
| EN | Optional · I agree to Cloudflare Workers AI checking my text and any title for a moderation trial. Only the team decides. I can post without agreeing and withdraw consent at any time. |
| 中文 | 自愿选择 · 我同意由 Cloudflare Workers AI 分析本次投稿的正文和标题（如有），用于审核测试。是否发布由团队决定。我可以不勾选此项直接投稿，也可以随时撤回同意。 |

## 3. Automatische Einzelfreigabe nach Abnahme

Nur für die abgenommene Katalogvariante. Den Satz zur ausnahmslosen Teamprüfung durch den folgenden Text ersetzen. Den gleichen Hinweis in Abschnitt 15 und vor der Einwilligung zeigen. Hinweise zum Paralleltest entfernen.

**DE** Nur wenn du gesondert zustimmst, kann eine neue Kurzantwort auf eine Startfrage ohne vorherige persönliche Prüfung erscheinen. Dafür muss sie genau einem freigegebenen Wortlaut entsprechen und alle Prüfungen bestehen. Cloudflare Workers AI prüft dazu den Antworttext anhand der Sprache und der Regeln des Bereichs. Das System prüft jede Antwort einzeln. Beiträge mit Nicknamen oder Fotos, andere Texte und Zweifelsfälle prüft das Team. Es gibt keine automatische Ablehnung.

**EN** Only with your separate consent can a new short reply to a team prompt appear without prior human review. It must match approved wording exactly and pass all checks. Cloudflare Workers AI assesses the reply text using its language and the rules for the category. The system checks each reply separately. The team reviews posts with nicknames or photos, all other texts and any uncertain cases. No post is rejected automatically.

**中文** 仅当你另行同意，且你对团队发起的问题所作的新简短回复与预先核准的用语完全一致，并通过全部检查时，系统才可逐条自动发布，无需事先人工审核。Cloudflare Workers AI 会根据语言和版块规则评估回复正文。含昵称或照片的投稿、其他文字以及存疑内容都由团队人工审核。系统不会自动驳回投稿。

| Sprache | Zusätzliche freiwillige Auswahl, anfangs leer |
|---|---|
| DE | Freiwillig · Ich erlaube die Prüfung dieser Kurzantwort durch Cloudflare Workers AI und die automatische Veröffentlichung ohne vorherige Prüfung durch das Team, wenn der Wortlaut genau zur freigegebenen Liste passt und alle Prüfungen bestanden sind. Sonst prüft das Team. Ich kann jederzeit widerrufen. |
| EN | Optional · I agree to Cloudflare Workers AI checking this short reply and to automatic publication without prior human review if it exactly matches approved wording and passes all checks. Otherwise the team reviews it. I can withdraw consent at any time. |
| 中文 | 自愿选择 · 我同意由 Cloudflare Workers AI 辅助审核本条简短回复。若与团队预先核准的用语完全一致并通过全部检查，我同意系统无需事先人工审核即可发布。其他情况由团队审核。我可以随时撤回同意。 |

## 4. Frist und persönliche Rückfragen

In beiden Varianten mit echten Einsendungen den Kontakt bei den bestehenden Hinweisen in Abschnitt 15 ergänzen. Den Fristsatz dort nur einmal verwenden. Die bisherigen Hinweise zu Ablehnung, veröffentlichten Beiträgen, Fotos, Kopien und Widerruf bleiben erhalten.

**DE** Offene Einsendungen löschen wir nach 30 Tagen beim nächsten Zugriff. Du hast Fragen, möchtest eine persönliche Überprüfung, deine Einwilligung widerrufen oder einen Beitrag löschen lassen? Sende den Beitragslink oder die private Vorgangsnummer über das [private Formular](https://thetwokings.de/?lang=de#teamfeedback) oder an [kontakt@thetwokings.de](mailto:kontakt@thetwokings.de). Ein Mitglied des Moderationsteams kümmert sich darum.

**EN** We delete pending submissions on the next access after 30 days. To ask a question, request a human review, withdraw consent or request deletion, send the post link or private reference number through the [private form](https://thetwokings.de/?lang=en#teamfeedback) or email [kontakt@thetwokings.de](mailto:kontakt@thetwokings.de). A member of the moderation team will review your request.

**中文** 待审核的投稿满 30 天后，会在下次访问时删除。如有疑问，或需要人工复核、撤回同意或申请删除，请通过[私密表单](https://thetwokings.de/?lang=zh#teamfeedback)或发送邮件至 [kontakt@thetwokings.de](mailto:kontakt@thetwokings.de)，提供帖子链接或私人回执编号。审核团队成员会亲自处理。

## Aktivierung und Grenzen

Die neue Checkbox ist vom allgemeinen Einverständnis und der Fotoeinwilligung getrennt. Ihre Beschriftungen liegen in `forum/words.mjs`. Die Einstellung `FORUM_REVIEW_OFFER` in Pages steuert nur das Angebot. Ohne passende Einstellung oder ohne Tabelle bleibt es aus. Auf Pages-Vorschauen ist die Einreichung gesperrt. Kein Aufruf eines KI-Dienstes erfolgt beim Ausfüllen oder Absenden.

| Angebot | Zielgruppe ohne Nick und Foto | Verfahren |
|---|---|---|
| `shadow-v1` | Neue Themen und Antworten | Nur nach Wahl und positiver Vorprüfung ist die Beratung durch Workers AI möglich. Das Team entscheidet. |
| `auto-v1` | Neue Kurzantworten mit exaktem Katalogwortlaut unter den Startfragen von Games, Sprachen und Lounge | Nur nach Wahl und allen weiteren Prüfungen kommt eine automatische Einzelveröffentlichung infrage. |

Bearbeitung des Entwurfs setzt die Wahl zurück. Der Server speichert sie nur beim erstmaligen Anlegen, mit Version und Zeitpunkt in `forum_review_choices`. Eine erneute Übermittlung derselben Vorgangsnummer ergänzt, ändert oder widerruft keine bereits gespeicherte Wahl. Bei einem isolierten Widerruf die private Vorgangsnummer abgleichen und die passende Wahl samt verknüpftem Prüfergebnis entfernen. Die bisherige Freigabe zur Veröffentlichung bleibt davon unabhängig. Die aktuellen Prüfvermerke sind spätestens beim nächsten aktiven Bereinigungslauf nach 30 Tagen zu entfernen. Bei Abschaltung Restdaten prüfen.

## Vor der Umstellung

- [ ] In `nutzungsregeln.html` und `datenschutz.html` jeweils die Abschnitte `#forum`, `#forum-en` und `#forum-zh` abgleichen. In `forum/index.html` und `forum/forum.mjs` und den Übersetzungen in `forum/words.mjs` Hinweise, Checkboxen, Bestätigung und private Vorschau prüfen. Keine widersprüchlichen Zusagen stehen lassen.
- [ ] Beginn, Hinweisversion und Auswahl je neuer Einsendung serverseitig nachweisen. Die bisherige `consent_version = 1` allein belegt keine neue Wahl. Ältere Formulare, fehlende Nachweise und Fehler führen zur manuellen Prüfung ohne KI. Die Fotoeinwilligung bleibt separat.
- [ ] Vor Echtdaten Zweck, Rechtsgrundlage, Empfänger, Speicherfristen einschließlich Vergleichsdaten, Widerruf, mögliche Drittlandübermittlungen und Schutz von Minderjährigen prüfen und passend dokumentieren. Vertragsbedingungen, technische Metadaten und Ausnahmen beim Anbieter berücksichtigen. Keine pauschale Zusage zur Speicherfreiheit.
- [ ] Vor KI-Einsatz auch im Text selbst enthaltene Namen, Kennungen und private Angaben ausschließen. Nur zustandslose Einzelanfragen ohne Inhaltsprotokolle, Zwischenspeicher oder weitere Anbieter. Bei Zweifeln keine Übermittlung. Eine KI-Einschätzung allein löst keine Veröffentlichung aus.
- [ ] Vor Automatik Katalog und zulässige Kontexte abnehmen. Abweichungen, manipulierte Texte, abgelaufene Einsendungen, Doppeleinreichungen und Rückkehr zur manuellen Prüfung testen. Kontaktwege und fristgerechte Bereinigung einschließlich Fotos praktisch prüfen.

**Prüfgrundlagen** · [DSGVO, insbesondere Art. 5–7, 12–13, 22 und 25](https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX%3A32016R0679) · [EDSA zur Einwilligung](https://www.edpb.europa.eu/documents/guideline/guidelines-052020-on-consent-under-regulation-2016679_en) · [Cloudflare zur Verarbeitung in Workers AI](https://developers.cloudflare.com/workers-ai/platform/data-usage/)

Die Bausteine beschreiben mögliche Betriebsarten. Ihre rechtliche und technische Eignung ist vor dem jeweiligen Einsatz zu prüfen.
