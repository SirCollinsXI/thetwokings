'use strict';

const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'wilson.html'), 'utf8');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const hero = html.match(/<section class="hero wilson-feature"[^>]*>[\s\S]*?<\/section>/)[0];

assert.match(hero, /id="moulding-lab"/);
assert.match(hero, /src="wilson-lernlabor\/assets\/machine-studio.webp"/);
assert.doesNotMatch(hero, /cup\.svg|wilson-challenge-link/);
assert.match(html, /href="wilson-input.html" class="wilson-challenge-link"/);
assert.match(html, /data-wilson-progress/);
assert.match(html, /data-wilson-backup/);
assert.match(html, /src="wilson\/cup.svg"/);
assert.match(html, /src="wilson-atelier.js\?v=/);

const elements = new Map([...html.matchAll(/data-entry="([^"]+)"/g)].map(([,entry]) => [entry, { dataset: { entry } }]));
const choice = {
  value: 'zh',
  addEventListener(event, fn) { this[event] = fn; },
  setAttribute(name, val) { this[name] = val; }
};
const lab = { href: 'wilson-lernlabor/?lang=zh', getAttribute() { return this.href; } };
const ids = { ui: choice, 'moulding-lab': lab, 'machine-illustration': {}, 'preview-illustration': {} };
const document = {
  baseURI: 'https://thetwokings.de/wilson.html',
  getElementById: id => ids[id],
  querySelectorAll: selector => selector === '[data-entry]' ? elements.values() : []
};

vm.runInNewContext(read('wilson-atelier.js'), { document, URL });
for (const [locale, title, action] of [
  ['zh', '从塑料颗粒到注塑件', '进入三维实验室'],
  ['de', 'Vom Granulat zum Formteil.', '3D-Lernlabor starten'],
  ['en', 'From granules to moulded part.', 'Start the 3D lab']
]) {
  choice.value = locale;
  choice.change();
  assert.equal(lab.href, 'https://thetwokings.de/wilson-lernlabor/?lang=' + locale);
  assert.equal(elements.get('title').textContent, title);
  assert.equal(elements.get('launch').textContent, action);
  for (const { textContent } of elements.values()) assert.ok(textContent, 'Missing copy for ' + locale);
  assert.ok(ids['machine-illustration'].alt);
  assert.ok(ids['preview-illustration'].alt);
  assert.ok(choice['aria-label']);
}
console.log('Wilson lab entry, three interface languages and picture training verified.');
