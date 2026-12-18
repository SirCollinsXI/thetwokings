export const boards = {
  languages: {
    name: ['Sprachen','Languages','语言'],
    title: ['Welches deutsche Wort würdest du Wilson mit einem Bild erklären?', 'Which German word would you explain to Wilson with a picture?', '你会用图片给 Wilson 讲解哪个德语单词？'],
    text: ['Eine Tasse lässt sich leicht zeichnen. Wie würdest du „Feierabend“ ohne ein einziges Wort zeigen?', 'A cup is easy to draw. How would you show “Feierabend”, the moment work is done for the day, without a single word?', '画一只杯子很容易。如果不用文字，你会怎样画出德语中的“Feierabend”（下班后的时光）？']
  },
  pc: {
    name: ['PC & Hardware','PC hardware','电脑硬件'],
    title: ['Der PC läuft, der Bildschirm bleibt schwarz. Was prüfst du zuerst?', 'The PC is running but the screen is black. What do you check first?', '电脑运转正常但屏幕是黑的，你先检查什么？'],
    text: ['JARVIS soll beim Eingrenzen helfen. Welche Beobachtung hat dich nach einem Grafikkartenwechsel zur Ursache geführt?', 'JARVIS helps narrow things down. Which clue helped you after you swapped a graphics card?', 'JARVIS 正在帮助排查故障。更换显卡后，哪条线索帮你找到了原因？']
  },
  molding: {
    name: ['Spritzguss','Injection moulding','注塑'],
    title: ['Das Massepolster schwankt. Wie grenzt ihr den Fehler ein?', 'The melt cushion varies. How do you narrow down the cause?', '残余料垫波动，你们如何排查原因？'],
    text: ['Welche Prozesskurven würdet ihr zuerst vergleichen und warum? Bitte nur mit eigenen, anonymen Beispielen und ohne Kundendaten.', 'Which process curves would you compare first and why? Please share only your own anonymised examples, without customer data.', '你会先比较哪些过程曲线？为什么？请只分享自己的匿名案例，切勿透露客户资料。']
  },
  music: {
    name: ['Musik','Music','音乐'],
    title: ['Welche Stimme bleibt dir bei „Restlicht“ im Ohr?', 'Which voice stays with you after “Restlicht”?', '《Restlicht》里，哪个声音让你难忘？'],
    text: ['Sechs Stimmen, fünf Sprachen. Schreib uns die Fassung und die Minute, zu der du am liebsten zurückspulst.', 'Six voices, five languages. Which version and moment would you rewind to?', '六个声音，五种语言。你最想倒回哪个版本的哪一分钟？']
  },
  games: {
    name: ['Games','Games','游戏'],
    title: ['Was würdest du auf Samis Dino-Insel als Erstes bauen?', 'What would you build first on Sami’s Dino Island?', '在 Sami 的恐龙岛上，你会先建什么？'],
    text: ['Eine Brücke zum Festland, einen Stall am Wasser oder etwas ganz anderes? Erzähl uns, was du damit im Spiel machen würdest.', 'A bridge to the mainland, a stable by the water or something else entirely? What would you do with it in the game?', '一座通向大陆的桥、水边的马厩，还是别的什么？你想在游戏里怎么用它？']
  },
  dev: {
    name: ['Entwicklung','Development','开发'],
    title: ['Welche Funktion fehlt dir auf dem Handy?', 'What feature do you miss on mobile?', '在手机上，你觉得还缺少什么功能？'],
    text: ['Welche Aktion brauchst du oft und wie viele Schritte kosten dich heute noch Zeit? Nenne uns die Seite und deinen Wunsch.', 'Which task do you repeat often, and which steps cost you time? Tell us the page and what you would change.', '你经常做什么操作？哪些步骤最费时间？请告诉我们页面和改进建议。']
  },
  ai: {
    name: ['KI','AI','人工智能'],
    title: ['Wann hast du einer KI zuletzt widersprochen?', 'When did you last disagree with AI?', '你上次质疑人工智能的回答是什么时候？'],
    text: ['Was hat dich stutzig gemacht, und womit konntest du die Antwort überprüfen? Beschreibe das Beispiel bitte ohne private Chatverläufe.', 'What made you pause, and how did you check the answer? Please describe the example without private chat logs.', '哪里让你产生怀疑？你是如何核实答案的？请勿粘贴私人聊天记录。']
  },
  lounge: {
    name: ['Lounge','Lounge','闲聊'],
    title: ['Was würdest du an einem freien Nachmittag ausprobieren?', 'What would you try on a free afternoon?', '如果有一个空闲的下午，你想尝试什么？'],
    text: ['Ein neues Hobby, eine verrückte Erfindung oder eine Idee für den nächsten Comic? Hier ist Platz für alles, was zwischen die anderen Themen fällt.', 'A new hobby, an unusual invention or an idea for the next comic? Bring anything that falls between the other categories.', '新爱好、奇妙的发明，还是下一期漫画的灵感？其他版块放不下的话题都可以聊。']
  },
  kitchen: {
    name: ['Emmas Küche', 'Emma’s Kitchen', '艾玛的厨房'],
    title: ['Welche Zutat macht dein Lieblingsgericht besonders?', 'Which ingredient makes your favourite dish special?', '哪种食材让你最爱的菜与众不同？'],
    text: ['Verrate uns hier deinen Küchentrick. Für ein ganzes Rezept wähle „Rezept einreichen“.', 'Share a cooking tip here. For a full recipe, choose “Submit a recipe”.', '在这里分享烹饪小窍门。要分享完整食谱，请选择“提交食谱”。']
  }
};
export const words = {
  hintAuto:[
    'Keine echten Namen, Kontaktdaten, Links oder Firmengeheimnisse. Nur bei passender Kurzantwort und eigener Zustimmung ist eine automatische Freigabe möglich.',
    'Leave out real names, contact details, links and company secrets. Only eligible short replies with separate consent can be approved automatically.',
    '请勿填写真实姓名、联系方式、链接或商业机密。只有符合条件且另行同意的简短回复才可能自动发布。'
  ],
  reviewShadow:[
    'Freiwillig · Ich bin mindestens 16 Jahre alt und erlaube Cloudflare Workers AI, meinen Text und ggf. den Titel für einen Moderationstest zu prüfen. Nur das Team entscheidet. Auch ohne Zustimmung kann ich posten. Ich kann jederzeit widerrufen.',
    'Optional · I am at least 16 and agree to Cloudflare Workers AI checking my text and any title for a moderation trial. Only the team decides. I can post without agreeing and withdraw consent at any time.',
    '自愿选择 · 我已年满16岁，同意由 Cloudflare Workers AI 分析本次投稿的正文和标题（如有），用于审核测试。是否发布由团队决定。我可以不勾选此项直接投稿，也可以随时撤回同意。'
  ],
  reviewAuto:[
    'Freiwillig · Ich erlaube die Prüfung dieser Kurzantwort durch Cloudflare Workers AI und die automatische Veröffentlichung ohne vorherige Prüfung durch das Team, wenn der Wortlaut genau zur freigegebenen Liste passt und alle Prüfungen bestanden sind. Sonst prüft das Team. Ich kann jederzeit widerrufen.',
    'Optional · I agree to Cloudflare Workers AI checking this short reply and to automatic publication without prior human review if it exactly matches approved wording and passes all checks. Otherwise the team reviews it. I can withdraw consent at any time.',
    '自愿选择 · 我同意由 Cloudflare Workers AI 辅助审核本条简短回复。若与团队预先核准的用语完全一致并通过全部检查，我同意系统无需事先人工审核即可发布。其他情况由团队审核。我可以随时撤回同意。'
  ],
  moderatedAuto:[
    'Kein Konto nötig. Das Team prüft deine Beiträge. Nur bestimmte Kurzantworten können mit deiner ausdrücklichen Zustimmung automatisch erscheinen.',
    'No account needed. The team reviews posts. Only specific short replies can be published automatically with your express consent.',
    '无需注册。帖子由团队审核。只有部分简短回复可在你明确同意后自动发布。'
  ],
  receivedAuto:[
    'Danke! Deine Kurzantwort ist eingegangen. Sie kann nach den angekündigten Prüfungen automatisch erscheinen. Bei Unklarheiten prüft das Team.',
    'Thank you! We received your short reply. It may be published automatically after the checks described above. The team reviews any uncertain cases.',
    '谢谢！已收到你的简短回复。通过上述检查后，系统可能会自动发布。如有疑问，交由团队审核。'
  ],
  reviewUnconfirmed:[
    'Dein Beitrag ist eingegangen. Die Zusatzprüfung wurde nicht bestätigt. Bitte sende den Beitrag nicht erneut. Bei Fragen hilft das Team mit deiner Vorgangsnummer.',
    'We received your post. The optional check was not confirmed. Please do not resubmit. Contact the team with your reference if you have questions.',
    '已收到投稿，暂未确认可选审核。请勿重复提交。如有疑问，请凭回执编号联系团队。'
  ],
  recipeBook:['Zum Kochbuch','Open the cookbook','查看食谱集'],
  recipeNew:['Rezept einreichen','Submit a recipe','提交食谱'],
  recipeTitle:['Name des Gerichts','Dish name','菜名'],
  recipeText:['Dein Rezept','Your recipe','你的食谱'],
  recipeHint:['Teile dein eigenes Rezept mit Portionen, Zutaten, Mengen und Zubereitung. Nach Freigabe erscheint es im Forum und im Kochbuch.','Share your own recipe with servings, ingredients, quantities and steps. Once approved, it appears in the forum and the cookbook.','请分享自己的食谱，写明份数、食材、用量和做法。审核通过后，食谱将在论坛和食谱集中公开。'],
  photoTitle:['Foto deines Gerichts (freiwillig)','Photo of your dish (optional)','菜品照片（可选）'],
  photoCapacity:['Der Fotospeicher ist voll. Du kannst dein Foto entfernen und nur den Rezepttext einreichen.','Photo storage is full. You can remove the photo and submit the recipe text alone.','照片存储空间已满。可以移除照片，仅提交文字食谱。'],
  photoHint:['JPG, PNG oder WebP bis 12 MiB und 26 Megapixel. Erst beim Absenden wird der gezeigte Ausschnitt ohne Standortdaten übertragen.','JPG, PNG or WebP up to 12 MiB and 26 megapixels. Only the visible crop is sent, without location metadata, when you submit.','支持 JPG、PNG 或 WebP，最大 12 MiB、2600 万像素。提交时仅上传预览中的裁剪区域，去除定位元数据。'],
  photoChoose:['Foto auswählen','Choose a photo','选择照片'],
  photoChange:['Anderes Foto','Choose another','更换照片'],
  photoRemove:['Foto entfernen','Remove photo','移除照片'],
  photoCrop:['Vorschau des Ausschnitts','Cropped photo preview','裁剪预览'],
  photoZoom:['Zoom','Zoom','缩放'],
  photoX:['Horizontal','Horizontal','水平位置'],
  photoY:['Vertikal','Vertical','垂直位置'],
  photoConsent:['Ich habe mein Gericht selbst fotografiert und darf das Foto veröffentlichen. Es zeigt keine Personen oder privaten Daten. Ich willige in die Speicherung zur Prüfung und die öffentliche Anzeige im Forum und Kochbuch nach Freigabe ein. Ich kann jederzeit widerrufen.','I took this photo of my dish and have the right to publish it. It shows no people or private details. I consent to storage for review and public display in the forum and cookbook after approval. I can withdraw consent at any time.','我亲自拍摄了这道菜的照片，且有权发布。照片中没有人物或隐私信息。我同意将照片保存以供审核，并在审核通过后在论坛和食谱集中公开展示。我可以随时撤回同意。'],
  photoLoading:['Foto wird auf deinem Gerät vorbereitet …','Preparing the photo on your device…','正在本机处理照片…'],
  photoInvalid:['Das Foto lässt sich nicht öffnen. Wähle ein kleineres JPG, PNG oder WebP oder entferne das Foto. HEIC bitte vorher als JPG sichern.','Cannot open this photo. Choose a smaller JPG, PNG or WebP, or remove the photo. Save HEIC as JPG first.','无法打开此照片。请选择较小的 JPG、PNG 或 WebP，或移除照片。请先将 HEIC 存为 JPG。'],
  photoFailed:['Das Foto konnte nicht übernommen werden. Wähle ein anderes oder entferne es, um das Rezept ohne Foto zu senden.','The photo could not be accepted. Choose another or remove it to submit the recipe without a photo.','无法使用这张照片。请换一张，或移除照片后只提交食谱。'],
  withdrawal:['So kannst du widerrufen','How to withdraw your consent','如何撤回同意'],
  home:['Startseite','Home','首页'], projects:['Projekte','Projects','项目'], forum:['Forum','Forum','论坛'], music:['Musik','Music','音乐'],
  nav:['Hauptnavigation','Main navigation','主导航'], skip:['Zum Inhalt','Skip to content','跳到正文'], lang:['Sprache','Language','语言'],
  theme:['Farbschema','Colour scheme','外观模式'],system:['System','System','跟随系统'],light:['Hell','Light','浅色'],dark:['Dunkel','Dark','深色'],
  intro:['Stell eine Frage oder teile, was du ausprobiert hast.','Ask a question or share what you’ve tried.','提出问题，分享你的尝试。'],
  new:['Neues Thema','New topic','新建话题'],all:['Alle Themen','All topics','全部话题'],categories:['Bereiche','Categories','版块'],category:['Bereich','Category','版块'],
  moderated:['Du brauchst kein Konto. Wir lesen jeden Beitrag, bevor er erscheint.','No account needed. We review every post before it appears.','无需注册，每条帖子都会在发布前经过审核。'],
  rules:['Regeln','Rules','规则'],privacy:['Datenschutz','Privacy','隐私'],imprint:['Impressum','Legal notice','法律声明'],
  report:['Beitrag melden','Report a post','举报帖子'],pages:['Seiten','Pages','页面'],next:['Weiter','Next','下一页'],prev:['Zurück','Previous','上一页'],
  team:['Frage von TheTwoKings','From TheTwoKings','TheTwoKings 提问'],guest:['Gast','Guest','访客'],by:['Gastbeitrag','Guest post','访客投稿'],
  respond:['Antwort schreiben','Write a reply','写回复'],replies:['Antworten','Replies','回复'],reply:['Antwort','Reply','回复'],
  fresh:['Schreib die erste Antwort.','Be the first to reply.','写下第一条回复。'],
  newReplies:['Neue Antworten anzeigen','Show new replies','查看新回复'],
  preview:['Vorschau · Du kannst die Startfragen lesen. Einsendungen sind hier ausgeschaltet.','Preview · Browse the opening questions. Submissions are disabled here.','预览 · 可以浏览开场问题，此处无法投稿。'],
  loading:['Themen werden geladen …','Loading discussions…','正在加载讨论…'],
  unavailable:['Das Forum ist gerade nur lesbar. Die Fragen von TheTwoKings bleiben verfügbar.','The forum is currently read-only. You can still browse questions from TheTwoKings.','论坛暂时只读，你仍可浏览 TheTwoKings 的问题。'],
  missing:['Dieses Thema ist nicht mehr verfügbar.','This topic is unavailable.','此话题暂不可用。'], retry:['Erneut laden','Retry','重试'],
  title:['Titel','Title','标题'],text:['Dein Beitrag','Your message','你的帖子'],nick:['Pseudonym (freiwillig)','Nickname (optional)','昵称（可选）'],
  codeBlock:['Codeblock einfügen','Insert code block','插入代码块'],
  sketch:['Skizzenblock öffnen · lokal, ohne Upload ↗','Open sketchpad · local only, no upload ↗','打开草图板 · 仅限本机，不上传 ↗'],
  codeHint:['Markiere Text oder setze den Cursor. Code wird nur angezeigt. Links, Tabulatoren, <, > und @ sind gesperrt. Die Markierungen zählen mit.','Select text or place the cursor. Code is displayed only. Links, tabs, <, > and @ are blocked. Markers count toward the limit.','选中文字或放置光标。代码仅供展示，不会执行。禁止链接、制表符、<、> 和 @。标记也计入字数。'],
  codeLimit:['Für die Markierungen reicht der Platz nicht. Kürze deinen Text auf unter 1.200 Zeichen.','There is no room for the markers. Shorten your text to fit the 1,200-character limit.','没有足够空间添加标记。请缩短内容，含标记最多 1200 个字符。'],
  original:['Sprache des Beitrags','Post language','帖子语言'], choose:['Bereich wählen','Choose a category','选择版块'],
  close:['Schließen','Close','关闭'],cancel:['Abbrechen','Cancel','取消'],done:['Fertig','Done','完成'],send:['Zur Prüfung senden','Submit for review','提交审核'],
  hint:['Keine echten Namen, Kontaktdaten, Links oder Firmengeheimnisse. Wir prüfen jeden Beitrag vor der Veröffentlichung.','Leave out real names, contact details, links and company secrets. We review all posts before publication.','请勿填写真实姓名、联系方式、链接或商业机密。所有帖子将在发布前经过审核。'],
  consent:['Ich willige ein, dass mein Beitrag und mein optionales Pseudonym zur Prüfung gespeichert und nach Freigabe öffentlich angezeigt werden. Ich kann die Einwilligung jederzeit widerrufen.','I agree to my post and optional nickname being stored for review and made public after approval. I can withdraw my consent at any time.','我同意存储我的帖子和可选昵称以供审核，并在审核通过后公开展示。我可以随时撤回同意。'],
  invalid:['Bitte prüfe Titel, Text und Pseudonym. Verwende nur einfachen Text ohne Links, Kontaktdaten, @ oder spitze Klammern.','Check your title, message and nickname. Use plain text without links, contact details, @ or angle brackets.','请检查标题、正文和昵称。请只用纯文本，不要包含链接、联系方式、@ 或尖括号。'],
  quota:['Wir haben gerade viele Beiträge. Versuche es später erneut.','We’re receiving many posts right now. Please try again later.','当前投稿较多，请稍后再试。'],
  failed:['Der Eingang ist unbestätigt. Bitte sende denselben Beitrag erneut.','Submission unconfirmed. Please retry with the same post.','暂未确认收到，请原样重试。'],
  sending:['Wird gesendet …','Sending…','发送中…'], pending:['Zur Prüfung eingereicht','Submitted for review','已提交审核'],
  privatePreview:['Private Vorschau · Nur in diesem Tab','Private preview · Only in this tab','私人预览 · 仅在此标签页可见'],
  previewInfo:['Zur Prüfung eingereicht. Erst nach Freigabe öffentlich. Beim Neuladen verschwindet nur die Vorschau.','Submitted for review. Only public after approval. Reloading clears just this preview.','已提交审核，通过后才会公开。刷新页面只会清除预览。'],
  dismissPreview:['Vorschau schließen','Close preview','关闭预览'],
  received:['Danke! Dein Beitrag ist beim Team. Er erscheint erst nach Freigabe.','Thank you! Your post will appear once the team has approved it.','谢谢！团队审核通过后，你的帖子才会显示。'],
  reference:['Bewahre diese private Nummer für Rückfragen oder einen Widerruf auf.','Save this private reference for questions or withdrawal.','请妥善保管此私人编号，用于查询或撤回。'],
  link:['Link kopieren','Copy link','复制链接'],copied:['Link kopiert','Link copied','链接已复制'],
  response:['Antwort auf','Reply to','回复'], browse:['Zum Bereich','Browse category','查看版块']
};
