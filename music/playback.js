'use strict';

(() => {
  const controllers = new WeakMap();
  let mediaOwner = null;

  function create(audio, {lang = 'de', autoNext = false, initialTrack = 0, backgroundMix = false} = {}) {
    if (!audio || typeof audio.play !== 'function') throw new TypeError('An audio element is required.');
    if (controllers.has(audio)) return controllers.get(audio);

    const {tracks, i18n} = window.TTKMusicCatalog;
    let current = 0;
    let language = Object.hasOwn(i18n, lang) ? lang : 'de';
    let automatic = Boolean(autoNext);
    let statusKey = '';
    let selected = false;
    let destroyed = false;
    let hasPlayed = false;
    let playSequence = 0;
    const subscribers = new Set();
    const intentSubscribers = new Set();
    const events = new Map();
    const mediaActions = new Set();
    const session = navigator.mediaSession;

    function notify() {
      if (!destroyed) subscribers.forEach(fn => fn(controller));
    }

    function notifyIntent(intent) {
      if (!destroyed) intentSubscribers.forEach(fn => fn(intent));
    }

    function updatePosition() {
      if (mediaOwner !== controller || !session || typeof session.setPositionState !== 'function') return;
      try {
        if (Number.isFinite(audio.duration) && audio.duration > 0 && Number.isFinite(audio.currentTime)
            && Number.isFinite(audio.playbackRate) && audio.playbackRate > 0) {
          session.setPositionState({
            duration: audio.duration,
            playbackRate: audio.playbackRate,
            position: Math.max(0, Math.min(audio.currentTime, audio.duration))
          });
        } else {
          session.setPositionState();
        }
      } catch (_) { /* Some browsers expose only part of Media Session. */ }
    }

    function updateSession() {
      if (mediaOwner !== controller || !session) return;
      try {
        session.playbackState = !hasPlayed || audio.ended ? 'none' : audio.paused ? 'paused' : 'playing';
      } catch (_) { /* Playback state is optional. */ }
      updatePosition();
    }

    function updateMetadata() {
      if (mediaOwner !== controller || !session || typeof MediaMetadata !== 'function') return;
      try {
        session.metadata = new MediaMetadata({
          title: tracks[current].title,
          artist: 'TheTwoKings',
          album: tracks[current].archive ? 'Restlicht · International Collection' : 'Restlicht',
          artwork: [{src: new URL('/music/cover.jpg', location.href).href, type: 'image/jpeg'}]
        });
      } catch (_) { /* Native controls still work without metadata. */ }
    }

    function failedPlay(error, sequence) {
      if (destroyed || sequence !== playSequence || error?.name === 'AbortError') return false;
      statusKey = error?.name === 'NotAllowedError' ? 'tap' : 'error';
      updateSession();
      notify();
      return false;
    }

    function play({automatic = false} = {}) {
      if (destroyed) return Promise.resolve(false);
      if (!automatic) notifyIntent('play');
      const sequence = ++playSequence;
      try {
        // Keep this call in the user's click stack, including on iPhone.
        if (audio.error) audio.load();
        if (audio.ended) audio.currentTime = 0;
        return Promise.resolve(audio.play()).then(
          () => !destroyed && sequence === playSequence,
          error => failedPlay(error, sequence)
        );
      } catch (error) {
        return Promise.resolve(failedPlay(error, sequence));
      }
    }

    function pause() {
      if (destroyed) return;
      notifyIntent('pause');
      ++playSequence;
      audio.pause();
    }

    function choose(index, start = false) {
      if (destroyed || !Number.isInteger(index) || index < 0 || index >= tracks.length) return;
      if (selected && index === current) {
        // Reopening the playlist or selecting the current title must not restart it.
        if (start) return play();
        return;
      }
      ++playSequence;
      current = index;
      selected = true;
      statusKey = '';
      hasPlayed = false;
      audio.pause();
      const source = backgroundMix && tracks[current].backgroundFile || tracks[current].file;
      audio.src = '/music/audio/' + source;
      audio.load();
      updateMetadata();
      updateSession();
      notify();
      if (start) return play();
    }

    function adjacent(offset) {
      const other = tracks[current + offset];
      return Boolean(other && Boolean(other.archive) === Boolean(tracks[current].archive));
    }

    function previous() {
      if (adjacent(-1)) return choose(current - 1, !audio.paused);
    }

    function next() {
      if (adjacent(1)) return choose(current + 1, !audio.paused);
    }

    function setLanguage(value) {
      if (destroyed || !Object.hasOwn(i18n, value) || value === language) return;
      language = value;
      notify();
    }

    function setAutoNext(value) {
      if (destroyed || automatic === Boolean(value)) return;
      automatic = Boolean(value);
      notify();
    }

    function subscribe(fn) {
      if (destroyed || typeof fn !== 'function') return () => {};
      subscribers.add(fn);
      fn(controller);
      return () => subscribers.delete(fn);
    }

    function subscribeIntent(fn) {
      if (destroyed || typeof fn !== 'function') return () => {};
      intentSubscribers.add(fn);
      return () => intentSubscribers.delete(fn);
    }

    function on(type, fn) {
      events.set(type, fn);
      audio.addEventListener(type, fn);
    }

    function seek(time, fast = false) {
      if (destroyed || !Number.isFinite(time) || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
      const target = Math.max(0, Math.min(time, audio.duration));
      try {
        if (fast && typeof audio.fastSeek === 'function') audio.fastSeek(target);
        else audio.currentTime = target;
      } catch (_) { /* An unloaded or interrupted source may not yet be seekable. */ }
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      ++playSequence;
      events.forEach((fn, type) => audio.removeEventListener(type, fn));
      subscribers.clear();
      intentSubscribers.clear();
      controllers.delete(audio);
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      if (mediaOwner === controller) {
        mediaOwner = null;
        if (session) {
          mediaActions.forEach(action => {
            try { session.setActionHandler(action, null); } catch (_) {}
          });
          try { session.metadata = null; session.playbackState = 'none'; } catch (_) {}
          try { session.setPositionState?.(); } catch (_) {}
        }
      }
    }

    const controller = {
      get current() { return current; },
      get canNext() { return adjacent(1); },
      get canPrevious() { return adjacent(-1); },
      seek,
      get lang() { return language; },
      get statusKey() { return statusKey; },
      get autoNext() { return automatic; },
      get quiet() { return Boolean(backgroundMix && tracks[current].backgroundFile); },
      choose, play, pause,
      toggle() { return audio.paused || audio.ended ? play() : pause(); },
      previous, next, setLanguage, setAutoNext, subscribe, subscribeIntent, destroy
    };
    controllers.set(audio, controller);
    mediaOwner = controller;

    on('playing', () => {
      hasPlayed = true;
      statusKey = '';
      notifyIntent('play');
      updateSession();
      notify();
    });
    on('pause', () => {
      // Source changes reset hasPlayed before pausing. Native controls and
      // system media controls should remember a listener's actual pause too.
      if (hasPlayed && !audio.ended) notifyIntent('pause');
      updateSession();
      notify();
    });
    on('error', () => {
      statusKey = 'error';
      updateSession();
      notify();
    });
    on('ended', () => {
      statusKey = 'ended';
      updateSession();
      notify();
      if (automatic && adjacent(1)) choose(current + 1, true);
    });
    for (const type of ['play', 'loadstart', 'emptied', 'loadedmetadata', 'durationchange',
      'timeupdate', 'seeking', 'seeked', 'ratechange', 'volumechange', 'waiting']) {
      on(type, () => { updateSession(); notify(); });
    }

    if (session && typeof session.setActionHandler === 'function') {
      const actions = {
        play,
        pause,
        previoustrack: previous,
        nexttrack: next,
        seekto: details => seek(details.seekTime, details.fastSeek),
        seekbackward: details => seek(audio.currentTime - (details.seekOffset ?? 10)),
        seekforward: details => seek(audio.currentTime + (details.seekOffset ?? 10)),
        stop: () => { pause(); seek(0); }
      };
      Object.entries(actions).forEach(([action, handler]) => {
        try { session.setActionHandler(action, handler); mediaActions.add(action); } catch (_) {}
      });
    }

    choose(Number.isInteger(initialTrack) && initialTrack >= 0 && initialTrack < tracks.length ? initialTrack : 0);
    return controller;
  }

  window.TTKMusicPlayback = Object.freeze({create});
})();
