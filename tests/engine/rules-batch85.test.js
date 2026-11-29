// Rules batch 85 (Teach, "finish Kozilek's Return"): "Whenever you cast an Eldrazi creature spell with mana value 7 or greater, you may exile ~ from your
// graveyard. If you do, ~ deals 5 damage to each creature." (Oracle: 2 damage to each creature from the hand; 5 damage to each creature, yours too, from the yard.)
// The generic damage-sweep parse used to put the 5 damage into the spell itself. The autopilot takes the exile when it kills at least one opposing creature and
// no more of yours than theirs. Casting the Eldrazi happens first, so it is not on the battlefield when the damage is dealt.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const ogw = JSON.parse(fs.readFileSync(path.join(ROOT, 'goldfish', 'static', 'data', 'sets', 'ogw.json'), 'utf8'));
const KR = Object.assign({}, ogw.cards.find(c => c.name === "Kozilek's Return"), { qty: 1 });
const card = (name, type, text, extra) => Object.assign({ name, type_line: type, oracle_text: text, mana_cost: '{1}', cmc: 1, colors: [], color_identity: [], keywords: [], qty: 1, rarity: 'common' }, extra || {});
const cre = (name, p, t, extra) => card(name, 'Creature — Bear', '', Object.assign({ cmc: 2, power: String(p), toughness: String(t), colors: ['G'] }, extra || {}));
const cards = [KR,
  card('Homebrew Eldrazi', 'Creature — Eldrazi', '', { mana_cost: '{7}', cmc: 7, power: '7', toughness: '7' }),
  card('Homebrew Eldrazi Six', 'Creature — Eldrazi', '', { mana_cost: '{6}', cmc: 6, power: '6', toughness: '6' }),
  card('Homebrew Giant Seven', 'Creature — Giant', '', { mana_cost: '{7}', cmc: 7, power: '7', toughness: '7' }),
  card('Homebrew Eldrazi Rite', 'Kindred Sorcery — Eldrazi', 'Draw a card.', { mana_cost: '{7}', cmc: 7 }),
  cre('Homebrew Two', 2, 2), cre('Homebrew Five', 5, 5), cre('Homebrew Six', 6, 6), cre('Homebrew Pal', 2, 2),
  cre('Homebrew Unkillable', 1, 1, { oracle_text: 'Indestructible', keywords: ['Indestructible'] }),
  card('Forest', 'Basic Land — Forest', '{T}: Add {G}.', { mana_cost: '', cmc: 0, qty: 30 })];
const deck = G.buildDeck(cards, []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const bare = seed => { const g = G.newGame(deck, O, seed); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const mirror = () => { const g = bare(3), b = bare(4); G.linkMatch(g, b); return { g, b }; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const mana = (g, n) => { for (let i = 0; i < n; i++) g.floating.push({ src: null, colors: new Set(['W', 'U', 'B', 'R', 'G', 'C']), floating: true }); };
const cast = (g, n, k) => { const c = inst(g, n); g.hand.push(c); mana(g, k); return G.castCard(g, c, true) || []; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const has = (g, n) => g.battlefield.some(q => q.card.name === n);
const inGy = (g) => g.graveyard.some(i => i.card.name === "Kozilek's Return"), inEx = (g) => g.exile.some(i => i.card.name === "Kozilek's Return");
const withKR = (g) => { g.graveyard.push(inst(g, "Kozilek's Return")); };

T('coverage', () => { const a = by("Kozilek's Return").a, bad = a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral'); check('every line ok or neutral', !bad.length, bad.map(r => r.status + ' ' + r.text.slice(0, 50)).join(' / ')); });
T('spell fx', () => { const fx = by("Kozilek's Return").a.spellFx; check('the spell itself deals only 2 damage to each creature', fx.length === 1 && fx[0].type === 'sweepDamage' && fx[0].n === 2, JSON.stringify(fx)); });

T('cast from hand: 2 damage to each creature', () => {
  const { g, b } = mirror(); putOn(g, 'Homebrew Two'); putOn(g, 'Homebrew Five'); putOn(b, 'Homebrew Two'); putOn(b, 'Homebrew Five');
  cast(g, "Kozilek's Return", 3);
  check('2/2s die on both sides, 5/5s live (yours too)', !has(g, 'Homebrew Two') && !has(b, 'Homebrew Two') && has(g, 'Homebrew Five') && has(b, 'Homebrew Five'));
  check('it goes to the graveyard', inGy(g));
});

T('trigger: Eldrazi creature MV 7', () => {
  const { g, b } = mirror(); withKR(g); putOn(b, 'Homebrew Five'); putOn(b, 'Homebrew Two'); putOn(g, 'Homebrew Pal');
  cast(g, 'Homebrew Eldrazi', 7);
  check('exiled from the graveyard', inEx(g) && !inGy(g));
  check('5 damage to each creature: their 5/5 and 2/2 die', !has(b, 'Homebrew Five') && !has(b, 'Homebrew Two'));
  check('your own creature dies too, the Eldrazi survives (cast first)', !has(g, 'Homebrew Pal') && has(g, 'Homebrew Eldrazi'));
});
T('trigger: not MV 6', () => { const { g, b } = mirror(); withKR(g); putOn(b, 'Homebrew Five'); cast(g, 'Homebrew Eldrazi Six', 6); check('stays in the graveyard, nothing dies', inGy(g) && has(b, 'Homebrew Five')); });
T('trigger: only Eldrazi', () => { const { g, b } = mirror(); withKR(g); putOn(b, 'Homebrew Five'); cast(g, 'Homebrew Giant Seven', 7); check('a non-Eldrazi MV 7 creature does not trigger it', inGy(g) && has(b, 'Homebrew Five')); });
T('trigger: only creature spells', () => { const { g, b } = mirror(); withKR(g); putOn(b, 'Homebrew Five'); cast(g, 'Homebrew Eldrazi Rite', 7); check('an Eldrazi sorcery does not trigger it', inGy(g) && has(b, 'Homebrew Five')); });
T('trigger: only from the graveyard', () => {
  const { g, b } = mirror(); g.hand.push(inst(g, "Kozilek's Return")); g.exile.push(inst(g, "Kozilek's Return")); putOn(b, 'Homebrew Five');
  cast(g, 'Homebrew Eldrazi', 7); check('in hand or in exile: nothing happens', has(b, 'Homebrew Five') && g.hand.some(i => i.card.name === "Kozilek's Return"));
});
T('autopilot: a 6-toughness creature is not enough', () => { const { g, b } = mirror(); withKR(g); putOn(b, 'Homebrew Six'); cast(g, 'Homebrew Eldrazi', 7); check('never when it would hit nothing', inGy(g) && has(b, 'Homebrew Six')); });
T('autopilot: not when it kills more of yours', () => { const { g, b } = mirror(); withKR(g); putOn(g, 'Homebrew Pal'); putOn(g, 'Homebrew Two'); putOn(b, 'Homebrew Five'); cast(g, 'Homebrew Eldrazi', 7); check('2 of yours for 1 of theirs: kept', inGy(g) && has(g, 'Homebrew Pal')); });
T('indestructible survives', () => { const { g, b } = mirror(); withKR(g); putOn(b, 'Homebrew Unkillable'); putOn(b, 'Homebrew Five'); cast(g, 'Homebrew Eldrazi', 7); check('the indestructible one lives, the other dies', has(b, 'Homebrew Unkillable') && !has(b, 'Homebrew Five') && inEx(g)); });
T('damage already marked', () => { const { g, b } = mirror(); withKR(g); const p = putOn(b, 'Homebrew Six'); p.dmg = 1; cast(g, 'Homebrew Eldrazi', 7); check('a 6/6 with 1 damage dies to 5 more', !has(b, 'Homebrew Six')); });
T('solo goldfish', () => { const g = bare(5); withKR(g); putOn(g, 'Homebrew Pal'); cast(g, 'Homebrew Eldrazi', 7); check('with no opponent creature it stays in the graveyard', inGy(g) && has(g, 'Homebrew Pal')); });
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
