// T-145 part B (cards A-F), batch 6 (CT29): Comet Storm, Courageous Resolve, Brave the Elements, Ertai Resurrected, Charming Prince, Abdel Adrian, Bumi Unleashed, Auratouched Mage, Arachnogenesis read ok/neutral, and do what they say.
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
const NAMES = ['Comet Storm', 'Courageous Resolve', 'Brave the Elements', 'Ertai Resurrected', 'Charming Prince', "Abdel Adrian, Gorion's Ward", 'Bumi, Unleashed', 'Auratouched Mage', 'Arachnogenesis', 'Elvish Visionary', 'Rancor', 'Plains'];
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
function duel() {
  const mine = FR.cards.concat(NAMES.filter(n => !FR.cards.some(c => c.name === n)).map(find));
  const decks = [{ cards: mine, tokens: FR.tokens }, { cards: ZA.cards.concat(['Plains'].map(find)), tokens: ZA.tokens }];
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
const run = (g, fx, src) => G.applyEffects(g, fx, src || null, [], null);

{ const { a } = duel(); for (const n of NAMES) { const bad = by(a, n).a.coverage.filter(r => r.status === 'partial'); check(n + ': no partial line' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 60)).join(' | ') : ''), !bad.length); } }

// parse: "its controller draws" is the other player drawing, never yours (this used to give the caster the card)
check("'Destroy target creature. Its controller draws a card.' gives you no card, and the removal carries the draw", !G.parseEffects('Destroy target creature. Its controller draws a card.').fx.some(f => f.type === 'draw') && G.parseEffects('Destroy target creature. Its controller draws a card.').fx.some(f => f.type === 'removal' && f.oppDraw === 1));
check("'Destroy another target creature or planeswalker' is read as removal", G.parseEffects('Destroy another target creature or planeswalker. Its controller draws a card.').fx.some(f => f.type === 'removal' && f.what === 'creatureOrPw'));
{ const { a, b } = duel(); const v = put(b, cre(b, x => true)); const h0 = a.hand.length, bh = b.hand.length; const ertai = by(a, 'Ertai Resurrected').a.triggers.find(t => t.kinds.includes('etb')); const mode = ertai.fx[0].modes.find(m => m.some(f => f.type === 'removal')); run(a, mode);
  check("Ertai Resurrected: the destroyed creature dies and its controller (the opponent) draws a card, you do not", !b.battlefield.includes(v) && b.hand.length === bh + 1 && a.hand.length === h0, (b.hand.length - bh) + ' ' + (a.hand.length - h0)); }

// Comet Storm: the damage part is already built; the extra "choose another target" sentence reads
check('Comet Storm: damage with the multikicker reading', by(duel().a, 'Comet Storm').a.spellFx.some(f => f.type === 'damage' && f.multi));

// Courageous Resolve: you still draw the card, and it is a protection spell
{ const { a } = duel(); const c = by(a, 'Courageous Resolve').a; check('Courageous Resolve: draws a card and is a protection spell', c.prot === 'protOne' && c.spellFx.some(f => f.type === 'draw' && f.n === 1)); }
{ const { a } = duel(); check('Brave the Elements: neutral (only matters when the other player targets your creatures)', by(a, 'Brave the Elements').a.coverage.every(r => r.status === 'neutral' || r.status === 'ok')); }

// Charming Prince: the creature is exiled now and comes back at the beginning of the next end step
{ const { a } = duel(); const src = put(a, 'Charming Prince'); const etb = cre(a, x => x.a.triggers.some(t => t.kinds.includes('etb'))) || cre(a, x => true); const c = put(a, etb); const fx = by(a, 'Charming Prince').a.triggers.find(t => t.kinds.includes('etb')).fx[0].modes.find(m => m.some(f => f.type === 'flickerOne'));
  run(a, fx, src); const away = !a.battlefield.includes(c) && a.exile.some(i => i === c.inst);
  check('Charming Prince: the creature is exiled and stays away until the end step', away && a.endFlicker && a.endFlicker.includes(c.inst), away);
  G.endTurn(a); check('Charming Prince: it returns under your control at the end step', a.battlefield.some(q => q.card === c.card && q !== c) && !a.exile.some(i => i === c.inst)); }

// Abdel Adrian: each exiled permanent gives a 1/1 Soldier; they all come back when Abdel leaves
{ const { a } = duel(); const ab = put(a, "Abdel Adrian, Gorion's Ward"); const e = by(a, 'Elvish Visionary'); if (!e) { check('Abdel Adrian: (no creature with an enters trigger in the fixture)', true); } else { const c = put(a, e); const n0 = a.battlefield.length;
  run(a, trig(a, "Abdel Adrian, Gorion's Ward", 'etb').fx, ab); const sold = a.battlefield.filter(q => q.token && /Soldier/.test(q.card.type_line || ''));
  check('Abdel Adrian: the permanent is exiled and one 1/1 Soldier token appears for it', !a.battlefield.includes(c) && a.exile.some(i => i === c.inst) && sold.length >= 1 && ab.linked && ab.linked.length >= 1, sold.length);
  const k = ab.linked.length; G.leavePerm(a, ab, [], 'graveyard'); G.flushLeaves(a, []); check('Abdel Adrian: when it leaves, the exiled permanents return', a.battlefield.some(q => q.card === c.card) && !a.exile.some(i => i === c.inst), k); } }

// Bumi: the extra combat is flagged land-only; the flag is consumed by that combat
{ const { a } = duel(); const bumi = put(a, 'Bumi, Unleashed'); const t = trig(a, 'Bumi, Unleashed', 'combatDamage'); check('Bumi: the extra combat is land-only', t.fx.some(f => f.type === 'extraCombat' && f.landOnly));
  const tc = put(a, cre(a, x => true)); const land = a.deck.unique.find(x => x.a.isLand); const lc = put(a, land); lc.animated = true; lc.sick = false;
  a.extraCombats = 0; a.landOnlyNext = false; run(a, t.fx, bumi); check('Bumi: an extra combat is added and flagged', a.extraCombats === 1 && a.landOnlyNext === true);
  const seen = []; const canA = G.canAttack; const attackedBefore = (tc.atkN || 0); a.combatPre = null; a.extraCombats = 1; a.landOnlyNext = true; a.turn = 9;
  tc.attackedTurn = 0; lc.attackedTurn = 0; G.combat(a); check('Bumi: the land-only flag is gone after that combat', a.landOnlyNext === false); }

// Auratouched Mage: only an Aura that could enchant it; attached; otherwise to the hand
{ const { a } = duel(); const aura = by(a, 'Rancor'); const junk = a.deck.unique.find(x => x.a.isCreature && !x.commander);
  if (!aura) check('Auratouched Mage: (no creature Aura in the fixture)', true); else { const mage = put(a, 'Auratouched Mage'); a.library = [inst(a, junk), inst(a, aura)].concat(a.library); const fx = trig(a, 'Auratouched Mage', 'etb').fx;
    run(a, fx, mage); const ap = a.battlefield.find(q => q.card === aura);
    check('Auratouched Mage: it fetches the Aura (not the other card) onto the battlefield attached to it', !!ap && ap.attachedTo === mage.iid && !a.battlefield.some(q => q.card === junk), ap && ap.attachedTo);
    const { a: a2 } = duel(); const ghost = put(a2, 'Auratouched Mage'); G.removePerm(a2, ghost); a2.library = [inst(a2, aura)].concat(a2.library); run(a2, trig(a2, 'Auratouched Mage', 'etb').fx, ghost);
    check('Auratouched Mage: gone before it resolves, the Aura goes to the hand', a2.hand.some(i => i.card === aura) && !a2.battlefield.some(q => q.card === aura)); } }
{ const { a } = duel(); const nonAura = a.deck.unique.find(x => x.a.isCreature && !x.commander); a.library = [inst(a, nonAura)]; const mage = put(a, 'Auratouched Mage'); run(a, trig(a, 'Auratouched Mage', 'etb').fx, mage); check('Auratouched Mage: no Aura in the library, nothing is fetched (it used to fetch any card)', a.hand.length === 0 && !a.battlefield.some(q => q.card === nonAura)); }

// Arachnogenesis still makes its Spiders
{ const { a } = duel(); const sp = by(a, 'Arachnogenesis').a.spellFx.find(f => f.type === 'token'); check('Arachnogenesis: X Spider tokens with reach', !!sp && sp.keywords.includes('reach') && sp.n === 'X'); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
