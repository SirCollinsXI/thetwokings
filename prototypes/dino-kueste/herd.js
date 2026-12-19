/* Each successful rescue appends one birth. Replay the compact birth records
   from the founder seed so retries and reloads keep the same egg and family.
   Version 1 of the generator is part of the save format. */
(() => {
 'use strict';
 const originals=[
  ['Mira',0,'#1da796','#56ccaa',50,50],
  ['Saphir',1,'#4174bf','#78cede',85,50],
  ['Bernstein',2,'#c25b34','#ffa54c',50,85]
 ];
 const starts=['Ko','Fi','Ra','Ma','Su','Li','Yu','No','Ta','Mo','Ki','Lu','Pa','Ze','To','Na','Vi','Jo','Se','Ka'];
 const ends=['mi','ro','na','ki','lo','ra','vi','jo','ko','mo','ri','ya','to','nu','la','ma','bo','si','ka','po'];
 const wild=[['#2674aa','#ffd77b'],['#b7495d','#fec4a7'],['#37756b','#e2f579'],['#7456ab','#f2a6ca'],['#d77b32','#bedf79'],['#489c9e','#f6e5ab'],['#4d71ac','#91f2d5'],['#b44b30','#ffb46e']];
 const gems=[['#603bb0','#ffc967'],['#0b6380','#99ffec'],['#b34486','#fff094'],['#3756a2','#ffa3ce']];
 const stars=[['#272956','#ffdb71'],['#b9ebee','#9b55d3'],['#9b253d','#ffe777']];
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<max;
 function randomFor(seed,n){
   let word=(seed^Math.imul(n,0x9e3779b1))>>>0||1;
   return ()=>{word^=word<<13;word^=word>>>17;word^=word<<5;return (word>>>0)/4294967296};
 }
 // Separate draw from the v1 coat and traits. The three founders guarantee
 // a compatible starting pair. After that each birth has two equal outcomes.
 function birthSex(seed,id){
   if(id<3)return 'fmf'[id];
   let x=seed^Math.imul(id+1,0x9e3779b9);
   x=Math.imul(x^(x>>>16),0x85ebca6b);
   x=Math.imul(x^(x>>>13),0xc2b2ae35);
   return ((x^(x>>>16))&1)?'m':'f';
 }
 // Before sex was introduced, the same animal could be paired with either
 // parent of a third one. Keep every historical birth even in an odd cycle.
 // Start from the fixed founders, then the earliest member of each component.
 // Visit once, so conflicts never flip an assignment or change a pedigree.
 function assignExisting(list,sexes){
   if(typeof sexes==='string'&&/^[fm]+$/.test(sexes)){
     for(let id=3;id<Math.min(list.length,sexes.length);id++)list[id].sex=sexes[id];
     return;
   }
   const mates=new Map();
   for(const {parents} of list)for(const id of parents){
     if(!mates.has(id))mates.set(id,new Set());
     mates.get(id).add(id===parents[0]?parents[1]:parents[0]);
   }
   const seen=new Set([0,1,2]),queue=[...seen];
   for(let id=0;id<list.length;id++){
     if(!seen.has(id)&&mates.has(id)){seen.add(id);queue.push(id)}
     while(queue.length){
       const first=queue.pop();
       for(const second of mates.get(first)||[]){
         if(seen.has(second))continue;
         list[second].sex=list[first].sex==='m'?'f':'m';
         seen.add(second);
         queue.push(second);
       }
     }
   }
 }
 function tint(a,b,f){
   let out='#';
   for(let p=1;p<7;p+=2)out+=Math.round(parseInt(a.slice(p,p+2),16)*(1-f)+parseInt(b.slice(p,p+2),16)*f).toString(16).padStart(2,'0');
   return out;
 }
 class Herd {
   constructor(profile={}){
     const old=profile.herd?.v===1?profile.herd:{};
     this.seed=valid(old.seed,4294967296)?old.seed:Math.floor(Math.random()*4294967296);
     this.log=[];
     this.list=[];
     this.limit=6;
     this.all=old.all!==false;
     this.pair=[];
     this.reward=0;
     const log=Array.isArray(old.log)?old.log:[];
     const count=Math.max(log.length,valid(profile.hatches,100)?profile.hatches:0);
     for(let id=0;id<=count;id++){
       const row=log[id-1];
       // Replay with original validity rules, even if a historical pairing
       // could not be selected now.
       let parents=[];
       if(id>0&&Array.isArray(row)){
         const [a,b,tier]=row;
         if(valid(a,id)&&valid(b,id)&&a!==b&&Math.max(a,b)<=id-4&&this._unrelated(a,b))parents=[a,b];
         if(valid(tier,3))this.reward=tier;
       }
       this.list.push(this._create(id,clamp((count-id+1)/4,.25,1),parents));
       if(id)this.log.push(this._record(parents));
       this.reward=0;
     }
     assignExisting(this.list,old.sexes);
     this.mount=valid(old.mount,this.list.length)?old.mount:valid(profile.genes,Math.min(count+1,3))?profile.genes:0;
     this.pin=old.pin??null;
     if(Array.isArray(old.pair)&&old.pair.length===2){
       const legacy=old.legacyEgg,once=Array.isArray(legacy)&&legacy[0]===this.list.length&&
         legacy[1]===old.pair[0]&&legacy[2]===old.pair[1];
       if(this.compatible(...old.pair))this.pair=old.pair;
       else if((old.sexes===undefined||once)&&this._eligible(...old.pair)){
         // Honor a single, previously committed egg. This pair is never an
         // eligible suggestion and can't be selected again after hatching.
         this._legacyPair=Object.freeze(old.pair.slice());
       }
     }
     this.reward=valid(old.reward,3)?old.reward:0;
     this.normalize();
   }
   _record(parents){return parents.length||this.reward?[parents[0]??null,parents[1]??null,this.reward]:0}
   _create(id,growth,pair=this.legacyPair||this.pair,reward=this.reward,trace=null){
     const parents=pair.slice();
     const sex=this.list[id]?.sex??birthSex(this.seed,id);
     if(!parents.length&&id<3&&!reward){
       const [name,genes,color,accent,stamina,balance]=originals[id];
       return {id,name,sex,genes,color,accent,stamina,balance,parents,growth:id?growth:1,mark:0,rarity:0,generation:1};
     }
     const rand=randomFor(this.seed,id),pick=items=>items[Math.floor(rand()*items.length)];
     const [a,b]=parents.map(p=>this.list[p]);
     // Replay a hatch for the studbook with exactly the original v1 draws.
     // Zero marks and genes use a fallback, so these have no direct donor.
     const inherit=key=>{
       const donor=pick([a,b]);
       if(trace&&donor[key])trace[key]=donor.id;
       return donor[key];
     };
     const generation=a?Math.max(a.generation,b.generation)+1:1;
     const luck=rand()+.025*((a?.rarity||0)+(b?.rarity||0));
     const rarity=Math.max(reward,luck>.982?2:luck>.855?1:0);
     const palette=pick([wild,gems,stars][rarity]);
     const mark=a&&rand()<.7?inherit('mark')||1:1+Math.floor(rand()*3);
     const genes=a?inherit('genes')||pick([1,2]):1+(id+1)%2;
     const trait=(k,favored)=>clamp(Math.round(a?
       (a[k]+b[k])/2+(rand()-.4)*18+rarity*3:
       (favored?69:44)+rand()*20+rarity*4),35,100);
     const stamina=trait('stamina',genes===1), balance=trait('balance',genes===2);
     // Coat takes both base colors. A rare accent remains visible after a cross.
     const color=a?tint(tint(a.color,b.color,.28+.44*rand()),palette[0],rarity?.5:.15):tint(palette[0],pick(wild)[0],rand()*.23);
     const accent=a?tint(inherit('accent'),palette[1],rarity?.88:.26):palette[1];
     const slot=((id-3)*73+(this.seed%400)+400)%400;
     const name=id<3?originals[id][0]:starts[slot%20]+ends[Math.floor(slot/20)]+(id>=403?' '+Math.floor((id-3)/400+1):'');
     return {id,name,sex,genes,color,accent,stamina,balance,parents,growth,mark,rarity,generation};
   }
   _unrelated(a,b){
     const parents=this.list[a].parents;
     if(parents.some(p=>this.list[b].parents.includes(p)))return false;
     const older=Math.min(a,b),seen=new Set(),pending=[Math.max(a,b)];
     while(pending.length){
       const id=pending.pop();
       if(id===older)return false;
       if(seen.has(id)||id<older)continue;
       seen.add(id);
       pending.push(...this.list[id].parents);
     }
     return true;
   }
   _eligible(a,b){
     return valid(a,this.list.length)&&valid(b,this.list.length)&&a!==b&&
       this.list[a].growth===1&&this.list[b].growth===1&&this._unrelated(a,b);
   }
   compatible(a,b){
     return this._eligible(a,b)&&this.list[a].sex!==this.list[b].sex;
   }
   get pair(){return this._pair}
   get legacyPair(){return this._legacyPair}
   set pair(ids){
     if(!Array.isArray(ids)||ids.length&&!(ids.length===2&&this.compatible(...ids)))return;
     this._pair=Object.freeze(ids.slice());
     this._legacyPair=null;
   }
   normalize(){
     if(!valid(this.mount,this.list.length))this.mount=0;
     if(this.pin===this.mount||!valid(this.pin,this.list.length))this.pin=null;
     if(this.pair.length&&!this.compatible(...this.pair))this.pair=[];
   }
   egg(){return this._create(this.list.length,.25)}
   rescue(nextReward=0){
     const child=this.egg();
     for(const member of this.list.slice(-3))member.growth=Math.min(1,member.growth+.25);
     this.log.push(this._record(child.parents));
     this.list.push(child);
     this.pair=[];
     this.reward=valid(nextReward,3)?nextReward:0;
     return child;
   }
   companions(round=0){
     const fixed=this.pin===null?[]:[this.list[this.pin]];
     if(!this.all)return fixed;
     const other=this.list.filter(d=>d.id!==this.mount&&d.id!==this.pin);
     // Keep Mira in the group. Cycle the rest in field parties on later rides.
     if(other[0]?.id===0)fixed.push(other.shift());
     const start=other.length>this.limit-fixed.length?round%other.length:0;
     return fixed.concat(other.slice(start),other.slice(0,start)).slice(0,this.limit);
   }
   snapshot(){
     const {seed,log,mount,pin,all,reward}=this;
     const pair=this.legacyPair||this.pair;
     const save={v:1,seed,log,mount,pin,all,pair,reward,sexes:this.list.map(d=>d.sex).join('')};
     if(this.legacyPair)save.legacyEgg=[this.list.length,...pair];
     return save;
   }
 }
 if(typeof module!=='undefined'&&module.exports)module.exports=Herd;
 else window.CoastHerd=Herd;
})();
