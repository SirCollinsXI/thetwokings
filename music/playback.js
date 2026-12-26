'use strict';

(() => {
  const controllers = new WeakMap();
  let mediaOwner = null;

  function nativeVolumeAvailable(audio, initialVolume) {
    // Locked WebKit versions can briefly echo a write before reverting it.
    if (window.CSS?.supports('selector(:volume-locked)') && audio.matches(':volume-locked')) return false;
    try {
      audio.volume = 0.33;
      if (Math.abs(audio.volume - 0.33) > 1e-6) return false;
      audio.volume = initialVolume / 100;
      return true;
    } catch { return false; }
  }

  function create(audio, {lang = 'de', autoNext = false, initialTrack = 0, initialVolume = 33} = {}) {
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
    const nativeVolume = nativeVolumeAvailable(audio, initialVolume);
    let volume = initialVolume;
    let context, gain;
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

    function setVolume(percent) {
      if (destroyed || !Number.isFinite(percent)) return;
      volume = Math.min(100, Math.max(0, Math.round(percent)));
      if (nativeVolume) audio.volume = volume / 100;
      else if (gain) gain.gain.value = volume / 100;
      if (volume > 0 && audio.muted) audio.muted = false;
      notify();
    }

    // One source per element for its entire life, including track changes.
    // A locked element stays at unity. Never play it directly as a fallback.
    function connectVolume() {
      if (gain) return;
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioContext();
      try {
        const level = ctx.createGain();
        level.gain.value = volume / 100;
        level.connect(ctx.destination);
        ctx.createMediaElementSource(audio).connect(level);
        context = ctx;
        gain = level;
        context.onstatechange = () => {
          if (context.state !== 'running' && !audio.paused && hasPlayed) {
            pause();
            statusKey = 'tap';
            notify();
          }
        };
      } catch (error) {
        ctx.close().catch(() => {});
        throw error;
      }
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

    function markPlaying() {
      if (audio.paused) return;
      hasPlayed = true;
      statusKey = '';
      notifyIntent('play');
      updateSession();
      notify();
    }

    async function play({automatic = false} = {}) {
      if (destroyed) return false;
      const sequence = ++playSequence;
      if (!nativeVolume) {
        try {
          connectVolume();
        } catch {
          statusKey = automatic ? 'tap' : 'noVolume';
          notify();
          return false;
        }
        if (automatic && context.state !== 'running') {
          statusKey = 'tap';
          notify();
          return false;
        }
      }
      let timer;
      const position = audio.ended ? 0 : audio.currentTime;
      try {
        if (audio.error) audio.load();
        if (audio.ended) audio.currentTime = 0;
        // A playing event can arrive before resume() finishes. Start both in
        // the gesture, then await both. A blocked resume can stay pending.
        let ready;
        if (context && context.state !== 'running') {
          ready = Promise.race([context.resume(), new Promise((_, reject) => {
            timer = setTimeout(() => reject(new DOMException('Audio suspended', 'NotAllowedError')), 2000);
          })]);
        }
        await Promise.all([audio.play(), ready]);
        if (destroyed || sequence !== playSequence || audio.paused) return false;
        if (context) {
          if (context.state !== 'running') throw new DOMException('Audio suspended', 'NotAllowedError');
          markPlaying();
        }
        return true;
      } catch (error) {
        if (context && sequence === playSequence && !audio.paused) {
          audio.pause();
          seek(position);
        }
        return failedPlay(error, sequence);
      } finally {
        clearTimeout(timer);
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
      audio.src = '/music/audio/' + tracks[current].file;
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
      if (context) {
        context.onstatechange = null;
        gain.disconnect();
        context.close().catch(() => {});
      }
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
      get volume() { return audio.muted ? 0 : nativeVolume ? Math.round(audio.volume * 100) : volume; },
      nativeVolume, setVolume,
      choose, play, pause,
      toggle() { return audio.paused || audio.ended ? play() : pause(); },
      previous, next, setLanguage, setAutoNext, subscribe, subscribeIntent, destroy
    };
    controllers.set(audio, controller);
    mediaOwner = controller;

    // Native controls may also initiate playback independently of play().
    if (nativeVolume) on('playing', markPlaying);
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
