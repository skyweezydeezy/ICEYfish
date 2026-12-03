// Shared by tune-parallel*.test.js (T-064). Not a test: tests/run.js only runs tests/engine and tests/ui.
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js'), P = require('../../goldfish/static/profile.js'), T = require('../../goldfish/static/tune.js');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const FIX = path.join(__dirname, '..', 'fixtures'), DATA = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data');
const rr = JSON.parse(fs.readFileSync(path.join(FIX, 'red-rum-raiders-loaded.json'), 'utf8'));
const O = { turns: 10, oppLife: 40, minLands: 2, maxLands: 5, freeMulligan: true, prioritizeCommander: true, minHandSize: 5, idealLandRatio: 0.42, policy: {} };
const top = JSON.parse(fs.readFileSync(path.join(DATA, 'top-cards.json'), 'utf8')).cards.slice(0, 400), sets = {}, pool = [];
for (const t of top) {
  if (!sets[t.set]) { try { sets[t.set] = JSON.parse(fs.readFileSync(path.join(DATA, 'sets', t.set + '.json'), 'utf8')); } catch (e) { sets[t.set] = { cards: [] }; } }
  const c = sets[t.set].cards.find(x => x.name === t.name && x.oracle_text != null); if (c) pool.push(c);
}
// a pool runner without workers: jobs are cut into 3 parts each (as plain data, no deck), played in reverse order, joined in game order
const run = async (jobs, env) => jobs.map(j => {
  const cut = [0, Math.floor(j.n / 3), Math.floor(2 * j.n / 3), j.n], plain = Object.assign({}, j, { deck: undefined });
  const parts = [0, 1, 2].reverse().map(k => ({ k, r: T.runPart(G, plain, cut[k], cut[k + 1], j.quiet ? null : env.tick) })).sort((a, b) => a.k - b.k).map(x => x.r);
  return T.joinParts(j, parts);
});
const same = (a, b) => JSON.stringify(a, (k, v) => v instanceof Float64Array ? Array.from(v) : v) === JSON.stringify(b, (k, v) => v instanceof Float64Array ? Array.from(v) : v);
const input = { cards: rr.cards, tokens: rr.tokens, pool };
const finish = () => { console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0); };
module.exports = { G, P, T, O, input, run, same, check, finish };
