/* Local-only prototype preferences and versioned scores; no legacy keys. */
'use strict';

const FaehrSpeicher = (() => {
  const PREFIX = 'ttk.faehrpost.prototype.v1';
  const MISSION_IDS = Object.freeze(['faehrdienst', 'zwei-briefe']);
  const MAX_TURNS = 1000000;
  const MAX_COMPLETIONS = 1000000000;
  const defaults = Object.freeze({ lang: 'de', theme: 'light', motion: true });
  function isObject(value) { return value !== null && typeof value === 'object' && !Array.isArray(value); }
  function own(value, key) { return isObject(value) && Object.hasOwn(value, key); }
  function validTurns(value) { return Number.isInteger(value) && value > 0 && value <= MAX_TURNS; }
  function emptyRecords() {
    return {
      faehrdienst: { unassisted: null, assisted: null, completions: 0 },
      'zwei-briefe': { unassisted: null, assisted: null, completions: 0 }
    };
  }
  function defaultVersion() {
    if (typeof module === 'object' && module.exports) return require('./faehr-kern.js').VERSION;
    return FaehrKern.VERSION;
  }
  function create(storage, version = defaultVersion()) {
    if (typeof version !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/.test(version)) {
      throw new TypeError('Invalid ferry rule version');
    }
    const preferenceKey = PREFIX + '.preferences';
    const recordKey = PREFIX + '.records.' + version;
    let available = true;
    let preferences = { ...defaults };
    let records = emptyRecords();
    function read(key) {
      let raw;
      try {
        if (!storage || typeof storage.getItem !== 'function') { available = false; return null; }
        raw = storage.getItem(key);
      } catch (_) { available = false; return null; }
      if (typeof raw !== 'string' || !raw.length) return null;
      // A corrupted oversized value need not be parsed to recover safe defaults.
      if (raw.length > 20000) return null;
      try { return JSON.parse(raw); } catch (_) { return null; }
    }
    function write(key, value) {
      try {
        if (!storage || typeof storage.setItem !== 'function') { available = false; return false; }
        storage.setItem(key, JSON.stringify(value));
        available = true;
        return true;
      } catch (_) { available = false; return false; }
    }
    function cleanPreferences(value, base = defaults) {
      const clean = { ...base };
      if (!isObject(value)) return clean;
      if (own(value, 'lang') && ['de', 'en', 'zh'].includes(value.lang)) clean.lang = value.lang;
      if (own(value, 'theme') && ['light', 'dark'].includes(value.theme)) clean.theme = value.theme;
      if (own(value, 'motion') && typeof value.motion === 'boolean') clean.motion = value.motion;
      return clean;
    }
    function cleanRecords(value) {
      const clean = emptyRecords();
      if (!isObject(value) || !own(value, 'version') || value.version !== version || !own(value, 'missions') || !isObject(value.missions)) return clean;
      for (const id of MISSION_IDS) {
        if (!own(value.missions, id) || !isObject(value.missions[id])) continue;
        const row = value.missions[id];
        for (const kind of ['unassisted', 'assisted']) {
          if (own(row, kind) && validTurns(row[kind])) clean[id][kind] = row[kind];
        }
        if (own(row, 'completions') && Number.isInteger(row.completions) && row.completions >= 0 && row.completions <= MAX_COMPLETIONS) {
          clean[id].completions = row.completions;
        }
        // A stored best necessarily came from at least one completed run.
        if (clean[id].unassisted !== null || clean[id].assisted !== null) {
          clean[id].completions = Math.max(1, clean[id].completions);
        }
      }
      return clean;
    }
    preferences = cleanPreferences(read(preferenceKey));
    records = cleanRecords(read(recordKey));
    function getPreferences() { return { ...preferences }; }
    function setPreferences(partial) {
      preferences = cleanPreferences(partial, preferences);
      write(preferenceKey, preferences);
      return getPreferences();
    }
    function getRecords() {
      return {
        faehrdienst: { ...records.faehrdienst },
        'zwei-briefe': { ...records['zwei-briefe'] }
      };
    }
    function recordWin(missionId, turns, assisted = false) {
      if (!MISSION_IDS.includes(missionId) || !validTurns(turns) || typeof assisted !== 'boolean') {
        return { isNewBest: false, best: null, saved: false };
      }
      const kind = assisted ? 'assisted' : 'unassisted';
      const previous = records[missionId][kind];
      const isNewBest = previous === null || turns < previous;
      records[missionId] = {
        ...records[missionId],
        [kind]: isNewBest ? turns : previous,
        completions: Math.min(MAX_COMPLETIONS, records[missionId].completions + 1)
      };
      const saved = write(recordKey, { version, missions: records });
      return { isNewBest, best: records[missionId][kind], saved };
    }
    function isAvailable() { return available; }
    return Object.freeze({ getPreferences, setPreferences, getRecords, recordWin, isAvailable });
  }
  return Object.freeze({ PREFIX, MAX_TURNS, create });
})();

if (typeof module === 'object' && module.exports) module.exports = FaehrSpeicher;
