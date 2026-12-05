(() => {
  'use strict';
  const station = window.HarbourStation;
  const words = {
    ferry:['Ballonfähre', 'Balloon Ferry', '气球渡船'],
    title:['Der Dosenkai','Tin Can Quay','码头打罐头'],series:['Windwerft · Hafenfest','Wind Wharf · Harbour fair','风帆船厂 · 港口集市'],
    brief:['Sechs Blechdosen, ein Werftregal und Korkbälle für die Jahrmarktschleuder. Räume den Stapel mit möglichst wenigen Würfen ab.','Six tins, a shipyard shelf and cork balls for the fairground launcher. Clear the stack in as few throws as you can.','六个铁罐，一个船厂木架，一台发射软木球的游艺机。用尽量少的投掷把铁罐全部打下去。'],
    cans:['Dosen im Wasser','Cans in the water','落水铁罐'],throws:['Würfe','throws','次投掷'],
    how:['Tippe auf eine Dose zum Werfen. Mit der Tastatur wählst du auf der Spielfläche mit den Pfeiltasten das Ziel und wirfst mit der Leertaste.','Tap a tin to throw. On the playfield, aim with the arrow keys and press Space to throw.','轻点铁罐即可投掷。键盘操作：在游戏区按方向键瞄准，按空格键投掷。'],
    scene:['Dosenwerfen am Kai','Tin toss at the quay','码头掷球游戏'],
    order:['Dein Auftrag','Your challenge','本轮任务'], goal:['Sechs Dosen über Bord','Six tins overboard','让六个铁罐落水'],
    hint:['Ein Treffer setzt den Stapel in Bewegung. Erst wenn die Dose vom Regal fällt, zählt sie.','A hit sets the stack moving. A tin only counts once it falls off the shelf.','击中后罐子会互相碰撞。只有从木架上掉落的才算数。'],
    start:['Der Stapel steht. Wähle die erste Dose.','The stack is ready. Pick your first tin.','铁罐已叠好，选一个目标吧。'],
    aim:['Zielposition','Aim position','瞄准位置'],toss:['Korkball werfen','Throw a cork ball','投掷软木球'],
    rolling:['Die Dosen rollen …','The tins are rolling…','铁罐在滚动……'],hit:['Getroffen! Auf dem Regal sind noch Dosen.','Hit! There are still tins on the shelf.','击中了！木架上还有铁罐。'],miss:['Daneben. Richte das Fadenkreuz auf eine Dose.','Missed. Line the crosshair up with a tin.','没打中，请将准星对准铁罐。'],
    clear:['Das Hafentor ist offen!','The harbour gate is open!','港口大门已开启！'],endHint:['Am Weststeg beginnt jetzt der Landweg zum Außenriff.','The land route to the outer reef starts at the west jetty.','现在可以从西码头走陆路前往外海礁群。'],
    warehouse:['Lagerauftrag · Zwei Stapel','Warehouse order · Two stacks','仓库任务 · 两摞铁罐'],
    warehouseGoal:['Neun Dosen über Bord','Nine tins overboard','让九个铁罐落水'],
    warehouseBrief:['Am Kai stehen zwei getrennte Stapel. Wähle, welche tragende Dose du zuerst triffst.','Two stacks stand apart on the quay. Choose which supporting tin to hit first.','码头上有两摞分开的铁罐。先选一个支撑上层的罐子。'],
    warehouseDone:['Beide Stellplätze sind frei.','Both loading bays are clear.','两个货位都清空了。'],
    classic:['Zum ersten Stapel','Back to the first stack','返回第一摞'],
    fell:['Über Bord','Overboard','已落水']
  };
  const id = name => document.getElementById(name);
  const canvas = id('fair');
  const ctx = canvas.getContext('2d');
  let warehouse = false;
  const boardId = () => warehouse ? 'dosenkai-lager' : 'dosenkai';
  const shelf = { left:260, right:640, y:358 };
  const diameter = 54, radius = diameter/2;
  const colors = ['#ce6341','#397e78','#bd9036','#397e78','#ce6341','#bd9036'];
  const symbols = ['★','◆','●','●','◆','★'];
  let tins, aim, aimY, shots, sunk, active, bag, elapsed, won, event, hit;
  let frame = 0, last = 0, bank = 0;
  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    tins = [];
    const stacks = warehouse ? [[362,3],[557,2]] : [[450,3]];
    for (const [center, rows] of stacks) {
      for (let row=0; row<rows; row++) {
        const count=rows-row;
        for (let col=0; col<count; col++) {
          tins.push({ x:center+(col-(count-1)/2)*diameter, y:shelf.y-radius-row*diameter*Math.sqrt(3)/2,
            vx:0,vy:0,angle:0,spin:0,sunk:false,index:tins.length });
        }
      }
    }
    aim=450; aimY=shelf.y-radius; shots=0; sunk=0; active=false; bag=null; won=false; elapsed=0; event='start';
    id('aim').value=50; render();
  }
  function updateAim(value, height = aimY) {
    aimY = Math.max(130, Math.min(425, height));
    aim = Math.max(shelf.left-30, Math.min(shelf.right+30,value));
    id('aim').value = Math.round(100*(aim-(shelf.left-30))/(shelf.right-shelf.left+60));
    draw();
  }
  function throwBall() {
    if (won || active) return;
    shots++; active=true; elapsed=0; hit=false; event='rolling'; bank=0;
    bag={x:aim, y:aimY, progress:0};
    last=performance.now(); render();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // Apply the same deterministic physics without the flight and splash animation.
      while (active) tick(1/120);
      render();
    } else frame=requestAnimationFrame(animate);
  }
  function impact(x, y) {
    const distance = tin => Math.hypot(tin.x - x, tin.y - y);
    const reachable = tins.filter(tin => !tin.sunk && distance(tin) < radius + 12);
    reachable.sort((a, b) => distance(a) - distance(b));
    const tin = reachable[0];
    if (!tin) return;
    hit=true;
    const sign = Math.abs(tin.x-450)>4 ? Math.sign(tin.x-450) : (x>tin.x ? -1 : 1);
    tin.vx+=sign*470; tin.vy-=150; tin.spin+=sign*3.2;
  }
  function physics(dt) {
    for (const tin of tins) {
      if (tin.sunk) continue;
      tin.vy+=640*dt;
      tin.x+=tin.vx*dt; tin.y+=tin.vy*dt; tin.angle+=tin.spin*dt;
    }
    // A circular collision hull lets the tins tumble and transfer a hit into the stack.
    for (let pass=0; pass<3; pass++) {
      for (let i=0; i<tins.length; i++) {
        const a=tins[i]; if (a.sunk) continue;
        for (let j=i+1; j<tins.length; j++) {
          const b=tins[j]; if (b.sunk) continue;
          const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
          if (d>=diameter || d===0) continue;
          const nx=dx/d, ny=dy/d, overlap=(diameter-d)/2;
          a.x-=nx*overlap; a.y-=ny*overlap; b.x+=nx*overlap; b.y+=ny*overlap;
          const rel=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
          if (rel>=0) continue;
          const impulse=-rel*.66;
          a.vx-=impulse*nx; a.vy-=impulse*ny; b.vx+=impulse*nx; b.vy+=impulse*ny;
          if (Math.abs(rel)>30) { a.spin=a.vx*.008; b.spin=b.vx*.008; }
        }
        if (a.x >= shelf.left && a.x <= shelf.right && a.y<=shelf.y+6 && a.y+radius>=shelf.y) {
          a.y=shelf.y-radius;
          if (a.vy>0) a.vy=a.vy>32 ? -a.vy*.14 : 0;
          if (pass===2) { a.vx*=Math.pow(.28,dt); a.spin*=Math.pow(.24,dt); }
        }
      }
    }
    for (const tin of tins) {
      if (!tin.sunk && tin.y-radius>shelf.y+12) { tin.sunk=true; sunk++; }
    }
  }
  function tick(dt) {
    elapsed+=dt;
    if (bag) {
      bag.progress+=dt*2.7;
      if (bag.progress>=1) { impact(bag.x, bag.y); bag=null; }
    }
    physics(dt);
    if (sunk===tins.length) {
      active=false; won=true; event='clear';
      station.finish(boardId(),shots,'dock');
      id('round-return').hidden=false;
      id('round-return').focus({preventScroll:true});
    } else if (elapsed>0.75 && !bag) {
      const falling = tins.some(t => !t.sunk && (t.x < shelf.left || t.x > shelf.right || Math.abs(t.vx)>6 || Math.abs(t.vy)>9));
      if (!falling || elapsed>7) {
        active=false; event=hit?'hit':'miss';
      }
    }
  }
  function animate(now) {
    bank+=Math.min(.13,(now-last)/1000); last=now;
    while (active && bank>=1/120) { tick(1/120); bank-=1/120; }
    render();
    if (active) frame=requestAnimationFrame(animate);
  }
  function shape(points,fill) {
    ctx.beginPath(); points.forEach(([x,y],i) => i?ctx.lineTo(x,y):ctx.moveTo(x,y)); ctx.closePath(); ctx.fillStyle=fill; ctx.fill();
  }
  function ellipse(x,y,rx,ry,fill) {
    ctx.beginPath(); ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2); ctx.fillStyle=fill; ctx.fill();
  }
  function draw() {
    const sky=ctx.createLinearGradient(0,0,0,570);
    sky.addColorStop(0,'#83bdc1'); sky.addColorStop(.46,'#fddeb1'); sky.addColorStop(.465,'#a4cfba'); sky.addColorStop(1,'#327f85');
    ctx.fillStyle=sky;ctx.fillRect(0,0,900,570);
    ellipse(730,137,46,46,'#ffe7a9');
    shape([[0,264],[0,212],[88,171],[185,212],[277,187],[379,228],[500,260]],'#8ea99a');
    shape([[475,262],[571,228],[654,234],[738,190],[850,227],[900,220],[900,267]],'#9fb5a0');
    // Far harbour, bobbing buoys and reflected light keep the foreground silhouette clear.
    for(let i=0;i<36;i++){const x=(i*163)%924,y=275+(i*37)%267;ctx.fillStyle=i%3?'#a6cfc0':'#eddaa0';ctx.fillRect(x,y,16+i%8*5,2);}
    ctx.strokeStyle='#526e65';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,21);ctx.quadraticCurveTo(450,125,900,21);ctx.stroke();
    for(let i=0;i<17;i++){const x=28+i*53,y=22+.00025*x*(900-x);shape([[x-12,y],[x+12,y+4],[x-3,y+28]],['#cb7956','#f0c974','#689b8e'][i%3]);}
    for(const x of [295,605]){ctx.fillStyle='#695b49';ctx.fillRect(x-9,shelf.y,18,89);ellipse(x,shelf.y+91,23,4,'#52918b');}
    shape([[shelf.left,shelf.y],[shelf.right,shelf.y],[shelf.right+10,shelf.y+10],[shelf.left-10,shelf.y+10]],'#efd19a');
    ctx.fillStyle='#865b3e';ctx.fillRect(shelf.left-10,shelf.y+10,shelf.right-shelf.left+20,17);
    for(const x of [279,620])ellipse(x,shelf.y+16,3,3,'#493f37');
    for(const t of tins){
      if(t.sunk)continue;
      ctx.save();ctx.translate(t.x,t.y);ctx.rotate(t.angle);
      const metal=ctx.createLinearGradient(-24,0,24,0);metal.addColorStop(0,'#a0aaa0');metal.addColorStop(.23,'#f3edde');metal.addColorStop(1,'#929b96');
      ctx.fillStyle=metal;ctx.fillRect(-24,-22,48,44);ellipse(0,21,24,5,metal);ellipse(0,-22,24,5,'#deded1');
      ctx.strokeStyle='#778579';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(0,-22,21,3.5,0,0,Math.PI*2);ctx.stroke();
      ctx.fillStyle=colors[t.index%colors.length];ctx.fillRect(-24,-13,48,26);
      ctx.fillStyle='#fff1cb';ctx.font='bold 20px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(symbols[t.index%symbols.length],0,1);
      ctx.restore();
    }
    if(!won){
      const reticleY=aimY;
      ctx.strokeStyle='#173e44';ctx.lineWidth=5;ctx.beginPath();ctx.arc(aim,reticleY,14,0,Math.PI*2);ctx.stroke();
      ctx.strokeStyle='#fff1aa';ctx.lineWidth=2;ctx.stroke();
      ctx.beginPath();ctx.moveTo(aim-22,reticleY);ctx.lineTo(aim-9,reticleY);ctx.moveTo(aim+9,reticleY);ctx.lineTo(aim+22,reticleY);ctx.stroke();
      if(bag){const p=bag.progress;const x=450+(bag.x-450)*p;const y=489+(bag.y-489)*p-140*Math.sin(Math.PI*p);ellipse(x,y,17-7*p,16-7*p,'#ad7149');ellipse(x-3,y-3,5,3,'#e5bf7d');}
    }
    // A toy fairground launcher sits on the counter, in front of the wooden shelf.
    shape([[0,528],[180,504],[335,530],[565,530],[710,506],[900,527],[900,570],[0,570]],'#775a46');
    ctx.fillStyle='#ba8c5c';ctx.fillRect(0,552,900,5);
    ctx.strokeStyle='#ad855b'; ctx.lineWidth=2;
    for (let x=35;x<900;x+=122) { ctx.beginPath();ctx.moveTo(x,539);ctx.quadraticCurveTo(x+28,536,x+72,538);ctx.stroke(); }
    const offset=(aim-450)*.09;
    ctx.save();ctx.translate(offset,0);
    ellipse(450,548,50,6,'#594e41');
    shape([[422,543],[426,518],[474,518],[479,543]],'#a25a39');
    ctx.fillStyle='#c48b51';ctx.fillRect(418,540,65,6);
    ctx.strokeStyle='#68483a';ctx.lineWidth=13;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(449,532);ctx.lineTo(450,515);ctx.lineTo(428,493);ctx.moveTo(450,515);ctx.lineTo(471,493);ctx.stroke();
    ctx.strokeStyle='#d5a467';ctx.lineWidth=7;ctx.stroke();
    ctx.strokeStyle='#5e4240';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(428,493);ctx.quadraticCurveTo(450,bag?490:512,471,493);ctx.stroke();
    if(!bag && !won){ellipse(450,499,9,8,'#b67d50');ellipse(448,496,3.8,2,'#e1bc81');}
    ctx.restore();
  }
  function render() {
    const t=station.text;
    document.title=t('title')+' · TheTwoKings'; id('cans').textContent=sunk+' / '+tins.length; id('throws').textContent=shots;
    id('objective').textContent=t(won?'clear':warehouse?'warehouseGoal':'goal');
    id('hint').textContent=t(won?(warehouse?'warehouseDone':'endHint'):'hint');
    document.querySelector('[data-word="brief"]').textContent=t(warehouse?'warehouseBrief':'brief');
    id('change-order').hidden=!won; id('change-order').textContent=t(warehouse?'classic':'warehouse');
    id('public-board').hidden=warehouse;
    const message = t(event)+(won?' · '+shots+' '+t('throws'):'');
    if(id('signal').textContent!==message) id('signal').textContent=message;
    id('signal').dataset.event=won?'won':event;
    id('round-return').hidden=!won; id('throw').disabled=active||won; id('aim').disabled=active||won;
    if(!active) station.renderScores(boardId(),'throws');
    draw();
  }
  id('change-order').onclick=()=>{warehouse=!warehouse;reset();canvas.focus();};
  id('aim').oninput=e=>updateAim(shelf.left-30+(shelf.right-shelf.left+60)*Number(e.target.value)/100);
  canvas.addEventListener('click',e=>{ if(active||won)return;const rect=canvas.getBoundingClientRect();updateAim((e.clientX-rect.left)*900/rect.width,(e.clientY-rect.top)*570/rect.height);throwBall();});
  canvas.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Enter'].includes(e.key))return;
    e.preventDefault(); if(active||won)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight') updateAim(aim+(e.key==='ArrowLeft'?-1:1)*12);
    else if(e.key==='ArrowUp'||e.key==='ArrowDown') updateAim(aim,aimY+(e.key==='ArrowUp'?-1:1)*12);
    else throwBall();
  };
  id('throw').onclick=throwBall; id('reset').onclick=reset;
  station.init(words,()=>{if(!tins) reset();else render();});
})();
