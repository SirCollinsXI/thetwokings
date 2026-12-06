/* Pure diagnosis state machine. No DOM, storage, network or live-site writes. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./diagnose-data.js'));
  else root.JarvisDiagnosisCore = factory(root.JarvisDiagnosisData);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Data) {
  'use strict';
  const MAX = Object.freeze({ safety: 30, evidence: 20, diagnosis: 20, repair: 20, verification: 10 });
  const caseMap = new Map(Data.cases.map(item => [item.id, item]));

  function secureRandom() {
    if (typeof globalThis !== 'undefined' && globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
      const sample = new Uint32Array(1);
      globalThis.crypto.getRandomValues(sample);
      return sample[0] / 4294967296;
    }
    return Math.random();
  }

  /** Unbiased Fisher–Yates when random() is uniform; accepts a seeded RNG in tests. */
  function shuffle(items, random = secureRandom) {
    if (!Array.isArray(items) || typeof random !== 'function') throw new TypeError('Expected an array and a random function.');
    const output = items.slice();
    for (let i = output.length - 1; i > 0; i--) {
      const sample = random();
      if (!Number.isFinite(sample) || sample < 0 || sample >= 1) throw new RangeError('Random sample must be in [0, 1).');
      const j = Math.floor(sample * (i + 1));
      [output[i], output[j]] = [output[j], output[i]];
    }
    return output;
  }

  function getCase(caseOrId) {
    if (typeof caseOrId === 'string') return caseMap.get(caseOrId) || null;
    return caseOrId && caseMap.get(caseOrId.id || caseOrId.caseId) || null;
  }

  function safetyFor(caseOrId) {
    const scenario = getCase(caseOrId);
    if (!scenario) throw new RangeError('Unknown diagnosis case.');
    return scenario.internal ? Data.safetyQuestions : [Data.externalSafetyQuestion];
  }

  function createAttempt(caseId, options = {}) {
    const scenario = getCase(caseId);
    if (!scenario) throw new RangeError('Unknown diagnosis case: ' + caseId);
    const random = options.random || secureRandom;
    const questions = [...safetyFor(scenario), scenario.diagnosis, scenario.repair, scenario.verification];
    const orders = Object.create(null);
    const records = Object.create(null);
    for (const question of questions) {
      orders[question.id] = shuffle(question.options.map(option => option.id), random);
      records[question.id] = { wrongOptionIds: [], hintUsed: false, correct: false };
    }
    return {
      caseId: scenario.id,
      phase: 'safety',
      safetyIndex: 0,
      safetyReady: false,
      observedIds: [],
      orders,
      records,
      unsafeAttempts: 0,
      repaired: false,
      verified: false,
      completed: false
    };
  }

  function valid(attempt) {
    return !!(attempt && getCase(attempt) && Array.isArray(attempt.observedIds) && attempt.records && attempt.orders);
  }

  function prepared(attempt, scenario) {
    return safetyFor(scenario).every(question => attempt.records[question.id] && attempt.records[question.id].correct) &&
      (!scenario.internal || attempt.safetyReady === true);
  }

  function observedAll(attempt, scenario) {
    return scenario.checks.every(check => attempt.observedIds.includes(check.id));
  }

  function sourceQuestion(attempt) {
    if (!valid(attempt) || attempt.completed) return null;
    const scenario = getCase(attempt);
    if (attempt.phase === 'safety') return safetyFor(scenario)[attempt.safetyIndex] || null;
    if (['diagnosis', 'repair', 'verification'].includes(attempt.phase)) return scenario[attempt.phase];
    return null;
  }

  /** Reading a question never changes its answer order, score or phase. */
  function getQuestion(attempt) {
    const source = sourceQuestion(attempt);
    if (!source) return null;
    const ids = attempt.orders[source.id];
    if (!Array.isArray(ids) || ids.length !== source.options.length || new Set(ids).size !== ids.length) return null;
    const byId = new Map(source.options.map(option => [option.id, option]));
    if (!ids.every(id => byId.has(id))) return null;
    return { ...source, options: ids.map(id => byId.get(id)) };
  }

  function prerequisites(attempt, scenario) {
    if (attempt.phase === 'safety') {
      const questions = safetyFor(scenario);
      return Number.isInteger(attempt.safetyIndex) && attempt.safetyIndex >= 0 && attempt.safetyIndex < questions.length &&
        questions.slice(0, attempt.safetyIndex).every(question => attempt.records[question.id] && attempt.records[question.id].correct);
    }
    if (!prepared(attempt, scenario) || !observedAll(attempt, scenario)) return false;
    if (attempt.phase === 'diagnosis') return true;
    if (!attempt.records[scenario.diagnosis.id].correct) return false;
    if (attempt.phase === 'repair') return true;
    return attempt.phase === 'verification' && attempt.records[scenario.repair.id].correct && attempt.repaired === true;
  }

  function answer(attempt, optionId) {
    if (!valid(attempt)) return { ok: false, code: 'invalid-attempt' };
    if (attempt.completed) return { ok: false, code: 'completed' };
    const scenario = getCase(attempt);
    const question = getQuestion(attempt);
    if (!question) return { ok: false, code: 'no-question' };
    if (!prerequisites(attempt, scenario)) return { ok: false, code: 'prerequisite' };
    const option = question.options.find(item => item.id === optionId);
    if (!option) return { ok: false, code: 'unknown-option' };
    const record = attempt.records[question.id];
    if (record.correct) return { ok: false, code: 'already-answered' };
    if (!option.correct) {
      const repeated = record.wrongOptionIds.includes(option.id);
      if (!repeated) {
        record.wrongOptionIds.push(option.id);
        if (option.unsafe) attempt.unsafeAttempts++;
      }
      return { ok: false, code: repeated ? 'repeated-incorrect' : 'incorrect', feedback: option.feedback, unsafe: !!option.unsafe };
    }
    record.correct = true;
    const answeredPhase = attempt.phase;
    if (attempt.phase === 'safety') {
      attempt.safetyIndex++;
      if (attempt.safetyIndex === safetyFor(scenario).length) {
        attempt.safetyReady = scenario.internal;
        attempt.phase = 'inspect';
      }
    } else if (attempt.phase === 'diagnosis') {
      attempt.phase = 'repair';
    } else if (attempt.phase === 'repair') {
      attempt.repaired = true;
      attempt.phase = 'verification';
    } else if (attempt.phase === 'verification') {
      attempt.verified = true;
      attempt.completed = true;
      attempt.phase = 'complete';
      // The final boot restores power. Never retain an internal-work permit.
      attempt.safetyReady = false;
    }
    return { ok: true, code: 'correct', feedback: option.feedback, phase: answeredPhase, completed: attempt.completed };
  }

  function inspect(attempt, checkId) {
    if (!valid(attempt)) return { ok: false, code: 'invalid-attempt' };
    const scenario = getCase(attempt);
    const check = scenario.checks.find(item => item.id === checkId);
    if (!check) return { ok: false, code: 'unknown-check' };
    if (attempt.completed) return { ok: false, code: 'completed' };
    if (check.internal && !attempt.safetyReady) return { ok: false, code: 'safety-required' };
    if (!prepared(attempt, scenario)) return { ok: false, code: 'safety-required' };
    if (attempt.observedIds.includes(check.id)) return { ok: true, code: 'already-observed', feedback: check.observation };
    if (attempt.phase !== 'inspect') return { ok: false, code: 'wrong-phase' };
    attempt.observedIds.push(check.id);
    if (observedAll(attempt, scenario)) attempt.phase = 'diagnosis';
    return { ok: true, code: 'observed', feedback: check.observation, part: check.part };
  }

  function useHint(attempt) {
    if (!valid(attempt)) return { ok: false, code: 'invalid-attempt' };
    const question = getQuestion(attempt);
    if (!question) return { ok: false, code: 'no-question' };
    const record = attempt.records[question.id];
    const used = record.hintUsed;
    record.hintUsed = true;
    return { ok: true, code: used ? 'repeated-hint' : 'hint', feedback: question.hint };
  }

  function points(record, maximum) {
    if (!record || !record.correct) return 0;
    const incorrectPenalty = Math.min(1, record.wrongOptionIds.length * 0.5);
    return Math.max(0, maximum * (1 - incorrectPenalty - (record.hintUsed ? 0.25 : 0)));
  }

  function getScore(attempt) {
    if (!valid(attempt)) throw new TypeError('Invalid diagnosis attempt.');
    const scenario = getCase(attempt);
    const safety = safetyFor(scenario);
    const breakdown = {
      safety: safety.reduce((sum, question) => sum + points(attempt.records[question.id], MAX.safety / safety.length), 0),
      evidence: scenario.checks.reduce((sum, check) => sum + (attempt.observedIds.includes(check.id) ? MAX.evidence / scenario.checks.length : 0), 0),
      diagnosis: points(attempt.records[scenario.diagnosis.id], MAX.diagnosis),
      repair: points(attempt.records[scenario.repair.id], MAX.repair),
      verification: points(attempt.records[scenario.verification.id], MAX.verification)
    };
    const total = Object.values(breakdown).reduce((sum, value) => sum + value, 0);
    const domains = Object.fromEntries(Object.keys(MAX).map(key => [key, { earned: breakdown[key], max: MAX[key] }]));
    return {
      total, max: 100, breakdown, domains,
      unsafeAttempts: attempt.unsafeAttempts,
      needsSafetyReview: attempt.unsafeAttempts > 0,
      completed: attempt.completed
    };
  }

  return { MAX, secureRandom, shuffle, getCase, safetyFor, createAttempt, getQuestion, answer, inspect, useHint, getScore };
});
