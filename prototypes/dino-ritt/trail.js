/* Only earned trust and display preferences survive reload. A replay link
   describes the game world at take-off, never the sensor stream or a save. */
const Trail=(()=>{
  const species=['triceratops','raptor','trex'];
  const session=new Map();
  function read(k){
    if(session.has(k))return session.get(k);
    try{return localStorage.getItem('ttk.saddle.2.'+k);}catch{return null;}
  }
  function save(k,value){
    session.set(k,String(value));
    try{localStorage.setItem('ttk.saddle.2.'+k,String(value));}catch{}
  }
  function trust(kind){
    let bond=Number(read(kind));
    if(!Number.isInteger(bond)||bond<55||bond>100)bond=55;
    // Previously groomed animals retain the care received on a classic ride.
    try{
      const old=Riding.load(localStorage.getItem(Riding.key));
      if(old.kind===kind)bond=Math.max(old.trust,bond);
    }catch{}
    return bond;
  }
  function reward(kind,n){save(kind,Math.min(100,trust(kind)+n));}
  function pack(m){
    const percent=x=>Math.round(x*100);
    const pace={triceratops:.12,trex:.41,raptor:.68}[m.kind];
    const energy=Math.min(1,pace+.16*Math.abs(m.speed)+.12*Math.abs(m.wind)+.09*m.ground.air);
    return [1,species.indexOf(m.kind),Math.round(m.time/m.p.seconds*100000),
      m.side,percent(Math.max(-1,Math.min(1,m.balance))),percent(m.wind),
      Math.round(m.phase%(2*Math.PI)*1000),percent(energy)].join('_');
  }
  function unpack(key){
    if(typeof key!=='string'||key.length>42||!/^1_[0-2]_\d{1,6}_-?1_-?\d{1,3}_-?\d{1,3}_\d{1,4}_\d{1,3}$/.test(key))return null;
    const [,i,p,side,b,w,a,e]=key.split('_').map(Number);
    if(p>100000||Math.abs(b)>100||Math.abs(w)>100||a>6284||e>100)return null;
    return {kind:species[i],progress:p/100000,side,lean:b/100,wind:w/100,phase:a/1000,energy:e/100};
  }
  return {pack,unpack,trust,reward,read,save};
})();
if(typeof window!=='undefined')window.RideTrust={groom:kind=>Trail.reward(kind,5)};
if(typeof module!=='undefined')module.exports=Trail;
