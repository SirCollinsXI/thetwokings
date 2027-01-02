'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { draw, form } = require('./jarvis-review.cjs');
const id = 'jarvis-zeitstrahl-v1';
const cli = (...args) => spawnSync(process.execPath, [require.resolve('./jarvis-review.cjs'), ...args], { encoding: 'utf8' });

test('Dieselbe ID ergibt auch beim zweiten Aufruf dieselbe Auswahl', () => {
  const first = form(id);
  assert.deepEqual(draw(id).map(([name]) => name), [
    'Feedback', 'Spielmotivation', 'Ladezeit', 'Kleine Displays', 'Wiedereinstieg'
  ]);
  assert.notDeepEqual(draw(id), draw('jarvis-zeitstrahl-v2'));
  const result = cli(id);
  assert.equal(result.status, 0);
  assert.equal(result.stderr, '');
  assert.equal(result.stdout, first);
});

test('Immer fünf feste und fünf weitere Aufgaben ohne Wiederholung', () => {
  const seen = new Set();
  for (let n = 0; n < 128; n++) {
    const body = form('ttk8-v0.' + n);
    const rows = [...body.matchAll(/^\| \*\*([FW]\d) · (.+?)\*\* \| [^|\n]+ \| … \| … \| … \|$/gm)];
    assert.deepEqual(rows.map(row => row[1]), ['F1', 'F2', 'F3', 'F4', 'F5', 'W1', 'W2', 'W3', 'W4', 'W5']);
    const names = rows.map(row => row[2]);
    assert.equal(new Set(names).size, 10);
    assert.deepEqual(names.slice(0, 5), [
      'Editor & Bedienung', 'Visualisierung & Signalfluss', 'Lernstufen', 'Spieltransfer', 'JARVIS-Hilfe & Sprachen'
    ]);
    names.slice(5).forEach(name => seen.add(name));
  }
  assert.equal(seen.size, 16);
});

test('Pflichtprüfungen und PDCA bleiben unabhängig von der Auswahl offen', () => {
  for (const key of [id, 'ttk8-v0.2']) {
    const body = form(key);
    for (const item of ['Funktion', 'DE/EN/ZH', 'Mobil und Tastatur', 'Datenschutz', 'Regression']) {
      assert.ok(body.includes('- [ ] ' + item));
    }
    assert.doesNotMatch(body, /\[x\]/i);
    assert.match(body, /Plan.*Do.*Check.*Act.*Backlog.*Pull Request/s);
  }
});

test('Ungültige Eingaben erzeugen keinen Prüfbogen', () => {
  for (const key of ['', '../test', 'x\n# Link', 'xx|y', 'x`a', '-a', 'x'.repeat(65), 15, null]) {
    assert.throws(() => form(key), TypeError);
  }
  for (const args of [[], ['bad id'], [id, 'zweites-Argument']]) {
    const result = cli(...args);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /Prototyp-ID/);
  }
});
