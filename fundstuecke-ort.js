(() => {
  const links = document.querySelectorAll('[data-discovery-place]');
  const names = {de:'Hinweise zu dieser Stelle',en:'Tips for this spot',zh:'这处的探索提示'};
  function update() {
    const lang = document.documentElement.lang.split('-')[0];
    const language = Object.hasOwn(names,lang) ? lang : 'de';
    for (const link of links) {
      link.href = '/?lang=' + language + '&ort=' + encodeURIComponent(link.dataset.discoveryPlace) + '#fuer-den-naechsten';
      link.textContent = names[language];
    }
  }
  update();
  new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();
