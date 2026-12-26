'use strict';

(() => {
  if (window.parent !== window) {
    try {
      if (window.parent.TTKMusicShell) {
        window.parent.TTKMusicShell.open();
        return;
      }
    } catch { /* Cross-origin embed */ }
  }
  const {tracks, i18n} = window.TTKMusicCatalog;
  const $ = id => document.getElementById(id);
  const audio = $('audio');
  if (!audio) return;
  const archiveIndex = tracks.findIndex(t => t.archive);
  const params = new URLSearchParams(location.search);
  let archive = params.get('collection') === 'archive';
  let saved;
  try { saved = localStorage.getItem('ttk.music.lang'); } catch {}
  const lang = params.get('lang') || saved;
  const restore = params.get('music') === '1' && location.protocol !== 'file:';
  const player = window.TTKMusicPlayback.create(audio, {
    lang: Object.hasOwn(i18n, lang) ? lang : 'de', autoNext: $('autoNext').checked,
    initialTrack: restore ? tracks.findIndex(track => track.homepage) : archive ? archiveIndex : 0,
    initialVolume: restore ? 33 : 100
  });
  window.TTKMusicPlayer = player;
  const languages = [...document.querySelectorAll('[data-lang]')];
  const collections = [$('single'), $('archive')];
  const label = track => track.title.replace(/^Restlicht \((.+)\)$/, '$1');
  const duration = track => {
    const [min,sec] = track.duration.split(':').map(Number);
    return 60*min + sec;
  };
  function link(lang, older) {
    const p = new URLSearchParams();
    if (older) p.set('collection','archive');
    p.set('lang',lang);
    return '?' + p;
  }
  function updateURL(push = false) {
    if (location.protocol === 'file:') return;
    try {
      history[push ? 'pushState' : 'replaceState'](history.state,'',link(player.lang,archive));
    } catch {}
  }
  function clock(t) {
    const s = Math.max(0, Math.floor(t || 0));
    return Math.floor(s/60) + ':' + String(s%60).padStart(2,'0');
  }
  function icon(el, playing) {
    el.querySelector('use').setAttribute('href',playing ? '#pauseIcon' : '#playIcon');
  }
  const list = tracks.map((track, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'track';
    b.innerHTML = '<span class="num" aria-hidden="true"></span><span class="face"><b></b><small></small></span><span class="dur"></span><span class="disc"><svg aria-hidden="true"><use href="#playIcon"/></svg></span>';
    b.querySelector('.num').textContent = String(i + 1 - (track.archive ? archiveIndex : 0)).padStart(2,'0');
    b.querySelector('b').textContent = label(track);
    b.querySelector('.dur').textContent = track.duration;
    b.addEventListener('click', () => i === player.current ? player.toggle() : player.choose(i,true));
    $('tracks').append(b);
    return b;
  });
  const slider = $('seek');
  let lastKey = '';
  function render() {
    const {lang,current,statusKey,autoNext} = player;
    const track = tracks[current], text = i18n[lang];
    const playing = !audio.paused && !audio.ended;
    const key = [archive,lang,current,statusKey,autoNext,playing].join('|');
    const t = audio.currentTime || 0;
    const end = duration(track);
    slider.max = end;
    slider.value = Math.min(t,end);
    slider.style.setProperty('--progress', Math.min(100,t/end*100) + '%');
    const position = clock(t);
    $('time').textContent = position;
    slider.setAttribute('aria-valuetext',position + ' / ' + track.duration);
    if (key === lastKey) return;
    lastKey = key;
    document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : lang;
    document.title = 'Restlicht · ' + (archive ? text.archive : text.single) + ' · TheTwoKings';
    document.querySelectorAll('[data-i18n]').forEach(node => { node.textContent = text[node.dataset.i18n]; });
    languages.forEach(a => {
      a.href = link(a.dataset.lang,archive);
      if (a.dataset.lang === lang) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    });
    for (const id of ['brand','homeLink']) {
      if ($(id) && location.protocol !== 'file:') $(id).href = '/?lang=' + lang + '#musik';
    }
    collections.forEach(a => {
      const isArchive = a.id === 'archive';
      a.href = link(lang,isArchive);
      if (isArchive === archive) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    });
    $('subtitle').textContent = archive ? text.collection : text.intro;
    $('detail').textContent = archive ? text.older : text.detail;
    $('tracks').setAttribute('aria-label', text.playlist);
    $('activeTitle').textContent = label(track);
    $('total').textContent = track.duration;
    list.forEach((b,i) => {
      const item = tracks[i];
      b.hidden = Boolean(item.archive) !== archive;
      b.querySelector('small').textContent = item[lang];
      if (i === current) b.setAttribute('aria-current','true');
      else b.removeAttribute('aria-current');
      const running = i === current && playing;
      icon(b,running);
      b.setAttribute('aria-label',[running ? text.pause : text.play, label(item), item[lang], item.duration].join(' · '));
    });
    icon($('toggle'),playing);
    $('prev').disabled = !player.canPrevious;
    $('next').disabled = !player.canNext;
    [['prev','prev'],['next','next'],['toggle',playing ? 'pause' : 'play'],['seek','seek']].forEach(([id,k]) => {
      $(id).title = text[k];
      $(id).setAttribute('aria-label',text[k]);
    });
    $('autoNext').checked = autoNext;
    $('status').hidden = !statusKey;
    $('status').textContent = statusKey ? text[statusKey] : '';
  }
  $('prev').addEventListener('click', () => player.previous());
  $('next').addEventListener('click', () => player.next());
  $('toggle').addEventListener('click', () => player.toggle());
  slider.addEventListener('input', () => player.seek(Number(slider.value)));
  $('autoNext').addEventListener('change', event => player.setAutoNext(event.target.checked));
  collections.forEach(a => a.addEventListener('click', event => {
    if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
    event.preventDefault();
    if (archive === (a.id === 'archive')) return;
    archive = a.id === 'archive';
    updateURL(true);
    render();
  }));
  languages.forEach(a => a.addEventListener('click', event => {
    event.preventDefault();
    player.setLanguage(a.dataset.lang);
    try { localStorage.setItem('ttk.music.lang',player.lang); } catch {}
    updateURL();
  }));
  window.addEventListener('popstate', () => {
    const p = new URLSearchParams(location.search);
    archive = p.get('collection') === 'archive';
    if (p.has('lang')) player.setLanguage(p.get('lang'));
    render();
  });
  player.subscribe(render);
})();
