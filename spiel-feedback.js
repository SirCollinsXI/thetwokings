(() => {
  'use strict';
  const labels = {
    de: ['Feedback zum Spiel', 'öffnet in einem neuen Tab'],
    en: ['Game feedback', 'opens in a new tab'],
    zh: ['游戏反馈', '在新标签页中打开']
  };

  function update() {
    const current = document.documentElement.lang.split('-')[0];
    const language = Object.hasOwn(labels, current) ? current : 'de';
    const [label, hint] = labels[language];
    for (const link of document.querySelectorAll('[data-game-feedback]')) {
      const url = new URL(link.href);
      url.searchParams.set('lang', language);
      link.href = url.href;
      link.textContent = label;
      link.setAttribute('aria-label', label + ' (' + hint + ')');
      link.title = hint;
    }
  }

  update();
  new MutationObserver(update).observe(document.documentElement, { attributeFilter: ['lang'] });
})();
