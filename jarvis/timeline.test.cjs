const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const stages = require('./timeline.js');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');

test('Seven chronological milestones with explicit release flags', () => {
  assert.equal(stages.length, 7);
  assert.equal(stages[0].date, '2026-12-16');
  assert.equal(stages[0].live, true);
  let previous = '';
  for (const {date,live} of stages) {
    assert.equal(typeof live, 'boolean');
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(new Date(date).toISOString().slice(0,10), date);
    assert.ok(previous < date);
    previous = date;
  }
});

test('Labels and playable scopes in all three languages', () => {
  for (const locale of ['de','en','zh']) {
    const titles = new Set();
    for (const stage of stages) {
      assert.equal(stage[locale].length,3);
      assert.ok(stage[locale].every(field=>typeof field === 'string' && field.trim()));
      titles.add(stage[locale][1]);
    }
    assert.equal(titles.size,stages.length);
  }
});

test('All lesson anchors exist and the simulator loads before the optional timeline', () => {
  for (const {anchor} of stages) {
    if (anchor) assert.ok(html.includes('id="'+anchor+'"'));
  }
  assert.ok(html.indexOf('workshop.js?') > 0);
  assert.ok(html.indexOf('timeline.js?') > html.indexOf('workshop.js?'));
});
