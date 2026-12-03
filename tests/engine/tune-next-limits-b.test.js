// "Tune to the next bracket": a legal Spellbook piece is offered (split out of tune-next-limits.test.js, which keeps the out-of-reach and already-met targets; the banned half is in tune-next-limits-c.test.js).
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js'), P = require('../../goldfish/static/profile.js'), T = require('../../goldfish/static/tune.js'), C = require('../../goldfish/static/compare.js');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const FIX = path.join(__dirname, '..', 'fixtures'), DATA = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data');
const ld = n => JSON.parse(fs.readFileSync(path.join(FIX, n + '-loaded.json'), 'utf8'));
const O = { turns: 10, oppLife: 40, minLands: 2, maxLands: 5, freeMulligan: true, prioritizeCommander: true, minHandSize: 5, idealLandRatio: 0.42, policy: {} };

const sets = {};
{ const big = JSON.parse(fs.readFileSync(path.join(DATA, 'top-cards.json'), 'utf8')).cards.slice(0, 1500), pool2 = [];
  for (const t of big) {
    if (!sets[t.set]) { try { sets[t.set] = JSON.parse(fs.readFileSync(path.join(DATA, 'sets', t.set + '.json'), 'utf8')); } catch (e) { sets[t.set] = { cards: [] }; } }
    const c = sets[t.set].cards.find(x => x.name === t.name && x.oracle_text != null); if (c) pool2.push(c);
  }
  const fr = ld('zul-ashur')  /* a lighter deck than Frodo: the check is about the pool, not the deck */, t1 = Date.now();
  // a Spellbook piece that is legal in Commander is offered (poolSize counts what the search may add)
  { const ring = pool2.find(c => c.name === 'Sol Ring'), mk = lg => Object.assign({}, ring, { name: 'Test Ring ' + lg, legal_commander: lg });
    const run = extra => T.tune(G, P, { cards: fr.cards, tokens: fr.tokens, pool: [], extra }, O, { kind: 'kill', bracket: 3 }, { n: 40, rounds: 1, seed: 3, wide: true, finalN: 40, fullTurns: 10 }).poolSize;
    const base = run([]), lg = run([mk('legal')]);
    check('next bracket: a legal combo piece is offered (the pool grows by one)', !!ring && lg === base + 1, `legal +${lg - base}`); }
  console.log(`      (${((Date.now() - t1) / 1000).toFixed(0)}s)`); }

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
