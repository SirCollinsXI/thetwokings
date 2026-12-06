'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Data = require('../diagnose-data.js');
const Core = require('../diagnose-core.js');

function seeded(seed) {
  let state = seed >>> 0;
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
}
function correct(attempt) {
  const question = Core.getQuestion(attempt);
  assert.ok(question, 'a question is available');
  return Core.answer(attempt, question.options.find(option => option.correct).id);
}
function prepare(attempt) {
  while (attempt.phase === 'safety') assert.equal(correct(attempt).ok, true);
  assert.equal(attempt.phase, 'inspect');
}
function investigate(attempt) {
  for (const check of Core.getCase(attempt).checks) assert.equal(Core.inspect(attempt, check.id).ok, true);
  assert.equal(attempt.phase, 'diagnosis');
}
function finish(attempt) {
  if (attempt.phase === 'safety') prepare(attempt);
  if (attempt.phase === 'inspect') investigate(attempt);
  while (!attempt.completed) assert.equal(correct(attempt).ok, true);
  return Core.getScore(attempt);
}

test('all six single-fault cases complete with 100 points and a verified result', async t => {
  assert.equal(Data.cases.length, 6);
  for (const scenario of Data.cases) await t.test(scenario.id, () => {
    const attempt = Core.createAttempt(scenario.id, { random: seeded(49) });
    const result = finish(attempt);
    assert.equal(result.total, 100);
    assert.equal(result.max, 100);
    assert.deepEqual(result.breakdown, { safety: 30, evidence: 20, diagnosis: 20, repair: 20, verification: 10 });
    assert.equal(result.needsSafetyReview, false);
    assert.equal(attempt.phase, 'complete');
    assert.equal(attempt.repaired, true);
    assert.equal(attempt.verified, true);
    assert.equal(attempt.safetyReady, false, 'boot invalidates internal-work preparation');
    assert.equal(Core.answer(attempt, 'verify-result').code, 'completed');
    assert.equal(Core.inspect(attempt, scenario.checks[0].id).code, 'completed');
    assert.equal(Core.getScore(attempt).total, 100, 'repeated completion cannot add points');
  });
});

test('external cases do not require or award an internal ESD permit', () => {
  for (const scenario of Data.cases.filter(item => !item.internal)) {
    const attempt = Core.createAttempt(scenario.id);
    assert.deepEqual(Core.safetyFor(scenario).map(item => item.id), ['safety-external']);
    assert.equal(Core.getQuestion(attempt).id, 'safety-external');
    assert.equal(correct(attempt).ok, true);
    assert.equal(attempt.phase, 'inspect');
    assert.equal(attempt.safetyReady, false);
    assert.equal(Core.getScore(attempt).breakdown.safety, 30);
    assert.ok(scenario.checks.every(item => !item.internal));
    finish(attempt);
  }
});

test('internal inspection is blocked before every required preparation step', () => {
  for (const scenario of Data.cases.filter(item => item.internal)) {
    const attempt = Core.createAttempt(scenario.id);
    for (let step = 0; step < 3; step++) {
      assert.equal(Core.inspect(attempt, scenario.checks[0].id).code, 'safety-required');
      assert.deepEqual(attempt.observedIds, []);
      assert.equal(attempt.safetyReady, false);
      assert.equal(correct(attempt).ok, true);
    }
    assert.equal(attempt.safetyReady, true);
    assert.equal(Core.inspect(attempt, scenario.checks[0].id).ok, true);
  }
});

test('direct API calls cannot jump to repair, diagnosis, verification or a later safety step', () => {
  for (const phase of ['diagnosis', 'repair', 'verification']) {
    const attempt = Core.createAttempt('gpu-seat');
    attempt.phase = phase;
    const optionId = Core.getQuestion(attempt).options.find(item => item.correct).id;
    assert.equal(Core.answer(attempt, optionId).code, 'prerequisite');
    assert.equal(attempt.repaired, false);
    assert.equal(attempt.verified, false);
    assert.equal(Core.getScore(attempt).total, 0);
  }
  const attempt = Core.createAttempt('gpu-power');
  attempt.safetyIndex = 2;
  assert.equal(correct(attempt).code, 'prerequisite');
});

test('both observations are required before diagnosis and each is credited once', () => {
  const attempt = Core.createAttempt('display-cable');
  const scenario = Core.getCase(attempt);
  prepare(attempt);
  assert.equal(Core.getQuestion(attempt), null);
  assert.equal(Core.answer(attempt, scenario.diagnosis.options.find(item => item.correct).id).code, 'no-question');
  assert.equal(Core.inspect(attempt, scenario.checks[0].id).ok, true);
  assert.equal(attempt.phase, 'inspect');
  assert.equal(Core.getScore(attempt).breakdown.evidence, 10);
  assert.equal(Core.inspect(attempt, scenario.checks[0].id).code, 'already-observed');
  assert.equal(Core.getScore(attempt).breakdown.evidence, 10);
  assert.equal(Core.inspect(attempt, scenario.checks[1].id).ok, true);
  assert.equal(attempt.phase, 'diagnosis');
  assert.equal(Core.getScore(attempt).breakdown.evidence, 20);
});

test('incorrect choices give feedback, do not advance, and repeated clicks cannot multiply penalties', () => {
  const attempt = Core.createAttempt('gpu-power');
  const question = Core.getQuestion(attempt);
  const wrong = question.options.find(item => !item.correct && item.unsafe);
  const first = Core.answer(attempt, wrong.id);
  assert.equal(first.code, 'incorrect');
  assert.ok(first.feedback.de.length > 10);
  assert.equal(attempt.phase, 'safety');
  assert.equal(attempt.safetyIndex, 0);
  assert.equal(attempt.unsafeAttempts, 1);
  assert.equal(Core.answer(attempt, wrong.id).code, 'repeated-incorrect');
  assert.equal(attempt.unsafeAttempts, 1);
  assert.equal(correct(attempt).ok, true);
  assert.equal(Core.getScore(attempt).breakdown.safety, 5);
  const score = finish(attempt);
  assert.equal(score.total, 95);
  assert.equal(score.needsSafetyReview, true, 'high overall score cannot hide unsafe choices');
});

test('two distinct incorrect answers zero the question, never produce negative scores', () => {
  const attempt = Core.createAttempt('monitor-input');
  prepare(attempt); investigate(attempt);
  const question = Core.getQuestion(attempt);
  for (const option of question.options.filter(item => !item.correct)) Core.answer(attempt, option.id);
  Core.useHint(attempt);
  correct(attempt);
  assert.equal(Core.getScore(attempt).breakdown.diagnosis, 0);
  assert.equal(finish(attempt).total, 80);
});

test('a hint costs one quarter of that question, only once, and combines transparently with retry cost', () => {
  const attempt = Core.createAttempt('display-port');
  prepare(attempt); investigate(attempt);
  const question = Core.getQuestion(attempt);
  const orderBefore = question.options.map(item => item.id);
  assert.equal(Core.useHint(attempt).code, 'hint');
  assert.equal(Core.useHint(attempt).code, 'repeated-hint');
  assert.deepEqual(Core.getQuestion(attempt).options.map(item => item.id), orderBefore);
  Core.answer(attempt, question.options.find(item => !item.correct).id);
  correct(attempt);
  assert.equal(Core.getScore(attempt).breakdown.diagnosis, 5, '20 minus 10 retry minus 5 hint');
  assert.equal(finish(attempt).total, 85);
  assert.equal(Core.useHint(attempt).code, 'no-question');
});

test('hint scoring scales to 30-point external and 10-point internal preparation questions', () => {
  const external = Core.createAttempt('display-port');
  Core.useHint(external); correct(external);
  assert.equal(Core.getScore(external).breakdown.safety, 22.5);
  const internal = Core.createAttempt('gpu-power');
  Core.useHint(internal); correct(internal);
  assert.equal(Core.getScore(internal).breakdown.safety, 7.5);
});

test('changing displayed language or re-reading questions cannot alter order, progress or scoring', () => {
  const attempt = Core.createAttempt('ram-seat', { random: seeded(93) });
  const snapshot = JSON.stringify(attempt);
  const order = Core.getQuestion(attempt).options.map(item => item.id);
  for (const language of Data.languages) {
    const question = Core.getQuestion(attempt);
    assert.deepEqual(question.options.map(item => item.id), order);
    assert.ok(question.title[language]);
    for (const option of question.options) assert.ok(option.label[language]);
  }
  assert.equal(JSON.stringify(attempt), snapshot);
});

test('Fisher–Yates can place the correct answer in every position and does not alternate predictably', () => {
  const positions = new Set();
  const fullOrders = new Set();
  const original = Data.externalSafetyQuestion.options.map(item => item.id);
  for (let seed = 0; seed < 180; seed++) {
    const attempt = Core.createAttempt('display-port', { random: seeded(seed * 67891) });
    const question = Core.getQuestion(attempt);
    positions.add(question.options.findIndex(item => item.correct));
    fullOrders.add(question.options.map(item => item.id).join(','));
  }
  assert.deepEqual([...positions].sort(), [0, 1, 2]);
  assert.equal(fullOrders.size, 6);
  assert.deepEqual(Data.externalSafetyQuestion.options.map(item => item.id), original, 'source order unchanged');
  const first = Core.createAttempt('gpu-seat', { random: seeded(1) });
  const second = Core.createAttempt('gpu-seat', { random: seeded(987654) });
  assert.notDeepEqual(first.orders, second.orders);
  assert.deepEqual(Core.createAttempt('gpu-seat', { random: seeded(1) }).orders, first.orders, 'test seed reproducible');
});

test('new attempts do not inherit safety clearance, hints, answers or points', () => {
  const first = Core.createAttempt('gpu-power');
  Core.useHint(first); finish(first);
  const fresh = Core.createAttempt('gpu-power');
  assert.equal(fresh.phase, 'safety');
  assert.equal(fresh.safetyReady, false);
  assert.equal(fresh.repaired, false);
  assert.equal(fresh.completed, false);
  assert.equal(Core.getScore(fresh).total, 0);
  assert.ok(Object.values(fresh.records).every(item => !item.correct && !item.hintUsed && item.wrongOptionIds.length === 0));
});

test('unknown identifiers and malformed random values fail without changing valid attempts', () => {
  assert.throws(() => Core.createAttempt('not-a-case'), RangeError);
  const attempt = Core.createAttempt('gpu-power');
  const snapshot = JSON.stringify(attempt);
  assert.equal(Core.answer(attempt, '__proto__').code, 'unknown-option');
  assert.equal(Core.inspect(attempt, 'not-a-check').code, 'unknown-check');
  assert.equal(JSON.stringify(attempt), snapshot);
  assert.equal(Core.answer(null, 'isolate').code, 'invalid-attempt');
  assert.equal(Core.inspect(null, 'x').code, 'invalid-attempt');
  for (const sample of [NaN, Infinity, -0.1, 1]) assert.throws(() => Core.shuffle([1, 2], () => sample), RangeError);
  assert.throws(() => Core.shuffle({}, Math.random), TypeError);
  const random = Core.secureRandom();
  assert.ok(random >= 0 && random < 1);
});

test('every learner-facing datum and answer feedback is available in DE/EN/ZH with unique stable IDs', () => {
  const uniqueCaseIds = new Set(Data.cases.map(item => item.id));
  assert.equal(uniqueCaseIds.size, Data.cases.length);
  const text = value => {
    assert.deepEqual(Object.keys(value).sort(), ['de', 'en', 'zh']);
    for (const language of Data.languages) {
      assert.equal(typeof value[language], 'string');
      assert.ok(value[language].trim().length > 2);
      assert.doesNotMatch(value[language], /TODO|undefined|\[object Object\]/);
    }
  };
  const questions = [...Data.safetyQuestions, Data.externalSafetyQuestion];
  for (const scenario of Data.cases) {
    for (const field of ['title', 'symptom', 'debrief']) text(scenario[field]);
    assert.equal(scenario.checks.length, 2);
    assert.equal(new Set(scenario.checks.map(item => item.id)).size, 2);
    for (const item of scenario.checks) { text(item.label); text(item.observation); }
    questions.push(scenario.diagnosis, scenario.repair, scenario.verification);
  }
  assert.equal(new Set(questions.map(item => item.id)).size, questions.length);
  for (const question of questions) {
    text(question.title); text(question.prompt); text(question.hint);
    assert.ok(question.options.length >= 3);
    assert.equal(question.options.filter(item => item.correct).length, 1);
    assert.equal(new Set(question.options.map(item => item.id)).size, question.options.length);
    for (const option of question.options) { text(option.label); text(option.feedback); }
  }
});
