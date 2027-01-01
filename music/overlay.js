'use strict';

(() => {
  // The host document owns the only player. Content pages keep their own scripts
  // and native frame history; this file is deliberately inert inside that frame.
  if (window.parent !== window || !window.TTKMusicPlayback || !window.TTKMusicCatalog) return;

  const { tracks, i18n } = window.TTKMusicCatalog;
  const words = {
    de: { play: 'Wiedergeben', pause: 'Pausieren', previous: 'Vorheriger Titel', next: 'Nächster Titel',
      expand: 'Titelliste öffnen', collapse: 'Player einklappen', stop: 'Musik beenden und Player schließen',
      browse: 'Musik hören. Weiter entdecken.', hint: 'Die Musik begleitet dich beim Stöbern auf TheTwoKings.',
      home: 'Zur Startseite', lounge: 'Musikseite öffnen', content: 'TheTwoKings · Seiteninhalt', loading: 'Seite wird geladen …',
      start: 'Musik starten',
      slow: 'Diese Seite braucht etwas länger.', retry: 'Erneut versuchen', separate: 'Seite in neuem Tab öffnen' },
    en: { play: 'Play', pause: 'Pause', previous: 'Previous track', next: 'Next track',
      expand: 'Open track list', collapse: 'Collapse player', stop: 'Stop music and close player',
      browse: 'Keep listening. Keep exploring.', hint: 'Your music stays with you as you explore TheTwoKings.',
      home: 'Back to homepage', lounge: 'Open music page', content: 'TheTwoKings · Page content', loading: 'Loading page …',
      start: 'Start music',
      slow: 'This page is taking a little longer.', retry: 'Try again', separate: 'Open page in a new tab' },
    zh: { play: '播放', pause: '暂停', previous: '上一首', next: '下一首',
      expand: '打开曲目列表', collapse: '收起播放器', stop: '停止音乐并关闭播放器',
      browse: '听音乐，继续探索。', hint: '浏览 TheTwoKings 时，音乐将持续播放。',
      home: '返回首页', lounge: '打开音乐页面', content: 'TheTwoKings · 页面内容', loading: '正在加载页面 …',
      start: '点按播放',
      slow: '此页面加载时间较长。', retry: '重试', separate: '在新标签页中打开页面' }
  };
  const entryURL = new URL(location.href);
  const preferenceKey = 'ttk.music.autostart';
  const ownHosts = new Set(['thetwokings.de', 'www.thetwokings.de', 'wuesten-bogen-app.pages.dev']);
  let shell, frame, player, audio, details, mini, activePage, loadTimer, languageObserver;
  let expanded = true;
  let showArchive = false;
  let initialScroll = null;
  const attachedDocuments = new WeakSet();
  const $ = id => document.getElementById(id);
  const language = value => String(value || '').toLowerCase().split('-')[0];
  const isMusic = url => /^\/music(?:\/|\/index\.html)?$/.test(url.pathname);
  const isHome = url => /^\/(?:index\.html)?$/.test(url.pathname);

  function autostartSuppressed() {
    if (entryURL.searchParams.get('music') === 'off') return true;
    try { return sessionStorage.getItem(preferenceKey) === 'off'; } catch { return false; }
  }

  function rememberIntent(intent) {
    try {
      if (intent === 'pause') sessionStorage.setItem(preferenceKey, 'off');
      else if (intent === 'play') sessionStorage.removeItem(preferenceKey);
    } catch { /* Playback remains available when session storage is disabled. */ }
  }

  function pageURL(raw, base = location.href) {
    let url;
    try { url = new URL(raw, base); } catch { return null; }
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return null;
    // Keep absolute links to our production domain on the current preview too.
    if (url.origin !== location.origin) {
      if (!ownHosts.has(url.hostname)) return null;
      url = new URL(url.pathname + url.search + url.hash, location.origin);
    }
    if (url.searchParams.get('music') === '1' && url.searchParams.has('view')) {
      const nested = url.searchParams.get('view');
      url.searchParams.delete('view');
      url.searchParams.delete('music');
      if (!nested.startsWith('/') || nested.startsWith('//')) return null;
      try { url = new URL(nested, location.origin); } catch { return null; }
      if (url.origin !== location.origin) return null;
    }
    url.searchParams.delete('music');
    url.searchParams.delete('view');
    // The resumable page parameter is for site pages, never API or media URLs.
    if (/^\/(?:api|functions|\.git)(?:\/|$)/.test(url.pathname)) return null;
    const last = url.pathname.split('/').pop();
    if (last.includes('.') && !last.endsWith('.html')) return null;
    return url;
  }

  function textFor(key) { return words[player?.lang || 'de'][key]; }

  // Browsing another collection never reselects or restarts the playing track.
  function showCollection(archive) {
    showArchive = archive;
    const labels = i18n[player.lang];
    $('ttk-music-lounge').href = '/music/?lang=' + player.lang + (showArchive ? '&collection=archive' : '');
    $('ttk-music-summary').textContent = [showArchive ? labels.older : labels.detail, labels.notice].filter(Boolean).join(' · ');
    for (const group of ['single', 'archive']) {
      const tab = $('ttk-music-' + group);
      tab.textContent = labels[group];
      tab.setAttribute('aria-pressed', String((group === 'archive') === showArchive));
    }
    for (const [index, button] of [...$('ttk-music-tracks').children].entries()) {
      button.hidden = Boolean(tracks[index].archive) !== showArchive;
    }
  }

  function openCollection(url) {
    showCollection(url.searchParams.get('collection') === 'archive');
    details.scrollTop = 0;
    setExpanded(true);
    details.focus({ preventScroll: true });
  }

  function setExpanded(value, focus = false) {
    expanded = value;
    details.hidden = !value;
    $('ttk-music-toggle').setAttribute('aria-expanded', String(value));
    $('ttk-music-toggle').title = textFor(value ? 'collapse' : 'expand');
    $('ttk-music-toggle').setAttribute('aria-label', textFor(value ? 'collapse' : 'expand') + ' · TheTwoKings · ' + tracks[player.current].title);
    shell.classList.toggle('ttk-expanded', value);
    if (focus) $('ttk-music-toggle').focus({ preventScroll: true });
  }

  // Keep the focused controls stable during position and volume changes.
  function clock(seconds) {
    return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
  }

  let lastRender = '';
  function render() {
    const lang = player.lang;
    const volume = $('ttk-music-volume');
    if ($('ttk-music-percent').textContent !== player.volume + ' %') {
      volume.value = player.volume;
      volume.setAttribute('aria-valuetext', player.volume + ' %');
      $('ttk-music-percent').textContent = player.volume + ' %';
    }
    if (!player.nativeVolume) {
      const seek = $('ttk-music-seek');
      const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
      seek.disabled = !duration;
      seek.max = duration || 1;
      seek.value = audio.currentTime;
      const position = clock(audio.currentTime) + ' / ' + clock(duration);
      seek.setAttribute('aria-valuetext', position);
      $('ttk-music-time').textContent = position;
    }
    const state = [lang, player.current, player.autoNext, player.statusKey, audio.paused].join('|');
    if (state === lastRender) return;
    lastRender = state;
    const track = tracks[player.current];
    shell.lang = lang === 'zh' ? 'zh-Hans' : lang;
    shell.querySelectorAll('[data-ttk-word]').forEach(node => { node.textContent = textFor(node.dataset.ttkWord); });
    $('ttk-music-title').textContent = track.title;
    $('ttk-music-language').textContent = 'TheTwoKings · ' + track[lang];
    volume.setAttribute('aria-label', i18n[lang].volume);
    $('ttk-music-seek').setAttribute('aria-label', i18n[lang].seek);
    $('ttk-music-play').dataset.playing = String(!audio.paused);
    for (const [id, key] of [['play', audio.paused ? 'play' : 'pause'], ['previous', 'previous'], ['next', 'next'], ['stop', 'stop']]) {
      const button = $('ttk-music-' + id);
      button.setAttribute('aria-label', textFor(key));
      button.title = textFor(key);
    }
    $('ttk-music-previous').disabled = !player.canPrevious;
    $('ttk-music-next').disabled = !player.canNext;
    $('ttk-music-auto').checked = player.autoNext;
    $('ttk-music-auto-label').textContent = i18n[lang].auto;
    $('ttk-music-status').textContent = player.statusKey ? i18n[lang][player.statusKey] : '';
    $('ttk-music-status').hidden = !player.statusKey;
    $('ttk-music-mini-status').textContent = player.statusKey === 'tap' ? textFor('start') : player.statusKey ? i18n[lang][player.statusKey] : '';
    $('ttk-music-mini-status').hidden = !player.statusKey;
    $('ttk-music-playlist-label').textContent = i18n[lang].playlist;
    showCollection(showArchive);
    $('ttk-music-home').href = '/?lang=' + lang;
    frame.title = textFor('content');
    for (const [index, button] of [...$('ttk-music-tracks').children].entries()) {
      button.querySelector('small').textContent = tracks[index][lang] + ' · ' + tracks[index].duration;
      if (index === player.current) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    }
    setExpanded(expanded);
  }

  function showLoading(url) {
    activePage = url;
    $('ttk-page-loading').hidden = false;
    $('ttk-page-slow').hidden = true;
    $('ttk-page-separate').href = url.href;
    clearTimeout(loadTimer);
    loadTimer = setTimeout(() => { $('ttk-page-slow').hidden = false; }, 15000);
  }

  function syncPage() {
    let url, doc;
    try { url = pageURL(frame.contentWindow.location.href); doc = frame.contentDocument; } catch { return; }
    if (!url || !doc || isMusic(url)) return;
    activePage = url;
    const nextLanguage = language(url.searchParams.get('lang') || doc.documentElement.lang);
    if (words[nextLanguage] && nextLanguage !== player.lang) player.setLanguage(nextLanguage);
    // Native child navigation already creates a joint session-history entry.
    // Only mirror it: pushing here would require two Back clicks per page.
    const outer = new URL(entryURL);
    outer.hash = '';
    outer.searchParams.set('music', '1');
    outer.searchParams.set('view', url.pathname + url.search + url.hash);
    outer.searchParams.set('lang', player.lang);
    if (outer.href !== location.href) history.replaceState(history.state, '', outer.href);
    if (doc.title) document.title = doc.title;
  }

  function attachPage() {
    let win, doc;
    try { win = frame.contentWindow; doc = frame.contentDocument; if (!doc?.documentElement || win.location.href === 'about:blank') return; } catch { return; }
    const url = pageURL(win.location.href);
    if (!url) return;
    if (isMusic(url)) {
      // Programmatic links and restored bookmarks must not make a second player.
      openCollection(url);
      win.location.replace('/?lang=' + player.lang);
      return;
    }
    clearTimeout(loadTimer);
    $('ttk-page-loading').hidden = true;
    if (!attachedDocuments.has(doc)) {
      attachedDocuments.add(doc);
      doc.addEventListener('click', event => onContentClick(event, doc));
      win.addEventListener('popstate', syncPage);
      win.addEventListener('hashchange', syncPage);
      // Preserve the actual History call and the app's state. This only observes
      // SPA routes (learning lab), language updates and comic page bookmarks.
      for (const method of ['pushState', 'replaceState']) {
        const native = win.history[method];
        win.history[method] = function (...args) {
          const result = Reflect.apply(native, this, args);
          syncPage();
          return result;
        };
      }
    }
    languageObserver?.disconnect();
    languageObserver = new MutationObserver(syncPage);
    languageObserver.observe(doc.documentElement, { attributes: true, attributeFilter: ['lang'] });
    syncPage();
    if (initialScroll !== null) {
      win.scrollTo(0, initialScroll);
      initialScroll = null;
    }
  }

  function ordinaryClick(event, anchor) {
    return anchor && !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && !anchor.hasAttribute('download') && !['_blank'].includes(anchor.target.toLowerCase());
  }

  function onContentClick(event, doc) {
    const anchor = event.target.closest?.('a[href]');
    if (!ordinaryClick(event, anchor)) return;
    const url = pageURL(anchor.href, doc.location.href);
    if (url && isMusic(url)) {
      // The cover links to the full music page. Never interrupt running audio.
      if (anchor.classList.contains('music-cover-link') && audio.paused) {
        event.preventDefault();
        location.assign(url.href);
        return;
      }
      event.preventDefault();
      const lang = language(url.searchParams.get('lang'));
      if (words[lang]) player.setLanguage(lang);
      openCollection(url);
      return;
    }
    if (url) {
      // A regular same-origin link stays native, including in-page anchors.
      // Normalize only known site aliases and explicit frame-escaping targets.
      if (anchor.href !== url.href) anchor.href = url.href;
      if (['_top', '_parent'].includes(anchor.target.toLowerCase())) anchor.target = '_self';
      const current = new URL(doc.location.href);
      if (url.pathname !== current.pathname || url.search !== current.search) {
        setExpanded(false);
        showLoading(url);
      }
    } else if (/^https?:$/.test(new URL(anchor.href, doc.location.href).protocol)) {
      const target = new URL(anchor.href, doc.location.href);
      if (target.origin !== location.origin || /\.(?:pdf|mp[34]|zip|flac|wav|webm)$/i.test(target.pathname)) {
        anchor.target = '_blank';
        anchor.rel = [anchor.rel, 'noopener'].filter(Boolean).join(' ');
      }
    }
  }

  function open(raw, { restore = false, focus = true, compact = false, autostart = false, source = entryURL } = {}) {
    if (shell) { setExpanded(true, focus); return; }
    expanded = !compact;
    let first = pageURL(raw);
    const fromMusicPage = isMusic(entryURL);
    showArchive = source.searchParams.get('collection') === 'archive';
    if (!first || isMusic(first)) first = new URL('/?lang=' + language(document.documentElement.lang), location.origin);
    initialScroll = !restore && !fromMusicPage ? scrollY : null;
    audio = window.TTKMusicPlayer ? document.querySelector('#audio') : document.createElement('audio');
    audio.setAttribute('data-ttk-audio', '');
    audio.setAttribute('playsinline', '');
    audio.setAttribute('aria-label', 'Restlicht · TheTwoKings');
    audio.preload = 'metadata';
    player = window.TTKMusicPlayer || window.TTKMusicPlayback.create(audio, {
      lang: language(document.documentElement.lang) || 'de',
      initialTrack: tracks.findIndex(track => showArchive && !autostart ? track.archive : track.homepage)
    });
    // Locked devices use our seek control so native Play cannot bypass the gain stage.
    audio.controls = player.nativeVolume;
    audio.hidden = !player.nativeVolume;
    player.subscribeIntent(rememberIntent);
    window.TTKMusicShell = { open: () => setExpanded(true, true), player };
    shell = document.createElement('div');
    shell.id = 'ttk-music-shell';
    shell.innerHTML = `
      <div id="ttk-page-view">
        <iframe id="ttk-page-frame" title="TheTwoKings" allow="autoplay; fullscreen" allowfullscreen></iframe>
        <div id="ttk-page-loading" role="status">
          <span data-ttk-word="loading"></span>
          <div id="ttk-page-slow" hidden><p data-ttk-word="slow"></p><button id="ttk-page-retry" type="button" data-ttk-word="retry"></button> <a id="ttk-page-separate" target="_blank" rel="noopener" data-ttk-word="separate"></a></div>
        </div>
      </div>
      <aside id="ttk-music-player" aria-label="TheTwoKings Music Lounge">
        <div id="ttk-music-details" tabindex="-1">
          <div class="ttk-music-heading"><div><p class="ttk-music-eyebrow">THETWOKINGS · MUSIC LOUNGE</p><h2>Restlicht</h2><p id="ttk-music-summary" class="ttk-music-tagline"></p></div><img src="/music/cover.jpg" alt="Restlicht" width="96" height="96"></div>
          <p class="ttk-music-hint" data-ttk-word="hint"></p>
          <div id="ttk-music-audio-slot"></div>
          <div id="ttk-music-timeline" hidden>
            <input id="ttk-music-seek" type="range" min="0" step="0.1" value="0">
            <span id="ttk-music-time" aria-hidden="true"></span>
          </div>
          <label class="ttk-music-auto"><input id="ttk-music-auto" type="checkbox"><span id="ttk-music-auto-label"></span></label>
          <p id="ttk-music-status" role="status" hidden></p>
          <h3 id="ttk-music-playlist-label"></h3>
          <div id="ttk-music-collections" role="group" aria-labelledby="ttk-music-playlist-label">
            <button type="button" id="ttk-music-single" aria-controls="ttk-music-tracks"></button>
            <button type="button" id="ttk-music-archive" aria-controls="ttk-music-tracks"></button>
          </div>
          <div id="ttk-music-tracks" aria-labelledby="ttk-music-playlist-label"></div>
          <nav class="ttk-music-links">
            <a id="ttk-music-lounge" data-ttk-word="lounge"></a>
            <a id="ttk-music-home" data-ttk-word="home"></a>
          </nav>
        </div>
        <div id="ttk-music-mini">
          <button id="ttk-music-toggle" type="button" aria-controls="ttk-music-details" aria-expanded="false"><img src="/music/cover.jpg" alt="" width="46" height="46"><span><span id="ttk-music-title"></span><small id="ttk-music-language"></small><small id="ttk-music-mini-status" role="status" hidden></small></span><span class="ttk-music-chevron" aria-hidden="true">⌃</span></button>
          <div class="ttk-music-level">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/></svg>
            <input id="ttk-music-volume" type="range" min="0" max="100" step="1">
            <span id="ttk-music-percent" aria-hidden="true"></span>
          </div>
          <div class="ttk-music-buttons"><button id="ttk-music-previous" type="button">❮</button><button id="ttk-music-play" type="button"></button><button id="ttk-music-next" type="button">❯</button><button id="ttk-music-stop" type="button">×</button></div>
        </div>
      </aside>`;
    // Retain original nodes (and an already playing standalone audio element).
    // Hidden original content cannot receive focus while the content frame is shown.
    for (const node of document.body.children) { node.inert = true; }
    document.body.append(shell);
    $('ttk-music-audio-slot').append(audio);
    document.body.classList.add('ttk-with-music');
    frame = $('ttk-page-frame');
    details = $('ttk-music-details');
    mini = $('ttk-music-mini');
    $('ttk-music-volume').addEventListener('input', event => player.setVolume(event.target.valueAsNumber));
    $('ttk-music-timeline').hidden = player.nativeVolume;
    $('ttk-music-seek').addEventListener('input', event => player.seek(event.target.valueAsNumber));
    $('ttk-music-single').addEventListener('click', () => showCollection(false));
    $('ttk-music-archive').addEventListener('click', () => showCollection(true));
    const numbers = { single: 0, archive: 0 };
    tracks.forEach((track, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      const number = document.createElement('span');
      number.className = 'ttk-track-number';
      number.textContent = String(++numbers[track.archive ? 'archive' : 'single']).padStart(2, '0');
      const label = document.createElement('span');
      const title = document.createElement('strong');
      title.textContent = track.title;
      label.append(title, document.createElement('small'));
      button.append(number, label);
      button.addEventListener('click', () => player.choose(index, true));
      $('ttk-music-tracks').append(button);
    });
    $('ttk-music-toggle').addEventListener('click', () => setExpanded(!expanded));
    $('ttk-music-play').addEventListener('click', () => player.toggle());
    $('ttk-music-previous').addEventListener('click', () => player.previous());
    $('ttk-music-next').addEventListener('click', () => player.next());
    $('ttk-music-auto').addEventListener('change', event => player.setAutoNext(event.target.checked));
    $('ttk-music-home').addEventListener('click', event => {
      if (!ordinaryClick(event, event.currentTarget)) return;
      event.preventDefault();
      const url = new URL(event.currentTarget.href);
      setExpanded(false);
      const current = new URL(frame.contentWindow.location.href);
      if (url.pathname !== current.pathname || url.search !== current.search) showLoading(url);
      frame.contentWindow.location.assign(url.href);
    });
    $('ttk-music-stop').addEventListener('click', () => {
      player.pause();
      // The stop button explicitly ends the listening session and restores a
      // normal top-level page. Collapsing the panel never changes the audio.
      const target = new URL((activePage || first).href);
      // Even if storage is unavailable, closing on the homepage must not
      // immediately reverse the listener's choice by auto-opening again.
      try {
        if (sessionStorage.getItem(preferenceKey) !== 'off') target.searchParams.set('music', 'off');
      } catch { target.searchParams.set('music', 'off'); }
      location.replace(target.href);
    });
    $('ttk-page-retry').addEventListener('click', () => {
      showLoading(activePage || first);
      frame.contentWindow.location.replace((activePage || first).href);
    });
    shell.addEventListener('keydown', event => {
      if (event.key === 'Escape' && expanded) { setExpanded(false, true); }
    });
    frame.addEventListener('load', attachPage);
    const resize = new ResizeObserver(() => shell.style.setProperty('--ttk-bar-height', mini.getBoundingClientRect().height + 'px'));
    resize.observe(mini);
    player.subscribe(render);
    render();
    showLoading(first);
    frame.src = first.href;
    if (focus) $('ttk-music-play').focus({ preventScroll: true });
    // One ordinary attempt. A denied browser policy is handled by the visible
    // Play control; unrelated taps and navigation never silently retry it.
    if (autostart && !autostartSuppressed()) player.play({automatic: true});
  }

  document.addEventListener('click', event => {
    if (shell) return;
    const anchor = event.target.closest?.('a[href]');
    if (!ordinaryClick(event, anchor) || anchor.hasAttribute('data-collection') || anchor.classList.contains('music-cover-link')) return;
    const url = pageURL(anchor.href);
    if (!url) return;
    if (isMusic(url) || (isMusic(entryURL) && isHome(url))) {
      event.preventDefault();
      open(isMusic(url) ? location.href : url.href, { source: isMusic(url) ? url : new URL(location.href) });
    }
  });
  if (entryURL.searchParams.get('music') === '1') {
    const restored = pageURL(entryURL.href);
    open(restored?.href || '/?lang=de', { restore: true, focus: false, compact: true, autostart: true });
  } else if (isHome(entryURL) && !autostartSuppressed()) {
    open(entryURL.href, { restore: true, focus: false, compact: true, autostart: true });
  }
})();
