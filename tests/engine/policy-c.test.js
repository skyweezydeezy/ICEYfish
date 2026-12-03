// Policies, part c of 4 (split from policy.test.js): 150 full games with fetchHold = untilNeeded and untilEnd raise no errors.
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const load = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', f), 'utf8'));
const SB = load('second-breakfast-loaded.json'), V = load('veyran-loaded.json');
V.cards.find(c => /Veyran/.test(c.name)).commander = true;
const deck = G.buildDeck(SB.cards, SB.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
// ---- whole games with each policy
for (const pc of ['untilNeeded', 'untilEnd']) { let thr = 0; for (let i = 0; i < 150; i++) { try { G.simulate(deck, Object.assign({}, O, { policy: { fetchHold: pc } }), 600 + i); } catch (e) { thr++; if (thr < 3) console.log(e.stack); } } check(`150 full games with fetchHold = ${pc}: no errors`, thr === 0, thr); }
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
