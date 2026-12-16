'use strict';

// Own just the Academy labels. Keep the existing language controllers and
// versioned bundles for the homepage, PC workshop and Wilson independent.
(() => {
  const labels = {
    jarvisExplore: ['JARVIS 3D-Training','JARVIS 3D training','JARVIS 3D 实训'],
    jarvisTitle: ['Verstehe deinen PC.','Understand your PC.','了解你的电脑。'],
    jarvisIntro: ['Dreh ein interaktives 3D-PC-Modell, untersuche die Hardware und löse Diagnosefälle. Trainiere danach Fachbegriffe auf Deutsch, Englisch und Mandarin.','Rotate an interactive 3D PC, inspect hardware and solve diagnostic cases. Then practise technical vocabulary in German, English and Mandarin.','旋转互动 3D 电脑模型，检查硬件并解决诊断案例，然后用德语、英语和中文练习专业词汇。'],
    jarvisMeta: ['Entwicklungsprototyp · 3 Diagnosefälle · 13 Fachbegriffe','Development prototype · 3 diagnostic cases · 13 technical terms','开发原型 · 3 个诊断案例 · 13 个专业词汇'],
    jarvisLaunch: ['3D-Training starten','Start 3D training','开始 3D 实训'],
    jarvisWords: ['Hardware-Vokabeln üben','Practise hardware vocabulary','练习硬件词汇'],
    jarvisPreview: ['Interaktive 3D-Vorschau laden','Load interactive 3D preview','加载互动 3D 预览'],
    wilsonTitle: ['Hardware in 3D lernen.', 'Learn hardware in 3D.', '在 3D 中学习电脑硬件'],
    wilsonIntro: ['Erkunde einen PC, löse Diagnosefälle und übe deutsche Artikel, Singular und Plural. Englisch und Mandarin helfen dir.', 'Explore a PC, solve diagnostic cases and practise German articles, singular and plural. English and Mandarin give you hints.', '探索电脑内部，解决诊断案例，并练习德语冠词、单数和复数。英语和中文提供提示。'],
    workshopLaunch: ['JARVIS 3D-Training starten', 'Start JARVIS 3D training', '开始 JARVIS 3D 实训'],
    frameTitle: ['Interaktives JARVIS 3D-Modell', 'Interactive JARVIS 3D model', 'JARVIS 互动 3D 模型']
  };
  const chooser = document.querySelector('.wilson-learning-home #ui');
  const details = document.querySelector('.jarvis-preview');
  const mount = details?.querySelector('[data-jarvis-preview]');
  const nodes = document.querySelectorAll('[data-copy^="jarvis"], [data-jarvis-copy]');
  function update() {
    const locale = (chooser?.value || document.documentElement.lang).split('-')[0];
    const lang = ['en','zh'].includes(locale) ? locale : 'de';
    const index = ['de','en','zh'].indexOf(lang);
    for (const node of nodes) {
      const key = node.dataset.jarvisCopy || node.dataset.copy;
      const text = labels[key]?.[index];
      if (text && node.textContent !== text) node.textContent = text;
      if (node.matches('a[href]')) {
        const url = new URL(node.href);
        if (!url.hash && url.searchParams.get('lang') !== lang) {
          url.searchParams.set('lang', lang);
          node.href = url.href;
        }
      }
    }
    if (!mount) return;
    if (!details.open) {
      mount.replaceChildren();
      return;
    }
    const frame = mount.querySelector('iframe') || document.createElement('iframe');
    const url = new URL('jarvis-academy/preview.html', document.baseURI);
    url.searchParams.set('lang', lang);
    frame.title = labels.frameTitle[index];
    if (frame.src !== url.href) frame.src = url.href;
    if (!frame.parentNode) mount.append(frame);
  }
  chooser?.addEventListener('change', update);
  details?.addEventListener('toggle', update);
  new MutationObserver(update).observe(document.documentElement, {
    attributes: true, attributeFilter: ['lang']
  });
  update();
})();
