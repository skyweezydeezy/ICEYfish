// T-064: the Tune search played by several workers gives the result of one (lands goal; split from tune-parallel.test.js, tests/lib/tune-parallel.js has the runner that cuts every job into parts, plays them out of order and joins them).
const { G, P, T, O, input, run, same, check, finish } = require('../lib/tune-parallel.js');
(async () => {
  { const goal = { kind: 'lands', turn: 4, share: 0.8 }, cfg = { n: 20, rounds: 2, seed: 4242, test: true, minN: 20, fullTurns: 6 };
    const a = T.tune(G, P, input, O, goal, cfg), b = await T.tuneAsync(G, P, input, O, goal, cfg, null, run);
    check('lands goal: the split search equals the single search', same(a, b), a.steps.map(s => s.label).join(' | ')); }
  finish();
})();
