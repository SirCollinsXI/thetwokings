/* JARVIS diagnosis prototype, derived from /jarvis-labor.js, PR #59.
 * Source merge: bce0731f9ba1d47f72f9aa25dfbd1f020be746a3.
 * Retains the original component catalogue, language/selection pattern and makeBench controls.
 * The original mission and all production entry points remain untouched.
 */
(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const Data = window.JarvisDiagnosisData;
  const Core = window.JarvisDiagnosisCore;
  const languages = ['de', 'en', 'zh'];
  const query = new URLSearchParams(location.search);
  let lang = languages.includes(query.get('lang')) ? query.get('lang') : 'de';
  const tr = (de, en, zh) => ({ de, en, zh });
  const t = value => typeof value === 'string' ? (value.includes('|') ? value.split('|')[languages.indexOf(lang)] : value) : value?.[lang] || value?.de || '';
  const copy = {
    skip:tr('Zur Aufgabe','Skip to the task','跳转到任务'), brandSub:tr('DIAGNOSE-LABOR','DIAGNOSTICS LAB','故障诊断实验室'), prototype:tr('PROTOTYP 01','PROTOTYPE 01','原型 01'),
    eyebrow:tr('DEINE VIRTUELLE PC-WERKBANK','YOUR VIRTUAL PC WORKBENCH','你的虚拟电脑工作台'),title:tr('Sehen. Prüfen. Verstehen.','Observe. Test. Understand.','观察。检查。理解。'),
    intro:tr('Schwarzer Bildschirm, sechs mögliche Aufträge. Sichere den Arbeitsplatz, sammle Befunde und bring den PC wieder zum Laufen.','A black screen. Six workshop cases. Work safely, gather evidence and bring the PC back to life.','黑屏，六个实训案例。安全准备，收集检查结果，让电脑重新正常运行。'),
    session:tr('DEINE WERKSTATTRUNDE','YOUR WORKSHOP SESSION','本次实训'), sessionInfo:tr('Fälle gelöst · ohne Zeitdruck','Cases solved · take your time','已解决的案例 · 不限时'),
    chooseCase:tr('Auftrag auswählen','Choose a case','选择案例'),openCase:tr('Auftrag öffnen','Open case','开始案例'),randomCase:tr('Zufälliger Auftrag','Random case','随机案例'),
    modelTitle:tr('WERKBANK / 3D','WORKBENCH / 3D','工作台 / 3D'),modelHelp:tr('Ziehen zum Drehen · Bauteil antippen','Drag to rotate · tap a component','拖动旋转 · 点击部件'),selectedPart:tr('BAUTEIL IM FOKUS','COMPONENT IN FOCUS','当前部件'),
    evidenceTitle:tr('Deine Befunde','Your evidence','你的检查结果'),evidenceEmpty:tr('Hier sammelst du die Beobachtungen für deine Diagnose.','Collect observations here to support your diagnosis.','在这里收集观察结果，为诊断提供依据。'),
    hint:tr('Einen Hinweis ansehen','Show a hint','查看提示'),hintUsed:tr('Hinweis wurde berücksichtigt','Hint recorded','已记录使用提示'),restart:tr('Fall neu beginnen','Restart case','重新开始案例'),simulated:tr('SIMULATION','SIMULATION','模拟实训'),
    howTitle:tr('So funktioniert deine Lernbewertung','How your learning score works','学习评分说明'),guideTitle:tr('Modell, Bedienung und fachliche Quellen','Model, controls and technical sources','模型、操作与技术来源'),
    footer:tr('Lernen durch Ausprobieren. Jeder Fehler ist ein nächster Schritt.','Learn by trying. Every mistake is a next step.','在尝试中学习。每个错误都是下一步的起点。'),
    rotateL:tr('Links drehen','Rotate left','向左旋转'),rotateR:tr('Rechts drehen','Rotate right','向右旋转'),zoom:tr('Zoom wechseln','Change zoom','切换缩放'),resetView:tr('Ansicht zurücksetzen','Reset view','重置视角'),
    model:tr('Drehbares PC-Modell. Pfeiltasten drehen, Plus und Minus wechseln den Zoom, Home setzt die Ansicht zurück.','Rotatable PC model. Arrow keys rotate, plus and minus change zoom, Home resets the view.','可旋转电脑模型。方向键旋转，加减键切换缩放，Home 键重置视角。'),
    modelFallback:tr('Die 3D-Ansicht ist hier nicht verfügbar. Alle Fälle lassen sich über die Bauteiltasten und Prüfbeobachtungen vollständig lösen.','The 3D view is unavailable here. Every case can still be completed with the component buttons and evidence checks.','此处无法显示 3D 视图。仍可通过部件按钮和检查结果完成所有案例。'),
    caseBar:tr('Fallauswahl','Case selection','案例选择'),bench:tr('Interaktive Diagnose','Interactive diagnosis','交互式诊断'),parts:tr('Bauteile auswählen','Select a component','选择部件'),steps:tr('Lernschritte','Learning stages','学习步骤'),notes:tr('Lernhinweise','Learning notes','学习说明'),
    caseLabel:tr('AUFTRAG','CASE','案例'),running:tr('Annahme: kein Bildsignal','Intake: no display signal','接收记录：无显示信号'),isolated:tr('Stromversorgung getrennt','Power disconnected','已断开电源'),esdReady:tr('Innenarbeit freigegeben · ESD bereit','Internal work ready · ESD set up','内部操作已就绪 · 静电防护已建立'),external:tr('Äußerer Signalweg · Gehäuse zu','External signal path · case closed','外部信号通路 · 机箱保持关闭'),awaitTest:tr('Repariert · Funktionstest offen','Repaired · verification pending','已修复 · 等待功能验证'),verified:tr('Funktionstest bestanden','Verification passed','功能验证通过'),
    inspectionTitle:tr('Welche Befunde liegen vor?','What does the evidence show?','检查结果说明什么？'),inspectionDesc:tr('Prüfe beide Beobachtungen. Wähle eine Prüfkarte oder das passende Bauteil am Modell. Erst dann legst du dich auf die Ursache fest.','Check both observations. Choose a check below or the matching component on the model before deciding on a cause.','检查两项观察记录。请选择下方的检查卡片，或点击模型中对应的部件，然后判断原因。'),
    inspected:tr('Befund erfasst','Evidence recorded','已记录检查结果'),preparationFirst:tr('Zuerst den Arbeitsplatz sicher vorbereiten. Die Bauteilauswahl zeigt dir nur die Modellbeschreibung.','Prepare the workstation safely first. Selecting a component only shows its model description.','请先安全准备工作台。选择部件目前仅显示模型说明。'),
    blocked:tr('Dieser Schritt ist jetzt nicht freigegeben. Folge der aktuellen Aufgabe.','This step is not available yet. Follow the current task.','此步骤尚未开放。请按当前任务继续。'),
    safety:tr('Sicher arbeiten','Work safely','安全操作'),inspect:tr('Untersuchen','Inspect','检查'),diagnosis:tr('Diagnose','Diagnosis','诊断'),repair:tr('Reparieren','Repair','修复'),verification:tr('Funktionstest','Verify','功能验证'),complete:tr('Auswertung','Review','评估'),
    completedTitle:tr('Der PC liefert wieder ein Bild.','The PC displays an image again.','电脑重新显示画面。'),completedDesc:tr('Ursache behoben und Funktion überprüft. Hier siehst du, was schon sicher sitzt und was du noch üben kannst.','The fault is fixed and operation verified. See what you have mastered and what to practise next.','故障已排除，功能已验证。查看已经掌握的内容和仍可练习的部分。'),
    independent:tr('Selbständig gelöst','Solved independently','独立完成'),supported:tr('Mit Unterstützung gelöst','Solved with support','在帮助下完成'),practise:tr('Gelöst · weiter üben','Solved · keep practising','已完成 · 继续练习'),safetyReview:tr('Gelöst · Sicherheitsablauf wiederholen','Solved · review the safety steps','已完成 · 请复习安全流程'),
    safetyReviewText:tr('Eine unsichere Antwort wurde gewählt und im Simulator blockiert. Wiederhole die Sicherheitsvorbereitung, auch wenn der PC jetzt funktioniert.','An unsafe answer was selected and blocked in the simulator. Revisit the safety preparation even though the PC now works.','你选择过不安全的操作，模拟器已阻止执行。虽然电脑现在正常运行，仍请复习安全准备步骤。'),
    independentText:tr('Du hast alle Entscheidungen ohne Fehlversuch und ohne Hinweis getroffen.','You made every decision without a wrong attempt or hint.','所有决策均在没有错误尝试或提示的情况下完成。'),supportedText:tr('Du hast den Fall erfolgreich abgeschlossen. Nutze die Rückmeldungen für einen neuen Versuch.','You completed the case successfully. Use the feedback for another attempt.','你已成功完成此案例。可利用反馈再练习一次。'),
    evidence:tr('Befunde','Evidence','检查结果'),debrief:tr('Was du mitnimmst','What to take away','学习要点'),nextCase:tr('Nächster Auftrag','Next case','下一个案例'),repeat:tr('Diesen Fall wiederholen','Try this case again','再次练习此案例'),
    scoreRules:tr('Pro Fall sind 100 Punkte möglich. Eine Entscheidung zählt nur einmal: richtig im ersten Versuch = volle Punkte, nach einer falschen Antwort = halbe Punkte, nach zwei falschen Antworten = 0 Punkte. Ein Hinweis zieht zusätzlich 25 % der möglichen Fragepunkte ab; nie unter 0. Derselbe falsche Klick zählt nicht mehrfach.','Each case offers 100 points. A decision is counted once: correct first time = full points, after one wrong answer = half, after two wrong answers = 0. A hint subtracts another 25% of that question’s maximum; never below 0. Repeating the same wrong answer does not add penalties.','每个案例满分 100 分。每项决策只计分一次：首次答对得满分，一次错误后答对得一半，两次错误后得 0 分。使用提示另扣该题满分的 25%，最低为 0 分。重复点击同一个错误选项不会重复扣分。'),
    scoreSafety:tr('Innenarbeit: drei Sicherheitsfragen zu je 10 Punkten. Äußere Signalwege: eine passende Sicherheitsentscheidung zu 30 Punkten; hier ist kein ESD-Armband erforderlich. Unsichere Versuche werden nicht ausgeführt und bleiben als Übungsbedarf sichtbar.','Internal work: three safety decisions worth 10 points each. External signal paths: one appropriate safety decision worth 30 points; no ESD strap is required for these checks. Unsafe attempts are blocked and remain visible as a learning need.','内部操作：三道安全决策题，每题 10 分。外部信号通路：一道适当的安全决策题，30 分；这些检查不需要防静电手环。不安全的尝试会被阻止，并标记为需要复习的内容。'),
    scorePrivacy:tr('Die Bewertung ist eine Lernhilfe im Simulator, kein Befähigungsnachweis. Ergebnisse bleiben in dieser geöffneten Sitzung; ein Neuladen beginnt eine neue Runde.','This is a simulator learning aid, not a qualification certificate. Results stay in the current open session; reloading starts a new session.','此评分仅为模拟学习辅助，不代表专业资质认证。结果只保留在当前打开的会话中；刷新页面会开始新一轮。'),
    guideModel:tr('Jeder Auftrag enthält genau einen vorgegebenen Fehler. Modellmaße, Startmeldungen und Vergleichstests sind simuliert, keine Messungen an deinem PC. Das Modell aus der ersten GPU-Mission ist eine schematische Ansicht; Gehäuseteile können zur Erklärung ausgeblendet sein. Für den realen Aufbau gelten die Anleitungen der konkreten Geräte.','Each case contains one predefined fault. Model dimensions, boot messages and comparison tests are simulated, not measurements from your PC. The model from the original GPU mission is schematic; enclosure panels may be hidden for clarity. Real hardware work follows the instructions for the specific devices.','每个案例设置一个故障。模型尺寸、开机信息与对比测试均为模拟，不是对你电脑的测量。沿用初版显卡任务的示意模型；为便于说明，可能隐藏机箱面板。实际硬件操作应遵循具体设备的说明。'),
    guideControls:tr('Bedienung: Modell mit Maus oder einem Finger drehen, Bauteile anklicken oder die beschrifteten Tasten verwenden. Auf dem fokussierten Modell drehen die Pfeiltasten; +/− wechseln den Zoom, Home setzt die Ansicht zurück. Alle Entscheidungen sind mit Tab und Enter erreichbar. Sprache wechseln erhält deinen laufenden Versuch und die Antwortreihenfolge.','Controls: drag with a mouse or one finger, select components, or use the labelled buttons. With the model focused, arrow keys rotate; +/− change zoom and Home resets the view. Every decision is accessible with Tab and Enter. Changing language keeps your attempt and answer order.','操作：使用鼠标或单指拖动旋转，点击部件，或使用带标签的按钮。模型获得焦点时，方向键旋转，+/− 切换缩放，Home 重置。所有决策均可通过 Tab 和 Enter 操作。切换语言会保留当前尝试及答案顺序。'),
    guideSafety:tr('ESD schützt empfindliche Bauteile und ersetzt nicht das Trennen vom Stromnetz. Im Labor bleibt das Netzteil geschlossen. VGA- und DRAM-Anzeigen sind Prüfhinweise; erst zusätzliche Beobachtungen grenzen die Ursache ein.','ESD protection safeguards components and does not replace disconnecting mains power. The power supply remains closed in this lab. VGA and DRAM indicators are diagnostic clues; additional evidence is needed to narrow the cause.','静电防护保护敏感部件，不能代替断开市电。实验室中电源外壳始终保持关闭。VGA 和 DRAM 指示灯只是检查线索，仍需额外观察来缩小原因范围。')
  };
  // Component names and dimensions inherited from the original jarvis-labor.js catalogue.
  const parts = {
    case:['Gehäuse|Chassis|机箱','Offener Desktop auf der Werkbank · 300 mm Kartenfreiraum, drei Slotplätze. Schematische Ansicht.|Desktop on the bench · 300 mm GPU clearance, three slots. Schematic view.|工作台上的台式电脑 · 显卡限长 300 mm，三槽空间。示意视图。'],
    board:['Mainboard|Motherboard|主板','Beispiel-CPU ohne integrierte Grafik. Das Fallprotokoll nennt die relevanten Prüfbeobachtungen.|Example CPU without integrated graphics. The case record provides the relevant observations.|示例 CPU 无核显。案例记录提供相关检查结果。'],
    slot:['PCIe-Slot|PCIe slot|PCIe 插槽','Langer x16-Steckplatz mit Halteclip am Ende. Innenarbeiten brauchen Stromtrennung und ESD-Schutz.|Long x16 slot with a retaining clip. Internal work requires disconnected power and ESD protection.|长 x16 插槽，末端带锁扣。内部操作须先断电并做好静电防护。'],
    old:['Alte GPU|Original GPU|原显卡','Zwei Lüfter · 198 mm · zwei Slots · ein 8-Pin-Anschluss. Als Vergleichsteil auf der Ablage.|Two fans · 198 mm · two slots · one 8-pin connector. Reference card on the bench.|双风扇 · 198 mm · 双槽 · 单 8 针供电。作为参考放置在工作台上。'],
    new:['Grafikkarte|Graphics card|显卡','Drei Lüfter · 278 mm · drei Slots · ein 8-Pin-Anschluss. Das Übungsnetzteil ist passend dimensioniert.|Three fans · 278 mm · three slots · one 8-pin connector. The training PSU is sized appropriately.|三风扇 · 278 mm · 三槽 · 单 8 针供电。练习电源容量匹配。'],
    power:['GPU-Strom|GPU power|显卡供电','Passender PCIe-6+2-Pin-Stecker. Modulare Kabel müssen ausdrücklich zum Netzteil passen; CPU 4+4 ist kein Ersatz.|Matching PCIe 6+2-pin connector. Modular leads must be approved for the PSU; CPU 4+4 is not a substitute.|匹配的 PCIe 6+2 针插头。模组线必须与电源兼容，CPU 4+4 针不能替代。'],
    ram:['RAM|Memory|内存','Kompatible Speichermodule im vorgesehenen Steckplatz. Sitz, Kerbe und Halterung nach Mainboardanleitung prüfen.|Compatible memory in the designated slots. Check seating, notch and latches against the motherboard manual.|兼容内存安装在规定插槽中。按主板手册检查就位、缺口与锁扣。'],
    monitor:['Monitor|Monitor|显示器','27″ · 2560 × 1440 · HDMI und DisplayPort. Das goldfarbene Kabel zeigt den äußeren Signalweg.|27″ · 2560 × 1440 · HDMI and DisplayPort. The gold cable marks the external signal path.|27 英寸 · 2560 × 1440 · HDMI 和 DisplayPort。金色线缆标示外部信号通路。']
  };
  const cases = Array.isArray(Data.cases) ? Data.cases : Object.values(Data.cases);
  const phases = ['safety','inspect','diagnosis','repair','verification','complete'];
  const results = new Map();
  let deck = Core.shuffle(cases.map(item => item.id));
  const requested = cases.find(item => item.id === query.get('case'));
  let current = requested || cases.find(item => item.id === deck[0]);
  let attempt = Core.createAttempt(current.id);
  let pendingCaseId = current.id;
  let selected = 'case';
  let feedback = null;
  let hintQuestionId = null;
  let evidencePhase = null;
  let model;
  deck = deck.filter(id => id !== current.id);
  try { model = window.makeBench(el('model'), id => select(id, true)); } catch (_) { el('model').dataset.modelUnavailable = 'true'; }
  const modelCall = (name, ...args) => model?.[name]?.(...args);
  function node(tag, className, text) { const result = document.createElement(tag); if (className) result.className=className; if (text !== undefined) result.textContent=text; return result; }
  function button(label, action, className) { const b=node('button',className,t(label)); b.type='button'; b.onclick=action; return b; }
  function updateURL() { try { const url=new URL(location.href); url.searchParams.set('lang',lang); url.searchParams.set('case',current.id); history.replaceState(null,'',url); } catch (_) { /* file:// and restricted history still support local play */ } }
  function focusTask() { el('task').focus({preventScroll:true}); if (window.innerWidth < 721) el('task').scrollIntoView({block:'nearest',behavior:'auto'}); }
  function newAttempt(id) {
    const next=cases.find(item=>item.id===id); if (!next) return;
    current=next;attempt=Core.createAttempt(id);pendingCaseId=id;feedback=null;hintQuestionId=null;selected='case';deck=deck.filter(item=>item!==id);modelCall('home');updateURL();render();focusTask();
  }
  function nextCase() {
    if (!deck.length) deck=Core.shuffle(cases.filter(item=>item.id!==current.id).map(item=>item.id));
    newAttempt(deck[0]);
  }
  function showResult(outcome) { feedback={text:outcome.feedback || copy.blocked, success:!!outcome.ok}; }
  function inspect(checkId) { const outcome=Core.inspect(attempt,checkId); showResult(outcome); if(outcome.ok&&attempt.phase==='diagnosis')feedback=null; render();if(attempt.phase==='diagnosis')focusTask(); }
  function select(id, collect=false) {
    if (!parts[id]) return; selected=id;
    if (collect && attempt.phase==='inspect') { const check=current.checks.find(item=>item.part===id&&!attempt.observedIds.includes(item.id)); if(check){inspect(check.id);return;} }
    renderModel();
  }
  function renderModel() {
    el('part').textContent=t(parts[selected][0]);el('spec').textContent=t(parts[selected][1]);
    for (const b of el('parts').children) b.setAttribute('aria-pressed',String(b.dataset.part===selected));
    const repaired=['verification','complete'].includes(attempt.phase);
    const completed=attempt.phase==='complete';
    const isolated=current.internal && !completed && !(attempt.phase==='safety'&&attempt.safetyIndex===0);
    // Choosing an OSD input never shuts the running monitor down. Other repairs
    // stay unpowered until the explicit verification step restores power.
    const powered=completed || current.id==='monitor-input' || (!repaired && !isolated);
    modelCall('diagnosis',{fault:current.model?.fault||current.id,repaired,powered,isolated,esdReady:!!attempt.safetyReady,focus:selected,lang});
    const state=completed?'verified':repaired?'awaitTest':attempt.safetyReady?'esdReady':isolated?'isolated':!current.internal?'external':'running';
    el('machine-state').textContent=t(copy[state]);el('machine-state').classList.toggle('ready',completed||attempt.safetyReady);
    const unavailable=el('model').dataset.modelUnavailable==='true';el('model-unavailable').hidden=!unavailable;el('model-unavailable').textContent=t(copy.modelFallback);
  }
  function renderEvidence() {
    el('evidence-count').textContent=attempt.observedIds.length+' / '+current.checks.length;
    el('evidence-empty').hidden=attempt.observedIds.length>0;
    el('evidence-list').replaceChildren();
    for(const id of attempt.observedIds){const check=current.checks.find(item=>item.id===id);if(!check)continue;const li=node('li');li.append(node('strong','',t(check.label)),node('span','',t(check.observation)));el('evidence-list').append(li);}
    const show=['diagnosis','repair','verification'].includes(attempt.phase);
    el('panel-evidence').hidden=!show;
    if(show){
      el('panel-evidence-title').textContent=t(copy.evidenceTitle)+' · '+attempt.observedIds.length+' / '+current.checks.length;
      if(evidencePhase!==attempt.phase)el('panel-evidence').open=attempt.phase==='diagnosis';
      el('panel-evidence-list').replaceChildren();
      for(const check of current.checks){const li=node('li');li.textContent=t(check.observation);el('panel-evidence-list').append(li);}
    }
    evidencePhase=attempt.phase;
  }
  function renderAssessment() {
    const score=Core.getScore(attempt);results.set(current.id,score);
    const area=el('assessment');area.replaceChildren();area.hidden=false;
    const big=node('div','score-big');const total=node('strong','',String(score.total));total.id='score-total';big.append(total,node('span','','/ 100'));area.append(big);
    const rating=score.needsSafetyReview?'safetyReview':score.total===100?'independent':score.total>=60?'supported':'practise';
    area.append(node('p','score-title',t(copy[rating])),node('p','score-description',t(copy[score.total===100?'independentText':'supportedText'])));
    for(const [key,max] of Object.entries({safety:30,evidence:20,diagnosis:20,repair:20,verification:10})) {
      const earned=score.breakdown[key];const row=node('div','score-row');row.dataset.domain=key;row.append(node('span','',t(copy[key])),node('b','',earned+' / '+max));
      const track=node('div','score-track');const fill=node('div','score-fill');fill.style.width=(earned/max*100)+'%';track.append(fill);row.append(track);area.append(row);
    }
    if(score.needsSafetyReview){const warning=node('p','safety-note',t(copy.safetyReviewText));warning.id='safety-review';area.append(warning);}
    const takeaway=node('p','debrief');takeaway.append(node('strong','',t(copy.debrief)),node('span','',t(current.debrief)));area.append(takeaway);
    const controls=node('div','assessment-actions');controls.append(button(copy.nextCase,nextCase,'primary'),button(copy.repeat,()=>newAttempt(current.id),'secondary'));area.append(controls);
  }
  function renderTask() {
    el('actions').replaceChildren();delete el('actions').dataset.questionId;
    el('actions').dataset.phase=attempt.phase;el('assessment').hidden=true;
    el('phase-label').textContent=t(copy[attempt.phase]);el('phase-count').textContent=attempt.phase==='safety'?(attempt.safetyIndex+1)+' / '+Core.safetyFor(current).length:'';
    el('feedback').hidden=!feedback;if(feedback){el('feedback').textContent=t(feedback.text);el('feedback').classList.toggle('success',feedback.success);}
    const question=Core.getQuestion(attempt);
    el('hint').hidden=!question;el('hint-box').hidden=true;
    if(attempt.phase==='complete') {el('task').textContent=t(copy.completedTitle);el('desc').textContent=t(copy.completedDesc);renderAssessment();return;}
    if(attempt.phase==='inspect') {
      el('task').textContent=t(copy.inspectionTitle);el('desc').textContent=t(copy.inspectionDesc);
      for(const check of current.checks){const done=attempt.observedIds.includes(check.id);const b=button(check.label,()=>{selected=check.part;inspect(check.id);},'check-action');b.dataset.checkId=check.id;b.disabled=done;b.prepend(node('span','option-mark',done?'✓':'＋'));el('actions').append(b);}return;
    }
    if(!question)return;
    el('actions').dataset.questionId=question.id;
    el('task').textContent=t(question.title);el('desc').textContent=t(question.prompt);
    question.options.forEach((option,index)=>{
      const b=button(option.label,()=>{const out=Core.answer(attempt,option.id);showResult(out);hintQuestionId=null;render();if(out.ok)focusTask();});
      b.dataset.optionId=option.id;b.prepend(node('span','option-mark',String.fromCharCode(65+index)));el('actions').append(b);
    });
    const record=attempt.records[question.id];const hinted=!!(record?.hintUsed||record?.hinted||hintQuestionId===question.id);
    el('hint').disabled=hinted;el('hint').textContent=t(hinted?copy.hintUsed:copy.hint);
    if(hinted){el('hint-box').hidden=false;el('hint-box').textContent=t(question.hint);}
  }
  function renderNotes() {
    const explanation=el('score-explanation');explanation.replaceChildren(node('p','',t(copy.scoreRules)));
    const table=node('table');const body=node('tbody');for(const [key,points] of Object.entries({safety:30,evidence:20,diagnosis:20,repair:20,verification:10})){const row=node('tr');row.append(node('td','',t(copy[key])),node('td','',String(points)));body.append(row);}table.append(body);explanation.append(table,node('p','',t(copy.scoreSafety)),node('p','',t(copy.scorePrivacy)));
    el('guide').replaceChildren(...['guideModel','guideControls','guideSafety'].map(key=>node('p','',t(copy[key]))));
  }
  function render() {
    document.documentElement.lang=lang==='zh'?'zh-Hans':lang;document.title='JARVIS · '+t(copy.brandSub);el('lang').value=lang;
    for(const item of document.querySelectorAll('[data-text]')) item.textContent=t(copy[item.dataset.text]);
    for(const key of ['rotateL','rotateR','zoom','resetView','model','parts','steps','bench','notes']) el(key).setAttribute('aria-label',t(copy[key]));el('case-bar').setAttribute('aria-label',t(copy.caseBar));
    el('case-select').replaceChildren(...cases.map((item,index)=>{const option=node('option','',String(index+1).padStart(2,'0')+' · '+t(item.title));option.value=item.id;return option;}));el('case-select').value=pendingCaseId;
    el('lesson').textContent=t(copy.caseLabel);el('case-number').textContent=String(cases.indexOf(current)+1).padStart(2,'0')+' / '+String(cases.length).padStart(2,'0');el('case-title').textContent=t(current.title);el('symptom').textContent=t(current.symptom);
    el('steps').replaceChildren(...phases.map((phase,index)=>{const item=node('li',index<phases.indexOf(attempt.phase)?'done':phase===attempt.phase?'active':'',t(copy[phase]));if(phase===attempt.phase)item.setAttribute('aria-current','step');return item;}));
    el('parts').replaceChildren(...Object.entries(parts).map(([id,[label]])=>{const b=button(label,()=>select(id,true));b.dataset.part=id;return b;}));
    renderTask();renderEvidence();renderModel();renderNotes();
    el('solved-count').textContent=String(results.size);el('session-dots').replaceChildren(...cases.map(item=>node('i',results.has(item.id)?'done':'')));
  }
  el('case-select').onchange=e=>{pendingCaseId=e.target.value;};
  el('open-case').onclick=()=>newAttempt(pendingCaseId);
  el('random-case').onclick=nextCase;
  el('restart').onclick=()=>newAttempt(current.id);
  el('lang').onchange=e=>{lang=languages.includes(e.target.value)?e.target.value:'de';updateURL();render();};
  el('hint').onclick=()=>{const question=Core.getQuestion(attempt);if(!question)return;Core.useHint(attempt);hintQuestionId=question.id;render();};
  el('rotateL').onclick=()=>modelCall('turn',-.3);el('rotateR').onclick=()=>modelCall('turn',.3);el('zoom').onclick=()=>modelCall('zoom');el('resetView').onclick=()=>modelCall('home');
  el('model').onkeydown=e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','Home'].includes(e.key)){e.preventDefault();if(e.key==='Home')modelCall('home');else if(['+','=','-'].includes(e.key))modelCall('zoom');else modelCall('turn',['ArrowLeft','ArrowUp'].includes(e.key)?-.3:.3);}};
  updateURL();render();
})();
