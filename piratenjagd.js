/* TheTwoKings pirate-game vertical slice. Local assets only. */
(()=>{'use strict';
const $=id=>document.getElementById(id),WIDTH=1440,HEIGHT=810,FLOOR=655,TARGET_Y=FLOOR-117,BODY_RADIUS=62,NET_WIDTH=185,NET_START=165;
const plainNet={width:NET_WIDTH, gravity:1250, drift:0, strands:7, color:0xe2c48a, name:'Netz'};
const knotNet={width:146, gravity:1590, drift:0, strands:11, color:0xe4cba3, name:'Knotennetz'};
const sailNet={width:224, gravity:930, drift:54, strands:4, color:0x8ddcd7, name:'Segelnetz'};
let sceneRef=null,muted=true,debug=false,gameState='loading';const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
function announce(message,ms=1100){$('feedback').textContent=message;clearTimeout(announce.timer);announce.timer=setTimeout(()=>$('feedback').textContent='',ms)}
function setState(state){gameState=state;document.querySelectorAll('[data-net]').forEach(b=>b.disabled=state!=='playing');$('pause').disabled=!['playing','paused'].includes(state)}
if(typeof Phaser==='undefined'){$('start').textContent='Spiel konnte nicht geladen werden';$('intro').insertAdjacentHTML('beforeend','<p class="loading-error">Bitte Seite erneut laden.</p>');return}
class PirateScene extends Phaser.Scene{
 constructor(){super('PirateDeck');this.nets=[];this.round=0;this.caught=0;this.shots=0;this.grazes=0;this.elapsed=0;this.simTime=0;this.accumulator=0;this.cooldown=0;this.running=false;this.vx=175;this.x=250;this.dir=1;this.pointerSlot=-1}
 preload(){this.load.image('deck','game-assets/pirate-deck.png');this.load.spritesheet('dino','game-assets/dino-run.png',{frameWidth:768,frameHeight:512});for(const n of ['rope','catch','miss','ocean'])this.load.audio(n,'game-assets/'+n+'.wav');this.load.on('loaderror',f=>{this.assetError=true;$('start').textContent='Eine Spieldatei fehlt — bitte neu laden';console.error('Missing game asset:',f.key)})}
 create(){sceneRef=this;this.add.image(WIDTH/2,HEIGHT/2,'deck').setDisplaySize(WIDTH,HEIGHT);this.add.rectangle(0,0,WIDTH,80,0x140d05,.12).setOrigin(0);this.shadow=this.add.ellipse(this.x,FLOOR-3,265,27,0x23180e,.3);this.sprite=this.add.sprite(this.x,FLOOR,'dino',0).setOrigin(.5,.9).setDisplaySize(430,287).setDepth(3);this.anims.create({key:'run',frames:this.anims.generateFrameNumbers('dino',{start:0,end:3}),frameRate:9,repeat:-1});this.sprite.play('run');this.sprite.anims.pause();this.sprite.setAlpha(.8);this.netGraphics=this.add.graphics().setDepth(5);this.cageGraphics=this.add.graphics().setDepth(6);this.debugGraphics=this.add.graphics().setDepth(6);this.particles=[];this.fx=this.add.graphics().setDepth(7);this.targetGlow=this.add.ellipse(this.x,TARGET_Y,130,85,0x94d68c,.12).setDepth(4).setVisible(false);
  [235,478,720,962,1205].forEach((x,i)=>this.nets.push({x,y:NET_START,previousY:NET_START,vy:0,status:'ready',cooldown:0,evaluated:false,index:i,anchor:x,kind:plainNet}));
  this.input.on('pointerdown',p=>{if(gameState!=='playing')return;const n=this.nets.find(n=>n.status==='ready'&&Math.abs(n.x-p.x)<110&&p.y<315);if(n)this.drop(n.index)});this.input.on('pointermove',p=>{this.pointerSlot=this.nets.findIndex(n=>Math.abs(n.x-p.x)<110&&p.y<315)});this.input.keyboard.on('keydown',e=>{if(document.querySelector('#ttk-ranking[open]')||e.repeat||e.target?.closest?.('#pirate-traces, .pirate-finish-trace'))return;if(/^[1-5]$/.test(e.key))this.drop(Number(e.key)-1);if(e.key.toLowerCase()==='p'||e.key==='Escape')togglePause()});
  this.ocean=this.sound.add('ocean',{loop:true,volume:.2});this.sfx={rope:this.sound.add('rope',{volume:.42}),catch:this.sound.add('catch',{volume:.55}),miss:this.sound.add('miss',{volume:.28})};this.sound.mute=muted;this.drawNets();if(!this.assetError){$('start').disabled=false;$('start').textContent='Leinen los — spielen ↗';setState('ready')}
 }
 begin(expert=false){this.expert=expert;
  for(const net of this.nets){
   net.kind=expert?(net.index%2===0?knotNet:sailNet):plainNet;
   net.x=net.anchor;
   const trigger=document.querySelector('[data-net="'+net.index+'"]');
   trigger.querySelector('span').textContent=net.kind.name;
   const flag=this.drift(net);
   trigger.querySelector('.wind-arrow')?.remove();
   if(flag){
    const arrow=document.createElement('small');
    arrow.className='wind-arrow';
    arrow.textContent=flag>0?' →':' ←';
    trigger.append(arrow);
   }
   trigger.removeAttribute('aria-label');
  }
  $('switch-mode').textContent=expert?'Zur klassischen Runde':'Segelmacher spielen';
  this.cageGraphics.clear();this.cageStart=null;this.nets.forEach(n=>Object.assign(n,{y:NET_START,vy:0,status:'ready',cooldown:0,evaluated:false}));this.round=0;this.caught=0;this.shots=0;this.grazes=0;this.elapsed=0;this.simTime=0;this.accumulator=0;this.cooldown=0;this.x=250;this.vx=175;this.dir=1;this.running=true;this.sprite.setAlpha(1).setTint(0xffffff).setAngle(0).setScale(430/768).play('run');this.sprite.setDisplaySize(430,287);this.targetGlow.setVisible(false);$('intro').classList.add('hidden');$('finish-panel').classList.add('hidden');$('pause-panel').classList.add('hidden');$('catches').textContent='0 / 3';$('phase').textContent=(expert?'Knotennetz fällt schnell · Segelnetz driftet':'Fang den Rumpf');$('clock').textContent='0:00';setState('playing');if(!muted&&!this.ocean.isPlaying)this.ocean.play();announce('VORAUSSCHAUEN. LOSLASSEN.',1400)}
 drop(index){const n=this.nets[index];if(gameState!=='playing'||this.cooldown>0||!n||n.status!=='ready')return;n.status='falling';n.x=n.anchor;n.y=NET_START;n.previousY=NET_START;n.vy=70;n.evaluated=false;this.shots++;this.sfx.rope.play();$('feedback').textContent='';this.updateButtons()}
 updateButtons(){this.nets.forEach(n=>{const btn=document.querySelector('[data-net="'+n.index+'"]');btn.disabled=gameState!=='playing'||n.status!=='ready'||this.cooldown>0;btn.title=n.status==='ready'?'Netz auslösen':'Crew lädt nach'})}
 step(dt){this.simTime+=dt;this.elapsed+=dt;const previousX=this.x;if(this.cooldown>0){this.cooldown-=dt;if(this.cooldown<=0&&this.caught<3){this.x=this.dir===1?250:1190;this.vx=this.dir*(175+this.caught*45);this.sprite.clearTint().setAngle(0).setAlpha(1).play('run');this.targetGlow.setVisible(false);this.nets.forEach(n=>Object.assign(n,{status:'ready',x:n.anchor,y:NET_START,vy:0,evaluated:false}));this.updateButtons()}}else{const wanted=(175+this.caught*45)*this.dir;this.vx+=(wanted-this.vx)*Math.min(1,dt*7);this.x+=this.vx*dt;if(this.x>1160){this.dir=-1;this.x=1160}else if(this.x<280){this.dir=1;this.x=280}}
  for(const n of this.nets){if(n.status==='cooldown'){n.cooldown-=dt;if(n.cooldown<=0){n.status='ready';n.x=n.anchor;n.y=NET_START;this.updateButtons()}}if(n.status!=='falling')continue;const before={x:n.x,y:n.y};n.vy+=n.kind.gravity*dt;n.y+=n.vy*dt;n.x+=this.drift(n)*dt;
   if(!n.evaluated){const result=CapturePhysics.crossing(before,{x:n.x,y:n.y},previousX,this.x,TARGET_Y,n.kind.width,BODY_RADIUS);if(result){n.evaluated=true;if(result.kind==='catch'&&this.cooldown<=0){this.capture(n,result);break}if(result.kind==='graze'){this.grazes++;announce('KNAPP DANEBEN — RUMPF ZENTRIEREN',1200)}}}
   if(n.y>FLOOR+25){n.status='cooldown';n.cooldown=1.2;if(!n.evaluated||this.cooldown<=0){this.sfx.miss.play();if(!$('feedback').textContent)announce('DIE CREW LÄDT NACH',750)}this.burst(n.x,FLOOR,12,0xc6a26b);this.updateButtons()}
  }
  for(const p of this.particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=250*dt}this.particles=this.particles.filter(p=>p.life>0);
 }
 capture(net,result){net.status='caught';net.y=TARGET_Y;this.caught++;this.cooldown=1.15;this.dir*=-1;this.sprite.anims.pause();this.sprite.setTint(0xe6d6a2);this.sfx.catch.play();this.burst(result.bodyX,TARGET_Y,28,0xf8d38c);this.targetGlow.setPosition(this.x,TARGET_Y).setVisible(true);if(!reduceMotion)this.cameras.main.shake(100,.002);this.tweens.add({targets:this.sprite,angle:-4,duration:90,yoyo:true,repeat:1});$('catches').textContent=this.caught+' / 3';$('phase').textContent=this.caught===3?'Die Crew hat es geschafft!':'Nächster Ausbruch';announce(this.caught===3?'DECK GESICHERT!':'SAUBERER FANG!',1000);this.updateButtons();if(this.caught===3){this.cageStart=this.simTime;const finishTimer=this.time.delayedCall(1150,()=>this.finish());this.finishTimer=finishTimer}}
 burst(x,y,count,color){for(let i=0;i<count;i++){const angle=i/count*Math.PI*2;this.particles.push({x,y,vx:Math.cos(angle)*(80+Math.random()*90),vy:Math.sin(angle)*90-70,life:.5+Math.random()*.4,max:.9,color})}}
 finish(){if(gameState==='ready')return;this.running=false;setState('finished');window.TTKSeaMap?.complete('pirate');if(!this.expert)window.TTKLeaderboard?.finish('piratenjagd',Math.round(this.elapsed*1000));$('finish-panel').classList.remove('hidden');$('result').textContent='Drei Fänge in '+format(this.elapsed)+'.';$('result-details').textContent=this.shots+' Netze ausgelöst · '+this.grazes+' Streifer · '+Math.round(3/Math.max(3,this.shots)*100)+' % Fangquote';$('again').focus()}
 drawCage(){
  const graphics=this.cageGraphics;
  const elapsed=this.simTime-this.cageStart;
  const travel=reduceMotion?1:Math.min(1,elapsed/.62);
  const close=reduceMotion?1:Math.min(1,Math.max(0,(elapsed-.65)/.38));
  const destination=this.x-185;
  const origin=this.x<WIDTH/2?-390:WIDTH+20;
  const left=destination+(origin-destination)*(1-travel)**2;
  const top=FLOOR-249, width=370, height=236;
  graphics.clear();
  graphics.fillStyle(0x261d1b,1);
  for(const axle of [left+52,left+width-52]){
   graphics.fillCircle(axle,FLOOR-2,18);
   graphics.lineStyle(4,0xb6aaa0,1);
   graphics.strokeCircle(axle,FLOOR-2,13);
  }
  graphics.fillStyle(0x6a462e,1);
  graphics.fillRoundedRect(left-8,top+height,width+16,15,4);
  graphics.lineStyle(9,0x443b33,1);
  graphics.strokeRect(left,top,width,height);
  graphics.lineStyle(3,0xbaaa8b,1);
  graphics.strokeRect(left+3,top+3,width-6,height-6);
  // The guillotine gate slides down after the cart reaches the dinosaur.
  const gateBottom=top+height*close;
  graphics.lineStyle(5,0x847b69,1);
  for(let offset=26;offset<width;offset+=32){
   graphics.lineBetween(left+offset,top,left+offset,gateBottom);
  }
  graphics.lineStyle(7,0x554838,1);
  graphics.lineBetween(left,gateBottom,left+width,gateBottom);
  if(close>0)this.targetGlow.setVisible(false);
  if(!reduceMotion && elapsed>.4 && elapsed<.8){
   this.sprite.y-=Math.sin(Math.PI*(elapsed-.4)/.4)*32;
  }
 }
 drift(net){return net.kind.drift*(net.index===1?1:-1)}
 drawNets(){const g=this.netGraphics;g.clear();for(const n of this.nets){if(n.status==='cooldown')continue;const caught=n.status==='caught',w=caught?240:n.kind.width,h=caught?175:126,x=n.x-w/2,y=n.y-h/2;if(n.status==='ready'){g.lineStyle(3,0x81603b,1);g.lineBetween(n.x,16,n.x,y);g.fillStyle(0x432716);g.fillCircle(n.x,45,13);g.lineStyle(2,0xdab47a);g.strokeCircle(n.x,45,13);
    if(n.kind.drift){const tip=n.x+Math.sign(this.drift(n))*40;g.fillStyle(n.kind.color,1);g.fillTriangle(n.x,60,tip,69,n.x,78)}
   }g.fillStyle(0xa18753,caught?.12:.06);g.fillRoundedRect(x,y,w,h,12);g.lineStyle(4,0x35210e,.6);g.strokeRoundedRect(x+2,y+3,w,h,10);g.lineStyle(2,n.kind.color,1);g.strokeRoundedRect(x,y,w,h,10);g.lineStyle(1.5,0xc6ab79,.8);for(let i=1;i<n.kind.strands;i++)g.lineBetween(x+i*w/n.kind.strands,y,x+i*w/n.kind.strands,y+h);for(let i=1;i<5;i++)g.lineBetween(x,y+i*h/5,x+w,y+i*h/5);g.fillStyle(0x7c7c75);for(const px of [x,x+w]){g.fillCircle(px,y+h,9);g.fillStyle(0xd6d5b1,.8);g.fillCircle(px-2,y+h-3,3)}if(n.status==='ready'&&this.pointerSlot===n.index){g.lineStyle(2,0xffedb4,.35);g.strokeRoundedRect(x-7,y-7,w+14,h+14,15)}}}
 update(_time,delta){if(gameState==='playing'){this.accumulator+=Math.min(delta/1000,.1);let iterations=0;while(this.accumulator>=1/120&&iterations<12){this.step(1/120);this.accumulator-=1/120;iterations++}this.sprite.setPosition(this.x,FLOOR+(!reduceMotion&&this.cooldown<=0?Math.sin(this.simTime*18)*3:0)).setFlipX(this.vx<0);this.shadow.setPosition(this.x,FLOOR-3).setAlpha(this.cooldown>0?.3:.22+Math.abs(Math.sin(this.simTime*18))*.06);$('clock').textContent=format(this.elapsed);this.drawNets();if(this.cageStart!=null)this.drawCage()}
  this.fx.clear();for(const p of this.particles){this.fx.fillStyle(p.color,Math.max(0,p.life/p.max));this.fx.fillCircle(p.x,p.y,3)}this.debugGraphics.clear();if(debug&&['playing','paused'].includes(gameState)){const g=this.debugGraphics;g.lineStyle(3,0x99ef91,.9);g.strokeEllipse(this.x,TARGET_Y,BODY_RADIUS*2,85);g.lineStyle(1,0x99ef91,.7);g.lineBetween(this.x-BODY_RADIUS,TARGET_Y,this.x+BODY_RADIUS,TARGET_Y);g.fillStyle(0x99ef91,.09);g.fillEllipse(this.x,TARGET_Y,BODY_RADIUS*2,85)}
 }
}
function format(s){return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')}
function togglePause(){if(!sceneRef)return;if(gameState==='playing'){setState('paused');sceneRef.scene.pause();$('pause-panel').classList.remove('hidden')}else if(gameState==='paused'){setState('playing');sceneRef.scene.resume();$('pause-panel').classList.add('hidden');sceneRef.updateButtons()}}
const game=new Phaser.Game({type:Phaser.AUTO,parent:'game',width:WIDTH,height:HEIGHT,backgroundColor:'#28190e',antialias:true,transparent:false,scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:PirateScene,audio:{disableWebAudio:false},fps:{target:60}});
$('start').onclick=$('again').onclick=$('restart-pause').onclick=()=>{if(sceneRef){sceneRef.finishTimer?.remove(false);sceneRef.scene.resume();sceneRef.begin(sceneRef.expert)}};$('switch-mode').onclick=()=>sceneRef?.begin(!sceneRef.expert);$('pause').onclick=$('resume').onclick=togglePause;document.querySelectorAll('[data-net]').forEach(b=>b.onclick=()=>sceneRef?.drop(Number(b.dataset.net)));$('debug').onclick=()=>{debug=!debug;$('debug').setAttribute('aria-pressed',String(debug));$('debug').textContent=debug?'Trefferzone ausblenden':'Trefferzone zeigen'};$('sound').onclick=()=>{muted=!muted;game.sound.mute=muted;$('sound').setAttribute('aria-pressed',String(!muted));$('sound').textContent=muted?'Ton aus':'Ton an';if(!muted&&sceneRef&&!sceneRef.ocean.isPlaying)sceneRef.ocean.play()};$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{announce('Vollbild wird von diesem Browser nicht unterstützt.')}};document.addEventListener('visibilitychange',()=>{if(document.hidden&&gameState==='playing')togglePause()});
})();
