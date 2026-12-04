(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MissionModel = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  var STORAGE_KEY = 'ttk-wilson-im-mission-v1';
  var REQUIRED = ['hopper', 'screw', 'nozzle', 'mold', 'guard', 'ejector'];
  var CYCLE = ['close', 'inject', 'hold', 'cool', 'open', 'eject'];
  var PHASES = ['intro','explore','route','sequence','cycle','words','check','complete'];
  function initial() { return {version:1, phase:'intro', language:'de', selected:'machine', explored:[], routeIndex:0, routeSolved:false, routeAttempts:[0,0,0,0], sequence:[], sequenceErrors:0, safetyReady:false, cycleDone:false, wordIndex:0, wordDraft:'', wordAttempts:[0,0,0], wordResults:[], wordDetails:[], checkIndex:0, wrongChoice:null, checkAttempts:[0,0], checkResults:[], elapsedMs:0, review:[], view:null, completedAt:null}; }
  function finite(n,min,max,base) { return typeof n === 'number' && Number.isFinite(n) ? Math.min(max,Math.max(min,n)) : base; }
  function normalize(s) { return String(s).normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase('de-DE').replace(/ß/g,'ss'); }
  function findAnswer(answer, accepted) {
    var value=normalize(answer);
    return accepted.find(function(word){return normalize(word)===value;});
  }
  function checkAnswer(answer, accepted) { return findAnswer(answer,accepted)!==undefined; }
  function restore(raw) {
    var fresh = initial(), s;
    try { s = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (_) { return fresh; }
    if (!s || s.version !== 1 || typeof s !== 'object') return fresh;
    fresh.phase = PHASES.includes(s.phase) ? s.phase : 'intro';
    fresh.language = ['de','en','zh'].includes(s.language) ? s.language : 'de';
    fresh.selected = typeof s.selected === 'string' ? s.selected : 'machine';
    fresh.explored = Array.isArray(s.explored) ? [...new Set(s.explored.filter(function(id){return REQUIRED.includes(id);}))] : [];
    fresh.routeIndex = Math.floor(finite(s.routeIndex,0,4,0));
    fresh.routeAttempts = [0,1,2,3].map(function(i){return Math.floor(finite(s.routeAttempts && s.routeAttempts[i],0,999,0));});
    fresh.sequence = [];
    if(Array.isArray(s.sequence)) s.sequence.forEach(function(id,i){if(id===CYCLE[i]&&fresh.sequence.length===i)fresh.sequence.push(id);});
    fresh.sequenceErrors = finite(s.sequenceErrors,0,999,0);
    fresh.cycleDone = s.cycleDone === true;
    fresh.safetyReady = false;
    fresh.wordIndex = Math.floor(finite(s.wordIndex,0,3,0));
    fresh.wordAttempts = [0,1,2].map(function(i){return Math.floor(finite(s.wordAttempts && s.wordAttempts[i],0,2,0));});
    fresh.wordResults = Array.isArray(s.wordResults) ? s.wordResults.slice(0,3).map(function(x){return ['first','retry','revealed'].includes(x)?x:'revealed';}) : [];
    if(Array.isArray(s.wordDetails))fresh.wordDetails=s.wordDetails.slice(0,3).map(function(detail){
      return typeof detail==='string' && detail.length<=100 ? detail : '';
    });
    fresh.checkIndex = Math.floor(finite(s.checkIndex,0,2,0));
    fresh.checkAttempts = [0,1].map(function(i){return Math.floor(finite(s.checkAttempts && s.checkAttempts[i],0,999,0));});
    fresh.checkResults = Array.isArray(s.checkResults) ? s.checkResults.slice(0,2).map(function(x){return x===true;}) : [];
    fresh.elapsedMs = finite(s.elapsedMs,0,86400000,0);
    fresh.review = Array.isArray(s.review) ? [...new Set(s.review.filter(function(x){return ['machine','granules','part'].includes(x);}))] : [];
    fresh.completedAt = typeof s.completedAt==='string' ? s.completedAt : null;
    fresh.wordIndex=Math.min(fresh.wordIndex,fresh.wordResults.length);
    fresh.checkIndex=Math.min(fresh.checkIndex,fresh.checkResults.length);
    if(fresh.phase==='route' && fresh.routeIndex>=4)fresh.phase='sequence';
    if(fresh.phase==='cycle') fresh.phase=fresh.cycleDone?'words':'sequence';
    if(fresh.phase==='words' && fresh.wordIndex>=3) fresh.phase='check';
    if(fresh.phase==='check' && fresh.checkIndex>=2) fresh.phase='complete';
    var rank=PHASES.indexOf(fresh.phase);
    if(rank>=2 && fresh.explored.length<REQUIRED.length)fresh.phase='explore';
    else if(rank>=3 && fresh.routeIndex<4)fresh.phase='route';
    else if(rank>=4 && fresh.sequence.length<CYCLE.length)fresh.phase='sequence';
    else if(rank>=5 && !fresh.cycleDone)fresh.phase='sequence';
    else if(rank>=6 && fresh.wordResults.length<3){fresh.phase='words';fresh.wordIndex=fresh.wordResults.length;}
    else if(fresh.phase==='complete' && fresh.checkResults.length<2){fresh.phase='check';fresh.checkIndex=fresh.checkResults.length;}
    if(fresh.phase==='words')fresh.selected=['machine','granules','part'][fresh.wordIndex];
    if(fresh.phase==='complete')fresh.selected='part';
    if(fresh.phase==='route' && fresh.routeIndex===s.routeIndex)fresh.routeSolved=s.routeSolved===undefined?null:s.routeSolved===true;
    if(fresh.phase==='words' && fresh.wordIndex===s.wordIndex && !fresh.wordResults[fresh.wordIndex] && typeof s.wordDraft==='string')fresh.wordDraft=s.wordDraft.slice(0,100);
    if(fresh.phase==='check' && s.checkIndex===fresh.checkIndex && Number.isInteger(s.wrongChoice) && s.wrongChoice>=0 && s.wrongChoice<3)fresh.wrongChoice=s.wrongChoice;
    if(s.view && Number.isInteger(s.view.chapter) && Number.isInteger(s.view.step))fresh.view={chapter:s.view.chapter,step:s.view.step};
    return fresh;
  }
  function discover(s,id) { if(REQUIRED.includes(id)&&!s.explored.includes(id))s.explored.push(id);return s.explored.length===REQUIRED.length; }
  function sequencePick(s,id) { if(s.sequence.length===CYCLE.length)return false;if(CYCLE[s.sequence.length]===id){s.sequence.push(id);return true;}s.sequenceErrors++;return false; }
  function startCycle(s) { if(s.phase!=='sequence'||s.sequence.length!==CYCLE.length||!s.safetyReady)return false;s.phase='cycle';return true; }
  function finishCycle(s) { if(s.phase!=='cycle')return false;s.cycleDone=true;return true; }
  function answerWord(s,text,task) {
    var i=s.wordIndex;
    if(i>=3||s.wordResults[i]) return {kind:'locked'};
    if(!String(text).trim())return {kind:'empty'};
    var matched=findAnswer(text,task.accepted);
    if(matched){
      s.wordDetails[i]=matched;
      s.wordResults[i]=s.wordAttempts[i]===0?'first':'retry';
      return {kind:'correct',canonical:task.accepted[0],matched:matched};
    }
    var noun=normalize(text).replace(/^(?:der|die|das)\s+/,'');
    var expected=task.accepted.find(function(word){return normalize(word).split(' ').slice(1).join(' ')===noun;});
    var hint=(task.hints||[]).find(function(candidate){return checkAnswer(noun,candidate.nouns);});
    s.wordDetails[i]=expected?'article:'+expected.split(' ')[0]:hint?hint.id:'';
    s.wordAttempts[i]++;
    if(s.wordAttempts[i]<2)return {kind:'retry'};
    s.wordResults[i]='revealed';
    if(!s.review.includes(task.termId))s.review.push(task.termId);
    return {kind:'revealed',canonical:task.accepted[0]};
  }
  return {STORAGE_KEY:STORAGE_KEY,REQUIRED:REQUIRED,CYCLE:CYCLE,PHASES:PHASES,initial:initial,normalize:normalize,checkAnswer:checkAnswer,restore:restore,discover:discover,sequencePick:sequencePick,startCycle:startCycle,finishCycle:finishCycle,answerWord:answerWord};
});
