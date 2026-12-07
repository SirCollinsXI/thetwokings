'use strict';

// Execute the shipped scripts with DOM, timer and storage adapters. These are
// storage/lifecycle regressions, not browser rendering or audio playback tests.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

function storage(initial = {}, blocked = false) {
  const values = new Map(Object.entries(initial)), calls = [];
  return {
    values, calls,
    getItem(key) { calls.push(['get', key]); if (blocked) throw Error('Storage disabled'); return values.get(key) ?? null; },
    setItem(key, value) { calls.push(['set', key, String(value)]); if (blocked) throw Error('Storage disabled'); values.set(key, String(value)); },
    removeItem(key) { calls.push(['remove', key]); if (blocked) throw Error('Storage disabled'); values.delete(key); },
    writes() { return calls.filter(([op]) => op !== 'get'); }
  };
}

class Element {
  constructor(tag = 'div', attrs = {}, document) {
    this.tagName = tag.toUpperCase(); this.attrs = { ...attrs }; this.dataset = {};
    for (const [name, value] of Object.entries(attrs)) {
      if (name.startsWith('data-')) this.dataset[name.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = value;
    }
    this.id = attrs.id || ''; this.className = attrs.class || ''; this.value = attrs.value || '';
    this.document = document; this.children = []; this.events = new Map(); this.style = {};
    this.checked = Object.hasOwn(attrs, 'checked'); this.open = false; this.isConnected = true;
    const classes = new Set(this.className.split(/\s+/));
    this.classList = { add: c => classes.add(c), remove: c => classes.delete(c),
      toggle(c, on) { on = on ?? !classes.has(c); if (on) classes.add(c); else classes.delete(c); return on; } };
  }
  set innerHTML(html) { this.html = String(html); this.children = parse(this.html, this.document); }
  get innerHTML() { return this.html || ''; }
  setAttribute(name, value) { this.attrs[name] = String(value); }
  getAttribute(name) { return this.attrs[name] ?? null; }
  removeAttribute(name) { delete this.attrs[name]; }
  append(...nodes) { this.children.push(...nodes); }
  addEventListener(type, fn) { if (!this.events.has(type)) this.events.set(type, []); this.events.get(type).push(fn); }
  removeEventListener(type, fn) { this.events.set(type, (this.events.get(type) || []).filter(f => f !== fn)); }
  emit(type, extra = {}) {
    const event = { type, target: this, button: 0, preventDefault() {}, ...extra };
    for (const fn of this.events.get(type) || []) fn.call(this, event);
    if (type === 'click' && this.document !== this) this.document?.emit(type, event);
  }
  click() { this.emit('click'); }
  matches(selector) {
    if (selector.startsWith('.')) return this.className.split(/\s+/).includes(selector.slice(1));
    if (selector.startsWith('#')) return this.id === selector.slice(1);
    const match = /^(\w+)?\[([\w-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\]]+)))?\]$/.exec(selector);
    if (match) {
      const expected = match[3] ?? match[4] ?? match[5];
      return (!match[1] || this.tagName === match[1].toUpperCase()) &&
        Object.hasOwn(this.attrs, match[2]) && (expected === undefined || this.attrs[match[2]] === expected);
    }
    return this.tagName === selector.toUpperCase();
  }
  closest(selector) { return selector.split(',').some(s => this.matches(s)) ? this : null; }
  descendants() { return this.children.flatMap(child => [child, ...child.descendants()]); }
  querySelectorAll(selector) { return this.descendants().filter(node => node.matches(selector)); }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  focus() {} scrollIntoView() {} select() {}
  getBoundingClientRect() { return { top: 0, bottom: 400, left: 0, right: 600 }; }
  showModal() { this.open = true; }
  close() { this.open = false; this.emit('close'); }
}

function parse(html, document) {
  // Flat nodes suffice for the tested controls; actual script-created music
  // nodes use append(), preserving their descendants for track-label updates.
  return [...html.matchAll(/<([a-z][\w-]*)\b([^>]*)>/gi)].map(([, tag, raw]) => {
    const attrs = {};
    for (const match of raw.matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
      attrs[match[1]] = match[2] ?? match[3] ?? match[4] ?? '';
    }
    return new Element(tag, attrs, document);
  });
}

function environment(html, url, local = storage(), session = storage()) {
  const document = new Element('document'); document.document = document;
  document.children = parse(html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, ''), document); document.hidden = false;
  document.documentElement = document.querySelector('html');
  document.createElement = tag => new Element(tag, {}, document);
  document.getElementById = id => document.querySelector('#' + id);
  const location = new URL(url, 'https://thetwokings.de');
  const windowEvents = new Map(), timers = new Map(); let timerId = 0, clock = 0;
  const context = vm.createContext({ document, location, localStorage: local, sessionStorage: session,
    URL, URLSearchParams, navigator: {}, console: { ...console, warn() {} },
    matchMedia: () => ({ matches: false }), innerWidth: 1200, innerHeight: 900,
    performance: { now: () => ++clock },
    setTimeout(fn) { timers.set(++timerId, fn); return timerId; }, clearTimeout(id) { timers.delete(id); },
    requestAnimationFrame(fn) { timers.set(++timerId, fn); return timerId; }, cancelAnimationFrame(id) { timers.delete(id); },
    addEventListener(type, fn) { if (!windowEvents.has(type)) windowEvents.set(type, []); windowEvents.get(type).push(fn); },
    history: { state: null, replaceState(_s, _t, url) { location.href = String(url); }, pushState(_s, _t, url) { location.href = String(url); } }
  });
  context.window = context; context.parent = context;
  return { context, document, local, session, timers,
    run(file) { vm.runInContext(read(file), context, { filename: file }); },
    lifecycle(type) { for (const fn of windowEvents.get(type) || []) fn({ type }); },
    control(selector) { const el = document.querySelector(selector); assert.ok(el, 'Control exists: ' + selector); return el; }
  };
}

function music(options = {}) {
  const env = environment(read('music/index.html'), options.url || '/music/', options.local || storage(), options.session || storage());
  const audio = env.document.getElementById('audio');
  Object.assign(audio, { paused: true, ended: false, error: null, currentTime: 0, duration: 420, playbackRate: 1,
    pause() { this.paused = true; this.emit('pause'); }, load() { this.emit('loadstart'); },
    play() { this.paused = false; this.emit('playing'); return Promise.resolve(); } });
  for (const file of ['music/catalog.js', 'music/playback.js', 'music/player.js']) env.run(file);
  return { ...env, player: env.context.TTKMusicPlayer, audio };
}

const musicKey = 'ttk.music.lang';
for (const language of ['de', 'en', 'zh']) {
  const persistent = storage({ [musicKey]: 'zh' });
  const app = music({ url: '/music/?lang=' + language, local: persistent });
  assert.equal(app.player.lang, language);
  assert.deepEqual(app.session.calls, [], 'An explicit URL language needs no storage access');
  assert.deepEqual(app.session.writes(), [], 'URL/default render must not write a preference');
  assert.deepEqual(persistent.calls, [], 'Legacy persistent preferences are not accessed or migrated');
  const privacy = app.control('#privacyLink');
  assert.equal(privacy.textContent, { de: 'Datenschutz', en: 'Privacy', zh: '隐私说明' }[language]);
  assert.equal(new URL(privacy.href, app.context.location).hash, '#musik' + (language === 'de' ? '' : '-' + language));
  app.audio.emit('error'); app.player.setAutoNext(true); app.player.next();
  assert.deepEqual(app.session.writes(), [], 'Playback/status/track rendering does not save language');
  app.control('[data-lang="en"]').click();
  assert.equal(app.session.values.get(musicKey), 'en', 'Explicit language click is remembered for this session');
  assert.equal(app.player.lang, 'en');
  assert.equal(persistent.values.get(musicKey), 'zh', 'Legacy data is left untouched');
  const restored = music({ session: app.session });
  assert.equal(restored.player.lang, 'en', 'Chosen language survives same-session navigation');
}
const prior = storage({ [musicKey]: 'en' });
assert.equal(music({ session: prior, url: '/music/?lang=zh' }).player.lang, 'zh', 'Explicit URL overrides remembered language');
assert.deepEqual(prior.calls, [], 'URL override does not read or overwrite the remembered selection');
assert.equal(music({ local: storage({ [musicKey]: 'zh' }) }).player.lang, 'de', 'A new session ignores old persistent preference');
assert.equal(music({ session: storage({ [musicKey]: 'invalid' }) }).player.lang, 'de', 'Invalid preference falls back safely');
const blockedMusic = music({ session: storage({}, true), local: storage({}, true) });
blockedMusic.control('[data-lang="zh"]').click();
assert.equal(blockedMusic.player.lang, 'zh', 'Language selection still works when storage is disabled');
assert.deepEqual(blockedMusic.local.calls, [], 'Blocked persistent storage is never accessed');

const labKey = 'ttk-wilson-im-mission-v1';
function passiveLifecycle(app) { app.document.hidden = true; app.document.emit('visibilitychange'); app.lifecycle('pagehide'); app.document.hidden = false; app.lifecycle('pageshow'); }
const offlineHtml = read('wilson-lernlabor/wilson-spritzguss-prototyp.html');
const offlineScripts = [...offlineHtml.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(match => match[1]);
for (const offline of [false, true]) {
function lab(options = {}) {
  const env = environment(offline ? offlineHtml : read('wilson-lernlabor/index.html'), options.url || '/wilson-lernlabor/', options.local || storage());
  if (offline) {
    for (const marker of ['window.WILSON_CONTENT =', 'var api = factory();', 'var C = window.WILSON_CONTENT, M = window.MissionModel;']) {
      const scripts = offlineScripts.filter(source => source.includes(marker));
      assert.equal(scripts.length, 1, 'Exactly one embedded script for ' + marker);
      vm.runInContext(scripts[0], env.context, { filename: 'offline-lab:' + marker });
    }
  } else {
    for (const file of ['wilson-lernlabor/content.js', 'wilson-lernlabor/mission.js', 'wilson-lernlabor/app.js']) env.run(file);
  }
  return env;
}
for (const language of ['de', 'en', 'zh']) {
  const app = lab({ url: '/wilson-lernlabor/?lang=' + language });
  assert.deepEqual(app.local.writes(), [], 'Opening the introduction must not create progress');
  assert.equal(app.control('#save-status').textContent, { de: 'Noch kein Lernstand gespeichert', en: 'No progress saved yet', zh: '尚未保存学习进度' }[language], 'The introduction must not claim progress was saved');
  passiveLifecycle(app);
  app.control('[data-lang="en"]').click(); app.control('#reset-camera').click();
  app.control('[data-select="nozzle"]').click();
  assert.deepEqual(app.local.writes(), [], 'Passive lifecycle and introductory controls must not create progress');
  app.control('[data-action="start"]').click();
  assert.equal(JSON.parse(app.local.values.get(labKey)).phase, 'explore', 'Starting the mission enables progress saving');
  app.control('[data-action="explore-next"]').click();
  const progress = JSON.parse(app.local.values.get(labKey));
  assert.ok(progress.explored.length > 0, 'Actual learning progress is stored');
  const restored = lab({ local: storage({ [labKey]: JSON.stringify(progress) }) });
  assert.deepEqual(JSON.parse(restored.local.values.get(labKey)).explored, progress.explored, 'Restoring preserves earned progress');
  passiveLifecycle(restored);
  assert.ok(restored.local.writes().length > 0, 'A resumed mission saves across lifecycle events');
  restored.control('#restart-button').click(); restored.control('[data-action="restart-confirm"]').click();
  assert.equal(restored.local.values.has(labKey), false, 'Explicit restart removes previous progress');
  passiveLifecycle(restored);
  assert.equal(restored.local.values.has(labKey), false, 'Restarted introduction does not recreate progress');
}
for (const hash of ['#lab/explore/nozzle', '#lab/material/entry', '#lab/cycle/close', '#lab/words/machine']) {
  const app = lab({ url: '/wilson-lernlabor/' + hash });
  assert.equal(app.control('#section-resume').hidden, false, 'The reference deep link is actually active: ' + hash);
  passiveLifecycle(app);
  assert.deepEqual(app.local.writes(), [], 'Reference/deep-link viewing must not create mission progress: ' + hash);
  app.control('#section-resume').click(); app.control('[data-action="start"]').click();
  assert.equal(JSON.parse(app.local.values.get(labKey)).phase, 'explore', 'A mission can start after reference browsing');
}
for (const raw of ['not-json', JSON.stringify({ version: 99 }), JSON.stringify({ version: 1, phase: 'intro' })]) {
  const app = lab({ local: storage({ [labKey]: raw }) });
  passiveLifecycle(app);
  assert.deepEqual(app.local.writes(), [], 'Invalid or legacy introductory records are not rewritten on passive visits');
}
const blockedLab = lab({ local: storage({}, true) });
assert.deepEqual(blockedLab.local.writes(), [], 'Blocked storage is not probed with writes before start');
blockedLab.control('[data-action="start"]').click(); blockedLab.control('[data-action="explore-next"]').click();
assert.match(blockedLab.document.getElementById('save-status').textContent, /nur für diese Sitzung/, 'Blocked storage reports session-only progress');
assert.ok(blockedLab.control('[data-action="explore-next"]'), 'Lesson remains usable without storage');
console.log('PASS: ' + (offline ? 'embedded offline' : 'online') + ' lab storage lifecycle.');
}

console.log('PASS: music session preferences and lab storage lifecycle in DE/EN/ZH (VM adapters; no browser rendering/audio claim).');
