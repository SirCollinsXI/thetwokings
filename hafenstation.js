'use strict';

window.HarbourStation = (() => {
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  function applyTheme() {
    let choice;
    try { choice = localStorage.getItem('ttk-home-theme'); } catch {}
    document.documentElement.dataset.stationTheme =
      choice === 'light' || choice === 'dark' ? choice : systemTheme.matches ? 'dark' : 'light';
  }
  applyTheme();
  systemTheme.addEventListener('change', applyTheme);
  window.addEventListener('storage', e => { if (!e.key || e.key === 'ttk-home-theme') applyTheme(); });
  const params = new URLSearchParams(location.search);
  const supported = ['de', 'en', 'zh'];
  let language = supported.includes(params.get('lang')) ? params.get('lang') : 'de';
  let dictionary, changed;
  const text = key => dictionary[key]?.[supported.indexOf(language)] || '';
  const shared = {
    back: ['Zur Seekarte', 'Sea chart', '返回海图'],
    language: ['Sprache', 'Language', '语言'],
    restart: ['Noch einmal', 'Play again', '再玩一次'],
    records: ['Bestenliste auf diesem Gerät', 'Best scores on this device', '本机最佳成绩'],
    noScores: ['Noch kein abgeschlossener Lauf.', 'Finish a round to set your first score.', '完成一局后即可留下成绩。'],
    best: ['Dein Bestwert', 'Personal best', '个人最佳成绩'],
    feedback: ['Rückmeldung', 'Feedback', '游戏反馈'],
    privacy: ['Datenschutz', 'Privacy', '隐私政策'],
    legal: ['Impressum', 'Legal notice', '网站信息']
  };
  function render() {
    document.documentElement.lang = language === 'zh' ? 'zh-Hans' : language;
    document.querySelectorAll('[data-word]').forEach(node => { node.textContent = text(node.dataset.word); });
    document.querySelectorAll('[data-alabel]').forEach(node => { node.setAttribute('aria-label', text(node.dataset.alabel)); });
    document.querySelectorAll('[data-lang]').forEach(node => node.setAttribute('aria-pressed', String(node.dataset.lang === language)));
    for (const link of document.querySelectorAll('a[href]')) {
      const url = new URL(link.href);
      if (url.origin === location.origin) {
        url.searchParams.set('lang', language);
        link.href = url.href;
      }
    }
    changed();
  }
  function init(words, onChange) {
    dictionary = { ...shared, ...words };
    changed = onChange;
    document.querySelectorAll('[data-lang]').forEach(button => button.addEventListener('click', () => {
      language = button.dataset.lang;
      const url = new URL(location.href);
      url.searchParams.set('lang', language);
      history.replaceState(null, '', url);
      render();
    }));
    render();
  }
  const memory = new Map();
  const unsaved = new Set();
  function scores(station) {
    if (unsaved.has(station)) return memory.get(station) || [];
    let list = memory.get(station) || [];
    try {
      const stored = JSON.parse(localStorage.getItem('ttk-harbour-v1-' + station));
      if (Array.isArray(stored)) list = stored.filter(v => Number.isSafeInteger(v) && v > 0).sort((a,b) => a-b).slice(0,5);
    } catch { /* Scores remain available for this visit. */ }
    return list;
  }
  function finish(station, score, mapId) {
    const list = [...scores(station), score].sort((a,b) => a-b).slice(0,5);
    memory.set(station, list);
    try {
      localStorage.setItem('ttk-harbour-v1-' + station, JSON.stringify(list));
      unsaved.delete(station);
    } catch { unsaved.add(station); }
    window.TTKSeaMap?.complete(mapId);
    window.TTKLeaderboard?.finish(station, score);
  }
  function renderScores(station, unit) {
    const list = scores(station);
    const best = document.getElementById('personal-best');
    best.hidden = !list.length;
    best.textContent = list.length ? text('best') + ' · ' + list[0] + ' ' + text(unit) : '';
    document.getElementById('score-empty').hidden = list.length > 0;
    const elements = list.map(value => {
      const li = document.createElement('li');
      li.textContent = value + ' ' + text(unit);
      return li;
    });
    document.getElementById('scores').replaceChildren(...elements);
  }
  return { init, text, finish, renderScores };
})();
