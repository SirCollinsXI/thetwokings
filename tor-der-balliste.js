(() => {
  'use strict';
  const station = window.HarbourStation;
  const words = {
    title: ['Tor der Balliste', 'Ballista Gate', '弩炮之门'],
    series: ['Windwerft · Station 5', 'Wind Wharf · Station 5', '风帆船厂 · 第五站'],
    brief: ['Drei offene Torbögen, drei wechselnde Zielringe: Richte die Hafenballiste für jeden Bogen neu aus.', 'Three open archways, three shifting target rings: adjust the harbour ballista for every arch.', '三座敞开的拱门，三个轮换靶环：请为每道拱门重新调整港口弩炮。'],
    shots: ['Schüsse', 'Shots', '射击次数'], rings: ['Ringe', 'Rings', '命中靶环'], gate: ['Aktives Tor', 'Active gate', '当前拱门'],
    left: ['links', 'left', '左侧'], middle: ['Mitte', 'centre', '中间'], right: ['rechts', 'right', '右侧'],
    scene: ['Hafenballiste vor drei offenen Torbögen', 'Harbour ballista facing three open archways', '港口弩炮面对三座敞开的拱门'],
    how: ['Stelle Winkel und Kraft ein. Im Spielfeld ändern ←/→ den Winkel, ↑/↓ die Kraft; Leertaste oder Enter feuert.', 'Set angle and power. On the playfield use ←/→ for angle, ↑/↓ for power; Space or Enter fires.', '调整角度和力度。在游戏区用 ←/→ 调角度、↑/↓ 调力度；按空格或回车发射。'],
    order: ['Dein Auftrag', 'Your challenge', '本轮任务'], goal: ['Triff alle drei Zielringe', 'Hit all three target rings', '击中全部三个靶环'],
    hint: ['Der Ring wechselt nach jedem Treffer den Torbogen. Die Punktspur zeigt die berechnete Flugbahn.', 'The ring changes archway after every hit. The dotted line previews the calculated flight path.', '每次命中后，靶环会换到另一座拱门。虚线显示计算出的弹道。'],
    angle: ['Abschusswinkel', 'Launch angle', '发射角度'], power: ['Spannkraft', 'Launch power', '发射力度'], fire: ['Korkbolzen abschießen', 'Fire cork bolt', '发射软木箭'],
    ready: ['Die Balliste ist ausgerichtet.', 'The ballista is aimed.', '弩炮已经瞄准。'], flying: ['Der Korkbolzen fliegt …', 'The cork bolt is flying…', '软木箭正在飞行……'],
    miss: ['Am Zielring vorbei. Passe Winkel oder Kraft an.', 'Missed the ring. Adjust angle or power.', '没有穿过靶环，请调整角度或力度。'],
    hit: ['Sauber durch den Ring! Der nächste Torbogen ist aktiv.', 'Clean through the ring! The next archway is active.', '正中靶环！下一座拱门已激活。'],
    done: ['Alle drei Torbögen gemeistert!', 'All three archways cleared!', '三座拱门全部通过！'],
    throws: ['Schüsse', 'shots', '次射击']
  };
  const id = name => document.getElementById(name);
  const canvas = id('ballista-game');
  const ctx = canvas.getContext('2d');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const launcher = { x: 118, y: 474 };
  const targets = [
    { x: 560, y: 305, gate: 'left' },
    { x: 810, y: 289, gate: 'right' },
    { x: 690, y: 298, gate: 'middle' }
  ];
  let stage, projectile, shots, flying, won, event, frame, last;

  function reset() {
    cancelAnimationFrame(frame);
    stage = 0; projectile = null; shots = 0; flying = false; won = false; event = 'ready';
    id('angle').value = 40; id('power').value = 85;
    render();
  }

  function trajectory() {
    const angle = Number(id('angle').value) * Math.PI / 180;
    const speed = Number(id('power').value) * 8;
    return { x: launcher.x, y: launcher.y, vx: Math.cos(angle) * speed, vy: -Math.sin(angle) * speed, time: 0 };
  }

  function segmentHitsCircle(from, to, target, radius) {
    const dx = to.x - from.x, dy = to.y - from.y;
    const length = dx * dx + dy * dy;
    const amount = length ? Math.max(0, Math.min(1, ((target.x - from.x) * dx + (target.y - from.y) * dy) / length)) : 0;
    return Math.hypot(from.x + amount * dx - target.x, from.y + amount * dy - target.y) <= radius;
  }

  function step(dt) {
    if (!projectile || !flying) return;
    const previous = { x: projectile.x, y: projectile.y };
    projectile.time += dt;
    projectile.vy += 560 * dt;
    projectile.x += projectile.vx * dt;
    projectile.y += projectile.vy * dt;
    const target = targets[stage];
    if (target && segmentHitsCircle(previous, projectile, target, 25)) {
      stage++; flying = false; projectile = null;
      if (stage === targets.length) {
        won = true; event = 'done'; station.finish('tor-balliste', shots);
      } else event = 'hit';
      render();
      return;
    }
    if (projectile.x > 940 || projectile.y > 552 || projectile.y < -80 || projectile.time > 4) {
      flying = false; projectile = null; event = 'miss'; render();
    }
  }

  function animate(now) {
    const dt = Math.min(.035, (now - last) / 1000 || 0);
    last = now; step(dt); draw();
    if (flying) frame = requestAnimationFrame(animate);
  }

  function fire() {
    if (flying || won) return;
    shots++; projectile = trajectory(); flying = true; event = 'flying'; render();
    if (reduceMotion.matches) {
      for (let count = 0; flying && count < 600; count++) step(1 / 120);
      render();
    } else {
      last = performance.now(); frame = requestAnimationFrame(animate);
    }
  }

  function polygon(points, fill, stroke) {
    ctx.beginPath(); points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
  }

  function arch(center, index) {
    const x = center.x, left = x - 49, right = x + 49, top = 172, bottom = 448;
    ctx.fillStyle = '#756b57'; ctx.fillRect(left - 18, top + 50, 18, bottom - top - 50); ctx.fillRect(right, top + 50, 18, bottom - top - 50);
    ctx.lineWidth = 28; ctx.strokeStyle = '#988a6b'; ctx.beginPath(); ctx.arc(x, top + 55, 62, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#716653'; ctx.fillRect(left - 18, bottom, 116, 22);
    ctx.strokeStyle = 'rgba(242,218,162,.45)'; ctx.lineWidth = 3;
    for (let y = top + 92; y < bottom; y += 42) {
      ctx.beginPath(); ctx.moveTo(left - 13, y); ctx.lineTo(left - 1, y); ctx.moveTo(right + 1, y); ctx.lineTo(right + 13, y); ctx.stroke();
    }
    if (index < stage) {
      ctx.fillStyle = '#e9c66e'; ctx.beginPath(); ctx.arc(x, 201, 12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#234f48'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - 6, 201); ctx.lineTo(x - 1, 207); ctx.lineTo(x + 9, 193); ctx.stroke();
    }
  }

  function drawRing(target) {
    ctx.save();
    ctx.shadowColor = 'rgba(255,222,101,.65)'; ctx.shadowBlur = 18;
    ctx.strokeStyle = '#ffe175'; ctx.lineWidth = 11; ctx.beginPath(); ctx.arc(target.x, target.y, 30, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0; ctx.strokeStyle = '#8a542f'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(target.x, target.y, 30, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  function drawGuide() {
    if (flying || won) return;
    const point = trajectory();
    ctx.fillStyle = 'rgba(255,247,205,.7)';
    for (let count = 0; count < 26; count++) {
      point.vy += 560 * .035; point.x += point.vx * .035; point.y += point.vy * .035;
      if (point.x > 900 || point.y < 0 || point.y > 550) break;
      if (count % 2 === 0) { ctx.beginPath(); ctx.arc(point.x, point.y, 3, 0, Math.PI * 2); ctx.fill(); }
    }
  }

  function draw() {
    const sky = ctx.createLinearGradient(0, 0, 0, 560);
    sky.addColorStop(0, '#78aeb7'); sky.addColorStop(.58, '#efd0a5'); sky.addColorStop(.59, '#397f83'); sky.addColorStop(1, '#174f5c');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 900, 560);
    ctx.fillStyle = '#f9dfa1'; ctx.beginPath(); ctx.arc(180, 103, 42, 0, Math.PI * 2); ctx.fill();
    polygon([[0, 282], [105, 212], [210, 267], [326, 202], [430, 274]], '#789487');
    ctx.strokeStyle = 'rgba(255,245,194,.35)'; ctx.lineWidth = 3;
    for (let y = 342; y < 548; y += 38) { ctx.beginPath(); ctx.moveTo(0, y); ctx.quadraticCurveTo(450, y - 18, 900, y); ctx.stroke(); }

    targets.forEach(arch);
    if (!won) drawRing(targets[stage]);
    drawGuide();

    ctx.fillStyle = '#70503a'; ctx.fillRect(48, 490, 150, 23); ctx.fillStyle = '#ac743f'; ctx.fillRect(69, 464, 97, 30);
    ctx.strokeStyle = '#412f25'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(78, 515, 20, 0, Math.PI * 2); ctx.arc(169, 515, 20, 0, Math.PI * 2); ctx.stroke();
    const angle = Number(id('angle').value) * Math.PI / 180;
    ctx.save(); ctx.translate(launcher.x, launcher.y); ctx.rotate(-angle); ctx.fillStyle = '#d7a563'; ctx.fillRect(-10, -8, 74, 16); ctx.fillStyle = '#4f3c31'; ctx.fillRect(55, -12, 16, 24); ctx.restore();
    if (projectile) {
      ctx.save(); ctx.translate(projectile.x, projectile.y); ctx.rotate(Math.atan2(projectile.vy, projectile.vx));
      ctx.fillStyle = '#e8c384'; ctx.fillRect(-13, -5, 28, 10); ctx.fillStyle = '#654a38'; ctx.beginPath(); ctx.arc(17, 0, 8, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    if (won) {
      ctx.fillStyle = 'rgba(20,68,65,.82)'; ctx.fillRect(480, 244, 372, 96);
      ctx.fillStyle = '#fff0bd'; ctx.font = '700 31px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(station.text('done'), 666, 301);
    }
  }

  function render() {
    const t = station.text;
    document.title = t('title') + ' · TheTwoKings';
    id('shots').textContent = shots; id('rings').textContent = stage + ' / ' + targets.length;
    id('gate').textContent = won ? '—' : t(targets[stage].gate);
    id('angle-value').textContent = id('angle').value + '°'; id('power-value').textContent = id('power').value + ' %';
    id('signal').textContent = t(event) + (won ? ' · ' + shots + ' ' + t('throws') : '');
    id('signal').dataset.event = event;
    id('fire').disabled = flying || won; id('angle').disabled = flying || won; id('power').disabled = flying || won;
    canvas.dataset.status = won ? 'won' : flying ? 'flying' : 'ready'; canvas.dataset.stage = String(stage); canvas.dataset.shots = String(shots);
    canvas.dataset.target = won ? 'done' : targets[stage].gate;
    if (!flying) station.renderScores('tor-balliste', 'throws');
    draw();
  }

  for (const slider of [id('angle'), id('power')]) slider.addEventListener('input', render);
  canvas.addEventListener('keydown', key => {
    const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Enter'];
    if (!keys.includes(key.key)) return;
    key.preventDefault(); if (flying || won) return;
    if (key.key === ' ' || key.key === 'Enter') return fire();
    const slider = key.key === 'ArrowLeft' || key.key === 'ArrowRight' ? id('angle') : id('power');
    const direction = key.key === 'ArrowLeft' || key.key === 'ArrowDown' ? -1 : 1;
    slider.value = Math.max(Number(slider.min), Math.min(Number(slider.max), Number(slider.value) + direction)); render();
  });
  id('fire').onclick = fire;
  id('reset').onclick = () => { reset(); canvas.focus(); };
  station.init(words, () => { if (stage === undefined) reset(); else render(); });
})();
