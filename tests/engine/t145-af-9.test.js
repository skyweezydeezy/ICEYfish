// T-145 A-O batch AO3 (A-F half): Day's Undoing, Eon Frolicker, Aerial Extortionist, From the Catacombs read ok, and do what they say.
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
const NAMES = ["Day's Undoing", 'Eon Frolicker', 'Aerial Extortionist', 'From the Catacombs', 'Island', 'Plains', 'Swamp'];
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

{ const { a } = duel(); for (const n of NAMES.slice(0, 4)) { const bad = by(a, n).a.coverage.filter(r => r.status === 'partial'); check(n + ': no partial line' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 60)).join(' | ') : ''), !bad.length); } }


// Day's Undoing: shuffle hand and graveyard away, draw seven, and on your turn the turn ends
{ const { a, b } = duel(); const fx = spell(a, "Day's Undoing"); check("Day's Undoing: reads the wheel with the turn ending", fx[0].type === 'wheel' && fx[0].endTurn === true);
  a.hand = [inst(a, 'Island'), inst(a, 'Swamp')]; a.graveyard = [inst(a, 'Plains'), inst(a, 'Plains')]; b.hand = [inst(b, 'Island')]; run(a, fx);
  check("Day's Undoing: both players draw seven, graveyards are shuffled in", a.hand.length === 7 && b.hand.length === 7 && !a.graveyard.length, a.hand.length + ' ' + b.hand.length);
  check("Day's Undoing: it is your turn: the turn ends (no combat, no second main phase)", a.timeStopped === a.turn && G.combat(a).length === 0 && G.postCombat(a).length === 0);
  const { a: a2 } = duel(); a2.activeTurn = false; run(a2, spell(a2, "Day's Undoing")); check("Day's Undoing: on someone else's turn the turn does not end", a2.timeStopped !== a2.turn && a2.hand.length === 7); }

// Eon Frolicker: the opponent takes an extra turn after this one; you have protection from them until your next turn
{ const { a, b } = duel(); const fr = put(a, 'Eon Frolicker'); const fx = trig(a, 'Eon Frolicker', 'etb').fx; check('Eon Frolicker: reads the opponent\'s extra turn', fx[0].type === 'oppExtraTurn' && fx[0].ifCast === true);
  a.foeExtra = []; a.protFrom = null; run(a, fx, fr); check('Eon Frolicker: not cast (put onto the battlefield): nothing happens', !a.foeExtra.length && a.protFrom == null);
  a.lastCast = fr; fr.enteredTurn = a.turn; run(a, fx, fr); check('Eon Frolicker: cast: the opponent is queued for an extra turn and you are protected from them', a.foeExtra.length === 1 && a.foeExtra[0] === b && a.protFrom === b);
  const t0 = b.turn; const ev = G.podTurn(a, null, b); check('Eon Frolicker: after your turn the opponent plays an extra turn', b.turn === t0 + 1 && !a.foeExtra.length, t0 + ' -> ' + b.turn);
  const atk = put(b, cre(b, x => (x.a.power || 0) >= 3 && !x.a.triggers.length)); atk.sick = false; a.protFrom = b; a.battlefield = a.battlefield.filter(q => !G.isCreaturePerm(q)); const life0 = a.life; G.damageOpp(b, 5, [], null); check('Eon Frolicker: damage from the protected-from player is prevented', a.life === life0, a.life);
  a.protFrom = null; G.damageOpp(b, 5, [], null); check('Eon Frolicker: and not once the protection is over', a.life === life0 - 5, a.life);
  a.protFrom = b; G.beginTurn(a); check('Eon Frolicker: the protection ends at your next turn', a.protFrom == null);
  const { a: a2 } = duel(); a2.opp = null; const f2 = put(a2, 'Eon Frolicker'); a2.lastCast = f2; f2.enteredTurn = a2.turn; run(a2, fx, f2); check('Eon Frolicker: with no opponent (goldfish) nothing breaks', !a2.foeExtra || !a2.foeExtra.length); }

// Aerial Extortionist: the exiled card's owner may cast it
{ const { a, b } = duel(); const ae = put(a, 'Aerial Extortionist'); const fx = trig(a, 'Aerial Extortionist', 'etb').fx; check('Aerial Extortionist: reads exile with the owner\'s cast permission', fx[0].how === 'exile' && fx[0].ownerCast === true);
  const sp = b.deck.unique.find(x => x.a.isCreature && !x.commander && (x.a.mv || 0) >= 2 && !x.a.triggers.length); const tg = put(b, sp); run(a, fx, ae);
  const ex = b.exile.find(i => i.card === sp); check('Aerial Extortionist: the opponent\'s permanent is exiled and its owner may cast it', !b.battlefield.includes(tg) && ex && ex.ownerCast === true, b.exile.length);
  b.activeTurn = true; for (let i = 0; i < 8; i++) put(b, 'Swamp'); for (const q of b.battlefield) q.tapped = false; const before = b.battlefield.length; G.castPhase(b);
  check('Aerial Extortionist: the owner can cast it from exile', b.battlefield.some(q => q.card === sp) || !b.exile.includes(ex), b.exile.length); }

// From the Catacombs: the creature is exiled instead of leaving the battlefield
{ const { a, b } = duel(); const c = cre(a, x => (x.a.mv || 0) >= 1 && !x.a.triggers.length); a.graveyard.push(inst(a, c)); a.initiative = false; run(a, spell(a, 'From the Catacombs'));
  const q = a.battlefield.find(x => x.card === c); check('From the Catacombs: it returns with the exile-instead flag, and you take the initiative', !!q && q.exileLeave === true && a.initiative === true, !!q);
  if (q) { G.leavePerm(a, q, [], null); G.flushLeaves(a, []); check('From the Catacombs: when it dies it is exiled, not put into the graveyard', !a.battlefield.includes(q) && a.exile.some(i => i.card === c) && !a.graveyard.some(i => i.card === c), a.exile.length + ' ' + a.graveyard.length); } }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
