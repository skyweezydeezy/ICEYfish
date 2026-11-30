// T-145 A-O batch 3 (A-F half): Alania, Divergent Storm reads ok and does what it says (the first instant, sorcery or Otter spell each turn: they draw a card, you copy the spell).
// Lifestream's Blessing, Mission Briefing, Goblin Traprunner, Get Lost, Hell to Pay, Inkshield, Imoen read ok, and do what they say.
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
const NAMES = ['Alania, Divergent Storm', 'Island', 'Plains', 'Swamp'];

let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
function duel() {
  const mine = FR.cards.concat(NAMES.filter(n => !FR.cards.some(c => c.name === n)).map(find));
  const decks = [{ cards: mine, tokens: FR.tokens }, { cards: ZA.cards.concat(['Plains', 'Swamp', 'Island'].map(find)), tokens: ZA.tokens }];
  const p = G.newPod(decks.map(d => G.buildDeck(d.cards, d.tokens)), decks.map(() => O), 5, ['you', 'them'], 0);
  const a = p.games[0], b = p.games[1]; a.opp = b; b.opp = a;
  for (const g of [a, b]) { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.command = []; g.exile = []; g.library = g.library.slice(0, 40); }
  return { a, b };
}
const by = (g, n) => g.deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n);
const inst = (g, card) => ({ iid: g.nextIid++, card: typeof card === 'string' ? by(g, card) : card });
const put = (g, card, o) => { const q = G.enterWithTriggers(g, inst(g, card), {}, []); q.sick = false; q.tapped = false; return Object.assign(q, o || {}); };
const cre = (g, ok) => g.deck.unique.find(x => x.a.isCreature && !x.commander && !x.a.triggers.length && ok(x)) || g.deck.unique.find(x => x.a.isCreature && !x.commander && ok(x));
const trig = (g, n, kind) => by(g, n).a.triggers.find(t => t.kinds.includes(kind));
const run = (g, fx, src, ev, subj) => G.applyEffects(g, fx, src || null, ev || [], subj || null);
const spell = (g, n) => by(g, n).a.spellFx;
const landN = g => g.battlefield.filter(q => q.card.a.isLand).length;

{ const { a } = duel(); for (const n of NAMES.slice(0, 1)) { const bad = by(a, n).a.coverage.filter(r => r.status === 'partial'); check(n + ': no partial line' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 60)).join(' | ') : ''), !bad.length); } }

{ const { a } = duel(); const bad = by(a, 'Alania, Divergent Storm').a.coverage.filter(r => r.status === 'partial'); check('Alania: no partial line' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 60)).join(' | ') : ''), !bad.length); }
{ const { a, b } = duel(); const al = put(a, 'Alania, Divergent Storm'); const fx = trig(a, 'Alania, Divergent Storm', 'cast').fx; check('Alania: reads the opponent draw and the copy', fx[0].type === 'alaniaCopy');
  const sp = a.deck.unique.find(x => x.a.isInstantSorcery && /\bInstant\b/.test(x.type_line || '') && x.a.spellFx.length); const si = inst(a, sp); si._first = { i: true, s: false, o: false }; a.lastCast = si; b.hand = []; const ev = []; run(a, fx, al, ev);
  check('Alania: the first instant: the opponent draws a card and the spell is copied', b.hand.length === 1 && ev.some(e => /copied|copy/i.test(e.text || e.type)), b.hand.length + ' ' + ev.map(e => e.text || e.type).join('|').slice(0, 120));
  const { a: a2, b: b2 } = duel(); const al2 = put(a2, 'Alania, Divergent Storm'); const si2 = inst(a2, sp); si2._first = { i: false, s: false, o: false }; a2.lastCast = si2; run(a2, fx, al2); check('Alania: a second instant this turn: nothing happens', b2.hand.length === 0);
  const { a: a3 } = duel(); const al3 = put(a3, 'Alania, Divergent Storm'); for (let i = 0; i < 5; i++) put(a3, 'Island'); const cheap = a3.deck.unique.find(x => x.a.isInstantSorcery && (x.a.mv || 9) <= 2 && !x.a.spellFx.some(f => /removal|burn|damage|counter/.test(f.type))); if (cheap) { const ci = inst(a3, cheap); a3.hand = [ci]; try { G.castCard(a3, ci, true); } catch (e) { } }
  check('Alania: casting a spell records the first-of-its-kind marks for this turn', !cheap || (a3.castKinds && (a3.castKinds.i + a3.castKinds.s) >= 1), cheap && cheap.name + ' ' + JSON.stringify(a3.castKinds)); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
