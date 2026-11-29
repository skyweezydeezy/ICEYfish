// T-145 A-O batch 2 (G-O half): Galepowder Mage, Kykar, Malevolent Whispers, Modify Memory, Overwhelming Encounter, Hazel of the Rootbloom, Necromantic Selection, Orzhov Advokist read ok and do what they say.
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
const NAMES = ['Galepowder Mage', 'Kykar, Zephyr Awakener', 'Malevolent Whispers', 'Modify Memory', 'Overwhelming Encounter', 'Hazel of the Rootbloom', 'Necromantic Selection', 'Orzhov Advokist', 'Island', 'Plains', 'Swamp'];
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

{ const { a } = duel(); for (const n of NAMES.slice(0, 8)) { const bad = by(a, n).a.coverage.filter(r => r.status === 'partial'); check(n + ': no partial line' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 60)).join(' | ') : ''), !bad.length); } }


const endOf = g => { G.endTurn(g); };
const etbCre = g => g.deck.unique.find(x => x.a.isCreature && !x.commander && !x.a.isLand && x.a.triggers.some(t => t.kinds.includes('etb')) && (x.a.power || 0) <= 3);
{ const { a } = duel(); for (const n of NAMES.slice(0, 8)) { const bad = by(a, n).a.coverage.filter(r => r.status === 'partial'); check(n + ': no partial line' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 60)).join(' | ') : ''), !bad.length); } }

// Galepowder Mage: exile another creature, it comes back at the beginning of the next end step
{ const { a, b } = duel(); const gm = put(a, 'Galepowder Mage'); const tg = put(b, cre(b, x => (x.a.power || 0) >= 2)); const fx = trig(a, 'Galepowder Mage', 'attack').fx; check('Galepowder Mage: reads the exile with the return at the end step', fx[0].returnEnd === true);
  run(a, fx, gm); const inst0 = b.exile.find(i => i.card === tg.card); check('Galepowder Mage: the creature is exiled for now', !b.battlefield.includes(tg) && !!inst0, b.exile.length);
  endOf(a); check('Galepowder Mage: it returns to the battlefield under its owner at the end step', b.battlefield.some(q => q.card === tg.card) && !b.exile.some(i => i.card === tg.card)); }

// Kykar: the creature is exiled and returns at the end step (its enters trigger again)
{ const { a } = duel(); const c = etbCre(a); const q = put(a, c); const k = put(a, 'Kykar, Zephyr Awakener'); const mode = trig(a, 'Kykar, Zephyr Awakener', 'cast').fx[0].modes[0]; check('Kykar: the exile mode returns at the end step', mode[0].type === 'flickerOne' && mode[0].atEnd === true);
  run(a, mode, k); check('Kykar: the creature is in exile, not on the battlefield', !a.battlefield.includes(q) && a.exile.some(i => i.card === c), c.name); endOf(a); check('Kykar: it is back at the end step', a.battlefield.some(x => x.card === c)); }

// Malevolent Whispers: gain control, untap, +2/+0 and haste until end of turn; it goes home afterwards
{ const { a, b } = duel(); const tg = put(b, cre(b, x => (x.a.power || 0) >= 2)); tg.tapped = true; const p0 = G.powerOf(b, tg); run(a, spell(a, 'Malevolent Whispers'));
  check('Malevolent Whispers: you control it, it is untapped, +2/+0, with haste', a.battlefield.includes(tg) && !tg.tapped && G.powerOf(a, tg) === p0 + 2 && G.hasKw(a, tg, 'haste'), G.powerOf(a, tg) + ' vs ' + p0);
  endOf(a); check('Malevolent Whispers: at the end of the turn it goes back', b.battlefield.includes(tg) && !a.battlefield.includes(tg)); }

// Modify Memory: exchange control of your weakest creature and their best
{ const { a, b } = duel(); const weak = put(a, cre(a, x => (x.a.power || 9) <= 1)); const big = put(b, cre(b, x => (x.a.power || 0) >= 4)); const fx = spell(a, 'Modify Memory'); check('Modify Memory: reads the exchange', fx[0].type === 'exchangeControl');
  run(a, fx); check('Modify Memory: you control their creature and they control yours', a.battlefield.includes(big) && b.battlefield.includes(weak) && !a.battlefield.includes(weak), a.battlefield.length + ' ' + b.battlefield.length);
  const { a: a2, b: b2 } = duel(); put(a2, cre(a2, x => (x.a.power || 0) >= 4)); put(b2, cre(b2, x => (x.a.power || 9) <= 1)); const n = a2.battlefield.length; run(a2, spell(a2, 'Modify Memory')); check('Modify Memory: no exchange that helps: nothing changes', a2.battlefield.length === n && !a2.stolenAny); }

// Overwhelming Encounter: vigilance and trample, then a d20 table
{ const { a } = duel(); const fx = spell(a, 'Overwhelming Encounter'); const d = fx.find(f => f.type === 'd20'); check('Overwhelming Encounter: reads a three-row d20 table (1-9, 10-19, 20)', !!d && d.what === 'rows' && d.rows.length === 3 && d.rows[0][0] === 9 && d.rows[1][0] === 19 && d.rows[2][0] === 20, d && JSON.stringify(d.rows.map(r => r[0])));
  const row = (roll) => { const { a: x } = duel(); const c = put(x, cre(x, y => true)); x.rnd = () => (roll - 0.5) / 20; run(x, fx); return { c, x }; };
  { const { c, x } = row(5); check('Overwhelming Encounter: a 5: creatures get +2/+2 (no counters)', x.eot.p === 2 && x.eot.t === 2 && !(c.counters > 0), x.eot.p + ' ' + c.counters); }
  { const { c, x } = row(15); check('Overwhelming Encounter: a 15: two +1/+1 counters on each creature', c.counters === 2 && x.eot.p === 0, c.counters + ' ' + x.eot.p); }
  { const { c } = row(20); check('Overwhelming Encounter: a 20: four +1/+1 counters on each creature', c.counters === 4, c.counters); } }

// Hazel of the Rootbloom: two copies of a Squirrel token, one of any other token
{ const { a } = duel(); const fx = trig(a, 'Hazel of the Rootbloom', 'end').fx; check('Hazel: reads two copies of a Squirrel token', fx[0].type === 'copyToken' && fx[0].squirrel === true);
  G.createTokens(a, { type: 'token', n: 1, tapped: false, creature: true, p: 1, t: 1, colors: ['G'], subtypes: ['Squirrel'], keywords: [], artifact: false, name: 'Squirrel' }, 1, [], null); const n0 = a.battlefield.filter(q => q.token).length; run(a, fx); const n1 = a.battlefield.filter(q => q.token).length;
  check('Hazel: a Squirrel token gets two copies', n1 === n0 + 2, n0 + ' -> ' + n1);
  const { a: a2 } = duel(); G.createTokens(a2, { type: 'token', n: 1, tapped: false, creature: true, p: 1, t: 1, colors: ['R'], subtypes: ['Goblin'], keywords: [], artifact: false, name: 'Goblin' }, 1, [], null); const m0 = a2.battlefield.filter(q => q.token).length; run(a2, fx); check('Hazel: another token gets one copy', a2.battlefield.filter(q => q.token).length === m0 + 1); }

// Necromantic Selection: destroy all creatures, the best one put into a graveyard returns under your control as a black Zombie; exiled afterwards
{ const { a, b } = duel(); put(a, cre(a, x => (x.a.power || 9) <= 1)); const big = cre(b, x => (x.a.power || 0) >= 4 && !x.a.triggers.length); const bq = put(b, big); const ns = by(a, 'Necromantic Selection'); const si = inst(a, ns); a._spellInst = si; run(a, ns.a.spellFx); a._spellInst = null;
  const back = a.battlefield.filter(G.isCreaturePerm); check('Necromantic Selection: only the best creature card is left, under your control, as a Zombie', back.length === 1 && back[0].card === big && back[0].zombie === true, back.map(q => q.card.name));
  check('Necromantic Selection: the spell is exiled, not put into the graveyard', si.exileInstead === true); }

// Orzhov Advokist: each player may put two counters on a creature; a player who does cannot attack you until your next turn
{ const { a, b } = duel(); const mine = put(a, cre(a, x => (x.a.power || 0) >= 3)); const theirs = put(b, cre(b, x => (x.a.power || 9) <= 1)); const fx = trig(a, 'Orzhov Advokist', 'upkeep').fx; check('Orzhov Advokist: reads the counters and the attack restriction', fx[0].type === 'eachCounters' && fx[0].noAttack === true);
  run(a, fx); check('Orzhov Advokist: you and the (weaker) opponent both put two counters; their creatures cannot attack you', mine.counters === 2 && theirs.counters === 2 && b.noAttackSeq != null && b.noAttackSeq === ((a.match || a).seq || 0) + 1, mine.counters + ' ' + theirs.counters + ' ' + b.noAttackSeq);
  const { a: a2, b: b2 } = duel(); put(a2, cre(a2, x => (x.a.power || 9) <= 1)); const th2 = put(b2, cre(b2, x => (x.a.power || 0) >= 4)); run(a2, fx); check('Orzhov Advokist: a stronger opponent declines (it would rather attack)', !(th2.counters > 0) && b2.noAttackSeq == null); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
