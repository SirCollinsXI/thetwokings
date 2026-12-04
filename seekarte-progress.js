(() => {
  'use strict';
  const ids = ['post', 'pirate', 'dock', 'reef'];
  const prefix = 'ttk-seekarte-v1.';
  const params = new URLSearchParams(location.search);
  const stores = [];
  for (const name of ['localStorage', 'sessionStorage']) {
    try {
      const storage = window[name];
      storage.getItem(prefix + 'post');
      stores.push(storage);
    } catch { /* The other store may still be available. */ }
  }
  const memory = new Set();
  function getProgress() {
    return ids.filter(id => memory.has(id) || stores.some(store => {
      try { return store.getItem(prefix + id) === '1'; } catch { return false; }
    }));
  }
  function isOpen(id) {
    const done = getProgress();
    return id === 'post' || (done.includes('post') && (
      id === 'pirate' || id === 'dock' || (id === 'reef' && (done.includes('pirate') || done.includes('dock')))
    ));
  }
  function complete(id) {
    if (!ids.includes(id)) return;
    memory.add(id);
    for (const store of stores) {
      try { store.setItem(prefix + id, '1'); } catch { /* Keep the result for this page. */ }
    }
    document.dispatchEvent(new CustomEvent('sea-complete', {detail: id}));
  }
  const returnLabels = {de:'Zur Seekarte', en:'Back to the sea chart', zh:'返回航海图'};
  function localizeLinks() {
    const lang = document.documentElement.lang.split('-')[0];
    const current = Object.hasOwn(returnLabels, lang) ? lang : 'de';
    for (const link of document.querySelectorAll('a[data-sea-return]')) {
      const id = link.dataset.seaReturn || params.get('expedition');
      const label = link.querySelector('[data-word="back"]') || link;
      if (label.textContent !== returnLabels[current]) label.textContent = returnLabels[current];
      const href = '/seekarte?lang=' + current + (ids.includes(id) ? '#station-' + id : '');
      if (link.getAttribute('href') !== href) link.setAttribute('href', href);
    }
    for (const el of document.querySelectorAll('[data-sea-expedition]')) {
      el.hidden = el.dataset.seaExpedition !== params.get('expedition');
    }
  }
  window.TTKSeaMap = {getProgress, isOpen, complete};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', localizeLinks);
  else localizeLinks();
  new MutationObserver(localizeLinks).observe(document.documentElement, {attributeFilter: ['lang']});
})();
