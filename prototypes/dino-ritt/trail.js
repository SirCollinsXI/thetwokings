/* Local badges, gear, herd and display preferences survive reload. A replay link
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
  // A v3 replay adds only the route, landing pose and visible phenotype.
  // Leave the original eight-field encoding valid for already shared links.
  function stunt(m){
    return pack(m).replace(/^1_/,'3_')+'_'+[m.route==='ridge'?1:0,
      m.zone,m.genes.pattern,m.ground.event==='mud'?1:0,m.miss?1:0,
      m.miss?Math.round(m.offset):0].join('_');
  }
  function unpack(key){
    if(typeof key==='string'&&key.startsWith('3_')){
      if(key.length>64)return null;
      const parts=key.split('_');
      if(parts.length!==14||!/^[01][012][012][01][01]$/.test(parts.slice(8,13).join(''))||
        parts.slice(8,13).some(x=>x.length!==1)||!/^[-]?\d{1,3}$/.test(parts[13]))return null;
      const basic=unpack('1_'+parts.slice(1,8).join('_'));
      const [ridge,zone,pattern,mud,miss,offset]=parts.slice(8).map(Number);
      if(!basic||Math.abs(offset)>110||Math.abs(basic.progress*3-zone-.5)>.501)return null;
      return {...basic,route:ridge?'ridge':'coast',style:['coconut','fish','gull'][zone],
        pattern,miss:!!miss,offset,mud:!!mud};
    }
    if(typeof key!=='string'||key.length>42||!/^1_[0-2]_\d{1,6}_-?1_-?\d{1,3}_-?\d{1,3}_\d{1,4}_\d{1,3}$/.test(key))return null;
    const [,i,p,side,b,w,a,e]=key.split('_').map(Number);
    if(p>100000||Math.abs(b)>100||Math.abs(w)>100||a>6284||e>100)return null;
    return {kind:species[i],progress:p/100000,side,lean:b/100,wind:w/100,phase:a/1000,energy:e/100};
  }
  function gear(){
    const n=Number(read('gear'))|0;
    return {loose:!!(n&1),dirty:!!(n&2),lost:!!(n&4)};
  }
  function wear(k){save('gear',Number(!!k.loose)+2*!!k.dirty+4*!!k.lost);}
  function best(key){
    const value=Number(read('best.'+key));
    return Number.isFinite(value)&&value>0&&value<100000?value:0;
  }
  function record(key,value,fastest=false){
    const old=best(key);
    if(!(value>0&&value<100000)||old&&(fastest?old<=value:old>=value))return false;
    save('best.'+key,value);return true;
  }
  return {pack,stunt,unpack,trust,reward,read,save,gear,wear,best,record};
})();
if(typeof window!=='undefined')window.RideTrust={groom:kind=>{
  const id=typeof Lineage!=='undefined'?Lineage.active(kind).id:kind;
  Trail.reward(id,5);
}};
if(typeof module!=='undefined')module.exports=Trail;
