// T-064: the Tune search played by several workers gives the result of one (next bracket; split from tune-parallel.test.js, tests/lib/tune-parallel.js has the runner that cuts every job into parts, plays them out of order and joins them).
const { G, P, T, O, input, run, same, check, finish } = require('../lib/tune-parallel.js');
(async () => {
  { const cfg = { n: 24, rounds: 1, seed: 3, finalN: 24, minFinal: 24, test: true, minN: 24, fullTurns: 10 };
    const a = T.nextBracket(G, P, input, O, cfg), b = await T.nextBracketAsync(G, P, input, O, cfg, null, run);
    check('next bracket: the split search equals the single search', same(a, b), a.status); }
  finish();
})();
