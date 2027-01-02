'use strict';
(function pasture(){
  const $ = id=>document.getElementById(id);
  const fees=[1,2,3,2], funds=7;
  const delta=n=>n>0?'+'+n:String(n);
  const sheet=$('sheet'), inside=$('inside');
  let herd, season, phase, pockets, selected, matches, previousBest=0;
  let farm, active, grazing;
  function show(title,html){
    $('heading').textContent=title;
    inside.innerHTML=html;
    if(!sheet.open) sheet.showModal();
    sheet.scrollTop=0;
    $('close').focus({preventScroll:true});
  }
  $('close').onclick=()=>sheet.close();
  sheet.addEventListener('close',()=>{ if(grazing!==active) look(active); });
  function look(cow){
    grazing=cow;
    const seed=herd.slice(1,cow.generation+1).reduce((a,c)=>a*5+c.sire.index+1,19);
    farm?.setCow(cow.generation,seed,cow.features);
    farm?.home();
  }
  function update(){
    $('season').textContent='Holstein · Saison '+season;
    $('tag').textContent=(active.generation?'Generation '+active.generation:'Stammkuh')+' · '+pockets+' Taler';
    $('animal').textContent=active.name;
    $('animal').setAttribute('aria-label',active.name+' im Stammbaum');
    const weak=active.scores.indexOf(Math.min(...active.scores));
    $('story').textContent=phase==='judge'?'Erste Laktation. Wo weicht die Tochter am meisten vom Ideal ab?':
      phase==='end'? (Math.min(...active.scores)>=goal?'Zuchtziel erreicht!':'Wie knackst du die 84?'):
      (active.generation===0?'Drei Generationen. Viermal 84 Punkte. ':'')+
      (active.scores[weak]<goal?traits[weak][0]+' stärken.':'Stärken erhalten.');
    $('act').textContent=phase==='judge'?'Tochter einstufen':phase==='end'?'Saisonbilanz':'Bullen wählen';
  }
  function begin(s){
    if(sheet.open) sheet.close();
    season=s; active=start(); herd=[active]; pockets=funds; phase='choose'; matches=0;
    look(active); update();
  }
  function pair(){
    if(phase!=='choose'||fees[selected]>pockets-(limit-active.generation-1)) return;
    pockets-=fees[selected];
    active=mate(active,bull(active.generation,selected),season);
    herd.push(active);
    phase='judge';
    sheet.close(); look(active); update();
  }
  function choose(){
    const available=pockets-(limit-1-active.generation);
    selected=0;
    show('Wer passt zu '+active.name+'?',`<p>Am Ende soll die dritte Tochter in jedem Bereich mindestens <b>${goal} Punkte</b> schaffen. Du hast <b>${pockets} Taler</b> für ${limit-active.generation} Anpaarung${active.generation===2?'':'en'}.</p>
      <div class="picks">${sires.map((s,i)=>`<button data-bull="${i}" ${fees[i]>available?'disabled':''}>${bull(active.generation,i).name}<small>${s[1]} · ${fees[i]} Taler</small></button>`).join('')}</div>
      <div id="forecast" aria-live="polite"></div><button id="pair" class="cta"></button>
      <small>Pro verbleibender Anpaarung bleibt mindestens ein Taler reserviert. Die Saison endet beim Neuladen.</small>`);
    function pick(i){
      selected=i;
      for(const b of inside.querySelectorAll('[data-bull]')) b.setAttribute('aria-pressed',String(+b.dataset.bull===i));
      const sire=bull(active.generation,i);
      const estimate=predict(active,sire);
      const margin=1+(100-sire.confidence)/10;
      $('forecast').innerHTML=`<div class="row"><b>Zuchtwerte</b><small>${sire.confidence} % Sicherheit</small></div>
        <table><thead><tr><th>Merkmal</th><th>${active.name}</th><th>${sire.name}</th><th>Tochter</th></tr></thead><tbody>${traits.map(([t],j)=>`<tr><td>${t}</td><td>${active.genes[j]}</td><td>${sire.genes[j]}</td><td class="${Math.abs(estimate[j]-120)<Math.abs(active.genes[j]-120)?'ok':'weak'}">${estimate[j]} ± ${margin}</td></tr>`).join('')}</tbody></table>
        <p class="tip">Im Spiel ist 120 das Zuchtideal. Grün zeigt, wo das Elternmittel näher herankommt. Die Tochter kann um bis zu ${margin} Punkte abweichen.</p>`;
      $('pair').textContent=active.name+' × '+sire.name+' · '+fees[selected]+' Taler';
    }
    inside.querySelectorAll('[data-bull]').forEach(b=>b.onclick=()=>pick(+b.dataset.bull));
    $('pair').onclick=pair;
    pick(selected);
  }
  function judge(){
    show(active.name+' einstufen',`<p>Vergleiche je zwei Merkmale. Wo ist die Summe der Abstände zum Ideal am größten?</p>
      <p class="tip">Skala 1–9 · <b>Ist</b> / Ideal. Bei Gleichstand zählt jeder der schwächsten Bereiche.</p>
      ${traits.map(([t,...list],i)=>`<button data-grade="${i}"><span class="row">${t}<small>auswählen</small></span>${list.map(([name,ideal],j)=>`<span class="row"><small>${name}</small><span><b>${active.features[i][j]}</b> / ${ideal}</span></span>`).join('')}</button>`).join('')}`);
    for(const b of inside.querySelectorAll('[data-grade]')) b.onclick=()=>{
      if(phase!=='judge')return;
      const i=+b.dataset.grade;
      const correct=active.scores[i]===Math.min(...active.scores);
      if(correct)matches++;
      phase=active.generation===limit?'end':'choose';
      update();
      report(correct);
    };
  }
  function compare(a,b){
    return `<table><thead><tr><th>Einstufung</th><th>${a.name}</th><th>${b.name}</th><th>Änderung</th></tr></thead><tbody>${traits.map(([t],i)=>`<tr><td>${t}</td><td>${a.scores[i]}</td><td class="${b.scores[i]>=goal?'ok':'weak'}">${b.scores[i]}</td><td>${delta(b.scores[i]-a.scores[i])}</td></tr>`).join('')}</tbody></table>`;
  }
  function report(correct){
    const end=phase==='end', before=herd.at(-2), low=Math.min(...active.scores);
    const weak=traits.filter((_,i)=>active.scores[i]===low).map(t=>t[0]).join(' und ');
    const forecast=predict(before,active.sire);
    const shift=forecast.map((v,i)=>active.genes[i]-v);
    const j=shift.reduce((best,n,i)=>Math.abs(n)>Math.abs(shift[best])?i:best,0);
    if(end)previousBest=Math.max(previousBest,low);
    show(end?(low>=goal?'Zuchtziel erreicht!':'Saison beendet'):active.name+' · '+(correct?'Volltreffer!':'Eingestuft'),`
      <small>${matches} von ${active.generation} Tipps richtig · ${pockets} Taler übrig</small>
      <p>${correct===undefined?'':correct?'Gut erkannt! ':'Knapp daneben. '}Am niedrigsten liegen <b>${weak}</b> mit ${low} Punkten. Für jeden Schritt vom Ideal gehen von 90 Punkten drei ab.</p>
      ${compare(end?herd[0]:before,active)}
      <p class="tip"><b>${traits[j][0]} vererbt</b><br>Das Elternmittel lag bei ${forecast[j]}. ${active.name} hat den Zuchtwert ${active.genes[j]} (${delta(shift[j])}). Die Einstufung ergibt sich separat aus zwei sichtbaren Merkmalen.</p>
      ${end?`<b>Beste Mindestpunktzahl in dieser Sitzung · ${previousBest}</b><button class="cta" id="replay">Andere Linie versuchen</button><button id="seasonNext">Saison ${season===1?2:1} spielen</button>`:`<button id="continue" class="cta">Mit ${active.name} zur Weide</button>`}
      <button id="ancestry">Stammbaum ansehen</button>`);
    $('ancestry').onclick=()=>pedigree(active);
    if(end){
      $('replay').onclick=()=>begin(season);
      $('seasonNext').onclick=()=>begin(3-season);
    }else $('continue').onclick=()=>sheet.close();
  }

  function pedigree(cow){
    const ungraded=phase==='judge'&&cow===active;
    look(cow);
    const branch=c=>c.sire?`<div class="branch">
      <button data-mother="${c.generation-1}">${c.mother}<small>Mutter</small></button>
      <span>${c.sire.name}<small>Vater · ${c.sire.focus}</small></span></div>`:'<small>Alma ist die Gründerin der Linie.</small>';
    show(cow.name+' · Stammbaum',`
      <div class="row"><small>${cow.generation?'Generation '+cow.generation:'Stammkuh'}</small><small>Holstein</small></div>
      ${branch(cow)}
      ${cow!==active?`<button id="child">Tochter ${herd[cow.generation+1].name} →</button>`:''}
      <table><thead><tr><th>Merkmal</th><th>Zuchtwert</th><th>Einstufung</th></tr></thead><tbody>${traits.map(([t],i)=>`<tr><td>${t}</td><td>${cow.genes[i]}</td><td>${ungraded?'offen':cow.scores[i]}</td></tr>`).join('')}</tbody></table>
      <details><summary>Alle acht Merkmale · Ist / Ideal</summary>${traits.map((t,i)=>t.slice(1).map(([m,v],j)=>`<p class="row"><span>${m}</span><b>${cow.features[i][j]} / ${v}</b></p>`).join('')).join('')}</details>
      <strong>Alle Generationen</strong>
      ${herd.map(c=>`<button data-cow="${c.generation}" aria-pressed="${c===cow}"><span class="row"><b>${c.name}</b><small>${c.generation?c.mother+' × '+c.sire.name:'Stammkuh'}</small></span></button>`).join('')}
      <button id="resume" class="cta">Zurück zu ${active.name}</button>`);
    for(const b of inside.querySelectorAll('[data-cow],[data-mother]')) b.onclick=()=>pedigree(herd[Number(b.dataset.cow??b.dataset.mother)]);
    if($('child')) $('child').onclick=()=>pedigree(herd[cow.generation+1]);
    $('resume').onclick=()=>sheet.close();
  }
  function options(){
    show('Hof am Deich',`<p><b>Ziel</b> · Jede der vier Einstufungen der dritten Tochter muss mindestens 84 erreichen. Deine Tipps werden getrennt gezählt.</p>
      <p>Wähle die Bullen mit sieben Talern. Nach jeder Anpaarung springst du bis zur ersten Laktation der Tochter. Dann kannst du sie beurteilen.</p>
      <p>Tippe auf die Kuh für den Stammbaum. Ziehe für den Blickwinkel, gehe mit den Pfeilen oder WASD. ◎ bringt dich zur Kuh zurück.</p>
      <small>Fiktives Spielmodell. Die 3D-Form ist stilisiert. Für die Bewertung gelten die angezeigten Merkmale. Die Sitzung endet beim Wechsel zur klassischen Ansicht oder Neuladen.</small>
      <button id="restart">Saison neu beginnen</button><a href="../">Klassische Zuchtansicht öffnen</a>`);
    $('restart').onclick=()=>{
      show('Zurück zu Alma?',`<p>Die aktuelle Linie und der Fortschritt in dieser Runde gehen verloren.</p><button class="cta" id="confirm">Neu beginnen</button><button id="cancel">Abbrechen</button>`);
      $('confirm').onclick=()=>begin(season);
      $('cancel').onclick=()=>sheet.close();
    };
  }
  $('book').onclick=$('animal').onclick=()=>pedigree(active);
  $('options').onclick=options;
  $('act').onclick=()=>({choose,judge,end:report})[phase]();
  const fallback=()=>{
    $('offline').hidden=false;
    $('walk').hidden=true;
    $('world').hidden=true;
    farm=null;
  };
  farm=window.TTKFarm?.mount($('world'),()=>{if(!sheet.open)pedigree(active);});
  if(!farm) fallback();
  $('home').onclick=()=>farm?.home();
  for(const b of document.querySelectorAll('[data-dir]')){
    const dir=b.dataset.dir;
    const stop=()=>farm?.walk(dir,false);
    b.onpointerdown=e=>{
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      farm?.walk(dir,true);
    };
    b.onpointerup=b.onpointercancel=b.onlostpointercapture=b.onblur=stop;
    b.onkeydown=e=>{
      if(e.key===' '||e.key==='Enter'){e.preventDefault();farm?.walk(dir,true);}
    };
    b.onkeyup=stop;
  }
  begin(1);
})();
