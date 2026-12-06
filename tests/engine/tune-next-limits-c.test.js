// "Tune to the next bracket": a banned or not-legal Spellbook piece is never offered (split out of tune-next-limits.test.js; the legal half is in tune-next-limits-b.test.js).
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js'), P = require('../../goldfish/static/profile.js'), T = require('../../goldfish/static/tune.js'), C = require('../../goldfish/static/compare.js');
let pass = 0, fail = 0;
const run0 = require('../lib/workers.js').runner();          // TEST-FAST: worker processes (same result as T.tune: tests/engine/tune-parallel*.test.js)
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const FIX = path.join(__dirname, '..', 'fixtures'), DATA = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data');
const ld = n => JSON.parse(fs.readFileSync(path.join(FIX, n + '-loaded.json'), 'utf8'));
const O = { turns: 10, oppLife: 40, minLands: 2, maxLands: 5, freeMulligan: true, prioritizeCommander: true, minHandSize: 5, idealLandRatio: 0.42, policy: {} };

const sets = {};
(async () => {
{ const big = JSON.parse(fs.readFileSync(path.join(DATA, 'top-cards.json'), 'utf8')).cards.slice(0, 1500), pool2 = [];
  for (const t of big) {
    if (!sets[t.set]) { try { sets[t.set] = JSON.parse(fs.readFileSync(path.join(DATA, 'sets', t.set + '.json'), 'utf8')); } catch (e) { sets[t.set] = { cards: [] }; } }
    const c = sets[t.set].cards.find(x => x.name === t.name && x.oracle_text != null); if (c) pool2.push(c);
  }
  const fr = ld('zul-ashur')  /* a lighter deck than Frodo: the check is about the pool, not the deck */, t1 = Date.now();
  // a Spellbook piece that is banned or not legal in Commander is never offered (poolSize counts what the search may add)
  { const ring = pool2.find(c => c.name === 'Sol Ring'), mk = lg => Object.assign({}, ring, { name: 'Test Ring ' + lg, legal_commander: lg });
    const run = async extra => (await T.tuneAsync(G, P, { cards: fr.cards, tokens: fr.tokens, pool: [], extra }, O, { kind: 'kill', bracket: 3 }, { n: 40, rounds: 1, seed: 3, wide: true, finalN: 40, fullTurns: 10 }, null, run0)).poolSize;
    const [base, bn, nl] = await Promise.all([run([]), run([mk('banned')]), run([mk('not_legal')])]);
    check('next bracket: a banned or not-legal combo piece is not offered (the pool does not grow)', !!ring && bn === base && nl === base, `banned +${bn - base}, not_legal +${nl - base}`); }
  console.log(`      (${((Date.now() - t1) / 1000).toFixed(0)}s)`); }

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
})();
