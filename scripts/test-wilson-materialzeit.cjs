const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { promisify } = require('node:util');

const run = promisify(execFile);
const lesson = path.resolve(__dirname, '../wilson-lernlabor');
const chrome = process.env.CHROME_BIN || 'google-chrome';

// Exercise the published controls in a real browser, including native range sanitisation.
function checkLesson() {
  const result = document.createElement('pre');
  result.id = 'materialzeit-test';
  document.body.append(result);
  const el = id => document.getElementById(id);
  const read = id => el(id).textContent;
  const click = id => el(id).click();
  function equal(value, expected, message) {
    if (value !== expected) throw Error(message + ' (received ' + value + ', expected ' + expected + ')');
  }
  function change(id, value) {
    const input = el(id);
    input.value = value;
    input.dispatchEvent(new Event(input.type === 'range' ? 'input' : 'change', {bubbles:true}));
  }
  try {
    equal(document.documentElement.lang, 'de', 'unsupported language fallback');
    equal(read('flow'), '6 kg/h', '50 g per shot every 30 s');
    equal(read('total'), '3 h 5 min 18 s', 'full route from dryer');
    const station = index => [...el('balance').rows[index].cells].slice(1).map(cell => cell.textContent).join('/');
    equal(station(0), '3/180/360', 'dryer hours, minutes, cycles');
    equal(station(1), '0,075/4,5/9', 'barrel hours, minutes, cycles');
    equal(station(2), '0,0133/0,8/1,6', 'runner hours, minutes, cycles');

    change('entry', '1');
    equal(read('total'), '5 min 18 s', 'addition at feed throat bypasses dryer');
    equal(document.querySelector('[data-station="0"]').hidden, true, 'directions start at the dosing point');
    equal(el('tracer-tail').getAttribute('visibility'), 'hidden', 'solid pellet entering the barrel');
    change('seek', '100');
    equal(el('tracer-tail').getAttribute('visibility'), 'visible', 'molten tracer exiting the barrel');
    click('step');
    equal(read('stage-title'), 'Heißkanal', 'next stage');
    change('cold', '10');
    equal(read('flow'), '7,2 kg/h', 'cold runner adds to each shot');
    change('runner', '200');
    equal(read('flow'), '7,2 kg/h', 'hot runner inventory does not add to each shot');
    change('cycle', '0');
    equal(el('cycle').value, el('cycle').min, 'browser bounds zero cycle time');
    change('cycle', 'invalid');
    equal(Number.isFinite(el('cycle').valueAsNumber), true, 'invalid input normalised');
    change('cycle','5');change('runner','10');change('part','150');change('cavities','8');change('cold','80');
    equal(el('balance').rows[2].cells[1].textContent, '< 0,0001', 'positive time below display precision');
    change('seek','100');
    equal(read('stage-clock'), '0,04 s', 'sub-second residence time remains visible');
    // Changing the site preference must not restart a partially completed lesson.
    const root = document.documentElement;
    const state = () => ['stage-title','stage-clock','total','verdict'].map(read)
      .concat(el('seek').value,el('runner').value,el('pair').value).join('|');
    el('answers').firstElementChild.click();
    const before = state();
    const key = 'ttk-home-theme';
    const system = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    equal(getComputedStyle(root).colorScheme, system, 'system on first visit');
    const surfaces = new Set();
    for (const theme of ['dark','light']) {
      localStorage.setItem(key,theme);
      window.dispatchEvent(new StorageEvent('storage',{key,newValue:theme}));
      equal(getComputedStyle(root).colorScheme,theme,'shared appearance');
      surfaces.add(getComputedStyle(document.querySelector('.settings')).backgroundColor);
      equal(state(),before,'lesson state on theme change');
    }
    equal(surfaces.size,2,'settings adapt to both palettes');
    localStorage.removeItem(key);
    window.dispatchEvent(new Event('pageshow'));
    equal(getComputedStyle(root).colorScheme,system,'system on return');
    equal(localStorage.getItem(key),null,'no new preference written');
    click('defaults');
    equal(read('total'), '3 h 5 min 18 s', 'restore defaults and route');

    // The fixed colour-change experiment must leave a custom tracer run intact.
    equal(el('comparison').hidden, true, 'predict before seeing the comparison');
    change('entry','1');
    click('step');
    change('seek','100');
    equal(read('elapsed-total'), '5 min 18 s', 'elapsed time from feed throat through hot runner');
    change('cycle','42');
    change('seek','37');
    const freeRun = () => [state(),el('entry').value,el('cycle').value,read('elapsed-total')].join('|');
    const customRun = freeRun();
    click('predict-double');
    equal(el('comparison').hidden, false, 'show evidence after a wrong prediction');
    const wrong = read('prediction-result').trim();
    equal(wrong.length > 0, true, 'explain the wrong prediction');
    equal(freeRun(), customRun, 'wrong prediction preserves the free run');
    click('predict-same');
    equal(el('comparison').hidden, false, 'show evidence after correction');
    const right = read('prediction-result').trim();
    equal(right.length > 0 && right !== wrong, true, 'feedback changes after correction');
    const slider = el('trial-cycles');
    equal([slider.type,slider.min,slider.max,slider.step,slider.value].join('/'), 'range/0/106/1/106', 'trial in tenths of a cycle');
    const comparison = () => ['trial-count','trial-30','trial-60'].map(read).join('/');
    equal(comparison(), '10,6/5 min 18 s/10 min 36 s', 'same cycles, double residence time');
    change('trial-cycles','53');
    equal(comparison(), '5,3/2 min 39 s/5 min 18 s', 'halfway in both runs');
    equal(freeRun(), customRun, 'comparison preserves the free run');
    click('trial-reset');
    equal(el('comparison').hidden, true, 'reset hides the comparison');
    equal(freeRun(), customRun, 'trial reset preserves the free run');
    click('defaults');

    for (const [index,answer] of ['Anfahrausschuss','materialbedingter Ausschuss','Ausschuss wegen sichtbarer Fehler','Sperrteile','Ausschuss wegen Maßabweichung'].entries()) {
      equal(read('case-number'), 'Fall ' + (index + 1) + ' / 5', 'case sequence');
      const options = [...el('answers').children];
      options.find(option => option.textContent !== answer).click();
      equal(el('next-case').hidden, true, 'retry after a wrong answer');
      [...el('answers').children].find(option => option.textContent === answer).click();
      equal(el('next-case').hidden, false, 'case accepted');
      click('next-case');
    }
    for (const [locale,name] of [['en','How long does the material stay?'],['zh','物料会停留多久？'],['de','Wie lange bleibt das Material?']]) {
      document.querySelector('[data-language="'+locale+'"]').click();
      equal(document.querySelector('h1').textContent, name, 'localized title');
      const back = new URL(el('lab-back').href);
      equal(back.searchParams.get('lang'), locale, 'language on return to lab');
      equal(back.origin, location.origin, 'return stays on the lab origin');
      equal(back.hash, new URLSearchParams(location.search).get('section') === 'lab/explore/mold'
        ? '#lab/explore/mold' : '', 'only a lab section can become a return anchor');
    }
    for (const option of el('pair').options) {
      change('pair', option.value);
      const [source,target] = option.value.split('-');
      equal(el('prompt-term').lang, source, 'term source language');
      equal(el('terms').firstElementChild.lang, target, 'term answer language');
    }
    change('pair','en-zh');
    [...el('terms').children].find(option => option.textContent === '开机废品').click();
    equal(el('next-term').hidden, false, 'translated vocabulary answer');
    result.textContent = 'PASS';
  } catch (error) {
    result.textContent = String(error);
  }
}

async function main() {
  const server = http.createServer(async (req,res) => {
    const file = new URL(req.url, 'http://localhost').pathname.slice(1);
    const types = {'materialzeit.html':'text/html','materialzeit.js':'text/javascript','materialzeit.css':'text/css'};
    if (!Object.hasOwn(types, file)) { res.writeHead(404).end();return; }
    try {
      let content = await fs.readFile(path.join(lesson,file),'utf8');
      if (file === 'materialzeit.html') {
        content = content.replace('</body>', '<script>addEventListener("DOMContentLoaded",'+checkLesson.toString()+')</script></body>');
      }
      res.writeHead(200, {'Content-Type':types[file]+'; charset=utf-8'}).end(content);
    } catch (error) {
      res.writeHead(500).end(error.message);
    }
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  try {
    for (const section of ['lab/explore/mold', '//example.invalid/#lab/explore/mold', '']) {
      const { stdout } = await run(chrome, ['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage',
        '--virtual-time-budget=2000','--dump-dom','http://127.0.0.1:'+server.address().port+'/materialzeit.html?lang=unsupported&section='+encodeURIComponent(section)],
        {timeout:30000,maxBuffer:2e6});
      const result = stdout.match(/<pre id="materialzeit-test">([^<]+)<\/pre>/)?.[1];
      assert.equal(result,'PASS','Materialzeit browser regression: '+(result || 'page did not initialise'));
    }
    console.log('Materialzeit calculations, tracer route, five inspection cases and six language directions passed.');
  } finally { server.close(); }
}

main().catch(error => {console.error(error);process.exitCode=1;});
