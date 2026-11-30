// T-145 A-O batch 2 (A-F half): Agitator Ant, Brass's Tunnel-Grinder read ok and do what they say (descend: a permanent card put into your graveyard this turn).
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
const NAMES = ['Agitator Ant', "Brass's Tunnel-Grinder", 'Island', 'Plains', 'Swamp'];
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

{ const { a } = duel(); for (const n of NAMES.slice(0, 2)) { const bad = by(a, n).a.coverage.filter(r => r.status === 'partial'); check(n + ': no partial line' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 60)).join(' | ') : ''), !bad.length); } }


{ const { a } = duel(); for (const n of NAMES.slice(0, 2)) { const bad = by(a, n).a.coverage.filter(r => r.status === 'partial'); check(n + ': no partial line' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 60)).join(' | ') : ''), !bad.length); } }

// Agitator Ant: each player may put two counters on a creature; the opponent's is goaded
{ const { a, b } = duel(); const mine = put(a, cre(a, x => (x.a.power || 0) >= 2)); const theirs = put(b, cre(b, x => true)); const fx = trig(a, 'Agitator Ant', 'end').fx; check('Agitator Ant: reads each player\'s counters and the goad', fx[0].type === 'eachCounters' && fx[0].goad === true);
  run(a, fx); check('Agitator Ant: you and the opponent put two counters; their creature is goaded', mine.counters === 2 && theirs.counters === 2 && theirs.goaded != null && theirs.goaded > ((a.match || a).seq || 0), mine.counters + ' ' + theirs.counters + ' ' + theirs.goaded);
  const { a: a2 } = duel(); a2.opp = null; const m2 = put(a2, cre(a2, x => true)); run(a2, fx); check('Agitator Ant: alone (goldfish): only you put the counters', m2.counters === 2); }

// Brass's Tunnel-Grinder: descend = a permanent card put into your graveyard this turn; three bore counters transform it
{ const { a } = duel(); const t = put(a, "Brass's Tunnel-Grinder"); const fx = trig(a, "Brass's Tunnel-Grinder", 'end').fx; check('Brass\'s Tunnel-Grinder: reads the descend counter and the transform', fx[0].type === 'boreTransform');
  G.beginTurn(a); check('Brass\'s Tunnel-Grinder: the turn start records the graveyard', a.yardStartIds instanceof Set);
  run(a, fx, t); check('Brass\'s Tunnel-Grinder: no card went to the graveyard: no counter', !((t.other && t.other.bore) > 0), JSON.stringify(t.other));
  const sp = a.deck.unique.find(x => x.a.isInstantSorcery); a.graveyard.push(inst(a, sp)); run(a, fx, t); check('Brass\'s Tunnel-Grinder: an instant is not a permanent card: still no counter', !((t.other && t.other.bore) > 0));
  const pc = a.deck.unique.find(x => x.a.isCreature && !x.commander); a.graveyard.push(inst(a, pc)); run(a, fx, t); check('Brass\'s Tunnel-Grinder: a creature card in the graveyard: one bore counter', t.other && t.other.bore === 1, JSON.stringify(t.other));
  run(a, fx, t); const nm0 = t.card.name; run(a, fx, t); check('Brass\'s Tunnel-Grinder: the third counter is removed and it transforms into Tecutlan', /Tecutlan/.test(t.card.name) && !((t.other && t.other.bore) > 0), nm0 + ' -> ' + t.card.name + ' ' + JSON.stringify(t.other)); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
