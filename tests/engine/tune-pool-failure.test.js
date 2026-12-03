// T-064: the Tune worker pool survives sub-workers that fail (part a of 5, split from tune-pool-failure.test.js: healthy pool). worker.js runs in vm contexts with a fake Worker (tests/lib/pool-failure.js); the search must still finish with exactly the result of the single-thread search.
const { go, finish } = require('../lib/pool-failure.js');
(async () => {
  await go('healthy pool', [], 60000);
  finish();
})();
