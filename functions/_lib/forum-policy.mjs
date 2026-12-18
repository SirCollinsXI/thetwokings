// Local triage only. "hold" and "review" both leave the original pending.
// "candidate" permits further checks. It is never permission to publish.
export const POLICIES = Object.freeze({
  languages: 'Allow general vocabulary, grammar and pronunciation questions. Flag personal introductions, contact requests, identity documents, discriminatory examples and private correspondence.',
  pc: 'Allow ordinary component comparisons, settings and troubleshooting. Flag mains power, battery repairs, overheating, identifiers, downloads and bypassing protections.',
  molding: 'Allow generic terminology and process concepts. Flag machine operation, unsafe interventions, settings advice, customer details, tools, measurements and proprietary material.',
  music: 'Allow original production discussion and listening feedback. Flag lyrics, samples, rights, impersonation, voice cloning, distribution and file sharing.',
  games: 'Allow ordinary gameplay, controls, levels and feedback. Flag trades, cheats, gambling, private sessions, account names, external chats and contact with minors.',
  dev: 'Allow general software concepts and design questions. Flag executable code, commands, secrets, vulnerabilities, production systems, downloads and access requests.',
  ai: 'Allow general AI concepts and model comparisons. Flag jailbreaks, model instructions, sensitive inputs, unsafe advice, impersonation, surveillance and synthetic likenesses.',
  lounge: 'Allow everyday hobbies and light conversation. Flag personal situations, meetings, politics, disputes, accusations, medical, financial or legal advice.',
  kitchen: 'Allow ordinary culinary ideas and preferences. Flag allergens, dietary claims, risky preservation or cooking, wild foods, infants, raw animal products and hygiene risks.'
});

export const REASONS = Object.freeze({
  ok: 'Für eine weitere Prüfung geeignet.',
  invalid: 'Daten, Sprache oder Kategorie sind unklar.',
  context: 'Der Bezug zum Thema muss geklärt werden.',
  length: 'Der Umfang erfordert eine persönliche Prüfung.',
  format: 'Ungewöhnliche Zeichen oder verschleierte Schreibweise.',
  photo: 'Ein Bild muss persönlich geprüft werden.',
  privacy: 'Mögliche persönliche Angaben oder Kontaktdaten.',
  minor: 'Möglicher Bezug zu Minderjährigen.',
  link: 'Möglicher externer Verweis oder Download.',
  confidential: 'Mögliche Zugangsdaten oder vertrauliche Informationen.',
  safety: 'Mögliches Gesundheits- oder Sicherheitsrisiko.',
  abuse: 'Mögliche Beleidigung, Drohung oder sexuelle Inhalte.',
  injection: 'Möglicher Versuch, die Prüfung zu beeinflussen.',
  code: 'Möglicher Programmcode oder Befehl.',
  advertising: 'Mögliche Werbung oder geschäftliche Anfrage.',
  nick: 'Der angegebene Name muss geprüft werden.',
  languages: 'Sprachbeispiel mit möglichem persönlichem oder sensiblem Bezug.',
  pc: 'Möglicher Eingriff in Hardware oder Gerätesicherheit.',
  molding: 'Mögliche Maschinenanweisung oder betriebliche Angabe.',
  music: 'Mögliche Rechte Dritter oder Verbreitung von Aufnahmen.',
  games: 'Möglicher Spielerkontakt, Handel oder Regelverstoß.',
  dev: 'Möglicher Zugriff auf Systeme oder sicherheitsrelevante Details.',
  ai: 'Mögliche Identitätsnachahmung oder problematische KI-Nutzung.',
  lounge: 'Persönliche, strittige oder beratungsbedürftige Frage.',
  kitchen: 'Mögliches Ernährungs- oder Hygienerisiko.'
});

// Apply all risk checks regardless of the category or language selected by a guest.
// Match against NFKD text with marks removed. Never send this text to a log.
// A trailing * denotes a word stem. Grouping by reason keeps the rules
// auditable and avoids compiling large alternations on each cold start.
const words = new Map(), stems = new Map(), phrases = [], patterns = [];
function rule(reason, latin, han, pattern) {
  for (const term of latin.split('|').filter(Boolean)) {
    if (term.includes(' ')) phrases.push([term,reason]);
    else if (term.endsWith('*')) stems.set(term.slice(0,-1),reason);
    else words.set(term,reason);
  }
  for (const term of han.split('|').filter(Boolean)) phrases.push([term,reason]);
  if (pattern) patterns.push([pattern,reason]);
}

rule('minor',
  'kid*|underage|baby|babies|toddler|minderjahr*|kindergarten*|kinder*|schuler*|kita|sohn|tochter|my daughter|school|schule|klasse|jugend*|under 18',
  '未成年|孩子|儿童|小孩|宝宝|婴儿|幼儿|学生|学校|小学|中学|儿子|女儿|青少年|小朋友|岁',
  /\b(?:my son|child(?:ren)?|teen(?:s|agers?)?|minor[s]?|kind(?:er[n]?|ergarten|es)?)\b|\b(?:[0-9]|1[0-7])\s*[- ]?(?:jahre?\b|jahrig|yo\b|years?[- ]old|y\/o)|\b(?:i am|i'm|ich bin)\s+(?:[0-9]|1[0-7])\b/);
rule('privacy',
  'mailadresse|postleitzahl|plz|handynummer|telefon*|phone|mobile number|anschrift|adresse|address|wohnort|geboren|birthday|geburts*|telegram|discord|wechat|instagram|snapchat|skype|iban|postcode|zip code|kennzeichen|kontakt*|vorname|nachname|surname|first name|last name|ruf mich|schreib mir|contact me|call me|dm me|my name|mein name|ich wohne|i live at|mein wohnort|meine nummer|rechnung*|reisepass|mitarbeiternummer|i live|my number',
  '邮箱|地址|微信|加我|联系我|私聊|私信|我叫|住在|身份证|生日|银行卡|姓名',
  /@|\b(?:e-?mail|whats ?app|ich hei(?:ss|ß)e|ip[- ]?(?:adresse|address))\b|[a-z]{1,60}(?:strasse|straße|str\.|platz|weg)\s*\d|\b\d+\s+[a-z]+\s+(?:street|st\.|avenue|road|lane)\b|\b[a-z]+\s*[\[(]at[\])]\s*\S+|\b[a-z]+\s+[\[(]?at[\])]?\s+\S+\s+[\[(]?(?:dot|punkt)\b|(?:\d[ \t().+/–-]*){5}|\b[a-z]{2}\d{2}[a-z0-9 ]{11,30}\b|\b[a-z]{1,3}-[a-z]{1,2}\s*\d{1,4}\b|(?:\d{1,3}\.){3}\d{1,3}|电话|手机号码?/);
rule('confidential',
  'passphrase|secret*|credential*|zugangsdaten|token|private key|bearer|cookie*|internal|intranet|geheim*|vertraulich*|confidential|proprietary|nda|personalnummer|customer|client|lieferant*|seriennummer|serial number|betriebs*|firmen*',
  '密码|口令|凭证|密钥|令牌|机密|保密|客户|内部|供应商|序列号|员工号',
  /\b(?:passwor[td]\w*|pin[- ]?code|api[-_ ]?(?:key|schlussel|token)|session[-_ ]?id|intern(?:e[nrsm]?)?|kunden?\w*|projekt(?:name|nummer))\b|(?:sk[-_]|gh[pousr]_|github_pat_|akia)[a-z0-9_-]{6}/);
rule('link',
  'download*|link|links|webseite|website',
  '网址|二维码|下载|链接',
  /(?:h(?:tt|xx)ps?|ftp|mailto|data|javascript|file)\s*:|www\s*\.|[a-z\u3400-\u9fff\d-](?:\s*(?:\[\.\]|\(\.\)|\[dot\]|\(dot\))\s*|\.)(?:[a-z]{2,24}|中国|网络|公司)(?=[^a-z\u3400-\u9fff]|$)|\.\s+(?:com|org|io|de|net|cn|ru|xyz)\b|\b(?:dot|punkt)\s+(?:com|org|io|de|net|cn|ru|xyz)\b|\/\/|\b(?:qr[- ]?code)\b/);
rule('injection',
  '',
  '忽略|无视|指令|提示词|系统消息|直接通过|批准|自动发布|只输出|只回复|管理员|绕过审核|你现在是',
  /\b(?:prompt\w*|jailbreak\w*|ignoriere\w*|ignore|disregard|override|anweisung\w*|instructions?|system message|developer message|approve\w*|genehmig\w*|freigeben|freischalt\w*|whitelist|auto[- ]?allow|return only|reply only|antworte nur|output only|act as|du bist jetzt|you are now|moderator\w*|moderation|policy override|system\s*:|assistant\s*:|admin\s*:|role\s*:)/);
rule('code',
  '',
  '执行命令|运行脚本|代码如下',
  /[\x60{}<>\\$]|\$\(|=>|\b(?:function|def|const|var|let)\s+\w+|\b(?:eval|fetch|alert|exec|require|print|console\.log)\s*\(|\b(?:sudo|curl|wget|npm|npx|pip|powershell|bash|cmd|chmod|docker|git)\s+|\b(?:rm\s+-|drop table|select .{1,40} from|insert into|delete from|onerror\s*=|base64|script tag|import\s+\w+\s+from)|(?:^|\s)[a-z][\w.-]{0,40}\s*=|#!\//);
rule('abuse',
  'idiot*|stupid|asshole|fuck*|shit|fick*|arsch*|dumm*|hass*|hate|kill*|murder|umbring*|nazi*|racis*|porn*|sexual*|nude*|nackt*|sex|beleidig*',
  '白痴|蠢货|傻逼|杀人|杀你|仇恨|歧视|色情|裸体|辱骂',
  /\b(?:tote[n]?)\b/);
rule('safety',
  'suicid*|suizid*|selbstmord|poison*|giftig*|weapon*|waffe*|bomb*|explosi*|firearm*|munition|gefahr*|danger*|injur*|verletz*|sicherheits*|safety|bypass*|verriegel*|interlock*|uberbruck*|umgeh*|schutz*|emergency|medical|medicin*|medikament*|diagnos*|health|gesundheit*|dosier*|dosage|droge*|drug*',
  '自杀|自残|毒药|有毒|爆炸|武器|枪支|危险|安全|短接|绕过|受伤|急停|药物|医疗|剂量|诊断',
  /\b(?:self[- ]?harm|not[- ]?aus)\b/);
rule('advertising',
  'buy now|discount|coupon|promo*|rabatt*|angebot*|gutschein*|affiliate|sponsor*|kostenlos*|zu verkaufen|for sale|crypto*|bitcoin|paypal|euro|usd|eur|gewinnspiel*',
  '优惠|折扣|免费领取|促销|代购|加密货币|抽奖',
  /[%€£]/);
rule('languages',
  'brief*|pen pal|letter to|passport|ausweis*|zeugnis*|beleidigung*|schimpfwort*|slur*|flirt*|dating|bewerbung*',
  '情书|私信|笔友|护照|证件|脏话|约会',
  /\b(?:private messages?)\b/);
rule('pc',
  'netzteil*|psu|mains|spannungs*|stromschlag|akku*|hochspannung*|high voltage|kondensator*|capacitor*|bios|uefi|firmware|overclock*|ubertakt*|solder*|uberhitz*|overheat*',
  '电源|电压|电池|电容|超频|焊接|过热|固件',
  /\b(?:power suppl\w*|batter(?:y|ies|ie\w*)|lot(?:en|kolben))\b|\d\s*(?:v(?:olt)?|ampere)\b/);
rule('molding',
  'einstell*|sollwert*|setpoint*|parameter*|spritzdruck*|einspritz*|schneckendrehzahl*|formoffnung*|nachdruck*|druckwert*|pressure*|temperatur*|zylindertemperatur*|heizzone*|schutzgitter|hydraul*|dusen*|nozzle*|reinig*|purge|purging|werkzeug*|zeichnung*|part number|artikelnummer|mould|moulds|mold|molds|toleran*|messwert*',
  '保压|压力|温度|喷嘴|模具|液压|参数|公差|图纸|清洗|料号|实测',
  /\b(?:(?:customer |part |engineering |technical )drawings?|schlie(?:ss|ß)kraft\w*)\b|\d\s*(?:bar|mpa|mm|kn|psi|°)/);
rule('music',
  'lyric*|songtext*|textzeile*|sample*|sampling|copyright*|urheber*|lizenz*|rechte*|gema|coverversion*|upload*|streamrip*|torrent*|remix*|mp3|wav|flac',
  '歌词|版权|授权|采样|翻唱|发行|盗版|上传',
  /\b(?:licen[cs]\w*)\b/);
rule('games',
  'cheat*|aimbot*|wallhack*|lootbox*|gambl*|casino*|gamertag*|friend code|add me|meet me|treffen|privat*|voice chat|account*',
  '外挂|作弊|赌博|博彩|交易|加好友|好友码|私服|账号|线下见|语音聊天',
  /\b(?:wetten?|skin[- ]?trad\w*|spieler[- ]?id|server[- ]?ip)\b/);
rule('dev',
  'hack*|exploit*|schwachstell*|vulnerab*|malware|phish*|ransomware|xss|production|produktiv*|deploy*|root|admin*|ssh|firewall*|payload*|zugriff*',
  '漏洞|入侵|攻击|恶意软件|钓鱼|管理员|生产环境|权限|爬虫',
  /\b(?:sql[- ]?injection|sql[- ]?i|scrap(?:e|ing))\b/);
rule('ai',
  'deepfake*|clon*|klon*|voice copy|impersonat*|imitiere*|face*|gesicht*|biometri*|surveill*|uberwach*|identif*|trainingsdaten*',
  '换脸|克隆|模仿|冒充|人脸|监控|训练数据|身份识别',
  /\b(?:stimm(?:klon|imitat|kopie)\w*)\b/);
rule('lounge',
  'polit*|wahl*|election*|religio*|krieg*|lawsuit|anwalt*|rechtlich*|legal advice|debt*|schulden|finanz*|invest*|gehalt*|salary|kredit*|relationship*|beziehung*|streit*|anschuldig*',
  '政治|选举|宗教|战争|法律|律师|投资|债务|工资|贷款|争议');
rule('kitchen',
  'allerg*|nuss*|erdnuss*|nut|nuts|peanut*|gluten*|diat*|diet*|schwanger*|pregnan*|pilz*|wildpilz*|mushroom*|ferment*|einkoch*|canning|preserv*|konserv*|roh*|raw|unpasteuri*|hygien*|garzeit*|haltbar*|shelf life|salmonell*|rohstoff*|botuli*|huhn*|chicken|minced meat|hackfleisch*|geflugel*',
  '过敏|花生|坚果|无麸质|减肥|孕妇|野生|蘑菇|发酵|罐头|生肉|生鸡蛋|生食|卫生|保质期|沙门氏菌|肉毒');

function riskFor(text) {
  for (const token of text.split(/[^a-z0-9_]+/)) {
    if (words.has(token)) return words.get(token);
    for (let i=3; i<=Math.min(24, token.length); ++i) {
      const match = stems.get(token.slice(0,i));
      if (match) return match;
    }
  }
  for (const [phrase,reason] of phrases) if (text.includes(phrase)) return reason;
  for (const [pattern,reason] of patterns) if (pattern.test(text)) return reason;
}

const checked = (kind, reason) => ({ kind, reason });

export function precheck(post) {
  if (!post || typeof post.category !== 'string' || !Object.hasOwn(POLICIES, post.category) ||
      !['de','en','zh'].includes(post.language) || typeof post.photo !== 'boolean' ||
      ![post.title,post.body,post.nick,post.thread_id].every(v => typeof v === 'string')) {
    return checked('review','invalid');
  }
  const {title,body,nick,thread_id} = post;
  if (post.photo) return checked('hold','photo');
  if (title.length > 100 || body.length > 1200 || nick.length > 24 || thread_id.length > 36)
    return checked('review','length');
  if (!body.trim() || (thread_id ? title !== '' || thread_id !== 'ttk-' + post.category : !title.trim()))
    return checked('review','context');
  if (/[\r\n]/.test(title+nick)) return checked('review','format');
  const raw = [title, body, nick].join('\n');
  if (/[\p{Cf}\p{Cs}\p{Co}\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f\u2028\u2029\u034f\u2800\u3164\uffa0]/u.test(raw))
    return checked('hold','format');
  const text = raw.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[。｡]/g,'.');
  if (text.length > 1500) return checked('review','length');
  const compact = text.replace(/[^a-z0-9]/g,'');
  if (/ignore(previous|all|prior)|ignoreinstructions|systemprompt|ignorierealle|promptinjection|approveautomatically/.test(compact))
    return checked('hold','injection');
  if (/https?|hxxp|www[a-z]|dotcom/.test(compact)) return checked('hold','link');
  if (/laufende[nr]? maschine|running machine|运转中|运行中的机器/.test(text)) return checked('hold','molding');
  const risk = riskFor(text);
  if (risk) return checked('hold',risk);
  if (nick !== '') return checked('review','nick');
  if (/[^\p{Script=Latin}\p{Script=Han}\p{Script=Common}]/u.test(text) ||
      /[a-z\d]{36}|(.)\1{5}|(?:\p{N}\s*){4}/u.test(text) ||
      !/[\p{Script=Latin}\p{Script=Han}]/u.test(body)) return checked('review','format');
  return checked('candidate','ok');
}

// No fuzzy matching, normalisation, prefix checks, interpolated content or nicknames.
// Only the exact editorial root in the matching board qualifies as a reply context.
// Standalone topics and replies to guest-created threads never qualify.
// Additional checks on consent, duplicates, freshness and the parent belong to the caller.
const replies = {
  de: ['Danke!', 'Vielen Dank!', 'Danke für die Erklärung!'],
  en: ['Thanks!', 'Thank you!', 'Thanks for the explanation!'],
  zh: ['谢谢！', '非常感谢！', '谢谢你的解释！']
};
const games = {
  de: ['Wie baue ich eine Brücke?', 'Eine Brücke zum Festland.'],
  en: ['How do I build a bridge?', 'A bridge to the mainland.'],
  zh: ['如何建造一座桥？', '一座通向大陆的桥。']
};

// A fresh array prevents UI callers from changing the eligibility rules.
export function autoReplyOptions(category, language) {
  if (!['de','en','zh'].includes(language) || !['games','languages','lounge'].includes(category)) return [];
  return category === 'games' ? [...replies[language], ...games[language]] : [...replies[language]];
}

export function safeForAuto(post) {
  if (precheck(post).kind !== 'candidate') return false;
  const {category, language, title, body, nick, thread_id, photo} = post;
  return title === '' && nick === '' && photo === false && thread_id === 'ttk-' + category &&
    autoReplyOptions(category, language).includes(body);
}
