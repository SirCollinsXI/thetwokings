(() => {
  'use strict';
  const locales = ['de', 'en', 'zh'];
  const query = new URLSearchParams(location.search);
  const section = query.get('section') || '';
  const sectionHash = /^lab\/(explore|material|cycle|words|finish)\/[a-z-]+$/.test(section)
    ? '#' + section : '';
  let lang = locales.includes(query.get('lang')) ? query.get('lang') : 'de';
  const $ = id => document.getElementById(id);
  const label = words => words[locales.indexOf(lang)];
  const fmt = (n, digits=2) => n.toLocaleString(lang, {maximumFractionDigits:digits});
  const copy = {
    shift:['Schichtaufgabe · Farbwechsel','Shift task · Colour change','当班任务 · 换色'],
    premise:['Du gibst ein schwarzes Markerkorn in den Zylindereinzug. Die Zykluszeit steigt von 30 auf 60 Sekunden. Die Schussmasse bleibt bei 50 g.','Add a black pellet at the barrel feed throat. Cycle time goes from 30 to 60 seconds. Each shot still weighs 50 g.','在料筒进料口加入一粒黑色示踪料。周期从 30 秒延长到 60 秒，每模射料量仍为 50 克。'],
    question:['Wie verändert sich die Zahl der Schüsse für den gleichen Materialaustausch?','How many shots does it take to move the same amount of material?','置换相同量的物料，所需的模数有什么变化？'],
    twice:['Doppelt so viele','Twice as many','变为两倍'],
    same:['Gleich viele','The same number','数量不变'],
    hit:['Richtig! Die Schusszahl bleibt gleich. Die mittlere Verweilzeit verdoppelt sich.','Correct! Each shot uses the same mass. Only the time doubles.','答对了！每模的射料量不变，只有时间翻倍。'],
    miss:['Die Zeit verdoppelt sich, die Schusszahl bleibt gleich. Pro Schuss fließen weiterhin 50 g.','The time doubles, but each shot still moves 50 g. The number of shots stays the same.','时间翻倍，但每模仍射出 50 克，所以模数不变。'],
    barrelMass:['Zylinder · 450 g','Barrel · 450 g','料筒 · 450 克'],
    runnerMass:['Heißkanal · 80 g','Hot runner · 80 g','热流道 · 80 克'],
    modelCycles:['Rechnerische Zyklen','Equivalent cycles','折算周期数'],
    shortCycle:['30 s pro Zyklus','30 s per cycle','每周期 30 秒'],
    longCycle:['60 s pro Zyklus','60 s per cycle','每周期 60 秒'],
    reason:['530 g Bestand geteilt durch 50 g je Schuss ergeben 10,6 Zyklen. Verschiebe den Regler und vergleiche die Zeiten.','Divide 530 g of material by 50 g per shot to get 10.6 cycles. Move the slider to compare the times.','存料量 530 克除以每模 50 克，折合 10.6 个周期。拖动滑块，比较两种周期下的时间。'],
    breakthrough:['Die Spur zeigt den Mittelwert im Modell. Wann die erste Farbe am Teil sichtbar wird, hängt auch von der Durchmischung ab.','The tracer illustrates the model average. Mixing also affects when colour first appears on the part.','示踪轨迹表示模型中的平均情况。制件上何时首次显色还取决于物料的混合情况。'],
    redo:['Neu versuchen','Try again','再试一次'],
    free:['Freier Versuch','Free experiment','自由实验'],
    adjust:['Versuch ändern','Edit experiment','调整实验参数'],
    sinceEntry:['Seit Zugabe','Since addition','自投料起'],
    skipped:['Übersprungen','Skipped','已跳过'],
    skip:['Zum Inhalt','Skip to content','跳到主要内容'], back:['← Wilsons Lernlabor','← Wilson’s learning lab','← Wilson 学习实验室'],
    kicker:['Spritzguss · Materialweg','Injection moulding · Material path','注塑 · 物料路径'],
    title:['Wie lange bleibt das Material?','How long does the material stay?','物料会停留多久？'],
    intro:['Gib ein schwarzes Markerkorn in den Trockner. Verfolge es bis zum Anschnitt und vergleiche die Zeitskalen.','Follow a black tracer pellet from the dryer to the gate and compare the time scales.','跟随一粒黑色示踪料，从干燥料斗走到浇口，比较各段的时间尺度。'],
    position:['Position in dieser Station','Position within this station','本站内的位置'],
    compressed:['Jede Station dauert in der Animation acht Sekunden. Die Uhr zeigt die zugehörige Modellzeit.','Each station takes eight seconds on screen. The clock shows the corresponding model time.','动画中每站用时八秒，时钟显示相应的模型时间。'],
    model:['Rechenmodell','Flow model','计算模型'],setup:['Bestand und Durchsatz','Inventory and throughput','存料量与吞吐量'],
    steady:['Beispiel mit einem kontinuierlich nachgefüllten Trockner. Alle Mengen sind frei gewählte Lernwerte für einen gleichmäßig laufenden Prozess.','This example uses a continuously refilled hopper. All values are illustrative and assume steady production.','本例的料斗连续补料。所有数值均为教学示例，假设生产稳定。'],
    defaults:['Beispielwerte zurücksetzen','Restore example values','恢复示例值'],
    flow:['Mittlerer Durchsatz','Mean throughput','平均吞吐量'],total:['Nominale Zeit bis zum Anschnitt','Nominal time to the gate','至浇口的名义时间'],
    balance:['Verweilzeit je Station','Residence time by station','各站的停留时间'],
    station:['Station','Station','工位'],hours:['Stunden','Hours','小时'],minutes:['Minuten','Minutes','分钟'],cycles:['Zyklen','Cycles','周期数'],
    limits:['Die Rechnung teilt den Materialbestand jeder Station durch denselben mittleren Durchsatz. Ein Farbwechsel hat einen frühen Durchbruch und einen Nachlauf. Mischung, Toträume und verschiedene Heißkanaläste verteilen die tatsächlichen Zeiten. Die Rechnung gibt weder die Trocknungsvorschrift noch die zulässige thermische Belastung vor.','Each station’s material mass is divided by the same mean throughput. During a colour change the new colour breaks through and the previous colour tails off. Mixing, dead zones and runner branches spread the actual residence times. Drying requirements and thermal exposure limits depend on the material.','各站存料质量除以同一平均吞吐量即可得到名义时间。换色时新颜色会较早出现，旧颜色则逐渐消退。混合、滞留区及热流道分支会使实际停留时间产生分布。干燥要求及耐热限值取决于材料。'],
    quality:['Qualitätsprüfung','Quality inspection','质量检验'],qaTitle:['Was zählt als Ausschuss?','What counts as scrap?','什么算作废品？'],
    qaIntro:['Ein Fehlergrund, der Zeitpunkt und das Prüfkriterium beschreiben verschiedene Aspekte desselben Teils. Ein verworfenes Teil zählt in der Ausschussmenge einmal.','Cause, production stage and inspection criterion describe different aspects of the same part. Each scrapped part counts once in the scrap total.','原因、生产阶段和检验判据描述同一制件的不同方面。在废品总数中，每个报废件只计一次。'],
    cases:['Entscheidung am Prüfplatz','At the inspection bench','检验台上的判断'],vocab:['Fachsprache üben','Practise the terms','练习专业词汇'],
    direction:['Übungsrichtung','Practice direction','练习方向'],terminology:['In dieser Übung bezeichnet „Sichtausschuss“ Teile, die wegen eines unzulässigen sichtbaren Fehlers verworfen werden. Die betriebliche Bezeichnung kann abweichen. Eine vorsorgliche Sperrung hält die Entscheidung offen.','In this exercise the German term “Sichtausschuss” describes parts scrapped for an unacceptable visual defect. Local usage varies. A precautionary hold leaves the disposition open.','本练习中，德国车间用语“Sichtausschuss”指因不可接受的外观缺陷而报废的制件。各工厂用语可能不同，预防性隔离后仍须评审。'],
    sources:['Quellen zum Nachlesen','Further reading','参考资料'],sourceIntro:['Öffentliche Fachquellen zum Modell und zur Prüfentscheidung.','Public technical references for the model and inspection decisions.','关于模型与检验判定的公开技术资料。'],
    entry:['Zugabe des Markerkorns','Tracer addition point','示踪粒投放点'],dryerTop:['Oben in den Trockner','Top of the dryer','干燥料斗顶部'],feed:['Direkt in den Zylindereinzug','Directly into the barrel feed throat','直接投入料筒进料口'],
    run:['Ablauf starten','Play path','播放流程'],pause:['Pause','Pause','暂停'],nextStage:['Nächste Station','Next station','下一站'],startOver:['Zum Anfang','Back to start','回到起点'],nextCase:['Nächster Fall','Next case','下一案例'],repeatCase:['Fälle wiederholen','Repeat cases','重做案例'],nextTerm:['Nächstes Wort','Next term','下一词'],
    tryAgain:['Versuch es noch einmal.','Try again.','再试一次。'],correct:['Richtig.','Correct.','正确。']
  };
  const names = [['Trockner','Dryer','干燥料斗'],['Zylinder','Barrel','料筒'],['Heißkanal','Hot runner','热流道']];
  const descriptions = [
    ['Das schwarze Markerkorn wandert mit dem Granulat durch die Schüttung zum Auslauf. Die Nennzeit beschreibt den mittleren Materialaustausch im gefüllten Trockner.','The black tracer pellet moves down with the bed of pellets to the outlet. Nominal residence time describes average material turnover in the filled dryer.','黑色示踪粒随粒料下行至出料口。名义停留时间描述装料干燥料斗中的平均物料周转。'],
    ['Die Schnecke fördert das Granulat. Durch Wärmezufuhr und Scherung schmilzt es. Ab der Schmelzzone zeigt die schwarze Spur einen Anteil der vermischten Schmelze.','The screw conveys the pellets. Heat and shear melt them. From the melting zone onward, the black streak represents a marked fraction of the mixed melt.','螺杆输送粒料，热量和剪切使其熔融。从熔融区起，黑色轨迹代表混合熔体中的示踪部分。'],
    ['Der beheizte Verteiler führt Schmelze zu den Düsen. Die Spur folgt beispielhaft einem Ast zum Anschnitt. Die Modellrechnung verwendet den Gesamtbestand aller gefüllten Äste.','The heated manifold distributes melt to the nozzles. The trace follows one example branch to a gate. The calculation uses the total melt inventory in all filled branches.','加热的分流板将熔体送往各喷嘴。示踪轨迹沿一条示例支路到达浇口，模型采用所有已充满支路的熔体总质量。']
  ];
  const fields = [
    ['dryer',['Granulat im Trockner','Pellets in the dryer','干燥料斗内粒料'],'kg',2,60,1,18],
    ['barrel',['Materialbestand im Zylinder','Material in the barrel','料筒内存料'],'g',50,1500,10,450],
    ['runner',['Schmelze im Heißkanal','Melt in the hot runner','热流道内熔体'],'g',10,500,5,80],
    ['part',['Formteilmasse je Kavität','Part mass per cavity','每腔制件质量'],'g',5,150,1,25],
    ['cavities',['Gefüllte Kavitäten','Filled cavities','已充填型腔'],'',1,8,1,2],
    ['cold',['Kaltanguss je Schuss','Cold runner per shot','每模冷流道料'],'g',0,80,1,0],
    ['cycle',['Zykluszeit','Cycle time','周期时间'],'s',5,120,1,30]
  ];
  const qualityTerms = [
    ['Anfahrausschuss','start-up scrap','开机废品'],['materialbedingter Ausschuss','material-related scrap','材料原因废品'],
    ['Ausschuss wegen sichtbarer Fehler','scrap due to visual defects','外观缺陷废品'],['Sperrteile','parts on hold','待判定隔离件'],
    ['Ausschuss wegen Maßabweichung','scrap due to an out-of-tolerance dimension','尺寸超差报废件']
  ];
  const cases = [
    [['Vier Formteile aus den ersten Zyklen sind laut Prüfplan zu verwerfen. Welcher Begriff beschreibt den Zeitpunkt?','The inspection plan calls for four parts from the first cycles to be scrapped. Which term describes when they occurred?','检验计划规定将最初几个周期中的四个制件报废。哪个词描述其发生时段？'],0,['Der Zeitpunkt ordnet die Teile dem Anfahren zu.','These parts were produced during start-up.','按产生时间，它们属于开机阶段。']],
    [['Eine Laborprüfung bestätigt verunreinigtes Granulat als Ursache. Die Teile werden verworfen. Welcher Begriff benennt die Ursache?','A lab test confirms contaminated pellets as the cause. The parts are scrapped. Which term names the cause?','实验室确认原因是粒料受到污染，制件作报废处理。哪个词描述原因？'],1,['Die Prüfung hat die Materialursache bestätigt.','Testing confirmed that the cause lay in the material.','检验确认原因来自材料。']],
    [['Ein schwarzer Punkt überschreitet das vereinbarte Sichtgrenzmuster. Nach Prüfung wird das Teil verworfen. Welcher Begriff beschreibt das Prüfkriterium?','A black speck exceeds the agreed visual limit sample. The part is scrapped after inspection. Which term describes the criterion?','黑点超出约定的外观限度样板，检验后决定报废。哪个词描述此检验判据？'],2,['Die sichtbare Abweichung überschreitet die vereinbarte Grenze. Ihre Ursache ist damit noch offen.','The visible defect exceeds the agreed limit. Its cause still needs investigation.','可见缺陷超出约定限度，原因仍待调查。']],
    [['Nach einer Störung wartet eine Kiste Teile in Quarantäne auf Freigabe. Wie führst du diese Teile jetzt?','After a fault, a box of parts is quarantined pending a decision. How should they be recorded now?','发生异常后，一箱制件被隔离，等待评审。此时应如何记录？'],3,['Erst die Verwendungsentscheidung legt fest, welche Teile freigegeben, nachgearbeitet oder verworfen werden.','The disposition determines which parts will be released, reworked or scrapped.','须经评审处置，才能决定哪些制件放行、返工或报废。']],
    [['Die Zeichnung fordert 20,00 ± 0,10 mm. Nach der vereinbarten Konditionierung misst das Prüflabor 20,24 mm. Das Teil wird verworfen. Welcher Begriff beschreibt das Kriterium?','The drawing calls for 20.00 ± 0.10 mm. After the agreed conditioning, the lab measures 20.24 mm. The part is scrapped. Which term describes the criterion?','图纸要求 20.00 ± 0.10 mm。按约定条件调节后，检验室测得 20.24 mm，制件作报废处理。哪个词描述检验判据？'],4,['Die obere Toleranzgrenze liegt bei 20,10 mm. Das gemessene Maß liegt um 0,14 mm darüber.','The upper limit is 20.10 mm. The measured dimension is 0.14 mm above it.','上限为 20.10 mm，实测值超出上限 0.14 mm。']]
  ];
  const sources = [
    ['motan · LUXOR A',['Trocknungszeit, Temperatur, Luftmenge und Taupunkt','Drying time, temperature, airflow and dew point','干燥时间、温度、风量与露点'],'https://www.motan.com/en/products/drying/luxor-a/'],
    ['Kunststoffe · All about Plasticizing Screws',['Materialbestand und Verweilzeit im Zylinder','Barrel inventory and residence time','料筒存料与停留时间'],'https://en.kunststoffe.de/a/specialistarticle/all-about-plasticizing-screws-246266'],
    ['Polymer Testing · 2022',['Gemessene Farbwechsel in einem Mehrkavitäten-Heißkanal','Measured colour changes in a multi-cavity hot runner','多腔热流道换色实测'],'https://doi.org/10.1016/j.polymertesting.2022.107759'],
    ['Zimmer Group',['Qualitätskriterien für sichtbare und maßliche Abweichungen','Quality criteria for visual and dimensional deviations','外观和尺寸偏差的质量判据'],'https://www.zimmer-group.com/fileadmin/daten/service/download-center/sonstiges/7.2.1_-_Allgemeiner_Qualitaetsstandard_Spritzguss_Zimmer_KT.pdf'],
    ['IATF · Process Audit',['Sperrung und Entscheidung über nichtkonforme Teile','Quarantine and disposition of nonconforming parts','不合格品的隔离与处置'],'https://www.iatfglobaloversight.org/wp/wp-content/uploads/2016/12/Annex-2-Process-Audit.pdf#page=11']
  ];
  let stage=0, position=0, playing=false, frame=0, lastTime=0;
  let caseIndex=0, termIndex=0, caseChoice=-1, termChoice=-1;
  let direction=lang==='de'?'de-en':lang+'-de';
  const ns='http://www.w3.org/2000/svg';
  function svgNode(name, attrs, parent) {
    const node=document.createElementNS(ns,name);
    for(const [key,val] of Object.entries(attrs)) node.setAttribute(key,val);
    parent.append(node);return node;
  }
  function drawStage(index=stage,scene=$('scene')){
    scene.replaceChildren();
    const make=(name,attrs)=>svgNode(name,attrs,scene);
    const path=(d,fill,stroke,width=1)=>make('path',{d,fill,stroke,'stroke-width':width,'stroke-linejoin':'round','stroke-linecap':'round'});
    const line=(d,stroke,width=2)=>path(d,'none',stroke,width);
    const circle=(cx,cy,r,fill)=>make('circle',{cx,cy,r,fill});
    const rect=(x,y,width,height,fill,rx=0)=>make('rect',{x,y,width,height,fill,rx});
    if(index===0){
      const shape='M150 31H433V147L328 216V241H276V216L150 147Z';
      path(shape,'url(#metal)','#b9cac2',3);
      path('M159 44H424V145L321 211V235H284V211L159 144Z','#284039','#344e46');
      path('M161 67Q234 54 304 65T422 68V143L317 211V231H288V210L161 142Z','#ce974c','#a37d4c');
      for(let y=72,row=0;y<216;y+=10,row++){
        const min= y<143?165:165+(y-143)*1.80;
        const max= y<143?418:418-(y-143)*1.45;
        for(let x=min+(row%2)*4;x<max;x+=12){
          const n=Math.sin(x*.77+y)*1.8;
          make('ellipse',{cx:x,cy:y+n,rx:4.7,ry:3.3,fill:row%3===0?'#e1b572':'#efc985',transform:'rotate('+n*13+' '+x+' '+(y+n)+')'});
        }
      }
      line('M93 225V181h49','#83bac0',9);line('M113 223V194h29','#497f81',3);
      line('M153 153l-14 26m8-1-8 1 1-8','#a6d9d4',2);
      line('M164 39h249','#ebf1d8',2);
      line('M449 53h29m-29 40h16m-16 40h29m-29 40h16','#83a397',2);
    }else if(index===1){
      path('M76 45h70l-16 37v26H96V82Z','url(#metal)','#c1d0c6',2);
      path('M83 51h55l-16 33v24h-18V82Z','#d4a75d','#bc9054');
      rect(49,106,481,87,'url(#metal)',8);
      rect(58,118,458,62,'#d7a862',9);
      for(let i=0;i<15;i++){
        const x=66+i*7;
        circle(x,128+(i%3)*6,3,'#efd098');circle(x,166-(i%4)*3,2.6,'#a47b43');
      }
      path('M66 144h332l49 6-49 8H66Z','#758e85','#455e56',2);
      for(let x=70;x<410;x+=31){
        path('M'+x+' 128q8 11 15 37l8 7q-6-27-14-42Z','#abc1b4','#4f6b61',1.5);
      }
      path('M518 123l48 16 24 6v10l-24 6-48 18Z','url(#metal)','#b9c9bc',2);
      path('M512 143l52 3h26v6h-26l-52 4Z','#e7b870','#bf904e');
      for(let x=180;x<510;x+=73){
        rect(x,100,23,10,'#c78150',2);rect(x,187,23,10,'#bc7544',2);
      }
      line('M60 116h451','#d7e5d7');line('M58 179h448','#46635a');
      for(let x=430;x<500;x+=10)line('M'+x+' 137q8-2 17 0','#eace93',1);
    }else{
      rect(95,87,429,77,'url(#metal)',10);
      rect(119,100,380,50,'#697e73',8);
      for(const x of [154,465]){
        path('M'+(x-22)+' 150h44l-6 48-15 28h-3l-15-28Z','url(#metal)','#b0c2b5',2);
        for(let i=0;i<3;i++)rect(x-19,165+i*7,38,3,'#c58a53');
        circle(x,112,4,'#314d45');line('M'+(x-9)+' 231h18','#deeadb',2);
      }
      path('M285 45h50v54h-50Z','url(#metal)','#adbdad',2);
      const runnerShape='M310 46v84m0 0H154v75l1 18m155-93h155v75l-1 18';
      line(runnerShape,'#394e45',18);line(runnerShape,'#e3ac60',10);line(runnerShape,'#f1cb85',2);
      for(let x=112;x<495;x+=38){rect(x,89,20,4,'#ca8255',1)}
    }
  }
  function pointOn(points, fraction){
    const lens=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1]));
    let distance=lens.reduce((a,b)=>a+b,0)*fraction;
    for(let i=0;i<lens.length;i++){
      if(distance<=lens[i] || i===lens.length-1){
        const r=Math.min(1,distance/lens[i]);
        return [points[i][0]+(points[i+1][0]-points[i][0])*r,points[i][1]+(points[i+1][1]-points[i][1])*r,Math.atan2(points[i+1][1]-points[i][1],points[i+1][0]-points[i][0])*180/Math.PI];
      }
      distance-=lens[i];
    }
  }
  const paths=[
    [[268,58],[280,95],[283,132],[293,169],[301,205],[301,237]],
    [[107,55],[114,86],[113,128],[174,127],[263,133],[361,130],[430,137],[487,144],[585,149]],
    [[310,47],[310,130],[465,130],[465,203],[464,223]]
  ];
  function readModel(){
    const val=key=>Number($(key).value);
    const shot=val('part')*val('cavities')+val('cold');
    const flow=shot/1000*3600/val('cycle');
    const sec=[val('dryer'),val('barrel')/1000,val('runner')/1000].map(mass=>3600*mass/flow);
    return {flow,shot,sec,cycle:val('cycle')};
  }
  function elapsed(seconds){
    const t=Math.round(seconds),h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=t%60;
    const units=label([[' h',' min',' s'],[' h',' min',' s'],['小时','分钟','秒']]);
    if(seconds>0 && seconds<1)return (seconds<.01?'< '+fmt(.01):fmt(seconds))+units[2];
    return [h&&h+units[0],(m||h)&&m+units[1],s+units[2]].filter(Boolean).join(lang==='zh'?'':' ');
  }
  // Fixed comparison, independent of the editable process below.
  let prediction = null;
  const barrelShots = 450 / 50;
  const trialShots = barrelShots + 80 / 50;
  function showTrial() {
    const shots = Number($('trial-cycles').value) / 10;
    const barrel = shots <= barrelShots;
    $('trial-dot').classList.toggle('molten',shots>=barrelShots*.42);
    const [x,y] = barrel ? pointOn(paths[1],shots / barrelShots)
      : pointOn(paths[2],(shots - barrelShots) / (trialShots - barrelShots));
    $('trial-dot').setAttribute('transform','translate(' + (barrel ? x : x + 540) + ' ' + y + ')');
    $('trial-count').textContent=fmt(shots,1);
    $('trial-cycles').setAttribute('aria-valuetext',fmt(shots,1)+' '+label(copy.cycles));
    for (const seconds of [30,60]) $('trial-'+seconds).textContent=elapsed(shots*seconds);
  }
  function showPrediction() {
    for (const answer of ['same','double']) {
      $('predict-'+answer).setAttribute('aria-pressed',String(prediction===answer));
    }
    $('prediction-result').classList.toggle('correction',prediction==='double');
    $('prediction-result').textContent=prediction===null ? '' : label(prediction==='same'?copy.hit:copy.miss);
    $('comparison').hidden=prediction===null;
    showTrial();
  }
  function predict(answer) {
    if (prediction===null) $('trial-cycles').value=String(Math.round(trialShots*10));
    prediction=answer;
    showPrediction();
  }
  $('predict-same').addEventListener('click',()=>predict('same'));
  $('predict-double').addEventListener('click',()=>predict('double'));
  $('trial-cycles').addEventListener('input',showTrial);
  $('trial-reset').addEventListener('click',()=>{
    prediction=null;
    $('trial-cycles').value='0';
    showPrediction();
    $('predict-double').focus();
  });
  function updateMarker(){
    const [x,y,angle]=pointOn(paths[stage],position);
    const molten=stage===2 || (stage===1 && position>=.42);
    $('marker').setAttribute('transform','translate('+x+' '+y+') rotate('+angle+')');
    $('ink').setAttribute('rx',molten?9:5.7);$('ink').setAttribute('ry',molten?3:5.7);
    $('marker').firstElementChild.setAttribute('rx',molten?11:8);
    $('marker').firstElementChild.setAttribute('ry',molten?5:8);
    $('tracer-tail').setAttribute('visibility',molten?'visible':'hidden');
    const pct=Math.round(position*100);
    $('seek').value=pct;$('percentage').value=fmt(pct,0)+' %';
    const model=readModel();
    const atStation=model.sec[stage]*position;
    const previous=model.sec.slice(Number($('entry').value),stage).reduce((sum,time)=>sum+time,0);
    $('stage-clock').textContent=elapsed(atStation);
    $('elapsed-total').textContent=elapsed(previous+atStation);
  }
  function stageLabels(){
    for(const [i,name] of names.entries()){
      const btn=document.querySelector('[data-station="'+i+'"]');
      btn.hidden=i<Number($('entry').value);btn.textContent=label(name);btn.setAttribute('aria-pressed',String(i===stage));
    }
    $('station-no').textContent=label(['Station','Station','工位'])+' '+(stage+1-Number($('entry').value))+' / '+(3-Number($('entry').value));
    $('stage-title').textContent=label(names[stage]);$('stage-desc').textContent=label(descriptions[stage]);
    $('svg-title').textContent=label(names[stage])+' · '+label(descriptions[stage]);
    $('play').textContent=label(copy[playing?'pause':'run']);
    $('step').textContent=label(stage===2?copy.startOver:copy.nextStage);$('reset').textContent=label(copy.startOver);
    $('reset').hidden=stage===2;
  }
  function setStage(index,p=0){stage=index;position=p;drawStage();stageLabels();updateMarker()}
  function stop(){
    playing=false;lastTime=0;cancelAnimationFrame(frame);$('play').textContent=label(copy.run);
  }
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  function animate(now){
    if(!playing)return;
    const delta=lastTime?Math.min(.2,(now-lastTime)/1000):0;
    lastTime=now;position=Math.min(1,position+delta/8);updateMarker();
    if(position===1){
      if(stage===2){stop();return}
      setStage(stage+1);
    }
    frame=requestAnimationFrame(animate);
  }
  function play(){
    if(playing){stop();return}
    if(stage===2 && position===1)setStage(Number($('entry').value));
    if(motion.matches){
      if(position>=1)setStage(stage+1);
      position=Math.min(1,position+.25);updateMarker();return;
    }
    playing=true;stageLabels();frame=requestAnimationFrame(animate);
  }
  function buildInputs(){
    for (const [id,,unit,min,max,step,value] of fields){
      const row=document.createElement('div');row.className='input-row';
      const span=document.createElement('div');span.className='input-line';
      const name=document.createElement('label');name.htmlFor=id;
      const out=document.createElement('output');out.htmlFor=id;out.id=id+'-value';
      const input=document.createElement('input');input.id=id;input.type='range';input.min=min;input.max=max;input.step=step;input.value=value;
      input.addEventListener('input',refreshModel);
      span.append(name,out);row.append(span,input);$('inputs').append(row);
    }
  }
  function refreshModel(){
    for(const [id,title,unit] of fields){
      document.querySelector('label[for="'+id+'"]').textContent=label(title);
      $(id+'-value').value=fmt(Number($(id).value))+(unit?' '+unit:'');
    }
    const model=readModel();
    $('flow').textContent=fmt(model.flow)+' kg/h';
    const selected=model.sec.slice(Number($('entry').value));
    $('total').textContent=elapsed(selected.reduce((sum,n)=>sum+n,0));
    $('balance').replaceChildren();
    for(let i=0;i<names.length;i++){
      const row=$('balance').insertRow(),head=document.createElement('th');head.scope='row';head.textContent=label(names[i]);row.append(head);
      if(i<Number($('entry').value)){
        const skipped=row.insertCell();
        skipped.colSpan=3;skipped.textContent=label(copy.skipped);
        continue;
      }
      [model.sec[i]/3600,model.sec[i]/60,model.sec[i]/model.cycle].forEach((value,j)=>{
        const cell=row.insertCell();const v=fmt(value,j===0?4:2);cell.textContent=value>0 && Number(value.toFixed(j===0?4:2))===0?'< '+fmt(j===0?.0001:.01,4):v;
      });
    }
    const formula=['Schussmasse = Teilemasse × Kavitäten + Kaltanguss','Shot mass = part mass × cavities + cold runner','每模射料质量 = 单件质量 × 腔数 + 冷流道料'];
    $('formula').textContent=label(formula)+' = '+fmt(model.shot)+' g. '+fmt(model.shot/1000,3)+' kg × (3600 s/h / '+fmt(model.cycle)+' s) = '+fmt(model.flow)+' kg/h. '+label(['Der Heißkanal bleibt gefüllt. Sein Bestand gehört ausschließlich zur Verweilzeitrechnung.','The hot runner stays filled. Its inventory enters the residence-time calculation only.','热流道始终充满，其存料仅计入停留时间。']);
    const apparentCycles=selected.reduce((sum,n)=>sum+n,0)/model.cycle;
    $('shot-delay').textContent=label(['Ab der gewählten Zugabestelle entspricht der Mittelwert','From the selected addition point the mean corresponds to','从所选投放点算起，平均时间相当于'])+' '+fmt(apparentCycles)+' '+label(['Zyklen. Der erste sichtbare Farbumschlag am Teil lässt sich daraus nicht vorhersagen.','cycles. This does not predict the first visible colour change in a part.','个周期。不能据此预测第一个出现可见颜色变化的制件。']);
    updateMarker();
  }
  function answers(container, options, langTag, choice, callback){
    container.replaceChildren();
    for(const [id,title] of options){
      const btn=document.createElement('button');btn.type='button';btn.lang=langTag;
      btn.textContent=title;btn.classList.toggle('picked',id===choice);
      btn.addEventListener('click',()=>callback(id));
      container.append(btn);
    }
  }
  function showCase(){
    const [prompt,correct,why]=cases[caseIndex];
    $('case-number').textContent=label(['Fall','Case','案例'])+' '+(caseIndex+1)+' / '+cases.length;
    $('case-prompt').textContent=label(prompt);
    const order=[3,1,4,0,2];
    answers($('answers'),order.map(i=>[i,label(qualityTerms[i])]),lang,caseChoice,choice=>{
      caseChoice=choice;showCase();$('answers').children[order.indexOf(choice)].focus();
    });
    $('verdict').textContent=caseChoice===-1?'':caseChoice===correct?label(copy.correct)+' '+label(why):label(copy.tryAgain);
    $('next-case').hidden=caseChoice!==correct;
    $('next-case').textContent=label(copy[caseIndex===cases.length-1?'repeatCase':'nextCase']);
  }
  const terms=[
    ...qualityTerms,['Verweilzeit','residence time','停留时间'],['Trocknungstrichter','drying hopper','干燥料斗'],
    ['Plastifizierzylinder','plasticizing barrel','塑化料筒'],['Heißkanal','hot runner','热流道'],['Markierstoff','tracer','示踪剂']
  ];
  function populatePairs(){
    $('pair').replaceChildren();
    const languageNames=label([['Deutsch','Englisch','Chinesisch'],['German','English','Chinese'],['德语','英语','中文']]);
    locales.forEach((source,s)=>locales.forEach((target,t)=>{
      if(s===t)return;
      const option=document.createElement('option');option.value=source+'-'+target;option.textContent=languageNames[s]+' → '+languageNames[t];$('pair').append(option);
    }));
    $('pair').value=direction;
  }
  function showTerm(){
    const [src,dest]=direction.split('-');
    const target=locales.indexOf(dest);
    $('prompt-term').textContent=terms[termIndex][locales.indexOf(src)];$('prompt-term').lang=src;
    const offsets=[[1,4,0],[0,2,6],[3,0,5]][termIndex%3];
    const options=offsets.map(offset=>(termIndex+offset)%terms.length);
    answers($('terms'),options.map(i=>[i,terms[i][target]]),dest,termChoice,choice=>{
      termChoice=choice;showTerm();$('terms').children[options.indexOf(choice)].focus();
    });
    $('term-verdict').textContent=termChoice<0?'':label(copy[termChoice===termIndex?'correct':'tryAgain']);
    $('next-term').hidden=termChoice!==termIndex;$('next-term').textContent=label(copy.nextTerm);
  }
  function render(){
    document.documentElement.lang=lang==='zh'?'zh-CN':lang;
    document.title=label(copy.title)+' · Wilson';
    document.querySelectorAll('[data-text]').forEach(node=>{node.textContent=label(copy[node.dataset.text])});
    document.querySelectorAll('[data-language]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.language===lang)));
    $('lab-back').href='./?lang='+lang+sectionHash;
    $('refs').replaceChildren();
    for(const [publisher,subject,url] of sources){
      const li=document.createElement('li'),a=document.createElement('a');a.textContent=publisher+' · '+label(subject);a.href=url;li.append(a);$('refs').append(li);
    }
    showPrediction();stageLabels();refreshModel();populatePairs();showCase();showTerm();
    if(motion.matches){
      $('play').textContent=label(['25 % weiter','Advance 25%','前进 25%']);
      document.querySelector('[data-text="compressed"]').textContent=label(['Die Bewegungsreduktion ist aktiv. Mit jedem Schritt rückt die Spur um ein Viertel der Station vor.','Reduced motion is on. Each step moves the tracer through one quarter of the station.','已启用减少动态效果，每次操作前进本站的四分之一。']);
    }
  }
  document.querySelectorAll('[data-language]').forEach(btn=>btn.addEventListener('click',()=>{
    lang=btn.dataset.language;
    const url=new URL(location.href);url.searchParams.set('lang',lang);history.replaceState(null,'',url);
    render();
  }));
  function manualStage(index){stop();setStage(index);render()}
  document.querySelectorAll('[data-station]').forEach(btn=>btn.addEventListener('click',()=>manualStage(Number(btn.dataset.station))));
  $('seek').addEventListener('input',()=>{stop();position=Number($('seek').value)/100;updateMarker();stageLabels();if(motion.matches)render()});
  $('play').addEventListener('click',()=>{play();if(motion.matches)render()});
  $('step').addEventListener('click',()=>manualStage(stage===2?Number($('entry').value):stage+1));$('reset').addEventListener('click',()=>manualStage(Number($('entry').value)));
  $('entry').addEventListener('change',()=>manualStage(Number($('entry').value)));
  $('defaults').addEventListener('click',()=>{for(const [id,,,,,,value] of fields)$(id).value=value;$('entry').value='0';manualStage(0)});
  $('next-case').addEventListener('click',()=>{caseIndex=(caseIndex+1)%cases.length;caseChoice=-1;showCase();$('answers').firstElementChild.focus()});
  $('pair').addEventListener('change',()=>{direction=$('pair').value;termChoice=-1;showTerm()});
  $('next-term').addEventListener('click',()=>{termIndex=(termIndex+1)%terms.length;termChoice=-1;showTerm();$('terms').firstElementChild.focus()});
  motion.addEventListener('change',()=>{stop();render()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){stop();render()}});
  drawStage(1,$('trial-barrel'));
  drawStage(2,$('trial-runner'));
  buildInputs();drawStage();render();
})();
