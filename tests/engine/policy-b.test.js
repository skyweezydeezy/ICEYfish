// Policies, part b (split from policy.test.js): trial and error, comparePolicies (the engine behind the Policy lab).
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
const c1 = G.comparePolicies(SB.cards, SB.tokens, base, cands, 120, 11, 'goldfish'), c2 = G.comparePolicies(SB.cards, SB.tokens, base, cands, 120, 11, 'goldfish');
check('comparePolicies: four rows, the baseline has no difference to itself, and no game errors', c1.rows.length === 4 && c1.rows[0].diff === 0 && c1.rows[0].z === 0 && c1.errors === 0);
check('...it is deterministic for a given seed', JSON.stringify(c1.rows.map(x => x.mean)) === JSON.stringify(c2.rows.map(x => x.mean)));
check('...scores are between 0 and 1 and the standard errors are positive', c1.rows.every(x => x.mean >= 0 && x.mean <= 1 && x.se > 0), c1.rows.map(x => x.mean.toFixed(3) + '±' + x.se.toFixed(3)).join(' | '));
const same = G.comparePolicies(SB.cards, SB.tokens, base, [cands[0], { name: 'Same again', policy: { fetchHold: 'never' } }], 80, 5, 'goldfish');
check('two identical policies are never reported as different (z = 0, the baseline stays)', same.rows[1].diff === 0 && same.best === 0);
const mir = G.comparePolicies(SB.cards, SB.tokens, base, cands.slice(0, 2), 60, 7, 'mirror', V.cards, V.tokens);
check('mirror mode against another deck works (scores 0, 0.5 or 1 per match)', mir.errors === 0 && mir.rows[0].mean >= 0 && mir.rows[0].mean <= 1, mir.rows.map(x => x.mean.toFixed(2)).join(' | '));
// a policy that is clearly worse should be reported as not better: compare "never" against an absurd one (no lands cracked until end of turn with a goldfish is still ok) - here just check best never points at a worse row
check('"best" is only ever a row that beat the baseline significantly', c1.best === 0 || (c1.rows[c1.best].z > 1.64 && c1.rows[c1.best].diff > 0));
console.log('goldfish fetch timing, 120 games each:', c1.rows.map(x => `${x.name}: ${x.mean.toFixed(3)}±${x.se.toFixed(3)} (z ${x.z.toFixed(1)})`).join(' | '));

console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
