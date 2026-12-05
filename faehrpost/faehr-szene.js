/* Original vector artwork for TheTwoKings Fährpost. No external assets. */
(function (root) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const TILE = 100;
  const ink = '#1b3d42';
  const names = { l: 'island', p: 'post', s: 'sea', r: 'reef', b: 'beacon', d: 'dock', w: 'workshop' };
  const p = (d, fill, stroke = 'none', width = 1.5, extra = '') => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
  const ellipse = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
  const circle = (x, y, r, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
  const g = (x, y, s, contents, extra = '') => `<g transform="translate(${x} ${y}) scale(${s})" ${extra}>${contents}</g>`;

  function tree(seed) {
    const sage = seed % 2 ? '#4e7e69' : '#45705d';
    return ellipse(4, 8, 15, 5, '#254c433b') +
      p('M-3 6 L-2 -15 4 -15 4 6 Z', '#795b3f', '#395d50') +
      p('M0 -47 C7 -38 11 -28 15 -24 L10 -25 22 -11 14 -11 24 1 Q4 9 -20 1 L-13 -10 -20 -10 -9 -25 -13 -24 Z', sage, '#345e50', 1.2) +
      p('M0 -43 L-3 -26 2 -28 -5 -12 1 -14 -6 3 Q-14 3 -18 1 L-11 -10 -16 -10 -6 -26 -9 -25 Z', '#87a67c') +
      p('M4 -21 L8 -17 M7 -8 L15 -4', 'none', '#9cb788', 1.5);
  }

  function stone() {
    return ellipse(2, 4, 11, 3.5, '#3a605236') + p('M-10 2 L-7 -5 0 -9 9 -5 12 3 2 6 Z', '#a8ac90', '#668575', 1.1) + p('M-7 -5 L0 -9 7 -5 0 -2 Z', '#d2cfaa');
  }

  function grasses() {
    return p('M-8 3 L-11 -4 -4 0 -2 -8 2 -1 8 -5 6 3 Z', '#50775c') + p('M0 2 L0 -3 M3 2 L6 -2', 'none', '#b0bd83', 1);
  }

  function envelope(seal = '#cf7655') {
    return `<rect x="-9" y="-6" width="18" height="12" rx="2" fill="#fff1cc" stroke="#805e43" stroke-width="1.1"/>` + p('M-8 -5 L0 1 8 -5 M-8 5 L-2 0 M8 5 L2 0', 'none', '#bc9672', 1) + circle(0, 0, 1.6, seal);
  }

  function post() {
    return ellipse(4, 23, 35, 10, '#233f4138') +
      p('M-31 -5 L2 -15 31 -6 31 22 0 32 -31 21 Z', '#f4d5a1', ink, 2) +
      p('M0 0 L31 -7 31 22 0 32 Z', '#d3b382', ink, 1.2) +
      p('M-36 -7 L-14 -36 9 -41 37 -9 1 4 Z', '#c66a53', ink, 2) +
      p('M-14 -36 L9 -41 37 -9 10 -3 Z', '#e58d6a', ink, 1.2) +
      p('M-33 -6 L-14 -31 0 0 Z', '#fee2a8', ink, 1.3) +
      p('M-26 -8 L-15 -24 -5 -6', 'none', '#deaf6e', 2) +
      p('M-24 23 L-24 4 -12 1 -12 26 Z', '#3c6b67', ink, 1.2) +
      p('M-22 8 L-15 6 -15 14 -22 16 Z', '#facb71') + circle(-15.5, 19, 1.1, '#f8db95') +
      p('M8 6 L23 2 23 14 8 19 Z', '#325e61', ink, 1.2) + p('M10 8 L21 5 21 12 10 16 Z', '#ffd98a') +
      p('M16 5 L16 15', 'none', '#7b815e', 1.5) +
      p('M-34 21 L-31 16 -9 22 -8 28 -21 32 Z', '#c5ad84', ink, 1) +
      p('M22 -27 L22 -47 31 -49 31 -30 Z', '#8e685b', ink, 1) +
      p('M19 -47 L31 -51 34 -47 22 -43 Z', '#b98c72', ink, 1) +
      g(20, -14, .9, envelope()) +
      p('M-39 19 L-39 -18', 'none', '#b99b6d', 2.5) +
      p('M-39 -18 Q-28 -22 -21 -16 L-25 -10 -21 -7 Q-31 -12 -39 -8 Z', '#f2bb61', '#8f694c', 1.1);
  }

  function beacon(delivered) {
    return ellipse(3, 26, 31, 10, '#263e473b') +
      p('M-27 28 L-23 20 17 16 31 23 23 31 -8 36 Z', '#b9b5a0', ink, 1.6) +
      p('M-19 22 L-11 -44 9 -44 19 21 Q0 32 -19 22 Z', '#fff0d4', ink, 1.8) +
      p('M-17 4 Q0 13 16 2 L14 -9 Q0 1 -15 -7 Z', '#d87764') +
      p('M-13 -26 Q0 -20 12 -28 L10 -37 Q0 -30 -12 -36 Z', '#d87764') +
      p('M6 -41 L13 21 Q9 25 3 26 L1 -40 Z', '#586e6b24') +
      p('M-6 28 L-6 13 Q-1 6 5 11 L5 28 Z', '#355b5f', ink, 1.1) +
      p('M-16 -46 L-16 -63 15 -63 15 -46 Q0 -39 -16 -46 Z', '#ffcc69', ink, 1.8) +
      p('M-13 -59 L12 -59 12 -48 Q0 -43 -13 -48 Z', '#ffe8a7') +
      p('M-7 -62 L-7 -45 M5 -62 L5 -45', 'none', '#526663', 2) +
      p('M-21 -64 L-4 -80 4 -80 21 -64 Q0 -56 -21 -64 Z', '#d5745d', ink, 1.6) +
      p('M0 -80 L0 -90', 'none', ink, 2) + circle(0, -90, 2.7, '#edc687') +
      p('M-21 -46 Q0 -36 22 -46 M-21 -43 L-21 -49 M22 -43 L22 -49', 'none', '#35565a', 2) +
      ellipse(0, -54, 29, 19, 'url(#fs-lantern-glow)') +
      (delivered ? g(32, -40, 1, deliveredMark()) : '');
  }

  function workshop(delivered) {
    return ellipse(3, 22, 34, 9, '#233f4138') +
      p('M-31 -4 L1 -14 30 -5 30 24 0 33 -31 23 Z', '#edd2a2', ink, 1.6) +
      p('M0 -1 L30 -6 30 24 0 33 Z', '#c5ac80', ink, 1.2) +
      p('M-36 -5 L-15 -33 10 -39 36 -7 0 6 Z', '#537e85', ink, 1.7) +
      p('M-15 -33 L10 -39 36 -7 11 0 Z', '#81a4a1', ink, 1.2) +
      p('M-31 -4 L-15 -28 -1 2 Z', '#ffdf9a', ink, 1.2) +
      p('M-25 24 L-25 5 -10 1 -10 28 Z', '#426b60', ink, 1.2) +
      p('M5 8 L24 3 24 19 5 24 Z', '#345e60', ink, 1.2) +
      p('M8 10 L21 7 21 16 8 20 Z', '#f5cb77') + p('M14 8 L14 18', 'none', '#a29460', 1.4) +
      p('M-10 -23 L-4 -16 -7 -12 -14 -19 -20 -16 -22 -20 -17 -23 -19 -29 -15 -31 -12 -25 Z', '#8e7257', ink, .8) +
      p('M32 23 L32 -35 M32 -35 L48 -31 43 -23 32 -27 Z', '#e8b65f', ink, 1.6) +
      p('M-35 22 L-35 13 -42 12 -42 21 Z M-44 24 L-44 19 -29 22 -29 28 Z', '#9b7d58', ink, 1.2) +
      (delivered ? g(37, -5, 1, deliveredMark()) : '');
  }

  function deliveredMark() {
    return circle(0, 0, 11, '#e1ecd0', 'stroke="#477b69" stroke-width="2"') + p('M-5 0 L-1 4 6 -5', 'none', '#39725b', 2.6);
  }

  function dock(east) {
    const side = east ? -1 : 1;
    const pieces = [];
    pieces.push(ellipse(side * 23, 13, 30, 8, '#224e5236'));
    pieces.push(p('M-21 -13 L44 -13 44 14 -21 14 Z', '#a37c55', '#5b654e', 1.5));
    pieces.push(p('M-21 14 L44 14 44 19 -21 19 Z', '#715c44', ink, 1.2));
    for (let x = -17; x <= 41; x += 8) {
      pieces.push(p(`M${x} -11 L${x} 12`, 'none', '#e0b985', 4));
      pieces.push(p(`M${x - 3} -12 L${x - 3} 13`, 'none', '#776449', .8));
    }
    for (const x of [-21, 39]) for (const y of [-15, 15]) {
      pieces.push(p(`M${x} ${y + 6} L${x} ${y - 10}`, 'none', '#5b5e46', 5));
      pieces.push(ellipse(x, y - 10, 3.5, 2.3, '#d6bc84'));
    }
    pieces.push(p('M-21 -22 Q10 -16 39 -22', 'none', '#d6c18f', 1.2));
    pieces.push(circle(35, 3, 4.7, '#586e63', 'stroke="#e8cb93" stroke-width="2"'));
    return `<g transform="scale(${side} 1)">${pieces.join('')}</g>`;
  }

  function ferry(occupied, carrying = null) {
    return ellipse(1, 21, 43, 9, '#102f4638') +
      p('M-44 8 Q-39 24 -26 28 L25 28 Q39 24 44 8 Z', '#ad674c', ink, 2) +
      p('M-44 8 L-36 -5 30 -5 44 8 Q4 22 -44 8 Z', '#f4dfaa', ink, 1.7) +
      p('M-37 8 Q0 20 37 8', 'none', '#f7be6d', 3) +
      p('M-29 -2 L27 -2 34 8 -34 8 Z', '#bd9866', '#9c7951', 1) +
      p('M-25 2 L25 2 M-29 6 L29 6', 'none', '#e6c691', 1.1) +
      p('M11 3 L11 -21 31 -21 31 9 Z', '#f5e1af', ink, 1.6) +
      p('M14 -17 L27 -17 27 -6 14 -6 Z', '#426f7b', ink, 1) +
      p('M8 -21 L12 -27 33 -27 36 -20 Z', '#d1755d', ink, 1.6) +
      p('M25 -28 L25 -40 30 -40 30 -28 Z', '#546c69', ink, 1.2) +
      p('M-40 3 L-40 -8 M-22 -1 L-22 -11 M-40 -8 L-22 -11 6 -11', 'none', '#7c765c', 2) +
      circle(36, 16, 5, '#f6d79e', 'stroke="#cb7154" stroke-width="2.5"') +
      circle(-32, 16, 4.5, '#f6d79e', 'stroke="#cb7154" stroke-width="2.5"') +
      (occupied ? g(-10, -1, .77, dino(carrying)) : '');
  }

  function dino(carrying, facing = 1) {
    return `<g transform="scale(${facing} 1)">` + ellipse(-1, 3, 19, 5.5, '#1a3e4438') +
      p('M-10 -11 Q-24 -9 -29 -22 Q-30 -25 -32 -23 Q-32 -9 -15 -2 L-5 -3 Z', '#cf8056', ink, 1.6) +
      p('M-10 -19 L-14 -27 -7 -25 -6 -32 0 -27 3 -33 6 -26', '#6a9674', ink, 1.3) +
      p('M-13 -2 Q-15 -14 -7 -22 L1 -26 Q-3 -42 9 -46 Q21 -48 24 -36 L30 -34 Q35 -31 31 -25 Q27 -19 17 -20 L13 -9 7 -3 10 1 Q11 5 6 5 L1 3 -3 -1 -7 2 -12 4 -17 3 Z', '#e69c65', ink, 2) +
      p('M17 -25 Q26 -22 30 -28 Q30 -22 22 -21 L16 -21 13 -9 7 -5 1 -5 3 -13 7 -22 Z', '#f6d69d') +
      p('M-10 -13 Q-4 -16 -1 -23 M1 -31 Q2 -38 7 -40', 'none', '#f4c38a', 2) +
      ellipse(16, -35, 4.8, 5.5, '#fff0d5') + ellipse(17.3, -34.5, 2.1, 3, ink) + circle(18, -36, .7, '#fff') +
      p('M20 -25 Q25 -24 28 -27', 'none', '#674b3e', 1.3) + circle(29, -30, 1.1, '#755345') +
      ellipse(18, -27, 2.9, 1.7, '#cf725d') +
      p('M-3 -26 L-13 -9', 'none', '#4b6559', 4) + p('M-3 -26 L-13 -9', 'none', '#dbc283', 2) +
      p('M-19 -15 L-5 -18 -3 -5 -17 -3 Z', '#6e9276', ink, 1.5) + p('M-18 -14 L-11 -10 -6 -16', 'none', '#c1d0a0', 1.2) +
      (carrying ? g(-10, -12, .68, envelope(carrying === 'workshop' ? '#4d8c85' : '#cf7655')) : '') + '</g>';
  }

  function reef(high) {
    let markup = ellipse(0, 7, 42, 24, high ? '#57a1a48f' : '#8db7a289');
    if (!high) markup += p('M-40 4 L-30 -10 -16 -9 -7 -17 6 -13 21 -16 29 -6 40 1 35 15 18 21 7 17 -9 25 -24 19 -37 18 Z', '#c3c39c', '#9bb69b', 1.2);
    markup += g(-21, 2, .8, stone()) + g(-2, -4, 1, stone()) + g(21, 7, .85, stone());
    markup += p(high ? 'M-41 4 Q-30 11 -20 6 M-10 4 Q2 12 15 5 M19 15 Q32 20 43 12' : 'M-41 22 Q-30 27 -20 24 M16 27 Q34 27 43 18', 'none', '#d2e8d2', high ? 2 : 1.4);
    return markup;
  }

  const groundPath = (seed, size = 1) => {
    const wiggle = seed % 3;
    return `M${-47 * size} ${-21 * size} Q${-47 * size} ${-38 * size} ${-29 * size} ${-42 * size} L${-6 * size} ${(-45 + wiggle) * size} Q${22 * size} ${-49 * size} ${39 * size} ${-35 * size} Q${50 * size} ${-21 * size} ${46 * size} ${4 * size} L${47 * size} ${25 * size} Q${42 * size} ${43 * size} ${21 * size} ${44 * size} L${1 * size} ${(48 - wiggle) * size} Q${-26 * size} ${48 * size} ${-40 * size} ${34 * size} Q${-49 * size} ${19 * size} ${-47 * size} ${-21 * size} Z`;
  };

  function ocean(tiles, high) {
    let markup = '<rect width="900" height="500" fill="url(#fs-water)"/>';
    markup += p('M-50 37 C97 -18 167 72 286 43 S474 9 574 43 S784 110 960 21 M-40 448 C119 402 161 492 299 447 S506 443 622 462 S849 408 951 444', 'none', '#b8d5be0c', 18);
    markup += p('M-50 52 C97 -3 167 87 286 58 S474 24 574 58 S784 125 960 36 M-40 434 C119 388 161 478 299 433 S506 429 622 448 S849 394 951 430', 'none', '#d5ecd220', 1.5);
    for (let i = 0; i < 114; i++) {
      const x = (i * 127 + 11) % 900;
      const y = (i * 67 + (i % 5) * 11) % 500;
      const tile = tiles[Math.floor(y / 100) * 9 + Math.floor(x / 100)];
      if (tile && tile.kind !== 'sea') continue;
      const len = 5 + i % 16;
      markup += p(`M${x} ${y} q${len / 2} ${i % 2 ? 2.5 : -1.5} ${len} -1`, 'none', i % 4 ? '#b9ddd02a' : '#113c5033', i % 3 ? 1 : 1.5);
    }
    markup += '<rect width="900" height="500" fill="url(#fs-light-fall)"/>';
    return markup;
  }

  function coast(tiles, getTerrain) {
    const solids = tiles.filter(tile => tile.kind !== 'sea' && tile.kind !== 'reef');
    let shelves = '', sand = '', grass = '';
    for (const tile of solids) {
      const cx = tile.x * 100 + 50, cy = tile.y * 100 + 50;
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        const to = getTerrain(tile.x + dx, tile.y + dy);
        if (to && to !== 'sea' && to !== 'reef') {
          const d = `M${cx} ${cy} L${cx + dx * 100} ${cy + dy * 100}`;
          shelves += p(d, 'none', '#68a49a47', 107);
          sand += p(d, 'none', '#e3c18b', 82);
          grass += p(d, 'none', '#7f9d76', 66);
        }
      }
      shelves += g(cx, cy + 6, 1.08, p(groundPath(tile.x + tile.y), '#6fada07a'));
      sand += g(cx, cy + 4, 1, p(groundPath(tile.x + tile.y), '#9c8b65', '#3d6c6266', 1));
      sand += g(cx, cy, 1, p(groundPath(tile.x + tile.y), '#e3c18b'));
      grass += g(cx, cy - 3, .84, p(groundPath(tile.x + tile.y), '#7f9d76'));
    }
    let details = '';
    for (const tile of solids) {
      const seed = tile.x * 11 + tile.y * 5;
      const cx = tile.x * 100 + 50, cy = tile.y * 100 + 50;
      for (let n = 0; n < 3; n++) {
        const xx = cx + ((seed * 7 + n * 17) % 55) - 27;
        const yy = cy + ((seed + n * 23) % 49) - 24;
        details += p(`M${xx - 2} ${yy} l2 -2 m3 3 l2 -1`, 'none', '#567e5e70', 1.4);
      }
      if (getTerrain(tile.x, tile.y + 1) === 'sea') details += p(`M${cx - 30} ${cy + 41} q16 10 34 4`, 'none', '#f2d8a4', 2);
      if (getTerrain(tile.x - 1, tile.y) === 'sea') details += p(`M${cx - 44} ${cy - 18} q-3 15 1 27`, 'none', '#f2d8a4', 2);
    }
    return `<g>${shelves}</g><g>${sand}</g><g>${grass}</g><g>${details}</g>`;
  }

  function scenery(tile, mission, state) {
    const seed = tile.x * 7 + tile.y * 13;
    if (tile.kind === 'post') return g(-2, 8, 1.02, post());
    if (tile.kind === 'beacon') return g(0, 14, .96, beacon(state.delivered.includes('lighthouse')));
    if (tile.kind === 'workshop') return g(0, 9, .98, workshop(state.delivered.includes('workshop')));
    if (tile.kind === 'dock') return g(tile.x < 4 ? 18 : -18, 3, 1, dock(tile.x > 4));
    if (tile.kind === 'reef') return reef(state.turn % 2 !== 0);
    if (tile.kind !== 'island') return '';
    const x = seed % 2 ? -24 : 25;
    if (tile.x === 1 && tile.y === 3) return g(28, -12, .65, tree(seed)) + g(-26, 21, .7, grasses());
    if (tile.x === 7 && tile.y === 2) return g(26, -13, .57, tree(seed)) + g(-27, 26, .65, stone());
    return g(x, -9, .72, tree(seed)) + g(x - 15, 0, .45, tree(seed + 1)) + g(-x, 21, .78, seed % 3 ? grasses() : stone());
  }

  function definition() {
    return `<defs>
      <linearGradient id="fs-water" x1="0" y1="0" x2=".95" y2="1"><stop offset="0" stop-color="#244f61"/><stop offset=".5" stop-color="#377d81"/><stop offset="1" stop-color="#173f55"/></linearGradient>
      <radialGradient id="fs-light-fall" cx="82%" cy="12%" r="85%"><stop offset="0" stop-color="#f9d590" stop-opacity=".12"/><stop offset=".8" stop-color="#153545" stop-opacity="0"/><stop offset="1" stop-color="#0c273d" stop-opacity=".3"/></radialGradient>
      <radialGradient id="fs-lantern-glow"><stop offset="0" stop-color="#ffe5a0" stop-opacity=".34"/><stop offset="1" stop-color="#ffdc8a" stop-opacity="0"/></radialGradient>
      <linearGradient id="fs-beam"><stop offset="0" stop-color="#ffe9ab" stop-opacity=".14"/><stop offset="1" stop-color="#ffe9ab" stop-opacity="0"/></linearGradient>
    </defs>`;
  }

  function draw(svgEl, mission, state, options = {}) {
    if (!svgEl || !mission || !state) return;
    const model = options.model || mission;
    const meta = model.config || model.mission || mission;
    const rows = meta.rows || mission.rows;
    const getTerrain = typeof model.terrain === 'function' ? model.terrain : (x, y) => names[rows?.[y]?.[x]] || null;
    const width = model.width || rows?.[0]?.length || 9;
    const height = model.height || rows?.length || 5;
    const tiles = [];
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) tiles.push({ x, y, kind: getTerrain(x, y) });
    const high = typeof model.tide === 'function' ? model.tide(state) === 'high' : state.turn % 2 !== 0;
    const boat = typeof model.ferry === 'function' ? model.ferry(state) : { x: [3, 4, 5, 5, 4, 3][state.turn % 6], y: 2 };
    const forecast = typeof model.forecast === 'function' ? model.forecast(state) : [0, 1, 2].map(n => ({ x: [3, 4, 5, 5, 4, 3][(state.turn + n) % 6], y: 2 }));
    let markup = definition() + ocean(tiles, high);
    markup += p('M845 113 L425 32 L441 207 Z', 'url(#fs-beam)');
    markup += coast(tiles, getTerrain);
    markup += p('M312 257 L589 257', 'none', '#d7e5cd5a', 1.6, 'stroke-dasharray="3 9"');
    // Future marks remain textual and distinct when the ferry pauses at a dock.
    for (let i = 2; i >= 1; i--) {
      const future = forecast[i];
      if (!future) continue;
      const fx = future.x * 100 + 50, fy = future.y * 100 + 50;
      const offset = forecast[1]?.x === forecast[2]?.x ? (i === 1 ? -15 : 15) : 0;
      markup += ellipse(fx, fy + 22, 35, 9, 'none', `stroke="#d9e8d2" stroke-opacity="${i === 1 ? '.35' : '.22'}" stroke-width="1.5" stroke-dasharray="4 5"`);
      markup += `<g opacity="${i === 1 ? '.9' : '.7'}">${circle(fx + offset, fy - 37, 11, '#244e5e', 'stroke="#a9d0be" stroke-width="1"')}<text x="${fx + offset}" y="${fy - 33}" text-anchor="middle" fill="#e6efd3" font-family="system-ui,sans-serif" font-size="11" font-weight="650">+${i}</text></g>`;
    }
    for (const tile of tiles) {
      if (tile.kind !== 'sea') markup += g(tile.x * 100 + 50, tile.y * 100 + 50, 1, scenery(tile, meta, state));
    }
    markup += g(boat.x * 100 + 50, boat.y * 100 + 49, 1, ferry(state.aboard, state.carrying), 'class="ferry-art"');
    if (!state.aboard) {
      const special = ['post', 'beacon', 'workshop'].includes(getTerrain(state.x, state.y));
      const px = state.x * 100 + 50 + (special ? -22 : 0), py = state.y * 100 + (special ? 84 : 66);
      markup += ellipse(px, py + 4, 24, 8, 'none', 'stroke="#ffda87" stroke-width="2" opacity=".8"');
      markup += g(px, py, 1, dino(state.carrying, options.facing === 'left' ? -1 : 1), 'class="courier-art"');
    }
    // A small anchored buoy and seabirds give the empty sea a sense of scale.
    markup += g(451, 103, 1, ellipse(0, 12, 12, 4, '#acd4c22d') + p('M-6 4 L-3 -6 4 -6 7 4 4 9 -4 9 Z', '#cd7e61', '#2e545d', 1.3) + p('M0 -6 L0 -18', 'none', '#e2c293', 1.4) + p('M0 -17 L10 -14 0 -12 Z', '#e3ba73'));
    markup += p('M322 76 q6 -6 12 0 q6 -7 12 -2 M558 435 q5 -6 10 0 q5 -6 10 -1', 'none', '#dce4cb6e', 1.7);
    svgEl.setAttribute('xmlns', SVG_NS);
    svgEl.setAttribute('viewBox', `0 0 ${width * TILE} ${height * TILE}`);
    svgEl.setAttribute('aria-hidden', 'true');
    svgEl.setAttribute('focusable', 'false');
    svgEl.dataset.tide = high ? 'high' : 'low';
    svgEl.dataset.turn = String(state.turn);
    svgEl.innerHTML = markup;
  }

  function icon(kind) {
    const shapes = { ferry: ferry(false), post: post(), beacon: beacon(false), lighthouse: beacon(false), workshop: workshop(false), letter: envelope(), dino: dino(false), delivered: deliveredMark() };
    const content = shapes[kind] || shapes.letter;
    const bounds = kind === 'beacon' || kind === 'lighthouse' ? '-48 -98 96 138' : kind === 'dino' ? '-42 -54 84 70' : kind === 'letter' || kind === 'delivered' ? '-16 -16 32 32' : '-53 -55 106 95';
    return `<svg xmlns="${SVG_NS}" viewBox="${bounds}" aria-hidden="true" focusable="false">${content}</svg>`;
  }

  const api = Object.freeze({ draw, icon });
  root.FaehrSzene = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window === 'object' ? window : globalThis);
