(() => {
  const copy = {
    de: {
      jarvisTitle: 'Hardware in 3D lernen.', jarvisIntro: 'Erkunde einen PC, löse Diagnosefälle und übe deutsche Artikel, Singular und Plural. Englisch und Mandarin helfen dir.', jarvisWords: 'Hardware-Vokabeln üben', jarvisLaunch: '3D-Training starten',
      home: 'Wilsons Lernecke', kicker: 'Wilsons Lernlabor · Spritzguss', title: 'Vom Granulat zum Formteil.',
      intro: 'Dreh die Spritzgießmaschine, folge dem Material durch einen Zyklus und lerne die Bauteile auf Deutsch, Englisch und Mandarin kennen.',
      launch: '3D-Lernlabor starten', meta: 'Mission 01 · 5–10 Minuten',
      machineAlt: 'Horizontale Spritzgießmaschine mit Schließeinheit links und Spritzeinheit mit Einfülltrichter rechts.',
      practice: 'Deutsch mit Bildern', challenge: 'Singular und Plural üben',
      challengeIntro: 'Wie heißt der Gegenstand auf dem Bild? Schreib den Artikel, den Singular und den Plural.',
      challengeLaunch: 'Wilson Challenge starten', prompt: 'Wie heißt das auf Deutsch?',
      cupAlt: 'Ein kleines Trinkgefäß mit einem Henkel.', language: 'Sprache der Oberfläche'
    },
    en: {
      jarvisTitle: 'Learn hardware in 3D.', jarvisIntro: 'Explore a PC, solve diagnostic cases and practise German articles, singular and plural. English and Mandarin give you hints.', jarvisWords: 'Practise hardware vocabulary', jarvisLaunch: 'Start 3D training',
      home: 'Wilson’s learning corner', kicker: 'Wilson’s learning lab · Injection moulding', title: 'From granules to moulded part.',
      intro: 'Rotate the injection moulding machine, follow the material through a cycle and learn the names of the parts in German, English and Mandarin.',
      launch: 'Start the 3D lab', meta: 'Mission 01 · 5–10 minutes',
      machineAlt: 'Horizontal injection moulding machine with the clamping unit on the left and the injection unit and feed hopper on the right.',
      practice: 'Learn German with pictures', challenge: 'Practise singular and plural',
      challengeIntro: 'Can you name the object in the picture? Type the German article, singular and plural.',
      challengeLaunch: 'Start the Wilson Challenge', prompt: 'What is this called in German?',
      cupAlt: 'A small drinking vessel with one handle.', language: 'Interface language'
    },
    zh: {
      jarvisTitle: '在 3D 中学习电脑硬件', jarvisIntro: '探索电脑内部，解决诊断案例，并练习德语冠词、单数和复数。英语和中文提供提示。', jarvisWords: '练习硬件词汇', jarvisLaunch: '开始 3D 实训',
      home: 'Wilson 学习角', kicker: 'Wilson 学习实验室 · 注塑成型', title: '从塑料颗粒到注塑件',
      intro: '转动三维注塑机，跟随材料走完一个成型周期，用德语、英语和中文认识沿途的部件。',
      launch: '进入三维实验室', meta: '任务一 · 5–10 分钟',
      machineAlt: '水平式注塑机，左侧为合模单元，右侧为料斗和注射单元。',
      practice: '看图学德语', challenge: '章鱼哥的德语单复数挑战',
      challengeIntro: '看图输入德语名词的冠词、单数和复数。',
      challengeLaunch: '开始看图练习', prompt: '这用德语怎么说？',
      cupAlt: '一个带把手的饮水器皿。', language: '界面语言'
    }
  };

  const choice = document.getElementById('ui');
  function paint() {
    const language = Object.hasOwn(copy, choice.value) ? choice.value : 'zh';
    const words = copy[language];
    for (const element of document.querySelectorAll('[data-entry]')) {
      element.textContent = words[element.dataset.entry];
    }
    const lab = document.getElementById('moulding-lab');
    const destination = new URL(lab.getAttribute('href'), document.baseURI);
    destination.searchParams.set('lang', language);
    lab.href = destination.href;
    for (const id of ['jarvis-vocab','jarvis-training']) {
      const link = document.getElementById(id);
      if (!link) continue;
      const url = new URL(link.getAttribute('href'), document.baseURI);
      url.searchParams.set('lang', language);
      link.href = url.href;
    }
    document.getElementById('machine-illustration').alt = words.machineAlt;
    document.getElementById('preview-illustration').alt = words.cupAlt;
    choice.setAttribute('aria-label', words.language);
    document.title = words.home + ' · TheTwoKings';
  }
  choice.addEventListener('change', paint);
  paint();
})();
