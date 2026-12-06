// TEST-FAST: a real worker-process pool for the Tune / A-B search tests. Not a test: tests/run.js only runs tests/engine and tests/ui.
// tune.js / compare.js cut every job into parts (runPart) and join them in game order (joinParts); the part results do not depend on where or when they
// were played (tests/engine/tune-parallel*.test.js and compare-parallel*.test.js prove the split run equals the single run). So a search driven
// through this pool gives exactly the result of T.tune / T.nextBracket / C.abTest, and an indivisible search file finishes in about 1/W of the time
// when it has the machine to itself (in CI four files already share the four cores, so the total CPU work is the same).
// Use:  const run = require('../lib/workers.js').runner();   await T.tuneAsync(G, P, input, O, goal, cfg, null, run);
const { fork } = require('child_process'), os = require('os'), path = require('path');
const W = Math.max(1, Math.min(4, (os.availableParallelism ? os.availableParallelism() : os.cpus().length) || 1));
let pool = null, nextId = 0; const waiting = new Map();
function start() {
  if (pool) return pool;
  pool = [];
  for (let i = 0; i < W; i++) {
    const w = fork(path.join(__dirname, 'workers-child.js'), [], { serialization: 'advanced', stdio: ['ignore', 'inherit', 'inherit', 'ipc'] });
    w.on('message', m => { const f = waiting.get(m.id); if (!f) return; waiting.delete(m.id); m.error ? f.reject(new Error(m.error)) : f.resolve(m.r); });
    pool.push(w);
  }
  process.on('exit', () => { for (const w of pool) try { w.kill(); } catch (e) {} });
  return pool;
}
const keyOf = j => JSON.stringify([j.cards, j.tokens, j.tribe]);
// Jobs (tune.js) are cut into W parts, spread over the workers, joined in game order.
function runner() {
  const L = require('../../goldfish/static/tune.js');
  return async (jobs, env) => {
    const ws = start();
    return Promise.all(jobs.map(async job => {
      const j = Object.assign({}, job, { deck: undefined, fieldDecks: undefined, own: job.own && Object.assign({}, job.own, { deck: undefined }), other: job.other && Object.assign({}, job.other, { deck: undefined }) });
      const key = keyOf(j), parts = Math.max(1, Math.min(W, Math.floor(j.n / 8)));
      const cut = Array.from({ length: parts + 1 }, (_, k) => Math.floor(k * j.n / parts));
      const res = await Promise.all(Array.from({ length: parts }, (_, k) => new Promise((resolve, reject) => {
        const id = nextId++; waiting.set(id, { resolve, reject });
        ws[(id) % ws.length].send({ id, job: j, from: cut[k], to: cut[k + 1], key });
      })));
      return L.joinParts(j, res);
    }));
  };
}
module.exports = { runner, W };
