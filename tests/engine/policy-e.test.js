// Policies, part e (split from policy-b.test.js): comparePolicies with two identical policies, and mirror mode against another deck.
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const load = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', f), 'utf8'));
const SB = load('second-breakfast-loaded.json'), V = load('veyran-loaded.json');
V.cards.find(c => /Veyran/.test(c.name)).commander = true;
const deck = G.buildDeck(SB.cards, SB.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
// ---- trial and error
const cands = [{ name: 'Crack at once', policy: { fetchHold: 'never' } }, { name: 'Hold when a shuffle helps', policy: { fetchHold: 'whenShuffleHelps' } }, { name: 'Hold until needed', policy: { fetchHold: 'untilNeeded' } }, { name: 'Hold until end of turn', policy: { fetchHold: 'untilEnd' } }];
const base = Object.assign({}, O, { turns: 10 });
const same = G.comparePolicies(SB.cards, SB.tokens, base, [cands[0], { name: 'Same again', policy: { fetchHold: 'never' } }], 80, 5, 'goldfish');
check('two identical policies are never reported as different (z = 0, the baseline stays)', same.rows[1].diff === 0 && same.best === 0);
const mir = G.comparePolicies(SB.cards, SB.tokens, base, cands.slice(0, 2), 60, 7, 'mirror', V.cards, V.tokens);
check('mirror mode against another deck works (scores 0, 0.5 or 1 per match)', mir.errors === 0 && mir.rows[0].mean >= 0 && mir.rows[0].mean <= 1, mir.rows.map(x => x.mean.toFixed(2)).join(' | '));
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
