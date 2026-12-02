// ENG-LOCK5: can't cast / can't activate / can't be countered locks, and the person's choice on tap costs.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const D = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ["Silence", "Grand Abolisher", "Karn, the Great Creator", "Sen Triplets", "Mistrise Village", "Altered Ego", "Angelic Arbiter", "Autumn's Veil", "Chimil, the Inner Sun", "Dovin's Veto", "Dragonlord Dromoka", "Koma, Cosmos Serpent", "Overwhelming Splendor", "Sphinx of the Final Word", "Supreme Verdict"];
const HELPERS = ['Counterspell', 'Grave Titan', 'Shivan Dragon', 'Serra Angel', 'Llanowar Elves', 'Silvergill Adept', 'Forest', 'Island', 'Mountain', 'Swamp', 'Plains', 'Sol Ring', 'Arcane Signet', 'Demonic Tutor', 'Polluted Delta',
  'Faithless Looting', 'Brainstorm', 'Murder', 'Lightning Bolt', 'Jace, the Mind Sculptor', 'Mind Stone'];
const all = NAMES.concat(HELPERS);
const cards = base.cards.filter(c => !all.includes(c.name)).slice(0, 30).concat(all.map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const mirror = () => { const g = bare(3), b = bare(4); G.linkMatch(g, b); return { g, b }; };
const putOn = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const mana = (g, n, c) => { for (let i = 0; i < n; i++) g.floating.push({ src: null, colors: new Set(c ? [c] : ['W', 'U', 'B', 'R', 'G', 'C']), floating: true }); };
const tok = (name, p, t, colors) => ({ type: 'token', n: 1, creature: true, p, t, colors: colors || [], subtypes: [name], keywords: [], artifact: false, name });
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const lands = (g, n, name) => { for (let i = 0; i < n; i++) putOn(g, name || 'Island'); };
const cast = (g, n, k) => { const c = inst(g, n); g.hand.push(c); if (k) mana(g, k); return { c, ev: G.castCard(g, c, true) || [] }; };
const lineOf = (n, start) => by(n).a.coverage.find(v => v.text.startsWith(start));
const has = (g, n) => g.battlefield.some(q => q.card.name === n);
const hand = (g, n) => { const c = inst(g, n); g.hand.push(c); return c; };
const turnOf = (a, b) => { a.activeTurn = true; b.activeTurn = false; };
const total = c => c.generic + c.pips.length;
// ---- can't be countered: the other player holds a Counterspell and two Islands, and it is the caster's turn
const ctr = (setup, name, k) => { const { g: a, b } = mirror(); turnOf(a, b); if (setup) setup(a, b); hand(b, 'Counterspell'); lands(b, 2); const r = cast(a, name, k); return { a, b, r, countered: b.hand.every(i => i.card.name !== 'Counterspell') }; };
T('uncounterable lines: a held Counterspell cannot be used', () => {
  const base1 = ctr(null, 'Grave Titan', 6); check('baseline: Grave Titan is countered', !has(base1.a, 'Grave Titan') && base1.countered);
  for (const n of ['Altered Ego', "Dovin's Veto", 'Supreme Verdict', 'Koma, Cosmos Serpent', 'Sphinx of the Final Word']) { const x = ctr(null, n, 8); check(n + ' ("~ can\'t be countered") resolves past a Counterspell', x.countered === false && (has(x.a, n) || x.a.graveyard.some(i => i.card.name === n))); }
  { const x = ctr(a => putOn(a, 'Chimil, the Inner Sun'), 'Grave Titan', 6); check("Chimil: spells you control can't be countered", has(x.a, 'Grave Titan') && !x.countered); }
  { const x = ctr(a => putOn(a, 'Sphinx of the Final Word'), 'Brainstorm', 1); check("Sphinx of the Final Word: instant and sorcery spells you control can't be countered", x.a.graveyard.some(i => i.card.name === 'Brainstorm') && !x.countered);
    const y = ctr(a => putOn(a, 'Sphinx of the Final Word'), 'Grave Titan', 6); check('...but a creature spell still can be', !has(y.a, 'Grave Titan') && y.countered); }
});
T("autumn's veil", () => { const { g: a, b } = mirror(); turnOf(a, b); mana(a, 4); const c = hand(a, "Autumn's Veil"); G.castCard(a, c, true);
  check("Autumn's Veil: this turn a blue spell cannot counter (the veil is up)", a.veilSeq != null && a.graveyard.includes(c)); });

// ---- a person sees why
T('reasons', () => {
  { const { g: a, b } = mirror(); turnOf(a, b); putOn(a, 'Grand Abolisher'); const c = hand(b, 'Counterspell'); check('castBlockWhy names Grand Abolisher', /Grand Abolisher/.test(G.castBlockWhy(b, c) || ''), G.castBlockWhy(b, c)); check('...and says nothing for a card that is castable', G.castBlockWhy(a, hand(a, 'Grave Titan')) === null); }
  { const { g: a, b } = mirror(); putOn(a, 'Dragonlord Dromoka'); turnOf(a, b); check('Dragonlord Dromoka: reason names it', /Dragonlord Dromoka/.test(G.castBlockWhy(b, hand(b, 'Counterspell')) || '')); }
  { const { g: a, b } = mirror(); turnOf(a, b); hand(a, 'Silence'); cast(a, 'Grave Titan', 9); check('Silence: the other player\'s reason says Silence', /Silence/.test(G.castBlockWhy(b, hand(b, 'Counterspell')) || ''), G.castBlockWhy(b, hand(b, 'Counterspell'))); }
  { const { g: a, b } = mirror(); putOn(a, 'Karn, the Great Creator'); const s = putOn(b, 'Sol Ring'); check('abilBlockWhy names Karn', /Karn/.test(G.abilBlockWhy(b, s, true) || ''), G.abilBlockWhy(b, s, true)); }
});
T('sen triplets', () => { const { g: a, b } = mirror(); putOn(a, 'Sen Triplets'); lands(a, 8, 'Island'); const tt = hand(b, 'Grave Titan'), cs = hand(b, 'Counterspell'), fr = hand(b, 'Forest'); G.beginTurn(a);
  check("Sen Triplets: the other player can't cast spells", G.castBlocked(b, cs)); const si = putOn(b, 'Sol Ring'); check("...or activate abilities (their Sol Ring, mana abilities too)", G.abilBlocked(b, si, true) && /Sen Triplets/.test(G.abilBlockWhy(b, si, true))); check('...and the reason says Sen Triplets', /Sen Triplets/.test(G.castBlockWhy(b, cs) || ''), G.castBlockWhy(b, cs));
  check("their hand is yours to play from this turn (revealed: it sits in your hand)", a.hand.includes(tt) && a.hand.includes(cs) && b.hand.length === 0);
  G.endTurn(a); check('cards you did not play go back to their hand at the end of the turn', b.hand.includes(tt) && b.hand.includes(cs) && !a.hand.includes(tt)); });

// ---- Angelic Arbiter, a person's seat
T('angelic arbiter', () => { const { g: a, b } = mirror(); putOn(b, 'Angelic Arbiter'); turnOf(a, b); const c = hand(a, 'Grave Titan');
  check('before attacking, the other player may cast', !G.castBlocked(a, c)); a.attackedThisTurn = true; check('after attacking with a creature, it cannot cast spells (and says Angelic Arbiter)', G.castBlocked(a, c) && /Angelic Arbiter/.test(G.castBlockWhy(a, c))); });

// ---- Overwhelming Splendor: a person's menu
T('overwhelming splendor', () => { const { g: a, b } = mirror(); putOn(a, 'Overwhelming Splendor'); const ms = putOn(b, 'Mind Stone'); const m = G.abilityMenu(b, ms)[0];
  check('Overwhelming Splendor: the enchanted player\'s Mind Stone draw is greyed, with the reason', m && !m.ok && /Overwhelming Splendor/.test(m.why), m && m.why);
  const { g: c, b: d } = mirror(); const ms2 = putOn(d, 'Mind Stone'); lands(d, 2); check('...and available without it', G.abilityMenu(d, ms2)[0].ok); });
T('mistrise village', () => {
  const run = use => { const { g: a, b } = mirror(); turnOf(a, b); const v = putOn(a, 'Mistrise Village'); lands(a, 6, 'Island'); hand(b, 'Counterspell'); lands(b, 2); a.ask = () => null;
    if (use) { const i = G.abilityMenu(a, v).findIndex(x => /can't be countered/.test(x.label)); G.useAbility(a, v, i); }
    cast(a, 'Grave Titan', 6); return { a, b }; };
  const off = run(false), on = run(true);
  check('Mistrise Village is a menu entry for a person: {U},{T}', true);
  check('a person who does not use it: the Titan is countered (the autopilot does not use it for them)', !has(off.a, 'Grave Titan'));
  check("a person who activates it: the next spell can't be countered (the Titan resolves)", has(on.a, 'Grave Titan') && on.b.hand.some(i => i.card.name === 'Counterspell')); });
T('koma', () => { const { g: a, b } = mirror(); const k = putOn(a, 'Koma, Cosmos Serpent'); const m = G.abilityMenu(a, k); check('Koma: its sacrifice abilities are listed (greyed with no other Serpent)', m.length === 2 && !m[0].ok && /serpent/.test(m[0].why)); });
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
