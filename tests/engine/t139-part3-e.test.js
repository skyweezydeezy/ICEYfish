// T-139 part 3, batch D: Jeweled Amulet, Hithlain Rope, Pendant of Prosperity.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Jeweled Amulet', 'Hithlain Rope', 'Pendant of Prosperity', 'Serra Angel', 'Llanowar Elves', 'Swamp', 'Mountain', 'Plains', 'Forest', 'Island', 'Lightning Bolt'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(n => find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); g.activeTurn = true; return g; };
const duel = g => { const b = bare(4); G.linkMatch(g, b); b.activeTurn = false; return b; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const lands = (g, n, k) => { const out = []; for (let i = 0; i < n; i++) out.push(putOn(g, k || 'Swamp')); return out; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const entry = (g, p, re) => { const m = G.abilityMenu(g, p), i = m.findIndex(x => re.test((x.label || '') + ' ' + (x.cost || ''))); return i < 0 ? null : Object.assign({ i }, m[i]); };
const run = (g, p, e) => { const r = G.useAbility(g, p, e.i); G.flushLeaves(g, []); return r; };


T('every line reads ok (Hithlain Rope keeps its neutral can\'t-be-sacrificed line)', () => {
  for (const n of ['Jeweled Amulet', 'Hithlain Rope', 'Pendant of Prosperity']) check(n + ': no partial or ignored line', by(n).a.coverage.every(r => r.status === 'ok' || r.status === 'neutral'), by(n).a.coverage.map(r => r.status).join());
});

T('Jeweled Amulet: a charge counter and the noted type of mana; then {T} and the counter make one mana of that type; only with no counter', () => {
  const g = bare(); const f = putOn(g, 'Forest'); const am = putOn(g, 'Jeweled Amulet');
  let e = entry(g, am, /charge counter/); check('listed and payable', e && e.ok, e && e.why); run(g, am, e);
  check('one charge counter, the type noted is G (the Forest paid)', (am.other && am.other.charge) === 1 && am.notedMana === 'G', JSON.stringify(am.other) + ' ' + am.notedMana);
  am.tapped = false; e = entry(g, am, /charge counter/); check('with a counter on it: blocked', e && !e.ok && /charge counter/.test(e.why || ''), e && e.why);
  const sw = putOn(g, 'Swamp'); G.touch(g);
  // paying a {G} spell: the Amulet makes G, not B
  const units = G.allUnits(g);
  check('the Amulet makes a mana of the noted color (G) once untapped', units.some(u => u.src && u.src.counterOf === am && [...u.colors].join() === 'G'), units.length);
  am.tapped = true; G.touch(g); const u2 = G.allUnits(g); check('tapped: no mana from it', !u2.some(u => u.src && u.src.counterOf === am));
});

T('Hithlain Rope: {1},{T}: a basic land onto the battlefield tapped; the player to your right gains control', () => {
  const g = bare(); duel(g); const r = putOn(g, 'Hithlain Rope'); putOn(g, 'Plains'); g.library.unshift(inst(g, 'Forest'));
  const e = entry(g, r, /Search your library/); check('listed', e && e.ok, e && e.why); const n = g.battlefield.length; run(g, r, e);
  check('a tapped Forest entered; the Rope is on the other side', g.battlefield.some(q => q.card.name === 'Forest' && q.tapped) && !g.battlefield.includes(r) && g.opp.battlefield.includes(r) && g.opp.battlefield.find(q => q === r).stolen === true);
  const g2 = bare(); const r2 = putOn(g2, 'Hithlain Rope'); putOn(g2, 'Plains'); putOn(g2, 'Plains'); g2.library.unshift(inst(g2, 'Plains'));
  const e2 = entry(g2, r2, /Draw a card/); check('the draw ability is listed', e2 && e2.ok, e2 && e2.why); const h = g2.hand.length; run(g2, r2, e2);
  check('solitaire: a card is drawn and the Rope is gone (the goldfish has it)', g2.hand.length === h + 1 && !g2.battlefield.includes(r2));
});

T("Pendant of Prosperity: enters under an opponent's control; its ability draws for the controller and for its owner, each may put a land", () => {
  const g = bare(); const o = duel(g); const inst0 = inst(g, 'Pendant of Prosperity'); const p = G.enterWithTriggers(g, inst0, {}, []); G.flushLeaves(g, []);
  check('it entered under the opponent\'s control', !g.battlefield.includes(p) && o.battlefield.includes(p) && p.owner === g, o.battlefield.length);
  p.sick = false; p.tapped = false; o.activeTurn = true; g.activeTurn = false; for (let i = 0; i < 3; i++) putOn(o, 'Plains');
  o.library.unshift(inst(o, 'Island'), inst(o, 'Island')); g.library.unshift(inst(g, 'Swamp'), inst(g, 'Swamp')); o.hand = []; g.hand = [];
  const m = G.abilityMenu(o, p), i = m.findIndex(x => /Draw a card/.test(x.label)); check('the opponent can activate it', i >= 0 && m[i].ok, m[i] && m[i].why);
  G.useAbility(o, p, i);
  check('they drew and put an Island; its owner (me) drew and put a Swamp', o.battlefield.some(q => q.card.name === 'Island') && g.battlefield.some(q => q.card.name === 'Swamp'), o.battlefield.map(q => q.card.name) + ' | ' + g.battlefield.map(q => q.card.name));
});

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
