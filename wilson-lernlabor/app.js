(function () {
  'use strict';
  var C = window.WILSON_CONTENT, M = window.MissionModel;
  var version = '0.1.14';
  var state = M.initial(), storageOK = true, scene = null, cutaway = true, highlightMode = 'original';
  var routeSolved = false, routeFeedback = null, sequenceFeedback = null, quizFeedback = null;
  var cyclePlaying = false, cycleTime = 0, cycleStageIndex = -1, cycleFrame = 0, cycleTimestamp = 0;
  var cycleReview = false, reviewDone = false, guidedCycleTime = 0;
  var chapters = ['explore','material','cycle','words','finish'];
  var exploreParts = M.REQUIRED.concat(C.terms.map(x=>x.id).filter(id=>!M.REQUIRED.includes(id)));
  var chapterSizes = [exploreParts.length,C.materialQuestions.length,C.cycle.length+1,C.wordTasks.length,C.recommendedFinalQuizIds.length+1];
  var overlayStage = -1, overlayLanguage = '', overlayPercent = -1;
  var activityStarted = null, activityTimer = 0;
  var toastTimeout, activeDialog = null, dialogOrigin = null;
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cycleDurations = [3500,5000,4500,8000,4000,4000];
  var totalCycle = cycleDurations.reduce(function(a,b){return a+b;},0);
  var $ = function(id){return document.getElementById(id);};
  var cycleLearning = window.WilsonCycleLearning?.mount($('cycle-learning'), {
    phases:C.cycle, durations:cycleDurations,
    onPractice:function(){if(cyclePlaying){setCyclePlaying(false);renderPanel();}}
  });
  function inCycle(){return cycleReview || (!state.view && state.phase==='cycle');}
  function cycleFinished(){return cycleReview ? reviewDone : state.cycleDone;}
  function updateCycleLearning(){
    cycleLearning?.update({visible:inCycle(),language:state.language,stageIndex:cycleStageIndex,elapsedMs:cycleTime,done:cycleFinished()});
  }
  var esc = function(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
  var ui = {
    prototype:['V'+version,'V'+version,'V'+version], level:['Auszubildender','Apprentice','学徒'],
    eyebrow:['MISSION 01 · SPRITZGUSS','MISSION 01 · INJECTION MOULDING','任务 01 · 注塑'],
    title:['Vom Granulat zum Formteil.','From pellets to a finished part.','从塑料颗粒到注塑件。'],
    duration:['5–10 Minuten','5–10 minutes','5–10 分钟'],levels:['Dein Lernpfad','Your learning path','学习路径'],
    sceneTitle:['SPRITZGIESSMASCHINE','INJECTION MOULDING MACHINE','注塑机'],schematic:['Lernmodell','Learning model','教学模型'],
    cutaway:['Schnitt','Cutaway','剖视'],noWebglTitle:['Bauteilansicht verfügbar','Component view available','可使用部件列表'],
    highlight:['Bauteilansicht','Component view','部件显示'],
    highlightOriginal:['Original','Original','原样'],
    highlightOutline:['Outline','Outline','描边'],
    highlightGlow:['Glow','Glow','发光'],
    highlightHelp:['Original zeigt die Lern- und Materialfarben. Outline und Glow ergänzen nur die Hervorhebung.','Original shows the learning and material colours. Outline and Glow only add emphasis.','原样模式显示教学色和材质色；描边与发光仅增加强调效果。'],
    noWebgl:['Dein Browser stellt gerade kein WebGL bereit. Über die Bauteilliste kannst du alle Aufgaben weiter bearbeiten.','Your browser cannot provide WebGL right now. You can still complete every task using the component list.','当前浏览器无法提供 WebGL。你仍可通过部件列表完成所有任务。'],
    gesture:['Ziehen zum Drehen · Scrollen zum Zoomen','Drag to rotate · Scroll to zoom','拖动旋转 · 滚动缩放'],
    touchGesture:['Ziehen zum Drehen · Zwei Finger zum Zoomen','Drag to rotate · Pinch to zoom','单指旋转 · 双指缩放'],
    safeView:['Virtueller Schnitt · Schutztür bleibt geschlossen','Virtual cutaway · Safety gate stays closed','虚拟剖视 · 安全门保持关闭'],
    components:['BAUTEILE ENTDECKEN','EXPLORE COMPONENTS','探索部件'],glossary:['Wörterbuch','Glossary','词汇表'],
    labNote:['Ein virtueller Lernraum. Vereinfacht dargestellt, ohne reale Maschineneinstellungen.','A virtual learning space. Simplified model, without real machine settings.','虚拟学习空间。模型经过简化，不包含真实机器参数。'],
    restart:['Neu starten','Restart','重新开始'],footer:['Lernen durch Entdecken','Learning through discovery','在探索中学习'],
    about:['Über diese Mission','About this mission','关于本任务'],
    saved:['Lernstand auf diesem Gerät gespeichert','Progress saved on this device','进度已保存在此设备'],
    unsaved:['Lernstand nur für diese Sitzung','Progress for this session only','进度仅保留在本次会话'],
    explore:['Erkunden','Explore','探索'],material:['Materialweg','Material path','材料路径'],cycle:['Zyklus','Cycle','循环'],words:['Fachwörter','Vocabulary','术语'],finish:['Abschluss','Finish','完成'],
    yourMission:['DEIN LERNAUFTRAG','YOUR MISSION','你的学习任务'],readyTitle:['Dein erstes Formteil.','Your first moulded part.','你的第一个注塑件。'],
    intro:['Begleite den Weg vom kleinen Kunststoffkorn zum fertigen Bauteil. Die Maschine wartet auf dich.','Follow a small plastic pellet on its journey to a finished part. Your machine is ready.','跟随小小的塑料颗粒，一步步了解它如何成为制件。机器已经准备好了。'],
    intro1:['Entdecke sechs zentrale Bauteile.','Explore six key components.','认识六个关键部件。'],
    intro2:['Setze den Spritzgießzyklus zusammen.','Put the moulding cycle in order.','排列注塑循环的步骤。'],
    materialStudy:['Vertiefung öffnen · Verweilzeit und Ausschuss','Explore residence time and scrap','拓展学习 · 停留时间与废品判定'],
    intro3:['Lerne Fachwörter in drei Sprachen.','Learn technical words in three languages.','学习三种语言的专业词汇。'],
    start:['Mission starten','Start mission','开始任务'],localNote:['Ohne Anmeldung · Dein Fortschritt bleibt auf diesem Gerät.','No mission account needed · Progress stays on this device.','无需任务账号 · 学习进度保存在此设备。'],
    exploreTitle:['Lerne deine Maschine kennen.','Meet your machine.','认识你的机器。'],
    exploreLead:['Lies, was das Bauteil macht. Mit „Weiter“ merkst du den Begriff und siehst das nächste Bauteil.','Read what the component does. Select “Continue” to remember the word and see the next component.','了解部件的作用后，点击「继续」，记住术语并查看下一个部件。'],
    suggested:['Als Nächstes entdecken','Explore next','下一个部件'],
    nextPart:['Weiter zum Bauteil','Next component','前往下一个部件'],
    remember:['Begriff merken','Remember this word','记住这个词'],
    remembered:['✓ Bereits gemerkt','✓ Remembered','✓ 已记住'],
    optional:['Zusätzlicher Begriff · im Wörterbuch verfügbar','Extra word · available in the glossary','补充词汇 · 可在词汇表中查看'],
    continue:['Weiter','Continue','继续'],toMaterial:['Dem Material folgen','Follow the material','跟随材料路径'],
    allExplored:['✓ Sechs Bauteile entdeckt. Jetzt kennst du die wichtigsten Stationen.','✓ Six components explored. You now know the key stations.','✓ 已认识六个部件。现在你了解了关键位置。'],
    materialTitle:['Wo geht es weiter?','Where does it go next?','接下来去哪里？'],
    materialLead:['Wähle die passende Stelle direkt an der Maschine oder in der Bauteilliste.','Choose the correct place on the machine or in the component list.','在机器上或部件列表中选择正确位置。'],
    question:['Aufgabe','Task','任务'],correct:['✓ Richtig.','✓ Correct.','✓ 正确。'],
    tryAgain:['↺ Noch ein Versuch.','↺ Try again.','↺ 再试一次。'],
    routeWrong:['Das ist noch nicht die gesuchte Station. Lies die Funktion des Bauteils und versuche es erneut.','That is not the station we need. Read the component function and try again.','这还不是要找的位置。阅读该部件的功能后再试一次。'],
    hint:['Tipp','Hint','提示'],routeDone:['✓ Der Materialweg ist vollständig.','✓ The material path is complete.','✓ 材料路径已完成。'],
    toCycle:['Zyklus zusammenstellen','Build the cycle','排列循环步骤'],
    sequenceTitle:['Ein Zyklus. Sechs Schritte.','One cycle. Six steps.','一个循环，六个步骤。'],
    sequenceLead:['Tippe die Schritte in der richtigen Reihenfolge an. Beginne mit dem Schließen des Werkzeugs.','Select the steps in the correct order. Start by closing the mould.','按正确顺序选择步骤，从合模开始。'],
    nextStep:['Nächster Schritt …','Next step …','下一步……'],
    sequenceWrong:['Dieser Schritt kommt später. Was muss davor geschehen?','This step comes later. What needs to happen first?','这个步骤在后面。之前需要完成什么？'],
    sequenceOK:['✓ Der Ablauf stimmt.','✓ The sequence is correct.','✓ 顺序正确。'],
    preparedMelt:['Für den ersten Schuss ist die Schmelze bereits vorbereitet. Beim Restkühlen wird die nächste Menge dosiert.','The melt for the first shot is already prepared. The next dose is prepared during the remaining cooling time.','第一模所需的熔体已经准备好。剩余冷却时间内将准备下一模的熔体。'],
    safetyCheck:['Schutztür geschlossen und überwacht.','Safety gate closed and monitored.','安全门已关闭，关门状态受监控。'],
    startCycle:['Zyklus starten','Start cycle','启动循环'],simulate:['ANIMATION · ZEITEN VERKÜRZT','ANIMATION · TIME COMPRESSED','动画 · 时间已缩短'],
    cycleTitle:['Beobachte dein Formteil.','Watch your part take shape.','观察制件的形成。'],
    cycleLead:['Verfolge Werkzeug, Schnecke und Material. Die Schnittansicht macht das Innere sichtbar.','Follow the mould, screw and material. The cutaway makes the inside visible.','观察模具、螺杆和材料。剖视图使内部结构清晰可见。'],
    pause:['Pause','Pause','暂停'],play:['Fortsetzen','Resume','继续'],step:['Nächste Phase','Next phase','下一阶段'],
    cycleComplete:['✓ Dein erstes Formteil ist fertig.','✓ Your first moulded part is ready.','✓ 你的第一个注塑件完成了。'],
    cycleCompleteDetail:['Das Werkzeug ist geöffnet, das Teil ausgeworfen. Die Schutztür blieb während des gesamten Ablaufs geschlossen.','The mould has opened and the part has been ejected. The safety gate stayed closed throughout.','模具已经打开，制件已被顶出。整个过程中安全门始终保持关闭。'],
    toWords:['Fachwörter anwenden','Use your vocabulary','运用专业词汇'],
    reduced:['Du kannst jede Phase einzeln ansehen oder die Animation starten.','View each phase separately or play the animation.','可逐个查看阶段，也可播放动画。'],
    wordTitle:['Wie heißt das auf Deutsch?','What is it called in German?','这个用德语怎么说？'],
    wordLead:['Schreibe eine passende Bezeichnung mit Artikel. Du hast zwei Versuche.','Write a German term that fits, including its article. You have two attempts.','请写出合适的德语术语，并加上定冠词。你有两次机会。'],
    answerLabel:['Artikel + Fachwort','German article + word','德语冠词 + 术语'],
    placeholder:['z. B. das Werkzeug','e.g. das Werkzeug','例如 das Werkzeug'],
    check:['Antwort prüfen','Check answer','检查答案'],
    wordEmpty:['Gib zuerst einen Artikel und ein Wort ein.','Enter an article and a word first.','请先输入冠词和单词。'],
    articleHint:['Dein Wort passt. Es braucht hier den Artikel','Your word fits. Include the article','这个词合适，请使用冠词'],
    otherTerms:['Hier passt auch','Also accepted here','这里也可使用'],
    revealed:['Zum Vergleichen','Compare with the answer','对照答案'],
    revealedNote:['Diesen Begriff nehmen wir in deine Wiederholung auf.','This word has been added to your review list.','此词已加入复习列表。'],
    checkTitle:['Noch zwei kurze Fragen.','Two final questions.','最后两个小问题。'],
    checkLead:['Verbinde die Wörter mit dem Prozess.','Connect the vocabulary with the process.','把术语与工艺过程联系起来。'],
    quizWrong:['Überlege noch einmal. Nutze den Hinweis und wähle erneut.','Think it through. Use the hint and choose again.','再想一想，根据提示重新选择。'],
    completeTitle:['Dein erstes Formteil. Geschafft!','Your first part. Well done!','第一个注塑件，完成！'],
    completeLead:['Du kennst die wichtigsten Bauteile und hast den Weg vom Granulat zum Formteil begleitet.','You know the key components and have followed the material from pellets to a moulded part.','你已认识主要部件，并了解了从塑料颗粒到注塑件的全过程。'],
    discovered:['Bauteile entdeckt','components explored','已认识的部件'],
    activeTime:['aktive Lernzeit','active learning time','有效学习时间'],
    firstTry:['auf Anhieb','first attempt','首次答对'],withRetry:['im zweiten Versuch','second attempt','第二次答对'],
    reviewWord:['zur Wiederholung','review word','需复习'],vocabResult:['Deine drei neuen Fachwörter','Your three new technical words','你的三个新术语'],
    practiceAgain:['Wörter noch einmal üben','Practise the words again','再次练习术语'],
    exploreFreely:['Maschine frei erkunden','Explore the machine freely','自由探索机器'],
    ownPace:['Die Mission ist auf 5–10 Minuten ausgelegt. Dein Tempo zählt; es gibt kein Zeitlimit.','Designed for 5–10 minutes. Work at your own pace; there is no time limit.','任务设计时长为 5–10 分钟。可按自己的节奏学习，没有时间限制。'],
    helpTitle:['So erkundest du das Lernlabor','Explore the learning lab','如何探索学习实验室'],
    glossaryTitle:['Dein Spritzguss-Wörterbuch','Your injection moulding glossary','你的注塑词汇表'],
    plural:['Plural','Plural','复数'],
    restartTitle:['Mission neu starten?','Restart the mission?','重新开始任务？'],
    restartBody:['Du setzt den Lernstand dieser Mission zurück. Deine Spracheinstellung bleibt erhalten.','This resets your progress in this mission. Your language setting is kept.','仅重置本任务的学习进度，语言设置将保留。'],
    cancel:['Abbrechen','Cancel','取消'],
    soundUnavailable:['Auf diesem Gerät ist für diese Sprache keine passende Stimme verfügbar. Die Texte bleiben vollständig lesbar.','No suitable voice is available for this language on this device. All text remains available.','此设备上没有适合该语言的语音。所有文字仍可阅读。'],
    soundUnsupported:['Dieser Browser unterstützt keine Sprachausgabe. Alle Begriffe stehen auch als Text bereit.','This browser does not support speech. Every word is also available as text.','此浏览器不支持语音。所有词汇均有文字显示。'],
    voiceError:['Die Sprachausgabe konnte nicht gestartet werden.','Speech playback could not start.','语音播放无法启动。'],
    learnword:['FACHWORT','TECHNICAL WORD','专业词汇'],selected:['AUSGEWÄHLTES BAUTEIL','SELECTED COMPONENT','选中的部件'],
    listen:['Anhören','Listen','收听'],close:['Schließen','Close','关闭'],
    wordsHidden:['Begriffe im Test ausgeblendet','Words hidden during the test','测试中已隐藏词汇'],
    corner:['Zur Lernecke','Learning Corner','返回学习角'],
    privacy:['Datenschutz','Privacy','隐私政策'],
    imprint:['Impressum','Legal notice','法律声明'],
    offline:['Offline-Version herunterladen','Download offline version','下载离线版本']
  };
  function t(key){var x=ui[key]||[key,key,key];return x[state.language==='en'?1:state.language==='zh'?2:0];}
  function tr(de,en,zh){return state.language==='en'?en:state.language==='zh'?zh:de;}
  function ct(obj,field){return state.language==='de'?obj[field]:(obj[field+'I18n']&&obj[field+'I18n'][state.language])||obj[field];}
  function term(id){return C.terms.find(function(x){return x.id===id;})||C.terms[0];}
  function termLabel(id){var x=term(id);return state.language==='de'?x.de:x[state.language];}
  function nextRequired(){return M.REQUIRED.find(function(id){return !state.explored.includes(id);});}
  function btn(label,action,style,attrs){return '<button type="button" class="'+(style||'primary-button')+'" data-action="'+action+'" '+(attrs||'')+'>'+label+'</button>';}
  function guideButton(action, detail){
    return '<div class="guide-bar">'+btn('<strong>'+t('continue')+'</strong><span>'+esc(detail)+'</span>',action,'primary-button guide-button')+'</div>';
  }
  function nextButton(label,action){return btn(label,action,'primary-button next-button');}
  function focusAction(action){
    var button=$('mission-panel').querySelector('[data-action='+action+']');
    if(button)button.focus({preventScroll:true});
  }
  function textButton(label,action){return btn(label,action,'text-button');}
  var soundIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4 5 9H2v6h3l6 5ZM15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14"/></svg>';
  var shieldIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 4 6v6c0 4 8 9 8 9s8-5 8-9V6ZM8 12l3 3 5-6"/></svg>';
  function speakButton(id,lang){return '<button type="button" class="audio-button" data-speak="'+id+'" data-voice="'+lang+'" aria-label="'+esc(t('listen')+' '+lang.toUpperCase())+'" title="'+esc(t('listen')+' '+lang.toUpperCase())+'">'+soundIcon+'</button>';}
  var store=globalThis.WilsonStorage||localStorage;
  try {var stored=store.getItem(M.STORAGE_KEY);if(stored)state=M.restore(stored);} catch(_){storageOK=false;}
  function languageFromUrl(){
    if(!window.location?.search)return null;
    var lang=new URLSearchParams(window.location.search).get('lang');
    return ['de','en','zh'].includes(lang)?lang:null;
  }
  state.language=languageFromUrl()||state.language;
  if(state.view && !validSection(state.view.chapter,state.view.step))state.view=null;
  routeSolved=state.routeSolved===true || (state.phase==='route' && state.routeSolved===null && C.materialQuestions[state.routeIndex]?.answer===state.selected);
  routeFeedback=state.phase==='route' && !routeSolved && state.routeAttempts[state.routeIndex]>0?'wrong':null;
  quizFeedback=state.wrongChoice===null?null:{correct:false,choice:state.wrongChoice};
  if(!C.terms.some(function(x){return x.id===state.selected;}))state.selected='machine';
  function updateActivity(){
    var now=performance.now(),active=!document.hidden&&!$('app-dialog').open&&!state.view&&state.phase!=='intro'&&state.phase!=='complete';
    if(activityStarted!==null)state.elapsedMs+=Math.max(0,now-activityStarted);
    activityStarted=active?now:null;
    if(active&&!activityTimer)activityTimer=setTimeout(function(){activityTimer=0;save();},5000);
    if(!active&&activityTimer){clearTimeout(activityTimer);activityTimer=0;}
  }
  function save(){
    updateActivity();
    state.routeSolved=state.phase==='route' && routeSolved;
    state.wrongChoice=state.phase==='check' && quizFeedback && !quizFeedback.correct?quizFeedback.choice:null;
    try{store.setItem(M.STORAGE_KEY,JSON.stringify(state));storageOK=true;}catch(_){storageOK=false;}
    $('save-status').textContent=t(storageOK?'saved':'unsaved');
  }
  function toast(message){clearTimeout(toastTimeout);$('toast').textContent=message;$('toast').hidden=false;toastTimeout=setTimeout(function(){$('toast').hidden=true;},5200);}
  function feedback(kind,message){return '<div class="feedback '+kind+'" role="status">'+message+'</div>';}
  function panelStart(kicker,title,lead,fraction){return '<div class="panel-body"><div class="panel-eyebrow"><span>'+kicker+'</span><span class="step-fraction">'+(fraction||'')+'</span></div>'+(title?'<h2>'+title+'</h2>':'')+(lead?'<p class="panel-lead">'+lead+'</p>':'');}
  function panelEnd(note){return '</div>'+(note?'<div class="panel-footer">'+shieldIcon+'<span>'+note+'</span></div>':'');}
  const studioImages = {
    machine: 'assets/machine-studio.webp',
    hopper: 'assets/hopper-studio.webp',
    screw: 'assets/screw-studio.webp',
    nozzle: 'assets/nozzle-studio.webp'
  };
  function nozzleCaption(){return tr(
    'Offene Maschinendüse, ausgebaut. Vorn liegt die Austrittsbohrung in der kugeligen Anlagefläche. Hinten sind Schlüsselflächen und Anschlussgewinde zu sehen.',
    'Open machine nozzle, removed. The melt outlet sits in the radiused seat at the front. The wrench flats and mounting thread are at the rear.',
    '拆下的开放式机器喷嘴。前端球面中央是出料孔，后部设有扳手平面和安装螺纹。'
  );}
  function studioLabel() { return tr('Detailbilder', 'Detail views', '细节图'); }
  function studioThumbnail(id) {
    return '<button type="button" class="studio-thumb" data-studio="'+id+'"><img src="'+studioImages[id]+'" alt="" loading="lazy"><span>'+esc(termLabel(id))+' · '+tr('vergrößern','enlarge','放大')+'</span></button>';
  }
  function vocabCard(id,compact,showImage){
    var x=term(id),note=ct(x,'note'),pnote=ct(x,'pluralNote');
    return '<div class="vocab-card">'+(showImage && studioImages[id] ? studioThumbnail(id) : '')+'<div class="vocab-tag">'+t('learnword')+'</div><div class="vocab-de-row"><span class="vocab-de" lang="de">'+esc(x.de)+'</span>'+speakButton(id,'de')+'</div>'+
      '<div class="vocab-row"><span class="lang-tag">EN</span><span lang="en">'+esc(x.en)+'</span>'+speakButton(id,'en')+'</div>'+
      '<div class="vocab-row"><span class="lang-tag">中文</span><span><span lang="zh">'+esc(x.zh)+'</span><span class="vocab-pinyin" lang="zh-Latn">'+esc(x.pinyin)+'</span></span>'+speakButton(id,'zh')+'</div>'+
      '<p class="vocab-description">'+esc(x.explanation[state.language]||x.explanation.de)+'</p>'+
      '<p class="vocab-plural">'+t('plural')+': <span lang="de">'+esc(x.plural)+'</span>'+(pnote?'<br>'+esc(pnote):'')+'</p>'+
      ((!compact&&note&&!pnote)?'<p class="note-small">'+esc(note)+'</p>':'')+
      (window.WilsonPartReference?.(id,state.language)||'')+'</div>';
  }
  function phaseNumber(){return {intro:0,explore:0,route:1,sequence:2,cycle:2,words:3,check:4,complete:5}[state.phase]||0;}
  let moldView = '';
  const moldViews = {
    nozzle: [
      ['Düsenseite', 'Nozzle side', '喷嘴侧'],
      ['Feste Seite · Vertiefung und Angusszugang', 'Fixed side · recess and sprue inlet', '定模侧 · 凹腔和主流道入口']
    ],
    ejector: [
      ['Auswerferseite', 'Ejector side', '顶出侧'],
      ['Bewegliche Seite · Kern und vier bündige Auswerferstifte', 'Moving side · core and four flush ejector pins', '动模侧 · 型芯和四根齐平顶针']
    ],
    pins: [
      ['Auswerferstifte ausfahren', 'Extend ejector pins', '伸出顶针'],
      ['Die vier Auswerferstifte treten durch die Bohrungen in der Auswerferseite.', 'Four ejector pins extend through the bores in the ejector side.', '四根顶针穿过动模侧的孔。']
    ],
    closed: [
      ['Werkzeug geschlossen', 'Mould closed', '合模'],
      ['Virtueller Schnitt · Der Kern greift in die Vertiefung. Dazwischen liegt der ringförmige Formhohlraum.', 'Virtual cutaway · The core fits into the recess, forming an annular cavity between them.', '虚拟剖切 · 型芯进入凹腔，两者之间形成环形型腔。']
    ]
  };
  const moldFacts = {
    nozzle: [
      ['steel','Feste Werkzeughälfte auf der Düsenseite','Fixed mould half on the nozzle side','喷嘴侧的定模'],
      ['empty','Vertiefung und Angusszugang – kein zweites Formteil','Recess and sprue inlet – not a second part','凹腔和主流道入口——不是第二个制件'],
      ['part','Das grüne Formteil sitzt gegenüber auf der beweglichen Seite','The green part remains opposite on the moving side','绿色制件留在对面的动模侧']
    ],
    ejector: [
      ['steel','Bewegliche Werkzeughälfte mit Kern','Moving mould half with core','带型芯的动模'],
      ['bore','Vier Durchbrüche für die Auswerferstifte','Four openings for the ejector pins','四个顶针孔'],
      ['part','Genau ein grünes Formteil auf der Auswerferseite','Exactly one green part on the ejector side','顶出侧只有一个绿色制件']
    ],
    pins: [
      ['bore','Vier Stifte fahren durch die Durchbrüche','Four pins extend through the openings','四根顶针穿过顶针孔'],
      ['part','Das Formteil wird vom Kern abgehoben','The part is lifted off the core','制件被从型芯上顶离'],
      ['steel','Die Auswerferplatte bewegt alle vier Stifte','The ejector plate moves all four pins','顶针板带动四根顶针']
    ],
    closed: [
      ['steel','Kern und Vertiefung greifen ineinander','Core and recess engage','型芯进入凹腔'],
      ['empty','Der ringförmige Zwischenraum ist die Kavität','The annular space between them is the cavity','两者之间的环形空间是型腔'],
      ['part','Erst nach dem Einspritzen entsteht dort das Formteil','The part is created there only after injection','注射后才在此形成制件']
    ]
  };
  function renderMoldInspector(){
    const selected=visiblePart();
    const visible=!inCycle()&&!wordTest()&&(state.view || ['intro','explore','route','sequence','complete'].includes(state.phase))&&
      (selected==='mold'||selected==='ejector');
    $('mold-inspector').hidden=!visible;
    if(visible&&!moldView){
      moldView=selected==='ejector'?'ejector':'nozzle';
      if(scene){scene.setCutaway(cutaway);scene.inspectMold?.(moldView,true);}
    }
    const closed=visible&&moldView==='closed';
    $('cutaway-button').disabled=closed;
    $('cutaway-button').setAttribute('aria-pressed',String(closed||cutaway));
    $('cutaway-button').classList.toggle('active',closed||cutaway);
    $('mold-views').setAttribute('aria-label',tr('Werkzeugansicht','Mould view','模具视图'));
    document.querySelectorAll('[data-mold-view]').forEach(button=>{
      const key=button.dataset.moldView;
      button.textContent=tr(...moldViews[key][0]);
      button.setAttribute('aria-pressed',String(moldView===key));
    });
    $('mold-view-note').textContent=moldView?tr(...moldViews[moldView][1]):
      tr('Wähle eine Werkzeugseite oder fahre die Auswerferstifte zur Ansicht aus.','Choose a mould half or extend the ejector pins for inspection.','选择一侧模具，或伸出顶针以查看。');
    $('mold-view-facts').innerHTML=visible&&moldView?moldFacts[moldView].map(function(fact){
      return '<li><span class="mold-fact-swatch '+fact[0]+'" aria-hidden="true"></span><span>'+esc(tr(fact[1],fact[2],fact[3]))+'</span></li>';
    }).join(''):'';
  }
  function clearMoldInspection(){
    if(!moldView)return;
    moldView='';
    if(scene){scene.setStage(state.cycleDone?'done':'idle',state.cycleDone?1:0);scene.setCutaway(cutaway);}
  }
  function validSection(chapter,step){
    return Number.isInteger(chapter)&&Number.isInteger(step)&&chapter>=0&&chapter<chapters.length&&step>=0&&step<chapterSizes[chapter];
  }
  function sectionId(chapter,step){
    if(chapter===0)return exploreParts[step];
    if(chapter===1)return C.materialQuestions[step].id;
    if(chapter===2)return step?C.cycle[step-1].id:'sequence';
    if(chapter===3)return C.wordTasks[step].termId;
    return C.recommendedFinalQuizIds[step]||'result';
  }
  function sectionHash(chapter,step){return '#lab/'+chapters[chapter]+'/'+sectionId(chapter,step);}
  function sectionFromHash(){
    const match=/^#lab\/([a-z]+)\/([a-z-]+)$/.exec(window.location?.hash||'');
    if(!match)return null;
    const chapter=chapters.indexOf(match[1]);
    if(chapter<0)return null;
    const step=Array.from({length:chapterSizes[chapter]},(_,i)=>sectionId(chapter,i)).indexOf(match[2]);
    return step<0?null:{chapter,step};
  }
  function writeSectionHash(view,replace){
    if(!window.history?.pushState || !window.location?.href)return;
    const next=view?sectionHash(view.chapter,view.step):'';
    if(next===window.location.hash)return;
    try{
      const url=new URL(window.location.href);
      url.hash=next;
      window.history[replace?'replaceState':'pushState'](null,'',url);
    }catch(_){/* Local offline viewers can restrict navigation history. */}
  }
  function wordTest(){return !state.view && state.phase==='words';}
  function visiblePart(){
    if(!state.view)return state.selected;
    const {chapter,step}=state.view;
    if(chapter===0)return exploreParts[step];
    if(chapter===1)return C.materialQuestions[step].answer;
    if(chapter===2)return 'mold';
    if(chapter===3)return C.wordTasks[step].termId;
    return 'part';
  }
  function currentSection(){
    if(state.view)return state.view;
    const chapter=Math.min(phaseNumber(),chapters.length-1);
    let step=-1;
    if(state.phase==='explore')step=exploreParts.indexOf(state.selected);
    if(state.phase==='route')step=state.routeIndex;
    if(state.phase==='sequence')step=0;
    if(state.phase==='cycle')step=Math.max(0,cycleStageIndex)+1;
    if(state.phase==='words')step=state.wordIndex;
    if(state.phase==='check')step=state.checkIndex;
    if(state.phase==='complete')step=chapterSizes[4]-1;
    return {chapter,step};
  }
  function adjacentSection(direction){
    let {chapter,step}=currentSection();
    step+=direction;
    if(step<0){chapter--;step=chapter>=0?chapterSizes[chapter]-1:0;}
    if(step>=chapterSizes[chapter]){chapter++;step=0;}
    return validSection(chapter,step)?{chapter,step}:null;
  }
  function sectionName(chapter,step){
    if(chapter===0)return termLabel(exploreParts[step]);
    if(chapter===1){
      const labels=[
        tr('Material zuführen','Feeding the material','供料'),tr('Material aufschmelzen','Melting the material','熔融'),
        tr('Schmelze weiterleiten','Transferring the melt','输送熔体'),tr('Form geben','Shaping the part','成型')
      ];
      return labels[step];
    }
    if(chapter===2)return step?C.cycle[step-1][state.language]:tr('Ablauf ordnen','Order the stages','排列阶段');
    if(chapter===3)return state.view?termLabel(C.wordTasks[step].termId):tr('Wort ','Word ','术语 ')+(step+1);
    return step===chapterSizes[4]-1?tr('Mein Ergebnis','My result','我的成绩'):tr('Frage ','Question ','问题 ')+(step+1);
  }
  function chapterEntry(chapter){
    if(chapter===2)return 1;
    if(chapter===4 && state.phase==='complete')return chapterSizes[4]-1;
    return 0;
  }
  function renderNavigation(){
    const {chapter,step}=currentSection(),earned=phaseNumber();
    const nav=$('progress-nav');
    const chapterMarkup=chapters.map(function(key,i){
      const active=i===chapter,done=i<earned;
      const first=chapterEntry(i);
      return (i?'<div aria-hidden="true" class="progress-line '+(i<=earned?'done':'')+'"></div>':'')+
        '<a href="'+sectionHash(i,first)+'" class="progress-item '+(done?'done ':'')+(active?'current':'')+'" data-action="chapter" data-chapter="'+i+'"'+
        (active?' aria-current="step"':'')+(done?' aria-label="'+esc(t(key)+' · '+tr('abgeschlossen','completed','已完成'))+'"':'')+'><span class="step-number" aria-hidden="true">'+(done?'✓':i+1)+'</span><span>'+t(key)+'</span></a>';
    }).join('');
    if(nav.innerHTML!==chapterMarkup)nav.innerHTML=chapterMarkup;
    const select=$('section-select'),label=tr('Teilabschnitt wählen','Choose a section','选择小节');
    const options=(step<0?'<option value="-1" disabled>'+label+'</option>':'')+
      Array.from({length:chapterSizes[chapter]},(_,i)=>'<option value="'+i+'">'+(i+1)+' · '+esc(sectionName(chapter,i))+'</option>').join('');
    if(select.innerHTML!==options)select.innerHTML=options;
    select.value=String(step);
    select.setAttribute('aria-label',t(chapters[chapter])+' · '+label);
    $('section-nav').setAttribute('aria-label',tr('Teilabschnitte','Chapter sections','章节小节'));
    $('section-prev').textContent=tr('‹ Zurück','‹ Back','‹ 上一节');
    $('section-next').textContent=tr('Weiter ›','Next ›','下一节 ›');
    $('section-prev').disabled=!adjacentSection(-1);
    $('section-next').disabled=!adjacentSection(1);
    $('section-resume').hidden=!state.view;
    $('section-resume').textContent=state.phase==='complete'?tr('Zum Ergebnis','Back to result','返回成绩'):state.phase==='intro'?tr('Zum Missionsstart','Back to mission start','返回任务首页'):tr('Zur laufenden Aufgabe','Resume my task','返回当前任务');
  }
  function renderSection(){
    const {chapter,step}=state.view;
    const title=sectionName(chapter,step),fraction=(step+1)+' / '+chapterSizes[chapter];
    let h=panelStart(tr('Nachschlagen','Reference','查阅')+' · '+t(chapters[chapter]),title,null,fraction);
    if(chapter===0)h+=vocabCard(exploreParts[step],false,true);
    if(chapter===1){
      const q=C.materialQuestions[step];
      h+='<p class="task-prompt">'+esc(ct(q,'question'))+'</p><p>'+esc(ct(q,'feedback'))+'</p>'+vocabCard(q.answer,true,true);
    }
    if(chapter===2)h+='<ol class="review-stages">'+C.cycle.map((stage,i)=>'<li>'+btn(esc(stage[state.language]),'view-stage','text-button','data-step="'+(i+1)+'"')+'</li>').join('')+'</ol>';
    if(chapter===3){
      const task=C.wordTasks[step];
      h+='<p>'+esc(ct(task,'prompt'))+'</p>'+vocabCard(task.termId,false,true);
      if(task.accepted.length>1)h+='<p>'+t('otherTerms')+' · <span lang="de">'+task.accepted.slice(1).map(esc).join(', ')+'</span></p>';
    }
    if(chapter===4 && step<C.recommendedFinalQuizIds.length){
      const q=C.quiz.find(item=>item.id===C.recommendedFinalQuizIds[step]);
      h+='<p class="task-prompt">'+esc(ct(q,'question'))+'</p><details class="review-answer"><summary>'+tr('Antwort ansehen','Show answer','查看答案')+'</summary><p>'+esc(ct(q,'choices')[q.correct])+'</p><p>'+esc(ct(q,'feedback'))+'</p></details>';
    }else if(chapter===4){
      h+='<p>'+tr('Nach den beiden Abschlussfragen findest du hier deine Auswertung.','Your results will appear here after the two final questions.','完成两道结业题后，即可在此查看成绩。')+'</p>'+
        '<p>'+t('discovered')+' · '+state.explored.length+' / '+M.REQUIRED.length+'</p>';
    }
    return h+panelEnd(t('localNote'));
  }
  function openSection(chapter,step,fromHistory){
    if(!validSection(chapter,step))return;
    if(chapter===4 && step===chapterSizes[4]-1 && state.phase==='complete'){resumeMission(fromHistory);return;}
    if(!state.view){
      if(wordTest()&&!state.wordResults[state.wordIndex])state.wordDraft=($('word-answer')?.value||'').slice(0,100);
      if(state.phase==='cycle')guidedCycleTime=cycleTime;
    }
    updateActivity();setCyclePlaying(false);clearMoldInspection();
    state.view={chapter,step};
    if(!fromHistory)writeSectionHash(state.view);
    cycleReview=chapter===2 && step>0;reviewDone=false;
    if(cycleReview){
      cycleTime=cycleDurations.slice(0,step-1).reduce((sum,time)=>sum+time,0);
      cycleStageIndex=-1;
      if(scene){cutaway=true;scene.setCutaway(true);scene.select('mold');}
      setCycleFrame();
    }else{
      $('cycle-overlay').hidden=true;
      if(scene){scene.setStage('idle',0);scene.select(visiblePart());focusComponent(visiblePart());}
    }
    render();
  }
  function resumeMission(fromHistory){
    if(!fromHistory)writeSectionHash(null);
    updateActivity();setCyclePlaying(false);clearMoldInspection();
    state.view=null;cycleReview=false;reviewDone=false;
    $('cycle-overlay').hidden=true;
    if(scene){
      scene.setStage(state.cycleDone?'done':'idle',state.cycleDone?1:0);
      scene.select(state.selected);scene.resetView();
      if(state.phase==='explore'||state.phase==='route'||state.selected==='nozzle')focusComponent(state.selected);
    }
    if(state.phase==='cycle'){
      cycleTime=state.cycleDone?totalCycle:guidedCycleTime;cycleStageIndex=-1;setCycleFrame();
    }
    render();$('mission-panel').focus({preventScroll:true});
  }
  function renderGlobal(){
    updateCycleLearning();
    document.documentElement.lang=state.language;
    var materialLink=document.getElementById('material-study-link');
    if(materialLink){
      const params = new URLSearchParams({lang: state.language});
      if(state.view)params.set('section',sectionHash(state.view.chapter,state.view.step).slice(1));
      materialLink.href='materialzeit.html?'+params;
    }
    $('corner-link').href='https://thetwokings.de/wilson?lang='+state.language;
    document.title=t('title')+' · Wilsons Lernlabor';
    document.querySelectorAll('[data-i18n]').forEach(function(el){el.textContent=t(el.dataset.i18n);});
    if(window.matchMedia('(pointer:coarse)').matches){var hint=document.querySelector('[data-i18n=gesture]');if(hint)hint.textContent=t('touchGesture');}
    document.querySelectorAll('[data-lang]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.lang===state.language));});
    $('dialog-close').setAttribute('aria-label',t('close'));
    var accessibility={
      'help-button':tr('Hilfe und Bedienung','Help and controls','帮助与操作'),
      'reset-camera':tr('Ansicht zurücksetzen','Reset view','重置视图'),
      'zoom-in':tr('Vergrößern','Zoom in','放大'),
      'zoom-out':tr('Verkleinern','Zoom out','缩小'),
      'cutaway-button':tr('Virtuelle Schnittansicht','Virtual cutaway','虚拟剖视'),
      'mission-panel':tr('Dein Lernauftrag','Your learning task','你的学习任务'),
      'progress-nav':tr('Missionsfortschritt','Mission progress','任务进度'),
      'parts-list':tr('Bauteile auswählen','Select components','选择部件'),
      'machine-canvas':tr('Interaktive 3D-Spritzgießmaschine. Ziehen zum Drehen, zwei Finger oder Mausrad zum Zoomen. Bauteile auch unten auswählen.','Interactive 3D injection moulding machine. Drag to rotate, pinch or scroll to zoom. Components are also selectable below.','交互式三维注塑机。拖动旋转，双指或滚轮缩放，也可通过下方列表选择部件。')
    };
    Object.keys(accessibility).forEach(function(id){$(id).setAttribute('aria-label',accessibility[id]);if(id.indexOf('zoom')===0||id==='reset-camera'||id==='cutaway-button')$(id).setAttribute('title',accessibility[id]);});
    document.querySelector('.skip-link').textContent=tr('Zum Lernauftrag','Skip to learning task','跳转到学习任务');
    document.querySelector('.top-actions').setAttribute('aria-label',tr('Sprache und Hilfe','Language and help','语言与帮助'));
    document.querySelector('.scene-column').setAttribute('aria-label',tr('Interaktive 3D-Spritzgießmaschine','Interactive 3D injection moulding machine','交互式三维注塑机'));
    document.querySelector('.scene-toolbar').setAttribute('aria-label',tr('3D-Ansicht','3D view','三维视图'));
    renderNavigation();
    var conceal=wordTest(),selected=visiblePart();
    $('parts-list').innerHTML=C.terms.map(function(x){
      var label=conceal?(state.language==='zh'?x.zh:x.en):(state.language==='de'?x.singular:state.language==='en'?x.en:x.zh);
      return '<button type="button" class="part-button '+(selected===x.id?'active ':'')+(x.required?'required ':'')+(state.explored.includes(x.id)?'learned':'')+'" data-select="'+x.id+'" aria-pressed="'+(selected===x.id)+'"><span class="part-dot"></span>'+esc(label)+'</button>';
    }).join('');
    $('studio-button').textContent=studioLabel();
    $('studio-button').hidden=conceal;
    $('glossary-button').disabled=conceal;
    $('glossary-button').title=conceal?t('wordsHidden'):t('glossary');
    renderSceneLabel();
    renderMoldInspector();
    const screwLab=document.getElementById('screw-rsp');
    if(screwLab){
      $('screw-inspector').hidden=inCycle()||conceal||selected!=='screw';
      screwLab.textContent=tr('Rückstromsperre · Kugel und Sperrring','Non-return valve · Ball and check ring','止逆阀 · 钢球与止逆环');
      screwLab.href='/wilson-lernlabor/rsp-labor.html?from=lab&lang='+state.language;
    }
    $('nozzle-inspector').hidden=inCycle()||conceal||selected!=='nozzle';
    $('nozzle-view-note').textContent=tr('Die Spritzeinheit ist zur Ansicht zurückgezogen. Im dargestellten Zyklus liegt die Düsenspitze an der Angussbuchse an.','The injection unit is retracted for inspection. During the cycle shown here, the nozzle tip stays seated against the sprue bush.','为便于观察，注射单元已后退。在本循环中，喷嘴头贴合模具浇口套。');
    $('nozzle-detail').textContent=tr('Ausgebaute Düse im Detail','Inspect the nozzle off the machine','查看拆下的喷嘴');
    const nozzleLab=document.getElementById('nozzle-en37');
    if(nozzleLab){
      nozzleLab.textContent=tr('EN 37 · Interaktives Düsenlabor','EN 37 · Interactive nozzle lab','EN 37 · 交互式喷嘴实验室');
      nozzleLab.href='/wilson-lernlabor/en37-labor.html?from=lab&lang='+state.language;
    }
    $('save-status').textContent=t(storageOK?'saved':'unsaved');
  }
  function renderSceneLabel(){
    var x=term(visiblePart());
    $('scene-selection').hidden=inCycle();
    var label=wordTest()?(state.language==='zh'?x.zh:x.en):x.de;
    $('scene-selection').innerHTML='<div class="selection-label"><span class="selection-kicker">'+t('selected')+'</span><span class="selection-word">'+esc(label)+'</span><span class="selection-languages">'+esc(x.en)+' · '+esc(x.zh)+'</span></div>';
  }
  function renderIntro(){
    return guideButton('start',t('start'))+panelStart(t('yourMission'),t('readyTitle'),t('intro'),'01 / 01')+
      studioThumbnail('machine')+
      '<div class="intro-points">'+[1,2,3].map(function(i){return '<div class="intro-point"><span class="point-icon">'+i+'</span><span>'+t('intro'+i)+'</span></div>';}).join('')+'</div>'+
      '<p class="note-small">'+t('ownPace')+'</p>'+panelEnd(t('localNote'));
  }
  function renderExplore(){
    var x=term(state.selected);
    var learn=x.required&&!state.explored.includes(x.id);
    var next=M.REQUIRED.find(function(id){return id!==x.id&&!state.explored.includes(id);});
    var detail=learn?tr(x.singular+' merken','Remember '+x.en,'记住'+x.zh):next?termLabel(next):t('material');
    var h=guideButton('explore-next',detail)+panelStart(t('yourMission'),t('exploreTitle'),t('exploreLead'),state.explored.length+' / 6');
    h+='<div class="progress-track"><div class="progress-fill" style="width:'+(state.explored.length/6*100)+'%"></div></div>';
    h+=vocabCard(state.selected,false,true);
    if(!x.required)h+='<p class="note-small">'+t('optional')+'</p>';
    if(state.explored.includes(x.id))h+=feedback('good',t('remembered'));
    h+='<div class="checklist">'+M.REQUIRED.map(function(id){return '<span class="check-chip '+(state.explored.includes(id)?'done':'')+'">'+(state.explored.includes(id)?'✓ ':'')+esc(term(id).singular)+'</span>';}).join('')+'</div>';
    return h+panelEnd(t('safeView'));
  }
  function renderRoute(){
    var q=C.materialQuestions[Math.min(state.routeIndex,3)];
    var h=panelStart(t('material'),t('materialTitle'),t('materialLead'),(state.routeIndex+1)+' / 4');
    h+='<div class="progress-track"><div class="progress-fill" style="width:'+(state.routeIndex/4*100)+'%"></div></div>';
    h+='<p class="task-prompt">'+esc(ct(q,'question'))+'</p>';
    if(routeSolved){
      h+=feedback('good',t('correct')+' '+esc(ct(q,'feedback')))+vocabCard(q.answer,true)+nextButton(state.routeIndex===3?t('toCycle'):t('continue'),'route-next');
    }else{
      if(routeFeedback)h+=feedback('retry',t('tryAgain')+' '+t('routeWrong')+(state.routeAttempts[state.routeIndex]>=2?'<br><strong>'+t('hint')+': '+esc(term(q.answer).de)+'</strong>':''));
      h+=vocabCard(state.selected,true);
    }
    return h+panelEnd(tr('Tipp: Du kannst alle Bauteile mit Maus, Touch oder Tastatur auswählen.','Tip: every component is selectable with a mouse, touch or keyboard.','提示：所有部件均可用鼠标、触摸或键盘选择。'));
  }
  function renderSequence(){
    var count=state.sequence.length,order=['hold','open','close','eject','cool','inject'];
    var h=panelStart(t('cycle'),t('sequenceTitle'),t('sequenceLead'),count+' / 6');
    h+='<div class="sequence-list">';
    for(var i=0;i<6;i++)h+='<div class="sequence-slot '+(i>=count?'empty':'')+'"><span class="slot-index">'+(i+1)+'</span><span>'+(i<count?esc(C.cycle[i][state.language]):i===count?t('nextStep'):'···')+'</span></div>';
    h+='</div>';
    if(count<6)h+='<div class="sequence-options">'+order.filter(function(id){return !state.sequence.includes(id);}).map(function(id){var s=C.cycle.find(function(x){return x.id===id;});return btn(esc(s[state.language]),'sequence-pick','sequence-option', 'data-stage="'+id+'"');}).join('')+'</div>';
    if(sequenceFeedback)h+=feedback(sequenceFeedback==='good'?'good':'retry',sequenceFeedback==='good'?t('sequenceOK'):t('tryAgain')+' '+t('sequenceWrong'));
    if(count===6){
      h+='<p class="note-small">'+t('preparedMelt')+'</p><label class="safety-check"><input id="safety-checkbox" type="checkbox" '+(state.safetyReady?'checked':'')+'><span>'+t('safetyCheck')+'</span></label>'+btn(t('startCycle'),'start-cycle','primary-button',state.safetyReady?'':'disabled');
    }
    return h+panelEnd(t('safeView'));
  }
  function closureLabel(){return tr('Werkzeugschutz üben','Practise mould protection','练习模具保护');}
  function renderCycle(){
    var done=cycleFinished();
    var phase=C.cycle[Math.max(0,cycleStageIndex)];
    var h=panelStart((cycleReview?tr('Nachschlagen · ','Reference · ','查阅 · '):'')+t('cycle'),done?t('cycleComplete'):esc(phase[state.language]),done?t('cycleCompleteDetail'):esc(ct(phase,'text')),done?'':(Math.max(0,cycleStageIndex)+1)+' / '+C.cycle.length);
    if(!done){
      if(reducedMotion)h+='<p class="note-small">'+t('reduced')+'</p>';
      h+='<div class="button-row">';
      h+=btn(t(cyclePlaying?'pause':cycleTime===0?'startCycle':'play'),'toggle-cycle','secondary-button');
      h+=btn(t('step'),'cycle-step','secondary-button')+'</div>';
      if(phase.id==='close' && !cyclePlaying && $('closure-study')){
        h+='<div class="button-row">'+btn(closureLabel(),'closure-study','secondary-button','id="closure-study-link"')+'</div>';
      }
    }else{
      if(!cycleReview)h+=nextButton(t('toWords'),'to-words');
      h+=btn(tr('Zyklus wiederholen','Replay cycle','重播循环'),'repeat-cycle','secondary-button');
    }

    return h+panelEnd(t('safeView'));
  }
  function assessedWord(task,i){
    var detail=state.wordDetails[i];
    return task.accepted.includes(detail)?detail:task.accepted[0];
  }
  function wordHint(task,i){
    var detail=state.wordDetails[i]||'';
    var hint=(task.hints||[]).find(function(h){return h.id===detail;});
    if(hint)return esc(hint[state.language]);
    var article=detail.match(/^article:(der|die|das)$/);
    if(article)return t('articleHint')+' <strong lang="de">'+article[1]+'</strong>.';
    return esc(ct(task,'prompt'));
  }
  function renderWords(){
    var i=state.wordIndex,task=C.wordTasks[i],x=term(task.termId),result=state.wordResults[i];
    var h=panelStart(t('words'),t('wordTitle'),t('wordLead'),(i+1)+' / 3');
    h+='<p class="task-prompt">'+esc(ct(task,'prompt'))+'</p><div class="word-question"><p class="translation" lang="en">'+esc(x.en)+'</p><p class="chinese" lang="zh">'+esc(x.zh)+'</p><p class="pinyin" lang="zh-Latn">'+esc(x.pinyin)+'</p></div>';
    if(!result){
      h+='<form id="word-form" class="word-form" autocomplete="off"><label class="answer-label" for="word-answer">'+t('answerLabel')+'</label><input id="word-answer" class="word-input" name="answer" type="text" lang="de" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="'+esc(t('placeholder'))+'" maxlength="100" aria-describedby="word-feedback"><div id="word-feedback">'+(state.wordAttempts[i]>0?feedback('retry',t('tryAgain')+' '+wordHint(task,i)):'')+'</div><button class="primary-button" type="submit">'+t('check')+'</button></form>';
    }else{
      var matched=assessedWord(task,i);
      var note=task.answerNotes&&task.answerNotes[matched];
      var alternatives=task.accepted.filter(function(label){return label!==matched;});
      var guidance=result==='revealed'&&state.wordDetails[i]?'<br>'+wordHint(task,i):'';
      h+=feedback(result==='revealed'?'review':'good',(result==='revealed'?t('revealed'):t('correct'))+' <strong lang="de">'+esc(matched)+'</strong>'+guidance+(result==='revealed'?'<br>'+t('revealedNote'):''));
      h+='<p class="note-small">'+esc(note?note[state.language]:x.explanation[state.language])+'</p>';
      if(alternatives.length)h+='<p class="note-small">'+t('otherTerms')+' · <span lang="de">'+alternatives.map(esc).join(', ')+'</span></p>';
      if(x.pluralNote)h+='<p class="note-small">'+esc(ct(x,'pluralNote'))+'</p>';
      h+='<div class="button-row">'+nextButton(t('continue'),'word-next')+'</div>';
    }
    return h+panelEnd(tr('Großschreibung wird fair behandelt. Der Artikel gehört zur Antwort.','Capitalisation is treated fairly. Include the German article.','大小写不影响判分，请在答案中包含德语冠词。'));
  }
  function currentQuiz(){return C.quiz.find(function(q){return q.id===C.recommendedFinalQuizIds[state.checkIndex];});}
  function renderCheck(){
    var q=currentQuiz(),choices=ct(q,'choices'),solved=state.checkResults.length>state.checkIndex;
    var h=panelStart(t('finish'),t('checkTitle'),t('checkLead'),(state.checkIndex+1)+' / 2');
    h+='<p class="task-prompt">'+esc(ct(q,'question'))+'</p><div class="quiz-options">'+choices.map(function(c,i){
      var cls=solved&&i===q.correct?'correct':quizFeedback&&quizFeedback.choice===i&&!quizFeedback.correct?'incorrect':'';
      return btn('<span>'+String.fromCharCode(65+i)+'</span>'+esc(c),'quiz-answer','quiz-option '+cls,'data-choice="'+i+'" '+(solved?'disabled':''));
    }).join('')+'</div>';
    if(solved)h+=feedback('good',t('correct')+' '+esc(ct(q,'feedback')))+nextButton(t('continue'),'quiz-next');
    else if(quizFeedback)h+=feedback('retry',t('tryAgain')+' '+t('quizWrong')+'<br>'+esc(ct(q,'feedback')));
    return h+panelEnd(t('safeView'));
  }
  function timeText(ms){var sec=Math.floor(ms/1000);return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');}
  function renderComplete(){
    var h=panelStart(t('finish'),'',null,'');
    h+='<div class="completion"><div class="badge-illustration" aria-hidden="true"><svg viewBox="0 0 64 64"><path d="m32 4 21 12v26L32 55 11 42V16ZM11 16l21 13 21-13M32 29v26M23 18l9-5 9 5-9 5Z"/><path d="m39 49 6 6 13-15" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg></div><h2>'+t('completeTitle')+'</h2><p class="panel-lead">'+t('completeLead')+'</p><div class="stat-grid"><div class="stat"><strong>6 / 6</strong><span>'+t('discovered')+'</span></div><div class="stat"><strong class="elapsed-indicator">'+timeText(state.elapsedMs)+'</strong><span>'+t('activeTime')+'</span></div></div><div class="completion-summary"><strong>'+t('vocabResult')+'</strong></div><div class="result-words">'+C.wordTasks.map(function(task,i){
      var k=state.wordResults[i]==='first'?'firstTry':state.wordResults[i]==='retry'?'withRetry':'reviewWord';
      return '<div class="result-word"><span lang="de">'+esc(assessedWord(task,i))+'</span><span>'+t(k)+'</span></div>';
    }).join('')+'</div>'+btn(t('practiceAgain'),'practice')+'<div class="button-row">'+btn(t('exploreFreely'),'free-explore','secondary-button')+'</div><p class="note-small">'+t('ownPace')+'</p></div>'+panelEnd(t('localNote'));
    return h;
  }
  function renderPanel(){
    var study=$('closure-study');
    if(study){study.hidden=cyclePlaying || inCycle() || wordTest();study.textContent='TTK M01 · '+closureLabel();}
    var renderers={intro:renderIntro,explore:renderExplore,route:renderRoute,sequence:renderSequence,cycle:renderCycle,words:renderWords,check:renderCheck,complete:renderComplete};
    document.documentElement.classList.toggle('in-cycle',inCycle());
    document.documentElement.classList.toggle('has-guide',!state.view&&(state.phase==='intro'||state.phase==='explore'));
    $('mission-panel').innerHTML=state.view?(cycleReview?renderCycle():renderSection()):(renderers[state.phase]||renderIntro)();
    if(wordTest()&&!state.wordResults[state.wordIndex])$('word-answer').value=state.wordDraft;
  }
  function render(){renderGlobal();renderPanel();save();}
  function focusComponent(id){
    if(scene)scene.focus?.(id,reducedMotion);
  }
  function enterPhase(phase){
    clearMoldInspection();
    if('speechSynthesis' in window)window.speechSynthesis.cancel();
    setCyclePlaying(false);
    updateActivity();
    state.phase=phase;
    if(phase!=='words')state.wordDraft='';
    if(phase==='explore')state.selected=nextRequired()||state.selected;
    if(phase==='route'){routeSolved=false;routeFeedback=null;state.selected='granules';}
    if(phase==='sequence'){state.selected='mold';sequenceFeedback=null;state.safetyReady=false;if(scene)scene.setStage('idle',0);}
    if(phase==='words'){state.selected=C.wordTasks[state.wordIndex].termId;}
    if(phase==='complete'){state.completedAt=new Date().toISOString();state.selected='part';}
    if(scene)scene.select(state.selected);
    if(phase==='explore'||phase==='route')focusComponent(state.selected);
    if(phase==='sequence'&&scene)scene.resetView();
    $('cycle-overlay').hidden=phase!=='cycle';
    render();
    if(window.innerWidth<701)$(phase==='explore'&&!$('highlight-control').hidden?'highlight-control':'mission-panel').scrollIntoView({behavior:reducedMotion?'auto':'smooth',block:'start'});
    if(phase==='explore')focusAction('explore-next');else $('mission-panel').focus({preventScroll:true});
  }
  function select(id){
    if(inCycle()||!C.terms.some(function(x){return x.id===id;}))return;
    if(state.view){
      if(state.view.chapter===0)openSection(0,exploreParts.indexOf(id));
      else openDialog('component',id);
      return;
    }
    clearMoldInspection();
    state.selected=id;if(scene)scene.select(id);
    if(state.phase==='explore'||(id==='nozzle'&&!['words','cycle','route'].includes(state.phase)))focusComponent(id);
    if(state.phase==='route'&&!routeSolved){
      var q=C.materialQuestions[state.routeIndex];
      if(id===q.answer){routeSolved=true;routeFeedback=null;focusComponent(id);}
      else{state.routeAttempts[state.routeIndex]++;routeFeedback='wrong';}
    }
    if(state.phase==='words'){renderGlobal();save();return;}
    if(state.phase==='cycle'){renderGlobal();save();return;}
    render();
    if(id==='nozzle'&&state.phase==='route'&&!routeSolved)focusComponent(id);
    if(state.phase==='route'&&routeSolved)focusAction('route-next');
    if(state.phase==='complete'&&id!=='mold'&&id!=='ejector'&&id!=='nozzle')openDialog('component',id);
  }
  function setCycleFrame(){
    var time=cycleTime,index=0,start=0;
    while(index<cycleDurations.length-1&&time>=start+cycleDurations[index]){start+=cycleDurations[index];index++;}
    var progress=Math.min(1,(time-start)/cycleDurations[index]);
    if(scene)scene.setStage(C.cycle[index].id,progress);
    if(index!==cycleStageIndex){
      cycleStageIndex=index;
      if(cycleReview && state.view.step!==index+1){state.view.step=index+1;writeSectionHash(state.view,true);}
      renderNavigation();
      scene?.focusCycle?.(C.cycle[index].id,reducedMotion);
      renderPanel();
    }
    var overlay=$('cycle-overlay'),percent=Math.min(100,Math.round(cycleTime/totalCycle*100));
    overlay.hidden=false;
    if(index!==overlayStage||state.language!==overlayLanguage){
      overlayStage=index;overlayLanguage=state.language;overlayPercent=-1;
      overlay.innerHTML='<div class="cycle-overlay-head"><span>'+esc(C.cycle[index][state.language])+'</span><span id="cycle-percent"></span></div><div class="cycle-overlay-sub">'+t('simulate')+'</div><div class="progress-track"><div id="cycle-fill" class="progress-fill"></div></div>';
    }
    if(percent!==overlayPercent){
      overlayPercent=percent;
      $('cycle-percent').textContent=percent+'%';$('cycle-fill').style.width=percent+'%';
    }
    if(cycleTime>=totalCycle){
      setCyclePlaying(false);
      if(cycleReview)reviewDone=true;else M.finishCycle(state);
      if(scene)scene.setStage('done',1);
      $('cycle-overlay').hidden=true;renderPanel();save();
    }
    updateCycleLearning();
  }
  function setCyclePlaying(playing){
    if(playing===cyclePlaying)return;
    cyclePlaying=playing;
    if(playing){
      cycleTimestamp=performance.now();
      cycleFrame=requestAnimationFrame(tickCycle);
    }else if(cycleFrame){
      cancelAnimationFrame(cycleFrame);cycleFrame=0;
    }
  }
  function tickCycle(now){
    cycleFrame=0;
    if(!cyclePlaying)return;
    var delta=Math.min(Math.max(0,now-cycleTimestamp),2000);
    cycleTimestamp=now;
    cycleTime=Math.min(totalCycle,cycleTime+delta);
    setCycleFrame();
    if(cyclePlaying)cycleFrame=requestAnimationFrame(tickCycle);
  }
  function checkWord(){
    var input=$('word-answer');if(!input)return;
    var answer=input.value,task=C.wordTasks[state.wordIndex],r=M.answerWord(state,answer,task);
    if(r.kind==='empty'){toast(t('wordEmpty'));input.focus();return;}
    state.wordDraft=r.kind==='retry'?answer.slice(0,100):'';
    renderPanel();save();
    if(r.kind==='retry'){var next=$('word-answer');next.value=answer;next.focus();next.select();}
    else focusAction('word-next');
  }
  function beginPlayback(autoplay){
    clearMoldInspection();
    reviewDone=false;cycleTime=0;cycleStageIndex=-1;
    setCyclePlaying(autoplay&&!reducedMotion);
    if(scene){
      cutaway=true;
      $('cutaway-button').setAttribute('aria-pressed','true');$('cutaway-button').classList.add('active');
      scene.setCutaway(true);scene.select('mold');
    }
    render();setCycleFrame();
    if(window.innerWidth<701)$('scene-frame').scrollIntoView({behavior:reducedMotion?'auto':'smooth',block:'center'});
  }
  function handleAction(action,el){
    if(action==='closure-study' && $('closure-study') && !cyclePlaying && !wordTest()){
      openDialog('closure');
      return;
    }
    if(action==='chapter'){
      var chapter=Number(el.dataset.chapter);
      if(!Number.isInteger(chapter)||chapter<0||chapter>=chapters.length)return;
      openSection(chapter,chapterEntry(chapter));
      $('progress-nav').querySelector('[data-chapter="'+chapter+'"]')?.focus({preventScroll:true});
      return;
    }
    if(action==='view-stage'&&state.view?.chapter===2){openSection(2,Number(el.dataset.step));return;}
    if(action==='section-prev'||action==='section-next'){
      var adjacent=adjacentSection(action==='section-prev'?-1:1);
      if(adjacent)openSection(adjacent.chapter,adjacent.step);
      return;
    }
    if(action==='exit-review'&&state.view){resumeMission();return;}
    if(state.view && !['toggle-cycle','cycle-step','repeat-cycle','dialog-close','restart-confirm'].includes(action))return;
    if(action==='start')enterPhase('explore');
    else if(action==='explore-next'&&state.phase==='explore'){
      M.discover(state,state.selected);
      var next=nextRequired();
      if(next){
        select(next);
        if(window.innerWidth<701&&!$('highlight-control').hidden)$('highlight-control').scrollIntoView({behavior:reducedMotion?'auto':'smooth',block:'start'});
        focusAction('explore-next');
      }else enterPhase('route');
    }
    else if(action==='route-next'&&state.phase==='route'&&routeSolved){if(state.routeIndex<3){state.routeIndex++;routeSolved=false;routeFeedback=null;render();}else{state.routeIndex=4;enterPhase('sequence');}}
    else if(action==='sequence-pick'&&state.phase==='sequence'){var correct=M.sequencePick(state,el.dataset.stage);sequenceFeedback=correct?(state.sequence.length===6?'good':null):'wrong';render();}
    else if(action==='start-cycle'&&M.startCycle(state)){
      state.cycleDone=false;
      state.selected='mold';
      beginPlayback(true);
    }
    else if(action==='review-cycle'&&!inCycle())openSection(2,1);
    else if(action==='repeat-cycle'&&inCycle()&&cycleFinished()){openSection(2,1);setCyclePlaying(!reducedMotion);renderPanel();}
    else if(action==='toggle-cycle'&&inCycle()&&!cycleFinished()){setCyclePlaying(!cyclePlaying);renderPanel();}
    else if(action==='cycle-step'&&inCycle()&&!cycleFinished()){cycleTime=cycleDurations.slice(0,cycleStageIndex+1).reduce(function(a,b){return a+b;},0);setCycleFrame();}
    else if(action==='to-words'&&state.cycleDone)enterPhase('words');
    else if(action==='word-next'&&state.phase==='words'&&state.wordResults[state.wordIndex]){
      state.wordDraft='';state.wordIndex++;
      if(state.wordIndex>=3)enterPhase('check');else{state.selected=C.wordTasks[state.wordIndex].termId;if(scene)scene.select(state.selected);render();}
    }
    else if(action==='quiz-answer'&&state.phase==='check'){
      var q=currentQuiz(),choice=Number(el.dataset.choice);
      if(state.checkResults.length>state.checkIndex)return;
      if(choice===q.correct){state.checkResults.push(state.checkAttempts[state.checkIndex]===0);quizFeedback={correct:true,choice:choice};}
      else{state.checkAttempts[state.checkIndex]++;quizFeedback={correct:false,choice:choice};}
      renderPanel();save();
    }
    else if(action==='quiz-next'&&state.phase==='check'&&state.checkResults.length>state.checkIndex){state.checkIndex++;quizFeedback=null;if(state.checkIndex>=2)enterPhase('complete');else render();}
    else if(action==='practice'){
      state.wordDraft='';state.wordIndex=0;state.wordAttempts=[0,0,0];state.wordResults=[];state.wordDetails=[];state.review=[];state.checkIndex=0;state.checkResults=[];state.checkAttempts=[0,0];enterPhase('words');
    }
    else if(action==='free-explore')openSection(0,0);
    else if(action==='restart-confirm'){
      clearMoldInspection();writeSectionHash(null);cycleReview=false;reviewDone=false;
      var lang=state.language;updateActivity();state=M.initial();state.language=lang;routeSolved=false;routeFeedback=null;sequenceFeedback=null;quizFeedback=null;setCyclePlaying(false);cycleTime=0;cycleStageIndex=-1;
      closeDialog();if(scene){scene.setStage('idle',0);scene.select('machine');scene.resetView();} $('cycle-overlay').hidden=true;render();
    }
    else if(action==='dialog-close')closeDialog();
  }
  function speak(id,lang){
    if(!('speechSynthesis' in window)||typeof SpeechSynthesisUtterance==='undefined'){toast(t('soundUnsupported'));return;}
    var voices=speechSynthesis.getVoices(),prefix={de:'de',en:'en',zh:'zh'}[lang];
    var voice=voices.find(function(v){return lang==='zh'?/^zh[-_](CN|SG|Hans)/i.test(v.lang):v.lang.toLowerCase().startsWith(prefix);});
    if(!voice&&lang==='zh')voice=voices.find(function(v){return /^(zh|cmn)(?:[-_](TW|Hans|Hant)(?:[-_](CN|SG|TW))?)?$/i.test(v.lang);});
    if(!voice){toast(t('soundUnavailable'));return;}
    var x=term(id),s=new SpeechSynthesisUtterance(x[lang]);s.voice=voice;s.lang=voice.lang;s.rate=lang==='zh'?.85:.86;
    s.onerror=function(e){if(e.error!=='interrupted'&&e.error!=='canceled')toast(t('voiceError'));};
    speechSynthesis.cancel();speechSynthesis.speak(s);
  }
  function openDialog(type,id){
    if(!$('app-dialog').open)dialogOrigin=document.activeElement;
    activeDialog={type:type,id:id};
    $('app-dialog').classList.toggle('studio-dialog',type==='studio');
    $('app-dialog').classList.toggle('closure-dialog',type==='closure');
    if(cyclePlaying){setCyclePlaying(false);renderPanel();}
    var title='',body='';
    if(type==='closure'){
      title=closureLabel();
      body='<iframe id="closure-frame" title="'+esc(title)+'" src="werkzeugschliessen.html?embed=1&amp;lang='+state.language+'"></iframe>';
    }
    if(type==='studio'){
      var part=studioImages[id]?id:'machine';
      title=studioLabel();
      var choices=Object.keys(studioImages).map(function(key){
        return '<button type="button" data-studio="'+key+'" aria-pressed="'+(key===part)+'">'+esc(termLabel(key))+'</button>';
      }).join('');
      body='<div class="studio-choices" role="group" aria-label="'+title+'">'+choices+'</div>'+
        '<figure class="studio-full"><img src="'+studioImages[part]+'" alt="'+esc(termLabel(part))+'"><figcaption>'+
        tr('3D-Rendering','3D rendering','三维渲染图')+' · '+esc(part==='nozzle'?nozzleCaption():termLabel(part))+'</figcaption></figure>'+
        (window.WilsonPartReference?.(part,state.language)||'');
    }
    if(type==='glossary'){title=t('glossaryTitle');body='<div class="glossary-grid">'+C.terms.map(function(x){return vocabCard(x.id,false);}).join('')+'</div>';}
    if(type==='component'){title=t('learnword');body=vocabCard(id,false,true);}
    if(type==='help'){
      title=t('helpTitle');
      body='<p>'+tr('Die Maschine ist ein echtes räumliches 3D-Modell. Tippe auf ein Bauteil, um es auszuwählen.','The machine is a real spatial 3D model. Select a component to inspect it.','这是一台真正的三维机器模型。点击部件即可查看。')+'</p><ul><li>'+tr('<strong>Maus:</strong> Ziehen dreht die Ansicht. Das Mausrad zoomt. Ein kurzer Klick wählt ein Bauteil.','<strong>Mouse:</strong> drag to rotate, scroll to zoom, click a component to select it.','<strong>鼠标：</strong>拖动旋转，滚轮缩放，点击选择部件。')+'</li><li>'+tr('<strong>Touch:</strong> Mit einem Finger drehen; mit zwei Fingern zoomen. Für kleine Bauteile nutze die Liste.','<strong>Touch:</strong> rotate with one finger, pinch with two fingers. Use the list for small components.','<strong>触摸：</strong>单指旋转，双指缩放。较小的部件可通过列表选择。')+'</li><li>'+tr('<strong>Tastatur:</strong> Tab wechselt zwischen Bedienelementen; Enter oder Leertaste aktiviert sie. In der 3D-Ansicht drehen Pfeiltasten; + und − zoomen; 0 setzt die Ansicht zurück.','<strong>Keyboard:</strong> Tab through controls; Enter or Space activates them. With the 3D view focused, arrow keys rotate; + and − zoom; 0 resets the view.','<strong>键盘：</strong>Tab 切换控件，Enter 或空格激活。聚焦三维视图时，方向键旋转，+ 和 − 缩放，0 重置视图。')+'</li><li>'+tr('<strong>Schnittansicht:</strong> Sie zeigt das Innere virtuell. Die Schutztür bleibt während des Spritzgießzyklus geschlossen.','<strong>Cutaway:</strong> shows the inside virtually. The safety gate stays closed during the moulding cycle.','<strong>剖视：</strong>虚拟显示内部。注塑循环中安全门保持关闭。')+'</li><li>'+tr('<strong>Audio:</strong> Die Lautsprechertasten verwenden verfügbare Gerätestimmen. Verfügbarkeit und Klang hängen von deinem Browser und Gerät ab.','<strong>Audio:</strong> speaker buttons use available device voices. Availability and sound depend on your browser and device.','<strong>语音：</strong>扬声器按钮使用设备可用语音。可用性和音质取决于浏览器与设备。')+'</li></ul><p>'+t('ownPace')+'</p>';
    }
    if(type==='levels'){
      title=t('levels');
      body='<div class="level-card active"><span class="level-status">'+tr('JETZT SPIELBAR','PLAYABLE NOW','现在可玩')+'</span><h3>'+t('level')+'</h3><p>'+tr('Bauteile erkennen, Materialweg verstehen, Zyklus ordnen und Fachwörter lernen.','Recognise components, follow the material, order the cycle and learn technical words.','认识部件、理解材料路径、排列循环步骤并学习术语。')+'</p></div><div class="level-card"><span class="level-status">'+tr('GEPLANTE AUSBAUSTUFE','PLANNED EXPANSION','计划扩展')+'</span><h3>'+tr('Verfahrenstechniker','Process technician','工艺技术员')+'</h3><p>'+tr('Prozessgrößen und ihre Wechselwirkungen untersuchen: Umschalten, Nachdruck, Dosierung und Kühlung. Noch nicht spielbar.','Explore process variables and their interactions: transfer, holding pressure, metering and cooling. Not playable yet.','探索工艺变量及相互影响：切换、保压、计量与冷却。尚不可玩。')+'</p></div><div class="level-card"><span class="level-status">'+tr('GEPLANTE AUSBAUSTUFE','PLANNED EXPANSION','计划扩展')+'</span><h3>'+tr('Anwendungstechniker','Application engineer','应用工程师')+'</h3><p>'+tr('Fehlerbilder bewerten, Versuche planen und Entscheidungen mit Material-, Werkzeug- und Prozessdaten begründen. Noch nicht spielbar.','Evaluate defects, plan experiments and justify decisions with material, mould and process data. Not playable yet.','评估缺陷、规划试验，并根据材料、模具和工艺数据解释决策。尚不可玩。')+'</p></div>';
    }
    if(type==='levels'){
      body+='<h3>'+tr('Ausbildungsunterlagen','Training resources (German)','德国职业教育资料')+'</h3><p>'+
        tr('Fachrichtung Formteile · Lernfeld 9. Der nächste Maschinenrundgang folgt dem Maschinenbett von der Schließeinheit bis zur Spritzeinheit.','Moulded parts specialisation, learning field 9. The next machine tour will follow the bed from the clamping unit to the injection unit.','成型件专业方向，第 9 学习领域。后续的设备学习将沿机床底座，从锁模单元讲到注射单元。')+
        '</p><ul class="source-list">'+C.sources.filter(x=>['bibb-ausbildung','kmk-lf9','isb-bayern','bibb-aufgabe'].includes(x.id)).map(x=>'<li><a href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">'+esc(x.title)+'</a></li>').join('')+'</ul>';
    }
    if(type==='restart'){
      title=t('restartTitle');body='<p>'+t('restartBody')+'</p><div class="button-row">'+btn(t('cancel'),'dialog-close','secondary-button')+btn(t('restart'),'restart-confirm')+'</div>';
    }
    if(type==='about'){
      title=t('about');
      body='<p>'+tr('Wilsons Lernlabor · Version ','Wilson’s Learning Lab · Version ','Wilson 学习实验室 · 版本 ')+version+'</p><p>'+
        tr('Diese Mission zeigt einen Spritzgießzyklus an einer Horizontalmaschine mit einem Zweiplattenwerkzeug. Bauteilgeometrie, Wege und Zeiten sind vereinfacht.',
           'This mission shows one moulding cycle on a horizontal machine with a two-plate mould. The component geometry, movements and times are simplified.',
           '本任务展示水平注塑机使用两板模具的一个注塑循环。部件几何形状、行程和时间均经过简化。')+'</p><p>'+
        tr('Die Schutztür des Werkzeugbereichs bleibt im gezeigten Automatikbetrieb geschlossen. An einer realen Maschine richten sich die Schutzfunktionen nach Ausführung, Betriebsart und Betriebsanleitung.',
           'The mould-area safety gate stays closed in the automatic operation shown. On a real machine, protective functions depend on its design, operating mode and operating instructions.',
           '在演示的自动模式中，模具区域的安全门保持关闭。实际机器的防护功能取决于其设计、运行模式和使用说明书。')+'</p><p>'+
        tr('Dein Fortschritt wird in diesem Browser gespeichert. Die Mission führt einen eigenen Lernstand für die Spritzgussaufgaben.',
           'Your progress is saved in this browser. The mission tracks its own injection moulding exercises.',
           '学习进度保存在当前浏览器中。此任务单独记录注塑练习的进度。')+'</p><h3>'+tr('Fachliche Quellen','Technical sources','专业资料')+'</h3><ul class="source-list">'+
        C.sources.map(function(x){return '<li><a href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">'+esc(x.title)+'</a></li>';}).join('')+
        '</ul><p><a href="wilson-spritzguss-prototyp.html" download="Wilsons-Lernlabor.html">'+t('offline')+'</a></p>';
    }
    $('dialog-title').textContent=title;$('dialog-content').innerHTML=body;
    if(!$('app-dialog').open)$('app-dialog').showModal();
    updateActivity();
  }
  function closeDialog(){$('app-dialog').close();activeDialog=null;if(dialogOrigin&&dialogOrigin.isConnected)dialogOrigin.focus({preventScroll:true});}
  document.addEventListener('click',function(e){
    var el=e.target.closest('button,a[data-action="chapter"]');
    if(!el)return;
    if(el.tagName==='A'){
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button>0)return;
      e.preventDefault();
    }
    if(el.dataset.lang){if('speechSynthesis' in window)window.speechSynthesis.cancel();state.language=el.dataset.lang;
      if(window.location?.search && window.history?.replaceState && languageFromUrl()){
        var currentUrl=new URL(window.location.href);
        currentUrl.searchParams.set('lang',state.language);
        window.history.replaceState(null,'',currentUrl);
      }
      render();if(inCycle()&&!cycleFinished())setCycleFrame();if(activeDialog)openDialog(activeDialog.type,activeDialog.id);return;}
    if(el.dataset.studio && studioImages[el.dataset.studio] && !wordTest()){
      openDialog('studio',el.dataset.studio);
      $('dialog-content').querySelector('[data-studio="'+el.dataset.studio+'"]').focus({preventScroll:true});
      return;
    }
    if(el.dataset.moldView && !$('mold-inspector').hidden){
      moldView=el.dataset.moldView;
      if(scene){
        scene.setCutaway(moldView==='closed'||cutaway);
        scene.inspectMold?.(moldView,true);
      }
      renderMoldInspector();
      const bounds=$('scene-frame').getBoundingClientRect();
      if(bounds.top<0||bounds.bottom>window.innerHeight) $('scene-frame').scrollIntoView?.({behavior:reducedMotion?'auto':'smooth',block:'nearest'});
      return;
    }
    if(el.dataset.highlight){
      highlightMode=el.dataset.highlight;
      document.querySelectorAll('[data-highlight]').forEach(function(button){
        button.setAttribute('aria-pressed',String(button.dataset.highlight===highlightMode));
      });
      if(scene)scene.setHighlight?.(highlightMode);
      return;
    }
    if(el.dataset.speak){speak(el.dataset.speak,el.dataset.voice);return;}
    if(el.dataset.select){select(el.dataset.select);return;}
    if(el.dataset.action)handleAction(el.dataset.action,el);
  });
  document.addEventListener('submit',function(e){if(e.target.id==='word-form'){e.preventDefault();checkWord();}});
  document.addEventListener('input',function(e){
    if(e.target.id==='word-answer' && wordTest()){state.wordDraft=e.target.value.slice(0,100);save();}
  });
  document.addEventListener('change',function(e){
    if(e.target.id==='section-select'){openSection(currentSection().chapter,Number(e.target.value));return;}
    if(e.target.id==='safety-checkbox'){state.safetyReady=e.target.checked;var b=$('mission-panel').querySelector('[data-action=start-cycle]');if(b)b.disabled=!state.safetyReady;save();}});
  $('help-button').addEventListener('click',function(){openDialog('help');});
  $('levels-button').addEventListener('click',function(){openDialog('levels');});
  $('studio-button').addEventListener('click',function(){if(!wordTest())openDialog('studio',visiblePart());});
  $('glossary-button').addEventListener('click',function(){if(!wordTest())openDialog('glossary');});
  $('about-button').addEventListener('click',function(){openDialog('about');});
  $('restart-button').addEventListener('click',function(){openDialog('restart');});
  $('dialog-close').addEventListener('click',closeDialog);
  $('app-dialog').addEventListener('cancel',function(){activeDialog=null;});
  $('app-dialog').addEventListener('close',function(){
    if(!$('app-dialog').open && $('closure-frame')){
      $('dialog-content').replaceChildren();
      $('app-dialog').classList.remove('closure-dialog');
    }
    updateActivity();
  });
  $('app-dialog').addEventListener('click',function(e){if(e.target===$('app-dialog')){var rect=$('app-dialog').getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)closeDialog();}});
  $('cutaway-button').addEventListener('click',function(){cutaway=!cutaway;this.classList.toggle('active',cutaway);this.setAttribute('aria-pressed',String(cutaway));if(scene)scene.setCutaway(moldView==='closed'||cutaway);});
  $('reset-camera').addEventListener('click',function(){if(scene)scene.resetView();});
  $('zoom-in').addEventListener('click',function(){if(scene&&scene.zoom)scene.zoom(-1.2);});
  $('zoom-out').addEventListener('click',function(){if(scene&&scene.zoom)scene.zoom(1.2);});
  document.querySelector('.brand').addEventListener('click',function(e){e.preventDefault();if(state.phase==='intro')$('mission-panel').focus();else openDialog('restart');});
  function pauseHiddenCycle(){
    if(cyclePlaying){setCyclePlaying(false);renderPanel();}
  }
  document.addEventListener('visibilitychange',function(){
    if(document.hidden){pauseHiddenCycle();save();}
    else updateActivity();
  });
  window.addEventListener('pagehide',function(){
    pauseHiddenCycle();save();activityStarted=null;
    if(activityTimer){clearTimeout(activityTimer);activityTimer=0;}
  });
  window.addEventListener('pageshow',updateActivity);
  render();
  try{
    scene=new window.WilsonScene($('machine-canvas'),{
      onSelect:select,
      onReady:function(){$('highlight-control').hidden=false;$('scene-fallback').hidden=true;$('scene-frame').classList.remove('no-webgl');},
      onError:function(message){console.warn('Wilson 3D: '+message);$('highlight-control').hidden=true;$('scene-fallback').hidden=false;$('scene-frame').classList.add('no-webgl');}
    });
    scene.select(state.selected);scene.setCutaway(cutaway);
    scene.setHighlight?.(highlightMode);
    if(moldView)scene.inspectMold?.(moldView,true);
    if(state.cycleDone)scene.setStage('done',1);
    if(state.selected==='nozzle'&&!['words','cycle'].includes(state.phase))focusComponent('nozzle');
  }catch(e){console.warn('Wilson 3D: '+e.message);$('highlight-control').hidden=true;$('scene-fallback').hidden=false;$('scene-frame').classList.add('no-webgl');}
  window.addEventListener('hashchange',function(){
    const view=sectionFromHash();
    if(view)openSection(view.chapter,view.step,true);
    else if(!window.location.hash && state.view)resumeMission(true);
  });
  const linkedSection=sectionFromHash();
  if(linkedSection)openSection(linkedSection.chapter,linkedSection.step,true);
  else if(state.view)openSection(state.view.chapter,state.view.step,true);
})();
