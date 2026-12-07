'use strict';

(() => {
  // A restored/programmatic music link inside the listening shell must not
  // initialize another audio source before the host redirects its content.
  if (window.parent !== window) {
    try {
      if (window.parent.TTKMusicShell) {
        window.parent.TTKMusicShell.open();
        return;
      }
    } catch (_) { /* A standalone player may also be embedded on another site. */ }
  }
  const {tracks, i18n} = window.TTKMusicCatalog;
  const $ = id => document.getElementById(id);
  const audio = $('audio');
  if (!audio) return;

  // Remember an explicitly chosen interface language only for this tab.
  // Older persistent language preferences are no longer read or migrated.
  const languagePreference = 'ttk.music.lang';
  const params = new URLSearchParams(location.search);
  const requested = params.get('lang');
  let saved;
  if (!Object.hasOwn(i18n, requested)) {
    try { saved = sessionStorage.getItem(languagePreference); } catch (_) {}
  }
  const language = Object.hasOwn(i18n, requested) ? requested : Object.hasOwn(i18n, saved) ? saved : 'de';
  // A reloaded browsing shell may retain /music/ as its host path. Its fresh
  // player needs the same quiet default as a fresh homepage shell. A regular
  // standalone visit remains manual; adopting an already playing node below
  // never passes through this initialization again.
  const restoreShell = params.get('music') === '1';
  const controller = window.TTKMusicPlayback.create(audio, {
    lang: language, autoNext: $('autoNext').checked,
    initialTrack: restoreShell ? tracks.findIndex(track => track.backgroundFile) : 0,
    backgroundMix: restoreShell
  });
  window.TTKMusicPlayer = controller;
  const translatedElements = Array.from(document.querySelectorAll('[data-i18n]'));
  const languageLinks = Array.from(document.querySelectorAll('[data-lang]'));

  const trackButtons = tracks.map((track, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'track';
    const number = document.createElement('span');
    number.className = 'num';
    number.textContent = String(index + 1).padStart(2, '0');
    const name = document.createElement('span');
    name.className = 'tname';
    const language = document.createElement('span');
    language.className = 'tlang';
    const label = document.createElement('span');
    label.className = 'track-label';
    label.append(name, language);
    const duration = document.createElement('span');
    duration.className = 'dur';
    duration.textContent = track.duration;
    button.append(number, label, duration);
    button.addEventListener('click', () => controller.choose(index, true));
    $('tracks').append(button);
    return button;
  });

  let renderedState = '';
  function render() {
    const {current, lang, statusKey, autoNext} = controller;
    const state = [current, lang, statusKey, autoNext].join('|');
    if (state === renderedState) return;
    renderedState = state;
    document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : lang;
    translatedElements.forEach(element => {
      const value = i18n[lang][element.dataset.i18n];
      if (value !== undefined) element.textContent = value;
    });
    languageLinks.forEach(link => {
      if (link.dataset.lang === lang) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    for (const id of ['brand', 'homeLink']) {
      if ($(id)) $(id).href = '/?lang=' + lang;
    }
    if ($('privacyLink')) $('privacyLink').href = '/datenschutz.html#musik' + (lang === 'de' ? '' : '-' + lang);
    $('activeTitle').textContent = tracks[current].title;
    $('activeLanguage').textContent = tracks[current][lang];
    trackButtons.forEach((button, index) => {
      button.querySelector('.tname').textContent = tracks[index].title;
      button.querySelector('.tlang').textContent = tracks[index][lang];
      if (index === current) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    $('prev').disabled = current === 0;
    $('next').disabled = current === tracks.length - 1;
    $('autoNext').checked = autoNext;
    $('status').textContent = statusKey ? i18n[lang][statusKey] : '';
  }

  $('prev').addEventListener('click', () => controller.previous());
  $('next').addEventListener('click', () => controller.next());
  $('autoNext').addEventListener('change', event => controller.setAutoNext(event.target.checked));
  languageLinks.forEach(link => link.addEventListener('click', event => {
    event.preventDefault();
    controller.setLanguage(link.dataset.lang);
    try { sessionStorage.setItem(languagePreference, controller.lang); } catch (_) {}
    try {
      const url = new URL(location.href);
      url.searchParams.set('lang', controller.lang);
      history.replaceState(history.state, '', url.href);
    } catch (_) {}
  }));
  controller.subscribe(render);
})();
