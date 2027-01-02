'use strict';
// Read-only post-push check. Never execute remote JS or follow links from the site.
const { readFileSync } = require('node:fs');
const { setTimeout: sleep } = require('node:timers/promises');
const origin = 'https://thetwokings.de';
const hub = readFileSync('entwicklung/index.html', 'utf8');
const inventory = new Map();

function add(file, path = '/' + file.replace(/index\.html$/, '')) {
  inventory.set(path, {file, expected: readFileSync(file)});
}

add('entwicklung/index.html');
add('entwicklung/start.css','/entwicklung/start.css?v=1');
add('kings.js','/kings.js?v=3');
add('homepage-preview.js','/homepage-preview.js?v=development-2');
for (const name of ['app.js', 'katalog.js', 'style.css']) {
  // Check exactly the cache key loaded by this revision of the catalogue.
  const source = hub.match(new RegExp('(?:src|href)="(' + name.replace('.', '[.]') + '(?:[?]v=[a-zA-Z0-9._-]+)?)"'));
  if (!source) throw Error('Missing local asset link: ' + name);
  add('entwicklung/' + name, '/entwicklung/' + source[1]);
}
for (const name of ['dorf.svg','gatter.svg','hafen.svg','hof.svg','insel.svg',
  'klima.svg','kueste.svg','m01.svg','rex.webp','wehrgang.svg']) add('entwicklung/art/' + name);
for (const lab of ['reitlabor','zuchtlabor']) add('entwicklung/' + lab + '/index.html');
for (const [game, pack] of [['inselwirtschaft','dorf.zip'], ['inselwacht','insel.zip'],
  ['inselwacht-3d','insel3d.zip'], ['wehrgang','wehrgang.zip'], ['dino-kueste','coast.zip']]) {
  add('prototypes/' + game + '/index.html');
  add('prototypes/' + game + '/' + pack);
}
add('prototypes/wehrgang/tilt.js');
add('prototypes/inselwacht/index.html', '/prototypes/inselwacht/?pfad=bruecke');
add('wilde-blutlinien/index.html');
add('wilde-blutlinien/hof/index.html');
add('prototypes/dino-ritt/index.html');
add('prototypes/gezeitenbruch-mobile/Gezeitenbruch.html', '/prototypes/gezeitenbruch-mobile/Gezeitenbruch');

async function get(path) {
  const response = await fetch(origin + path, {
    method: 'GET', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(10000)
  });
  if (response.status !== 200) throw Error('HTTP ' + response.status);
  return Buffer.from(await response.arrayBuffer());
}

function menuEntry(html) {
  const nav = html.match(/<nav\b[^>]*\bid="navigation"[^>]*>([\s\S]*?)<\/nav>/i)?.[1];
  const more = nav?.match(/<details\b[^>]*class="nav-more"[^>]*>([\s\S]*?)<\/details>/i)?.[1];
  return more?.match(/<a\b[^>]*\bhref="\/entwicklung\/"[^>]*>\s*Entwicklung\s*<\/a>/i)?.[0];
}

async function verify(path) {
  const bytes = await get(path);
  if (path === '/') {
    const entry = menuEntry(bytes.toString('utf8'));
    if (!entry || entry !== menuEntry(readFileSync('index.html', 'utf8')))
      throw Error('Menu link Mehr → Entwicklung missing or changed');
    return;
  }
  const {file, expected} = inventory.get(path);
  if (bytes.equals(expected)) return;
  // Cloudflare Web Analytics may append its own tag only on the custom domain.
  // Never normalise binary packages, scripts, artwork or stylesheets.
  if (file.endsWith('.html')) {
    const clean = bytes.toString('utf8').replace(/<script\b[^>]*\bsrc="https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js(?:\/[^"]*)?"[^>]*>\s*<\/script>\r?\n?/i, '');
    if (clean.trimEnd() === expected.toString('utf8').trimEnd()) return;
  }
  throw Error('Content differs from ' + file);
}

async function main() {
  const deadline = Date.now() + 240000;
  let attempt = 0;
  let failures;
  do {
    ++attempt;
    // Gate on the current catalogue before requesting the other files. Recheck
    // everything together so two different deployments cannot pass piecemeal.
    failures = [];
    const check = async path => {
      try { await verify(path); }
      catch (err) { failures.push(path + ' ' + err.message); }
    };
    await Promise.all(['/', '/entwicklung/'].map(check));
    if (!failures.length) await Promise.all([...inventory.keys()].filter(p => p !== '/entwicklung/').map(check));
    if (!failures.length) {
      console.log('PASS', origin, 'Mehr → Entwicklung and', inventory.size, 'resources');
      for (const path of inventory.keys()) console.log('PASS', path);
      return;
    }
    console.log('Waiting for Pages', attempt, failures.join(' | '));
    if (Date.now() >= deadline) break;
    await sleep(Math.min(12000, deadline - Date.now()));
  } while (true);
  throw Error('Published files not confirmed: ' + failures.join(' | '));
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
