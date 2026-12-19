/* A read-only view over the v1 birth log. No second save, no rolls on open. */
(()=>{
 'use strict';
 const clip=(x,low,high)=>Math.max(low,Math.min(x,high));

 // The same prior as Herd._create, in thousandths. A pending reward
 // raises the minimum rarity, never the chance of a lower tier.
 function weights(a,b,reward){
   const boost=25*(a.rarity+b.rarity);
   if(reward===2)return [0,0,1000];
   if(reward===1)return [0,982-boost,18+boost];
   return [855-boost,127,18+boost];
 }

 // In tenths of a point, every tier spans 180 units (-72 to +108).
 // Integrate the rounded, capped trait over a uniform draw. Summing
 // P(score >= k) includes caps at both ends without sampling the egg.
 function forecastTrait(sum,chances){
   let min=100,max=35,total=0;
   chances.forEach((weight,tier)=>{
     if(!weight)return;
     const low=sum*5-72+tier*30,high=low+180;
     min=Math.min(min,clip(Math.round(low/10),35,100));
     max=Math.max(max,clip(Math.round(high/10),35,100));
     let points=35*180;
     for(let k=36;k<=100;k++)points+=clip(high-(k*10-5),0,180);
     total+=points*weight;
   });
   return {min,max,mean:Math.round(total/18000)/10};
 }

 class CoastBook {
   constructor(herd){
     this.herd=herd;
   }
   _animal(id){
     return Number.isInteger(id)&&id>=0&&id<this.herd.list.length?this.herd.list[id]:null;
   }
   // Additive contribution to one child's base score vs a 50/50 parent.
   // No rarity, skill, training, confidence or mutation bonus is folded in.
   entry(id){
     const d=this._animal(id);
     if(!d)return null;
     const children=[];
     for(let i=id+1;i<this.herd.list.length;i++){
       if(this.herd.list[i].parents.includes(id))children.push(i);
     }
     return {children,stamina:(d.stamina-50)/2,balance:(d.balance-50)/2};
   }
   origin(id){
     const d=this._animal(id);
     if(!d)return null;
     const trace={accent:null,mark:null,genes:null};
     if(d.parents.length===2){
       const reward=this.herd.log[id-1]?.[2]||0;
       this.herd._create(id,d.growth,d.parents,reward,trace);
     }
     return trace;
   }
   _ancestors(d){
     const seen=new Set(),pending=d.parents.slice();
     while(pending.length){
       const id=pending.pop();
       if(seen.has(id))continue;
       seen.add(id);
       pending.push(...this.herd.list[id].parents);
     }
     return seen;
   }
   forecast(first,second){
     const a=this._animal(first),b=this._animal(second);
     if(!a||!b)return {valid:false,shared:[]};
     const line=this._ancestors(a);
     const shared=[...this._ancestors(b)].filter(id=>line.has(id)).sort((x,y)=>y-x);
     if(!this.herd.compatible(first,second))return {valid:false,shared};
     const chances=weights(a,b,this.herd.reward);
     return {
       valid:true,shared,generation:Math.max(a.generation,b.generation)+1,
       rarity:chances.map(n=>n/1000),
       stamina:forecastTrait(a.stamina+b.stamina,chances),
       balance:forecastTrait(a.balance+b.balance,chances)
     };
   }
 }
 if(typeof module!=='undefined'&&module.exports)module.exports=CoastBook;
 else window.CoastBook=CoastBook;
})();
