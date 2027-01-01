/* Each species has its own small studbook. Only the active index and birth
   order are persisted. All phenotypes and IDs are rebuilt from those pairs. */
const Lineage=(()=>{
  'use strict';
  const store=typeof module!=='undefined'?require('./trail.js'):Trail;
  const founders={
    triceratops:['Mira','Taro','Alva','Moss','Feli','Kano','Kaya','Rune'],
    raptor:['Pia','Kito','Enya','Zack','Tali','Pico','June','Skye'],
    trex:['Nova','Rex','Ruby','Argos','Luma','Odin','Zora','Finn']
  };
  const names=['Nori','Aki','Tika','Yuki','Rio','Nox','Klee','Suri','Dino','Ira','Tai','Vega',
    'Faro','Echo','Lex','Nika','Kai','Pip','Rumi','Juno','Ari','Toni','Sora','Lio'];
  // Two alleles per trait, additive for gait, dominant for the coat.
  const genes=[
    [-9,9, -6,6, -7,7, 0,0], [8,14, 2,12, -14,-6, 1,1],
    [-15,-5, 6,14, 4,12, 0,2], [-10,-4, -12,4, 9,15, 2,0],
    [6,14, -9,-1, -7,13, 0,1], [-9,5, 8,14, -9,1, 0,0],
    [-6,0, -6,12, -14,-6, 2,1], [4,12, -12,2, 4,14, 1,0]
  ];
  function animal(kind,index,dna,female,parents=[],origin=1<<index,generation=0){
    return {id:index?kind+'-'+index:kind,index,name:founders[kind][index]||names[index-genes.length],
      dna,female,parents,origin,generation};
  }
  function profile(a){
    const trait=i=>(200+a.dna[i]+a.dna[i+1])/200;
    return {id:a.id,name:a.name,mass:trait(0),grip:trait(2),spirit:trait(4),pattern:Math.max(a.dna[6],a.dna[7])};
  }
  const compatible=(dam,sire)=>!!(dam?.female && sire && !sire.female && !(dam.origin&sire.origin));
  function hatch(kind,animals,d,s){
    const dam=animals[d],sire=animals[s],n=animals.length;
    if(!compatible(dam,sire)||n>=genes.length+names.length)return null;
    // The same birth always picks the same side of each parental pair.
    let seed=Math.imul(kind.charCodeAt(2)*131071+n*65536+d*256+s,0x9e3779b1);
    function bit(){ seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed&1; }
    const dna=[];
    for(let i=0;i<8;i+=2)dna.push(dam.dna[i+bit()],sire.dna[i+bit()]);
    return animal(kind,n,dna,!!bit(),[d,s],dam.origin|sire.origin,1+Math.max(dam.generation,sire.generation));
  }
  const key=kind=>'herd.v1.'+kind;
  function book(kind){
    if(!Object.hasOwn(founders,kind))throw Error('Unknown dino species');
    const animals=genes.map((v,i)=>animal(kind,i,v,i%2===0));
    const raw=store.read(key(kind));
    let selected=0;
    if(typeof raw==='string' && raw.length<=512){
      try{
        const data=JSON.parse(raw);
        if(Array.isArray(data.births)&&data.births.length<=names.length){
          for(const pair of data.births){
            if(!Array.isArray(pair)||pair.length!==2||!pair.every(Number.isInteger))break;
            const calf=hatch(kind,animals,...pair);
            if(!calf)break;
            animals.push(calf);
          }
          if(Number.isInteger(data.selected)&&animals[data.selected])selected=data.selected;
        }
      }catch{ /* Unavailable or unreadable saves leave the founders playable. */ }
    }
    return {animals,selected};
  }
  function save(kind,animals,a){
    const births=animals.slice(genes.length).map(x=>x.parents);
    store.save(key(kind),JSON.stringify({selected:a.index,births}));
    return profile(a);
  }
  function select(kind,id){
    const {animals}=book(kind),a=animals.find(x=>x.id===id);
    return a?save(kind,animals,a):null;
  }
  function breed(kind,dam,sire){
    const {animals}=book(kind);
    const child=hatch(kind,animals,animals.findIndex(x=>x.id===dam),animals.findIndex(x=>x.id===sire));
    if(!child)return null;
    animals.push(child);
    return save(kind,animals,child);
  }
  function active(kind){const {animals,selected}=book(kind);return profile(animals[selected]);}
  const text={
    de:{
      book:'Zuchtbuch',choose:'Dein Reittier',foundation:'Stammtier',generation:'Generation',dam:'Mutter',sire:'Vater',
      mass:'Masse',grip:'Trittsicherheit',spirit:'Temperament',calm:'Gelassen',normal:'Ausgeglichen',wild:'Wild',
      hatch:'Ei ausbrüten & auswählen',hatched:name=>name+' ist geschlüpft und für den Ritt ausgewählt.',full:'Die Herde ist voll.',young:'Jungtiere',related:'Wähle Eltern ohne gemeinsame Vorfahren.',
      guide:'Schwere Dinos driften weniger. Trittsicherheit hilft beim Landen. Wilde Dinos sprinten schneller, reagieren aber stärker auf Reize.',
      rule:'Jedes Elternteil vererbt eine Anlage pro Merkmal.',pattern:['Natur','Punkte','Streifen']
    },
    en:{
      book:'Studbook',choose:'Your mount',foundation:'Founder',generation:'Generation',dam:'Mother',sire:'Father',
      mass:'Mass',grip:'Grip',spirit:'Temperament',calm:'Calm',normal:'Balanced',wild:'Wild',
      hatch:'Hatch & select',hatched:name=>name+' hatched and is ready to ride.',full:'The herd is full.',young:'Hatchlings',related:'Choose parents with no common ancestors.',
      guide:'Heavy dinos drift less. Grip helps you land. Wild dinos sprint faster but react more strongly to distractions.',
      rule:'Each parent passes on one allele per trait.',pattern:['Natural','Spots','Stripes']
    },
    zh:{
      book:'育种簿',choose:'你的坐骑',foundation:'初代',generation:'世代',dam:'母亲',sire:'父亲',
      mass:'体重',grip:'稳定性',spirit:'性情',calm:'沉稳',normal:'均衡',wild:'活跃',
      hatch:'孵蛋并选为坐骑',hatched:name=>name+' 破壳了，已选为坐骑。',full:'兽群已满。',young:'幼龙',related:'请选择没有共同祖先的双亲。',
      guide:'体重越大，越不易侧滑。稳定性有助着陆。活跃的恐龙冲刺更快，但也更容易受本能影响。',
      rule:'每项特征都从双亲各继承一个等位基因。',pattern:['原色','斑点','条纹']
    }
  };
  function render(root,kind,lang,onChange){
    const t=text[lang]||text.de;
    const {animals,selected}=book(kind),a=animals[selected],mount=profile(a);
    const old=id=>root.querySelector('#'+id);
    const make=(tag,content='',cls='')=>{
      const el=document.createElement(tag);el.textContent=content;
      if(cls)el.className=cls;
      return el;
    };
    const details=make('details');
    details.open=!!root.querySelector('details')?.open;
    const heading=make('summary',t.book);
    heading.id='studOpen';
    heading.append(make('strong',a.name+' · '+(mount.spirit<.97?t.calm:mount.spirit>1.03?t.wild:t.normal)));
    const pane=make('div','','studPane');
    const selector=(id,title,choices,value)=>{
      const label=make('label',title);
      const select=make('select');select.id=id;
      for(const x of choices){
        const option=make('option',x.name+(x.female?' ♀':' ♂')+(x.generation?' · G'+x.generation:''));
        option.value=x.id;
        select.append(option);
      }
      if(choices.some(x=>x.id===value))select.value=value;
      label.append(select);
      return {label,select};
    };
    const title=a.generation?t.generation+' '+a.generation+' · '+a.parents.map(n=>animals[n].name).join(' × '):t.foundation;
    const picked=selector('studMount',t.choose,animals,a.id);
    const change=(x,focus)=>{
      if(!x)return;
      onChange();
      root.querySelector('#'+focus)?.focus({preventScroll:true});
    };
    picked.select.onchange=()=>change(select(kind,picked.select.value),'studMount');
    const pct=v=>Math.round(v*100)+' %';
    const stats=make('div','','studStats');
    for(const k of ['mass','grip','spirit']){
      const stat=make('span',t[k]);stat.append(make('b',pct(mount[k])));stats.append(stat);
    }
    pane.append(picked.label,make('div',title+' · '+t.pattern[mount.pattern],'studPedigree'),stats,make('p',t.guide));
    const n=animals.length-genes.length,full=n>=names.length;
    const count=make('div',t.young+'  '+n+' / '+names.length,'studCount');
    pane.append(count);
    if(full)pane.append(make('p',t.full));
    else{
      const parents=make('div','','studParents');
      const mother=selector('studDam',t.dam,animals.filter(x=>x.female),old('studDam')?.value);
      const father=selector('studSire',t.sire,animals.filter(x=>!x.female),old('studSire')?.value);
      const find=select=>animals.find(x=>x.id===select.value);
      function traits(box){
        const stats=make('div','','studTraits');
        box.label.append(stats);parents.append(box.label);
        box.update=()=>{
          const p=profile(find(box.select));
          stats.replaceChildren();
          for(const k of ['mass','grip','spirit'])stats.append(make('div',t[k]+' '+pct(p[k])));
          stats.append(make('div',t.pattern[p.pattern]));
        };
      }
      traits(mother);traits(father);
      const tip=make('p');tip.id='studResult';tip.setAttribute('role','status');
      const button=make('button',t.hatch);button.id='studBreed';button.type='button';
      function update(){
        mother.update();father.update();
        button.disabled=!compatible(find(mother.select),find(father.select));
        tip.textContent=button.disabled?t.related:t.rule;
      }
      mother.select.onchange=father.select.onchange=update;
      button.onclick=()=>{
        const child=breed(kind,mother.select.value,father.select.value);
        if(!child)return;
        change(child,'studMount');
        const status=old('studResult');
        if(status)status.textContent=t.hatched(child.name);
      };
      update();
      pane.append(parents,tip,button);
    }
    details.append(heading,pane);root.replaceChildren(details);
  }
  return {active,render,select,breed};
})();
if(typeof window!=='undefined')window.Lineage=Lineage;
if(typeof module!=='undefined')module.exports=Lineage;
