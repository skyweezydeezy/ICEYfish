// T-145 part B (cards A-F), batch 8 (CT29): Eluge the Shoreless Sea, All-Out Assault, Etched Slith read ok, and do what they say.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const DIR = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DIR, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DIR, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const load = n => JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', n + '-loaded.json'), 'utf8'));
const FR = load('frodo'), ZA = load('zul-ashur');
const O = { turns: 25, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const NAMES = ['Eluge, the Shoreless Sea', 'All-Out Assault', 'Etched Slith', 'Island', 'Plains', 'Swamp'];
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
function duel() {
  const mine = FR.cards.concat(NAMES.filter(n => !FR.cards.some(c => c.name === n)).map(find));
  const decks = [{ cards: mine, tokens: FR.tokens }, { cards: ZA.cards.concat(['Plains', 'Swamp'].map(find)), tokens: ZA.tokens }];
  const p = G.newPod(decks.map(d => G.buildDeck(d.cards, d.tokens)), decks.map(() => O), 5, ['you', 'them'], 0);
  const a = p.games[0], b = p.games[1]; a.opp = b; b.opp = a;
  for (const g of [a, b]) { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.command = []; g.library = g.library.slice(0, 40); }
  return { a, b };
}
const by = (g, n) => g.deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n);
const inst = (g, card) => ({ iid: g.nextIid++, card: typeof card === 'string' ? by(g, card) : card });
const put = (g, card, o) => { const q = G.enterWithTriggers(g, inst(g, card), {}, []); q.sick = false; q.tapped = false; return Object.assign(q, o || {}); };
const cre = (g, ok) => g.deck.unique.find(x => x.a.isCreature && !x.commander && !x.a.triggers.length && ok(x)) || g.deck.unique.find(x => x.a.isCreature && !x.commander && ok(x));
const trig = (g, n, kind) => by(g, n).a.triggers.find(t => t.kinds.includes(kind));
const run = (g, fx, src, ev, subj) => G.applyEffects(g, fx, src || null, ev || [], subj || null);
const nonlandN = g => g.battlefield.filter(q => !q.asLand && !q.card.a.isLand).length;

{ const { a } = duel(); for (const n of NAMES.slice(0, 3)) { const bad = by(a, n).a.coverage.filter(r => r.status === 'partial'); check(n + ': no partial line' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 60)).join(' | ') : ''), !bad.length); } }

// Eluge: the flood counter makes the land an Island
{ const { a } = duel(); const pl = put(a, by(a, 'Plains')); const was = G.landIs(a, pl, 'Island'); const el = put(a, 'Eluge, the Shoreless Sea'); a.battlefield.forEach(q => { if (q.other) q.other = {}; }); run(a, trig(a, 'Eluge, the Shoreless Sea', 'attack').fx, el); const fl = a.battlefield.find(q => q.other && q.other.flood > 0);
  check('Eluge: a flood counter lands on a land, and that land is an Island in addition to its other types', !was && !!fl && G.landIs(a, fl, 'Island'), fl && (fl.card.name + ' fxTable=' + !!G.fxTable(a) + ' types=' + [...G.landFx(a, fl, a).types])); }

// All-Out Assault: the next attack this turn untaps every creature
{ const { a } = duel(); const aa = put(a, 'All-Out Assault'); const t = trig(a, 'All-Out Assault', 'etb'); check('All-Out Assault: reads an extra combat and the untap on the next attack', t.fx.some(f => f.type === 'extraCombat') && t.fx.some(f => f.type === 'untapOnNextAttack'));
  a.untapNextAttack = null; a.extraCombats = 0; run(a, t.fx, aa); check('All-Out Assault: the untap is armed for this turn', a.untapNextAttack === a.turn && a.extraCombats === 1);
  const c = put(a, cre(a, x => (x.a.power || 0) >= 1)); c.sick = false; a.combatPre = null; a.extraCombats = 0; a.turn = a.turn; const ev = G.combat(a);
  check('All-Out Assault: after attackers are declared every creature is untapped and the flag is spent', a.untapNextAttack == null && !c.tapped && ev.some(e => /All-Out Assault/.test(e.text || '')), c.tapped); }

// Etched Slith: remove a counter from another permanent or an opponent's
{ const { a, b } = duel(); const sl = put(a, 'Etched Slith'); const tg = put(b, cre(b, x => true)); tg.counters = 3; const fx = trig(a, 'Etched Slith', 'combatDamage').fx; const c0 = sl.counters || 0;
  run(a, fx, sl); check('Etched Slith: it gets a +1/+1 counter, then a counter comes off the opponent\'s creature', (sl.counters || 0) === c0 + 1 && tg.counters === 2, (sl.counters || 0) + ' ' + tg.counters);
  const { a: a2, b: b2 } = duel(); const sl2 = put(a2, 'Etched Slith'); const mine = put(a2, cre(a2, x => true)); mine.counters = -2; const theirs = put(b2, cre(b2, x => true)); theirs.counters = 2; run(a2, trig(a2, 'Etched Slith', 'combatDamage').fx, sl2);
  check('Etched Slith: a -1/-1 counter on your own permanent is the one removed', mine.counters === -1 && theirs.counters === 2, mine.counters + ' ' + theirs.counters);
  const { a: a3 } = duel(); const sl3 = put(a3, 'Etched Slith'); run(a3, trig(a3, 'Etched Slith', 'combatDamage').fx, sl3); check('Etched Slith: nothing with a counter to remove: just the +1/+1 counter', (sl3.counters || 0) === 1); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
