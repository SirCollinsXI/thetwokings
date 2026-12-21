// Comparable cycle series for TTK M01. Pure data; rendering stays in panel.js.
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./model.js'));
  else root.TTKTrend = factory(root.TTKModel);
})(globalThis, function (model) {
  'use strict';
  const groups = Object.freeze(['reference','current']);
  function row(group, settings, variant) {
    const scenario = group === 'reference' ? 'clean' : settings.scenario;
    const run = model.run({ ...settings, scenario, variant });
    return Object.freeze({
      group, variant, scenario, outcome:run.outcome,
      time:run.protectionTime, peak:run.peak,
      slowed:run.slowed, clamp:run.samples.at(-1).clamp
    });
  }
  function series(settings) {
    if (!settings || !['clean','wear','obstacle','film','paper'].includes(settings.scenario)) throw new RangeError('scenario');
    const rows = groups.flatMap(group => [0,1,2].map(variant => row(group, settings, variant)));
    const maxTime = Math.max(...rows.map(item => item.time), 0.01);
    const maxPeak = Math.max(...rows.map(item => item.peak), 1);
    return Object.freeze({
      settings:Object.freeze({
        tool:settings.tool, start:settings.start, speed:settings.speed,
        force:settings.force, timeout:settings.timeout, scenario:settings.scenario
      }),
      rows:Object.freeze(rows), maxTime, maxPeak
    });
  }
  return Object.freeze({release:'m01-062',series});
});
