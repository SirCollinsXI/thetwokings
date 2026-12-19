/* Island studbook. Only the nursery can commit a real pairing. */
(()=>{
 'use strict';
 function example(){
   // Reconstruct just the birth log from the original four-ride test.
   return new CoastHerd({herd:{v:1,seed:20261219,log:[0,0,0,0,0,[1,2,0],0,0,0,[6,5,0]]}});
 }
 const decimal=(n,t)=>String(n).replace('.',t(',','.','.'));
 function action(id,caption,fn,cls='b-link'){
   const b=document.createElement('button');
   b.type='button';b.className=cls;b.textContent=caption;b.onclick=fn;
   if(id)b.id=id;
   return b;
 }
 function show({d,source,book,demo,content,label,tagged,sexLabel,generation,marks,rarity,t,el,visit,switchBook,previous,back,plan}){
   const record=book.entry(d.id),origin=book.origin(d.id);
   const get=id=>source.list[id],name=id=>label(get(id));
   const top=el('div','b-tools');
   if(previous)top.append(action('bookBack','‹ '+label(previous),back));
   else top.append(el('strong','b-heading',demo?t('Beispiel','Example','示例'):t('Stammbaum','Family tree','家谱')));
   top.append(demo?
     action('bookOwn',t('Meine Herde','My herd','我的群体'),()=>switchBook(false)):
     action('bookDemo',t('Kivis Familie','Kivi’s family','看看 Kivi 家族'),()=>switchBook(true)));
   content.append(top);
   const tree=el('section','b-tree'),nodes=new Set();
   tree.setAttribute('aria-label',t('Stammbaum','Family tree','家谱'));
   function relative(id,small=false){
     const x=get(id);
     const n=action(nodes.has(id)?'':'bookNode'+id,'',()=>visit(id),small?'b-node b-small':'b-node');
     nodes.add(id);
     const description=el('span');
     description.append(el('b','',tagged(x)),el('small','',generation(x)));
     n.append(hatchling(x),description);
     n.setAttribute('aria-label',label(x)+' · '+sexLabel(x.sex)+' · '+generation(x)+' · '+rarity[x.rarity]);
     return n;
   }
   if(d.parents.length){
     tree.append(el('div','b-label',t('Eltern und Großeltern','Parents and grandparents','父母和祖父母')));
     const parents=el('div','b-branches');
     for(const p of d.parents){
       const branch=el('div','b-branch'),adult=get(p);
       branch.append(relative(p));
       if(adult.parents.length){
         const grands=el('div','b-grands');
         for(const g of adult.parents)grands.append(relative(g,true));
         branch.append(grands);
       }else branch.append(el('div','b-root',p===0?t('Gründerin','Founder','创始个体'):t('Wildfund','Wild founder','野生个体')));
       parents.append(branch);
     }
     tree.append(parents);
     if(get(d.parents[0]).sex===get(d.parents[1]).sex)tree.append(el('div','n-legacy',t(
       'Frühere Paarung aus dem alten Spielstand. Die Abstammung bleibt erhalten.',
       'Pairing from an earlier save. The family tree is preserved.',
       '旧存档的配对，保留原始血统记录。')));
   }else{
     tree.append(el('div','b-origin',d.id===0?
       t('Mit Mira beginnt die Herde.','Mira started the herd.','米拉是群体的创始个体。'):
       t('Wildfund · Keine Eltern eingetragen.','Wild founder · No parents on record.','野生个体 · 未记录父母。')));
   }
   content.append(tree);
   const values=el('section','b-values');values.id='bookValues';
   const row=(left,middle,right,cls='')=>{
     const r=el('div','b-row '+cls);
     r.append(el('span','',left),el('b','',middle),el('b','',right));
     values.append(r);
   };
   const signed=v=>(v>0?'+':'')+decimal(v,t);
   row(t('Merkmal','Trait','性状'),t('Spielwert','Rating','能力值'),t('Zuchtwert','Breeding value','育种值'),'b-legend');
   row(t('Ausdauer','Stamina','耐力'),String(d.stamina),signed(record.stamina));
   row(t('Balance','Balance','平衡'),String(d.balance),signed(record.balance));
   const help=el('details','b-help');
   help.append(el('summary','',t('Was bedeutet der Zuchtwert?','How do breeding values work?','什么是育种值？')),
     el('div','',t('Der Zuchtwert zeigt, wie viele Punkte dieser Dino zum Grundwert eines Jungtiers zusätzlich beiträgt. Vergleich ist ein Elternteil mit 50 Punkten. Bei 80 sind es +15. Beide Eltern zählen zur Hälfte. Seltenheit und Zufall kommen beim Schlupf dazu.',
     'The breeding value shows how many points this parent adds to a hatchling’s base score compared with a parent rated 50. A rating of 80 adds 15. Each parent contributes half. Rarity and chance also affect the result.',
     '育种值表示与能力值为50的亲本相比，这只恐龙对子代基础值的贡献。能力值80即贡献+15。双亲各占一半，稀有度和随机变化也会影响最终数值。')));
   values.append(help);content.append(values);
   const inherited=el('section','b-inherited');
   inherited.append(el('strong','b-heading',t('Vererbung','Inheritance','遗传')));
   const trait=(title,body,hex)=>{
     const r=el('div','b-trait'),value=el('b','',body);
     if(hex){const dot=el('i');dot.style.backgroundColor=hex;value.append(dot)}
     r.append(el('span','',title),value);inherited.append(r);
   };
   trait(t('Grundfarbe','Coat','体色'),d.color.toUpperCase(),d.color);
   trait(t('Akzent','Accent','花纹色'),d.accent.toUpperCase(),d.accent);
   trait(t('Muster','Pattern','花纹'),marks[d.mark]);
   if(d.parents.length){
     trait(t('Farbmischung','Coat blend','混合体色'),d.parents.map(name).join(' + '));
     trait(t('Akzentbasis','Accent source','花纹色来源'),origin.accent===null?'–':name(origin.accent));
     trait(t('Muster von','Pattern from','花纹来源'),origin.mark===null?t('Neue Variante','New variant','新变异'):name(origin.mark));
     const lineage=[d.id];
     let donor=origin.genes;
     while(donor!==null&&lineage.length<5){
       lineage.unshift(donor);donor=book.origin(donor).genes;
     }
     trait(t('Erblinie','Gene line','基因来源'),lineage.length===1?t('Neue Variante','New variant','新变异'):
       (donor===null?'':'… → ')+lineage.map(name).join(' → '));
   }
   content.append(inherited);
   const kids=el('section','b-kids');
   kids.append(el('strong','b-heading',t('Nachkommen','Offspring','子代')+' · '+record.children.length));
   if(record.children.length){
     const list=el('div','b-children');kids.append(list);
     let page=0;
     function draw(){
       list.replaceChildren();
       for(const id of record.children.slice(page*8,page*8+8))list.append(relative(id));
       if(page)list.append(action('',t('‹ Zurück','‹ Back','‹ 上页'),()=>{page--;draw()}));
       if(record.children.length>8*(page+1))list.append(action('',t('Weitere ›','More ›','下页 ›'),()=>{page++;draw()}));
     }
     draw();
   }
   content.append(kids);
   const left=Math.round((1-d.growth)*4);
   if(demo){
     content.append(el('div','n-tip',t('Kivis Familie ist ein Beispiel. Deine Herde und dein nächstes Ei bleiben unverändert.',
       'Kivi’s family is an example. Your herd and next egg stay unchanged.','这是 Kivi 的示例家谱，不影响你自己的群体和下一枚蛋。')));
   }else if(left){
     content.append(el('div','n-tip',t('Bis zur Zuchtreife noch '+left+(left===1?' Ei':' Eier')+' retten.',
       'Rescue '+left+' more '+(left===1?'egg':'eggs')+' to reach adulthood.','再救'+left+'枚蛋即可成年。')));
   }else if(source.list.some(x=>source.compatible(d.id,x.id))){
     content.append(action('bookPlan',t('Partner für '+label(d)+' wählen','Find a mate for '+label(d),'为'+label(d)+'选择配偶'),plan,'b-plan'));
   }else content.append(el('div','n-tip',t('Rette weitere Eier, bis ein passendes Tier ausgewachsen ist.',
     'Rescue more eggs until a suitable mate is fully grown.','继续救蛋，直到有合适的成年配偶。')));
 }
 function forecast({forecast,book,a,b,t,el,name,rarity}){
   forecast.replaceChildren();
   const prediction=book.forecast(a,b);
   if(!prediction.valid)return;
   const {stamina,balance,generation,shared}=prediction;
   forecast.append(el('strong','b-heading',t('Prognose · Generation '+generation,'Forecast · Generation '+generation,'预测 · 第'+generation+'代')));
   function row(title,mid,last,cls=''){
     const r=el('div','b-row '+cls);
     r.append(el('span','',title),el('b','',mid),el('b','',last));
     forecast.append(r);
   }
   row(t('Merkmal','Trait','性状'),t('Mittel','Mean','均值'),t('Bereich','Range','范围'),'b-legend');
   for(const [name,obj] of [[t('Ausdauer','Stamina','耐力'),stamina],[t('Balance','Balance','平衡'),balance]]){
     row(name,decimal(obj.mean,t),obj.min+'–'+obj.max);
   }
   const odds=prediction.rarity.map((p,i)=>rarity[i]+' '+decimal(Math.round(p*1000)/10,t)+' %').join(' · ');
   forecast.append(el('div','n-tip',odds));
   const names=shared.slice(0,4).map(name).join(', ')+(shared.length>4?' …':'');
   forecast.append(el('div',shared.length?'b-caution':'b-safe',shared.length?
     t('Gemeinsame Vorfahren · ','Shared ancestors · ','共同祖先 · ')+names:
     t('Keine gemeinsamen Vorfahren bekannt.','No known shared ancestors.','没有已知共同祖先。')));
 }
 window.Pedigree={show,forecast,example};
})();
