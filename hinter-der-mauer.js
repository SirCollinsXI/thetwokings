(() => {
  'use strict';
  const station = window.HarbourStation;
  const words = {
    title: ['Hinter der Mauer', 'Beyond the Wall', '高墙之后'],
    ballistaStation: ['Weiter: Tor der Balliste', 'Next: Ballista Gate', '下一站：弩炮之门'],
    series: ['Windwerft · Station 4', 'Wind Wharf · Station 4', '风帆船厂 · 第四站'],
    brief: ['Die Hafenglocke steht hinter einer alten Kulissenmauer. Spiele einen hohen Bogen über die Mauer – oder öffne mit Korkbolzen eine zweite Flugbahn.', 'The harbour bell stands behind an old scenery wall. Lob a cork bolt over it, or open a second flight path through the wall.', '港口钟藏在一堵旧布景墙后。让软木箭划出高弧越过墙面，或在墙上打开第二条弹道。'],
    shots: ['Schüsse', 'Shots', '射击次数'], wall: ['Mauer', 'Wall', '墙体'], intact: ['intakt', 'intact', '完好'], cracked: ['beschädigt', 'damaged', '已受损'], open: ['Durchbruch', 'breached', '已打开缺口'],
    scene: ['Bogenszene mit Mauer und Glocke', 'Arc shot with wall and bell', '高墙与港口钟射击场景'],
    how: ['Stelle Winkel und Kraft ein. Mit der Tastatur änderst du am Spielfeld Winkel mit ←/→, Kraft mit ↑/↓ und schießt mit Leertaste.', 'Set angle and power. On the playfield use ←/→ for angle, ↑/↓ for power and Space to fire.', '调整角度和力度。键盘操作：在游戏区用 ←/→ 调角度，用 ↑/↓ 调力度，按空格发射。'],
    order: ['Dein Auftrag', 'Your challenge', '本轮任务'], goal: ['Lass die Hafenglocke läuten', 'Ring the harbour bell', '敲响港口钟'],
    hint: ['Ein hoher Bogen führt über die Mauer. Zwei Treffer auf dasselbe Segment öffnen einen Durchbruch.', 'A high arc clears the wall. Two hits on the same segment open a breach.', '高弧可以越过墙面。同一墙段命中两次即可打开缺口。'],
    angle: ['Abschusswinkel', 'Launch angle', '发射角度'], power: ['Spannkraft', 'Launch power', '发射力度'], fire: ['Korkbolzen abschießen', 'Fire cork bolt', '发射软木箭'],
    ready: ['Winkel und Kraft sind eingestellt.', 'Angle and power are set.', '角度和力度已设定。'], flying: ['Der Korkbolzen fliegt …', 'The cork bolt is flying…', '软木箭正在飞行……'],
    miss: ['Im Hafenbecken gelandet. Passe Winkel oder Kraft an.', 'It landed in the harbour. Adjust angle or power.', '落进港池了。请调整角度或力度。'],
    wallHit: ['Treffer an der Mauer. Das Segment zeigt Risse.', 'Wall hit. The segment is cracking.', '击中墙体，墙段出现裂纹。'],
    breach: ['Das Segment fällt! Der zweite Weg ist offen.', 'The segment falls! A second route is open.', '墙段倒下了！第二条弹道已经打开。'],
    bell: ['Die Hafenglocke läutet!', 'The harbour bell rings!', '港口钟响了！'], throws: ['Schüsse', 'shots', '次射击']
  };
  const id = name => document.getElementById(name);
  const canvas = id('wall-game');
  const ctx = canvas.getContext('2d');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const launcher = { x: 118, y: 474 };
  const bell = { x: 758, y: 304, r: 31 };
  const wallX = 472;
  const segmentH = 84;
  let segments, projectile, shots, flying, won, event, frame, last;

  function reset() {
    cancelAnimationFrame(frame);
    segments = Array.from({ length: 3 }, (_, index) => ({ index, y: 218 + index * segmentH, damage: 0, fall: 0 }));
    projectile = null; shots = 0; flying = false; won = false; event = 'ready';
    id('angle').value = 58; id('power').value = 88;
    render();
  }

  function trajectory() {
    const angle = Number(id('angle').value) * Math.PI / 180;
    const speed = Number(id('power').value) * 8;
    return { x: launcher.x, y: launcher.y, vx: Math.cos(angle) * speed, vy: -Math.sin(angle) * speed, time: 0 };
  }

  function hitCircle(x, y, target, radius) {
    return Math.hypot(x - target.x, y - target.y) <= radius;
  }

  function step(dt) {
    if (!projectile || !flying) return;
    const previous = { x: projectile.x, y: projectile.y };
    projectile.time += dt;
    projectile.vy += 560 * dt;
    projectile.x += projectile.vx * dt;
    projectile.y += projectile.vy * dt;

    if (hitCircle(projectile.x, projectile.y, bell, bell.r + 10)) {
      flying = false; won = true; event = 'bell'; projectile = null;
      station.finish('hinter-mauer', shots);
      render();
      return;
    }

    if (previous.x < wallX + 24 && projectile.x >= wallX - 24) {
      const segment = segments.find(item => item.damage < 2 && projectile.y >= item.y && projectile.y <= item.y + segmentH - 5);
      if (segment) {
        segment.damage++;
        segment.fall = segment.damage === 2 ? 1 : 0;
        flying = false; event = segment.damage === 2 ? 'breach' : 'wallHit'; projectile = null;
        render();
        return;
      }
    }

    if (projectile.x > 930 || projectile.y > 548 || projectile.y < -80 || projectile.time > 4) {
      flying = false; event = 'miss'; projectile = null; render();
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
    ctx.beginPath(); points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
  }

  function drawSegment(segment) {
    if (segment.damage >= 2) return;
    const y = segment.y;
    const stone = ctx.createLinearGradient(wallX - 27, y, wallX + 29, y);
    stone.addColorStop(0, '#827963'); stone.addColorStop(.52, '#c2b58f'); stone.addColorStop(1, '#716957');
    ctx.fillStyle = stone; ctx.fillRect(wallX - 28, y, 56, segmentH - 5);
    ctx.strokeStyle = '#5e594b'; ctx.lineWidth = 2; ctx.strokeRect(wallX - 28, y, 56, segmentH - 5);
    ctx.fillStyle = '#d7cba8'; ctx.fillRect(wallX - 22, y + 8, 18, 12); ctx.fillRect(wallX + 4, y + 29, 18, 13);
    if (segment.damage) {
      ctx.strokeStyle = '#3e3a32'; ctx.lineWidth = 4; ctx.beginPath();
      ctx.moveTo(wallX + 2, y + 8); ctx.lineTo(wallX - 8, y + 30); ctx.lineTo(wallX + 7, y + 43); ctx.lineTo(wallX - 12, y + 68); ctx.stroke();
    }
  }

  function draw() {
    const sky = ctx.createLinearGradient(0, 0, 0, 560);
    sky.addColorStop(0, '#7db5bd'); sky.addColorStop(.56, '#f4d0a6'); sky.addColorStop(.57, '#438c8a'); sky.addColorStop(1, '#185c67');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 900, 560);
    ctx.fillStyle = '#fbe0a4'; ctx.beginPath(); ctx.arc(744, 105, 43, 0, Math.PI * 2); ctx.fill();
    polygon([[0, 275], [85, 206], [189, 255], [277, 218], [370, 272]], '#829d8f');
    polygon([[520, 269], [620, 219], [700, 252], [815, 192], [900, 242], [900, 282]], '#8da99a');
    ctx.strokeStyle = 'rgba(255,245,194,.35)'; ctx.lineWidth = 3;
    for (let y = 326; y < 545; y += 38) { ctx.beginPath(); ctx.moveTo(0, y); ctx.quadraticCurveTo(450, y - 18, 900, y); ctx.stroke(); }

    ctx.fillStyle = '#6f543d'; ctx.fillRect(wallX - 39, 204, 78, 20); ctx.fillRect(wallX - 41, 465, 82, 16);
    segments.forEach(drawSegment);

    ctx.strokeStyle = '#574737'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(bell.x, bell.y - 100); ctx.lineTo(bell.x, bell.y - 37); ctx.stroke();
    ctx.fillStyle = won ? '#ffd65f' : '#cda44f'; ctx.beginPath(); ctx.moveTo(bell.x - 34, bell.y + 24); ctx.quadraticCurveTo(bell.x - 29, bell.y - 34, bell.x, bell.y - 38); ctx.quadraticCurveTo(bell.x + 29, bell.y - 34, bell.x + 34, bell.y + 24); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#765528'; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = '#624524'; ctx.beginPath(); ctx.arc(bell.x, bell.y + 27, 8, 0, Math.PI * 2); ctx.fill();
    if (won) { ctx.strokeStyle = '#fff2a1'; ctx.lineWidth = 5; for (const side of [-1, 1]) { ctx.beginPath(); ctx.arc(bell.x, bell.y - 2, 52, side < 0 ? 2 : -1.15, side < 0 ? 4.3 : 1.15); ctx.stroke(); } }

    ctx.fillStyle = '#725038'; ctx.fillRect(52, 489, 145, 22); ctx.fillStyle = '#a86c3b'; ctx.fillRect(73, 466, 91, 28);
    const angle = Number(id('angle').value) * Math.PI / 180;
    ctx.save(); ctx.translate(launcher.x, launcher.y); ctx.rotate(-angle); ctx.fillStyle = '#d5a25f'; ctx.fillRect(-10, -8, 74, 16); ctx.fillStyle = '#4f3c31'; ctx.fillRect(55, -12, 16, 24); ctx.restore();
    if (projectile) {
      ctx.save(); ctx.translate(projectile.x, projectile.y); ctx.rotate(Math.atan2(projectile.vy, projectile.vx));
      ctx.fillStyle = '#e8c384'; ctx.fillRect(-13, -5, 28, 10); ctx.fillStyle = '#654a38'; ctx.beginPath(); ctx.arc(17, 0, 8, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  }

  function render() {
    const t = station.text;
    document.title = t('title') + ' · TheTwoKings';
    id('shots').textContent = shots;
    id('angle-value').textContent = id('angle').value + '°'; id('power-value').textContent = id('power').value + ' %';
    const broken = segments.filter(segment => segment.damage >= 2).length;
    const damaged = segments.some(segment => segment.damage === 1);
    id('wall-state').textContent = t(broken ? 'open' : damaged ? 'cracked' : 'intact');
    id('signal').textContent = t(event) + (won ? ' · ' + shots + ' ' + t('throws') : '');
    id('signal').dataset.event = event;
    id('fire').disabled = flying || won; id('angle').disabled = flying || won; id('power').disabled = flying || won;
    canvas.dataset.status = won ? 'won' : flying ? 'flying' : 'ready'; canvas.dataset.shots = String(shots);
    canvas.dataset.wall = segments.map(segment => segment.damage).join(','); canvas.dataset.bell = won ? 'ringing' : 'quiet';
    if (!flying) station.renderScores('hinter-mauer', 'throws');
    draw();
  }

  for (const slider of [id('angle'), id('power')]) slider.addEventListener('input', render);
  canvas.addEventListener('keydown', eventKey => {
    const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Enter'];
    if (!keys.includes(eventKey.key)) return;
    eventKey.preventDefault(); if (flying || won) return;
    if (eventKey.key === ' ' || eventKey.key === 'Enter') return fire();
    const slider = eventKey.key === 'ArrowLeft' || eventKey.key === 'ArrowRight' ? id('angle') : id('power');
    const direction = eventKey.key === 'ArrowLeft' || eventKey.key === 'ArrowDown' ? -1 : 1;
    slider.value = Math.max(Number(slider.min), Math.min(Number(slider.max), Number(slider.value) + direction)); render();
  });
  id('fire').onclick = fire; id('reset').onclick = () => { reset(); canvas.focus(); };
  station.init(words, () => { if (!segments) reset(); else render(); });
})();
