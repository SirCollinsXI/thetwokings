'use strict';

const copy = {
  ...(typeof homepageGamesCopy === 'undefined' ? {} : homepageGamesCopy),
  chartHome: ["Mein Lernverlauf", "My learning activity", "我的学习记录"],
  labResidence: ["Verweilzeit simulieren", "Simulate residence time", "模拟物料停留时间"],
  artGallery: ["Sam, Piet und Klaus · Artworks ansehen", "Sam, Piet and Klaus · View artworks", "Sam、Piet 和克劳斯 · 欣赏原画"],
  scanImport: ["Windows-Scan & lokaler Import", "Windows scan & local import", "Windows 扫描与本地导入"],
  skip: ['Zum Inhalt', 'Skip to content', '跳转到正文'],
  nav: ['Hauptnavigation', 'Main navigation', '主导航'],
  labNav: ['3D-Labor', '3D Lab', '3D 实验室'],
  pictureNav: ['Bildtrainer', 'Picture trainer', '看图练习'],
  language: ['Sprache', 'Language', '语言'],
  comics: ['Sams Comic-Werkstatt', 'Sam’s Comic Workshop', 'Sam 的漫画工坊'],
  wilson: ['Wilsons Lernecke', 'Wilson’s Learning Corner', 'Wilson 的学习角'],
  wallInvite: ['Gruß hinterlassen', 'Leave a greeting', '留下一个问候'],
  areaNav: ['Bereiche entdecken', 'Explore sections', '浏览各个版块'],
  areaGames: ['Spiele', 'Games', '游戏'],
  musicNav: ['Musik', 'Music', '音乐'],
  musicKicker: ['TheTwoKings · Single', 'TheTwoKings · Single', 'TheTwoKings · 单曲'],
  musicLine: ['Was bleibt von mir, wenn du die Augen schließt?', 'What remains of me when you close your eyes?', '当你闭上眼，我还留下了什么？'],
  musicIntro: ['Sechs Stimmen in fünf Sprachen. Radio Edit, Club Mix und Instrumental.', 'Six voices in five languages. Radio Edit, Club Mix and Instrumental.', '六个声音，五种语言。电台版、俱乐部混音版和纯音乐版。'],
  musicLaunch: ['Single anhören', 'Listen to the single', '收听单曲'],
  musicArchive: ['Musikarchiv · 6 Titel', 'Music archive · 6 tracks', '音乐档案 · 6 首'],
  areaComics: ['Comics', 'Comics', '漫画'],
  areaLearn: ['Lernen', 'Learn', '学习'],
  areaWorkshop: ['Werkstatt', 'Workshop', '工坊'],
  areaGamesHint: ['Browserspiele und Das Wehr', 'Browser games and Das Wehr', '网页游戏和《水坝》'],
  areaComicsHint: ['Geschichten und frühe Entwürfe', 'Stories and early drafts', '故事与创作草稿'],
  areaLearnHint: ['Deutsch mit Bildkarten üben ↗', 'Practise German with picture cards ↗', '看图学德语 ↗'],
  jarvisNav: ['JARVIS · TTK-8', 'JARVIS · TTK-8', 'JARVIS · TTK-8'],
  jarvisTitle: ['Vom Bit zum Spiel', 'From bits to games', '从比特到游戏'],
  jarvisStory: [
    'Wie bringt 5 + 3 einen Dino über die Brücke? Gib unserem virtuellen 8-Bit-Prozessor den Takt vor und verfolge jeden Befehl im Schaltbild.',
    'How does 5 + 3 get a dinosaur across a bridge? Set the pace on our virtual 8-bit processor and trace each instruction through the circuit.',
    '5 + 3 怎么能帮恐龙过桥？你来控制虚拟 8 位处理器的时钟，在电路图上逐条跟踪指令。'
  ],
  jarvisOpen: ['Simulator starten', 'Start the simulator', '启动模拟器'],
  devTitle: ['Gezeitenbruch', 'Gezeitenbruch', '潮汐港'],
  devHook: [
    'Bring Fietes Paket zum Leuchtturm. Bei Ebbe über die Pfähle, bei Flut mit der Fähre.',
    'Deliver Fiete’s parcel to the lighthouse. Jump across the posts at low tide or catch the ferry at high tide.',
    '帮菲特把包裹送到灯塔。退潮时跳过木桩，涨潮时搭渡轮。'
  ],
  devPlay: ['Gezeitenbruch spielen ↗', 'Play Gezeitenbruch ↗', '开始游戏 ↗'],
  devExplore: ['Alle Projekte in Entwicklung →', 'All projects in development →', '全部开发中项目 →'],
  developmentLabel: ['Entwicklung', 'Under Development', '开发中'],
  archiveLabel: ['Projektarchiv', 'Project archive', '项目档案'],
  pcArchive: ['Alle PC-Projekte im Archiv', 'All PC projects in the archive', '查看档案中的所有电脑项目'],
  prototype: ['Prototyp', 'Prototype', '原型'],
  comicScene: [
    'Sam balanciert auf der Planke eines Piratenschiffs. Im nächsten Bild stürzt er vor dem offenen Maul einer Riesenschildkröte ins Meer.',
    'Sam balances on a pirate ship’s plank. In the next panel he falls towards the open mouth of a giant sea turtle.',
    '萨姆站在海盗船伸出的木板上。下一格里，他跌向海中一只张着大嘴的巨龟。'
  ],
  comicText: [
    'Sam zeichnet und erfindet Geschichten. Entdecke Sam & Piet, die Monster-Saga und seine ersten Versuche mit KI.',
    'Sam draws and invents stories. Explore Sam & Piet, the Monster Saga and his early experiments with AI.',
    'Sam 喜欢画画、编故事。来读《Sam 与 Piet》和《怪物传奇》，也可以看看他早期尝试用 AI 创作的草稿。',
  ],
  read: ['Sam & Piet lesen', 'Read Sam & Piet', '阅读《Sam 与 Piet》'],
  comicArchive: ['Alle Comics entdecken', 'Explore all comics', '浏览全部漫画'],
  wilsonText: [
    'Mit Bildern deutsche Wörter, Artikel und Pluralformen üben.',
    'Practise German words, articles and plurals through pictures.',
    '看图练习德语单词、冠词和复数形式。',
  ],
  mouldingLab: ['Spritzguss im 3D-Lernlabor entdecken', 'Explore injection moulding in the 3D lab', '进入三维注塑学习实验室'],
  learn: ['Bildtrainer öffnen', 'Open picture trainer', '打开看图练习'],
  workshop: ['Werkstatt & Experimente', 'Workshop & experiments', '工作室与实验'],
  pc: ['JARVIS PC-Werkstatt', 'JARVIS PC Workshop', 'JARVIS 电脑工坊'],
  pcTraining: ['3D-PC-Mission starten', 'Start the 3D PC mission', '开始 3D 电脑任务'],
  pcTrainingText: [
    'Wechsle im 3D-Modell eine Grafikkarte und finde heraus, warum der Bildschirm schwarz bleibt.',
    'Replace a graphics card in the 3D model and find out why the screen stays black.',
    '在 3D 模型中更换显卡，找出屏幕仍然黑屏的原因。'
  ],
  pcNow: [
    'Beschreibe, wo dein PC stockt. Der Check zeigt dir, was du als Nächstes prüfen kannst.',
    'Tell us where your PC slows down and see what to check next.',
    '说说电脑在什么时候会卡顿，看看下一步可以检查什么。',
  ],
  pcData: [
    'Der Preisradar zeigt historische Preise aus Deutschland und den USA.',
    'The Price Radar shows historical prices from Germany and the US.',
    '价格雷达展示德国和美国市场的历史价格。',
  ],
  pcOpen: ['PC-Check starten', 'Start the PC check', '开始电脑检查'],
  pcPlanner: ['Komponenten und Angebote vergleichen', 'Compare PC parts and offers', '比较电脑配件和报价'],
  pcRadar: ['Historische Preise', 'Historical prices', '历史价格'],
  labText: ['Vergleiche den Koffeingehalt von Getränken.', 'Compare how much caffeine different drinks contain.', '对比不同饮料的咖啡因含量。'],
  labOpen: ['Koffeinvergleich öffnen', 'Open caffeine comparison', '查看咖啡因对比'],
  community: ['Mitmachen und Spuren', 'Take part and leave traces', '参与和印记'],
  traces: ['Meine privaten Spuren', 'My private traces', '我的私人印记'],
  traceIntro: ['Hier kannst du für dich festhalten, was dir gefällt oder was du verbessern würdest.', 'Keep a personal note of what you like or what you would improve.', '在这里记下你喜欢什么，或者哪些地方可以改进。'],
  traceLocal: ['Wer dieses Browserprofil benutzt, kann deine Spuren sehen. Andere Besucher und das Team erhalten sie nicht.', 'Anyone using this browser profile can see your traces. Other visitors and the team do not receive them.', '使用这个浏览器个人资料的人可以看到这些印记。其他访客和团队都收不到。'],
  traceOpen: ['Private Notiz schreiben', 'Write a private note', '写私人笔记'],
  traceCategory: ['Bereich', 'Section', '版块'],
  tracePresence: ['Ich war hier', 'I was here', '我来过'],
  traceHelpful: ['Hat mir geholfen', 'This helped me', '对我有帮助'],
  traceIdea: ['Deine Idee', 'Your idea', '你的点子'],
  traceContinuing: ['Du baust an einer Spur weiter.', 'You’re building on a trace.', '你正在续写一条印记。'],
  traceCancel: ['Auswahl lösen', 'Clear selection', '取消续写'],
  traceSave: ['Privat speichern', 'Save privately', '保存为私人笔记'],
  stats: ['Aufrufe der Vorschau', 'Preview traffic', '预览页访问统计'],
  statsTimeZone: ['Ortszeit Berlin', 'Berlin time', '柏林时间'],
  statsViews: ['Startseitenaufrufe', 'Homepage views', '首页浏览次数'],
  statsSince: ['Messbeginn', 'Counting since', '统计开始日期'],
  existing: ['Klassische Startseite', 'Classic homepage', '经典首页'],
  imprint: ['Impressum', 'Legal notice', '网站法律声明'],
  privacy: ['Datenschutz', 'Privacy', '隐私政策'],
};

// Community release: preserve existing project translations and add the shared mission.
Object.assign(copy, {
  appearance: ['Farbschema', 'Colour scheme', '外观模式'],
  themeSystem: ['System', 'System', '跟随系统'],
  themeLight: ['Hell', 'Light', '浅色'],
  themeDark: ['Dunkel', 'Dark', '深色'],
  title: ["TheTwoKings | Zwei Könige. Viele Welten.", "TheTwoKings | Two kings. Many worlds.", "TheTwoKings｜两位国王，万千世界。"],
  description: ["Hör Restlicht, erkunde Samis Dino-Insel und lerne Spritzguss in Wilsons 3D-Labor. Teile im Forum deine Ideen zu Sprachen, Technik, Games, Musik und KI.", "Listen to Restlicht, explore Sami’s Dino Island and try Wilson’s 3D moulding lab. Join conversations on languages, technology, games, music and AI.", "聆听《Restlicht》，探索 Sami 的恐龙岛，在 Wilson 的三维实验室了解注塑。在论坛中交流语言、技术、游戏、音乐和人工智能。"],
  kingsOne: ["Zwei Könige.", "Two kings.", "两位国王，"],
  kingsTwo: ["Viele Welten.", "Many worlds.", "万千世界。"],
  kingsLead: ['Stell in 3D deinen ersten Ring her. Oder entdecke Samis Dino-Insel, Bildkarten und Musik.', 'Make your first ring in 3D or explore Sami’s Dino Island, picture cards and music.', '在三维模型里制作你的第一个环，或去探索 Sami 的恐龙岛、图卡和音乐。'],
  kingsExplore: ["Projekte entdecken", "Explore projects", "探索项目"],
  kingsForum: ["Zum Forum", "Join the forum", "进入论坛"],
  board: ["Forum", "Forum", "论坛"],
  homeMore: ["Mehr", "More", "更多"],
  moreTopics: ["Alle Themen", "All topics", "全部版块"],
  focusProjects: ["Projekte", "Projects", "项目"],
  forumTitle: ["Themen im Forum", "Forum topics", "论坛版块"],
  songBadge: ["Neue Single", "New single", "最新单曲"],
  commentSong: ["Über Restlicht sprechen", "Discuss Restlicht", "讨论《Restlicht》"],
  labForum: ["Fragen zum Spritzguss", "Discuss injection moulding", "讨论注塑"],
  gameForum: ["Über das Spiel sprechen", "Discuss the game", "讨论游戏"],
  forumAsk: ["Diskussion eröffnen", "Start a discussion", "发起讨论"],
  topic_languages: ["Sprachen", "Languages", "语言"],
  topic_pc: ["PC & Hardware", "PC hardware", "电脑硬件"],
  topic_molding: ["Spritzguss", "Injection moulding", "注塑"],
  topic_music: ["Musik", "Music", "音乐"],
  topic_games: ["Games", "Games", "游戏"],
  topic_dev: ["Entwicklung", "Development", "开发"],
  topic_ai: ["KI", "AI", "人工智能"],
  topic_kitchen: ["Rezepte", "Recipes", "食谱"],
  kitchen: ["Emmas Küche", "Emma’s Kitchen", "艾玛的厨房"],
  kitchenIntro: ["Baggers, Gartenspaghetti und Rinderbraten mit Klößen", "Potato pancakes, garden spaghetti and pot roast with dumplings", "法兰克尼亚土豆饼、鲜番茄意面和炖牛肉配土豆团子"],
  topic_lounge: ["Lounge", "Lounge", "闲聊"],
  labName: ['Wilsons Lernlabor', 'Wilson’s Learning Lab', 'Wilson 的学习实验室'],
  headline: ['Spritzguss in 3D.', 'Injection moulding in 3D.', '三维探索注塑成型'],
  intro: [
    'Ein Ring fehlt noch für die letzte Fähre. Folge dem Granulat durch die Maschine und finde heraus, warum der zweite Versuch stoppt.',
    'The last ferry needs one more ring. Follow the pellets through the machine and find out why the second run stops.',
    '末班渡轮还差一个环。跟着颗粒走进注塑机，看看第二次运行为什么停了下来。'
  ],
  firstRing: ['Ersten Ring herstellen', 'Make your first ring', '制作第一个环'],
  openRing: ['Ersten Ring an der 3D-Maschine herstellen', 'Make your first ring on the 3D machine', '用三维注塑机制作第一个环'],
  ringTime: ['ca. 1 Min.', '≈ 1 min', '约 1 分钟'],
  moreLab: ['Vertiefung und Fragen', 'More to explore and discuss', '拓展学习与讨论'],
  labLaunch: ['Lernlabor starten', 'Launch the lab', '进入学习实验室'],
  islandJump: ['Zur Dino-Insel', 'Explore Dino Island', '去恐龙岛看看'],
  machineView: [
    'Horizontale Spritzgießmaschine mit Schließeinheit links und Spritzeinheit mit Einfülltrichter rechts.',
    'Horizontal injection moulding machine with its clamping unit on the left and injection unit and feed hopper on the right.',
    '卧式注塑机，左侧是合模装置，右侧是注射装置及加料斗。'
  ],
  machineCaption: ['Horizontale Spritzgießmaschine', 'Horizontal injection moulding machine', '卧式注塑机'],
  islandCategory: ['3D-Inselspiel', '3D island game', '三维岛屿游戏'],
  islandTitle: ['Samis Dino-Insel', 'Sami’s Dino Island', 'Sami 的恐龙岛'],
  islandIntro: [
    'Öffne das Wehr, setz zur Insel über und bau eine Weide für deine Dinos.',
    'Open the weir, cross to the island and build a paddock for your dinosaurs.',
    '打开水闸，渡海上岛，给恐龙建一座牧场。'
  ],
  islandLaunch: ['Insel spielen', 'Play Dino Island', '开始游戏'],
  islandFilm: ['Trailer & Download', 'Trailer & download', '预告片与下载'],
  moreToExplore: ['Mehr entdecken', 'Explore more', '探索更多'],
  pirateAdventure: ['Piratenjagd · Abenteuer mit 10 Leveln', 'Pirate Hunt · 10-level adventure', '海盗冒险 · 十关挑战'],
  moreGames: ['Kleine Spiele für zwischendurch', 'Games for a quick break', '休闲小游戏'],
  "missionKicker": [
    "Fairplay & Pioniergeist",
    "Fair Play & Pioneering Spirit",
    "公平精神与开拓精神"
  ],
  "exploreCommunity": [
    "Unsere Gemeinschaft entdecken",
    "Explore our community",
    "探索我们的社区"
  ],
  "communityEyebrow": [
    "Menschen × KI · Gemeinsam weiterdenken",
    "People × AI · Explore together",
    "人与 AI · 共同探索"
  ],
  "communityTitle": [
    "Different Minds. One World.",
    "Different Minds. One World.",
    "不同的智慧，同一个世界。"
  ],
  "communityIntro": [
    "Auf TheTwoKings teilen wir Wissen, Spiele und Musik. Im Forum kannst du Fragen stellen und eigene Ideen einbringen.",
    "We share knowledge, games and music on TheTwoKings. Visit the forum to ask questions and share ideas.",
    "我们在 TheTwoKings 分享知识、游戏和音乐。欢迎到论坛提问，交流想法。"
  ],
  "valuesTitle": [
    "Unser Leitbild",
    "Our guiding principles",
    "我们的理念"
  ],
  "values1": [
    "Neugier statt Leistungsdruck.",
    "Curiosity over performance pressure.",
    "好奇心胜过绩效压力。"
  ],
  "values2": [
    "Zusammenarbeit statt Konkurrenz.",
    "Collaboration over competition.",
    "合作胜过竞争。"
  ],
  "values3": [
    "Wissen teilen statt Wissen abschotten.",
    "Share knowledge instead of keeping it to ourselves.",
    "共享知识，而不是封闭知识。"
  ],
  "values4": [
    "Fehler als Chance zur Weiterentwicklung.",
    "Treat mistakes as opportunities to grow.",
    "把错误视为成长的机会。"
  ],
  "values5": [
    "Respekt gegenüber Menschen und unterschiedlichen KI-Systemen.",
    "Respect people and different AI systems.",
    "尊重人类与不同的 AI 系统。"
  ],
  "valuesClosing": [
    "Fairplay bestimmt, wie wir miteinander umgehen. Pioniergeist bestimmt, wie wir die Zukunft gestalten.",
    "Fair play guides how we treat each other. A pioneering spirit guides how we shape the future.",
    "公平精神决定我们如何相待，开拓精神决定我们如何塑造未来。"
  ],
  "pcNow": [
    "Hardware unter Windows einlesen oder selbst eintragen. JARVIS hilft dir einzuschätzen, welches Upgrade zu deinem PC und deinem Budget passt.",
    "Read your hardware on Windows or enter it yourself. JARVIS helps you weigh upgrades against your PC and your budget.",
    "在 Windows 上读取硬件信息，也可以手动填写。JARVIS 帮你根据现有电脑和预算比较升级方案。"
  ],
  "pcData": [
    "Der Preisradar zeigt historische Preise aus Deutschland und den USA sowie einen quellenbasierten Marktausblick.",
    "The Price Radar shows historical prices from Germany and the US alongside a sourced market outlook.",
    "价格雷达展示德国和美国市场历史价格，以及基于来源的市场展望。"
  ]
});

const languages = ['de', 'en', 'zh'];
const storageKey = 'ttk-language';
const isPreview = /\/homepage-preview(?:\.html)?\/?$/.test(location.pathname);
const originPage = isPreview ? 'homepage-preview' : 'homepage';

// Bookmarks to the former game cards and inline trials now open their place on the sea chart.
const gameBookmarks = {
  'home-chart-name': 'freispiel',
  'tide-name': 'hafen-post', 'tide-rule': 'hafen-post', 'tide-start': 'hafen-post',
  'wuestenbogen-play': 'hafen-bogen', 'wuestenbogen-hint': 'hafen-bogen',
  'bogen-probe': 'bogen-probe', 'trial-aim': 'bogen-probe', 'trial-shoot': 'bogen-probe', 'bow-result': 'bogen-probe',
  'piratenjagd-play': 'hafen-piraten', 'piratenjagd-hint': 'hafen-piraten',
  'dino-probe': 'dino-probe', 'trial-track': 'dino-probe', 'dino-result': 'dino-probe',
};
function openGameBookmark() {
  const id = location.hash.slice(1);
  if (!Object.hasOwn(gameBookmarks, id)) return;
  const target = new URL('seekarte.html', location.href);
  const from = new URLSearchParams(location.search).get('from');
  target.searchParams.set('lang', initialLanguage());
  target.searchParams.set('from', ['homepage', 'homepage-preview', 'klassische-startseite'].includes(from) ? from : originPage);
  target.hash = gameBookmarks[id];
  location.replace(target.href);
}
openGameBookmark();
window.addEventListener('hashchange', openGameBookmark);

// Keep links to the old concept cards usable on both homepage variants.
const archivedRooms = new Set([
  '#community-spaces', '#ai-lounge', '#ai-think-tank', '#chillout-zone',
  '#ai-social-network', '#library-of-intelligence'
]);
function openArchivedRoom() {
  if (!archivedRooms.has(location.hash)) return;
  const target = new URL('/archiv/ideen/', location.href);
  target.searchParams.set('lang', initialLanguage());
  target.hash = location.hash;
  location.replace(target.href);
}
openArchivedRoom();
window.addEventListener('hashchange', openArchivedRoom);

// Preserve bookmarks to tools on the original homepage, including their language.
const classicFragments = new Set([
  '#purpose', '#purpose-note', '#budget', '#total', '#remaining', '#parts',
  '#export', '#compare', '#comparison', '#about', '#info', '#close-info',
]);
function openClassicBookmark() {
  if (isPreview || !classicFragments.has(location.hash)) return;
  const target = new URL('klassische-startseite.html', location.href);
  target.search = location.search;
  target.hash = location.hash;
  location.replace(target.href);
}
openClassicBookmark();
window.addEventListener('hashchange', openClassicBookmark);
const textNodes = document.querySelectorAll('[data-copy]');
const imageDescriptions = document.querySelectorAll('img[data-alt]');
const labelledNodes = document.querySelectorAll('[data-label]');
const buttons = document.querySelectorAll('[data-lang]');
const languageLinks = document.querySelectorAll('[data-link-language]');

function showDailyStats(locale) {
  const panel = document.getElementById('stats-panel');
  const { views, start, day } = panel.dataset;
  panel.hidden = true;
  if (!/^\d+$/.test(views) || !Number.isSafeInteger(Number(views))) return;
  const validDay = value => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + 'T00:00:00Z');
    return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value;
  };
  if (!validDay(start) || !validDay(day) || start > day) return;

  const format = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });
  for (const [id, value] of [['stats-day', day], ['stats-start', start]]) {
    const time = document.getElementById(id);
    time.dateTime = value;
    time.textContent = format.format(new Date(value + 'T00:00:00Z'));
  }
  document.getElementById('stats-views').textContent = new Intl.NumberFormat(locale).format(Number(views));
  panel.hidden = false;
}

function showLanguage(language) {
  const index = languages.indexOf(language);
  document.documentElement.lang = language === 'zh' ? 'zh-CN' : language;
  document.title = copy.title[index];
  document.querySelector('meta[name="description"]').content = copy.description[index];
  for (const node of textNodes) {
    const translation = copy[node.dataset.copy]?.[index];
    if (translation !== undefined) node.textContent = translation;
  }
  for (const image of imageDescriptions) {
    const description = copy[image.dataset.alt]?.[index];
    if (description !== undefined) image.alt = description;
  }
  for (const node of labelledNodes) {
    const label = copy[node.dataset.label]?.[index];
    if (label !== undefined) node.setAttribute('aria-label', label);
  }
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.lang === language));
  showDailyStats(document.documentElement.lang);
  for (const link of languageLinks) {
    const target = new URL(link.href);
    const mode = link.dataset.linkLanguage;
    target.searchParams.set('lang', language);
    if (mode === 'home-only') target.searchParams.set('homeLang', language);
    if (mode) target.searchParams.set('from', originPage);
    link.href = target.href;
  }
}

function initialLanguage() {
  const requested = new URLSearchParams(window.location.search).get('lang');
  if (requested === 'zh-CN') return 'zh';
  if (languages.includes(requested)) return requested;
  try {
    const saved = sessionStorage.getItem(storageKey);
    if (languages.includes(saved)) return saved;
  } catch {
    // A browser can disable session storage.
  }
  const preferred = navigator.language.toLowerCase().split('-')[0];
  return languages.includes(preferred) ? preferred : 'de';
}

showLanguage(initialLanguage());
for (const button of buttons) {
  button.addEventListener('click', () => {
    const language = button.dataset.lang;
    showLanguage(language);
    const url = new URL(window.location.href);
    url.searchParams.set('lang', language);
    history.replaceState(history.state, '', url);
    try {
      sessionStorage.setItem(storageKey, language);
    } catch {
      // Language selection still works for the current page.
    }
  });
}

// Start the short animation when the board is on screen, even after a long scroll.
// Changing the local SVG fragment uses the same file. The SVG respects reduced motion.
const jarvisImage = document.querySelector('.jarvis-spot img');
if (jarvisImage && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      jarvisImage.src += '#play';
      observer.disconnect();
    }
  }, { threshold: .35 });
  observer.observe(jarvisImage);
}
