const languages = ['de', 'en', 'zh'];
export function siteLanguage(value) {
  return languages.includes(value) ? value : 'de';
}

const discoveries = [
  {
    place: 'werkzeug-oeffnen', project: 'lernen', id: 'der-ring-bleibt',
    path: '/wilson-lernlabor/', hash: '#lab/cycle/open',
    de: ['Lernlabor · Werkzeug öffnen', 'Wo bleibt der Ring?', 'Beobachte beim Öffnen die Trennebene. Der Ring bleibt auf dem Kern der beweglichen Werkzeughälfte. Erst im nächsten Schritt lösen ihn die Auswerferstifte.', 'Am Modell ansehen'],
    en: ['Learning lab · Mould opening', 'Where does the ring go?', 'Watch the parting line as the mould opens. The ring stays on the core on the moving half. The ejector pins release it in the next step.', 'Watch the model'],
    zh: ['学习实验室 · 开模', '开模后，环件在哪里？', '开模时留意分型面。环件留在动模侧的型芯上，直到下一步顶针才把它顶出。', '在模型中查看']
  },
  {
    place: 'erstes-riff', project: 'spiele', id: 'ein-zug-bis-zur-ebbe',
    path: '/inselpfad', hash: '#board',
    de: ['Gezeitenpost · Erstes Riff', 'Ein Zug bis zur Ebbe', 'Vor dir liegt ein überspültes Riff. Schau auf den Wasserstand nach dem nächsten Zug. Wenn dann Ebbe ist, kannst du am Ufer warten und anschließend die Abkürzung nehmen.', 'Zur Inselkarte'],
    en: ['Tide Post · First reef', 'One turn until low tide', 'A reef ahead is under water. Check the tide forecast for the next turn. If low tide is due, wait on shore and then take the shortcut.', 'Open the island map'],
    zh: ['潮汐邮差 · 第一处礁石', '再等一回合就退潮', '前面的礁石被海水淹没了。先看看下一回合的潮位。如果即将退潮，就在岸上等一回合，再从礁石抄近路。', '打开岛屿地图']
  },
  {
    place: 'sams-planke', project: 'comics', id: 'unter-der-planke',
    path: '/comic', hash: '#0',
    de: ['Sam & Piet · Die Planke', 'Was liegt unter der Planke?', 'Schau auf der ersten Comicseite zuerst unter Sams Füße. Folge seinem Sturz von Bild zu Bild. Wo das Meer sein müsste, beginnt die Bauchwelt einer riesigen Schildkröte.', 'Comicseite lesen'],
    en: ['Sam & Piet · The plank', 'What is beneath the plank?', 'On the first comic page, look below Sam’s feet. Follow his fall from panel to panel. Where you would expect the sea, a world inside a giant turtle begins.', 'Read the comic page'],
    zh: ['萨姆和皮特 · 跳板', '跳板下面有什么？', '翻开漫画第一页，先看看萨姆的脚下，再顺着一格格画面跟着他往下落。你以为下面是大海，迎接他的却是巨龟肚子里的世界。', '阅读这页漫画']
  }
];

export function detailUrl(id, language) {
  return '/fundstuecke/' + encodeURIComponent(id) + '?lang=' + siteLanguage(language);
}

export function seedFeed(value) {
  const language = siteLanguage(value);
  const items = discoveries.map(entry => {
    const [location, title, text, action] = entry[language];
    return { id: entry.id, place: entry.place, project: entry.project, location, title, text,
      language, kind: 'team', action, source: entry.path + '?lang=' + language + entry.hash,
      url: detailUrl(entry.id, language) };
  });
  const places = items.map(({place: id, project, location: title, action, source}) => ({id, project, title, action, source}));
  return { language, places, items };
}
