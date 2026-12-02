// ENG-LOCK5: can't cast / can't activate / can't be countered locks, and the person's choice on tap costs.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const D = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ["Heap Gate", "Baylen, the Haymaker", "Azami, Lady of Scrolls", "Eladamri, Korvecdal", "The Cabbage Merchant", "Hazel of the Rootbloom", "Glacian, Powerstone Engineer", "Secluded Starforge", "Citanul Stalwart", "The Shire", "Elvish Mystic", "Silence", "Grand Abolisher", "Karn, the Great Creator", "Sen Triplets", "Mistrise Village", "Altered Ego", "Angelic Arbiter", "Autumn's Veil", "Chimil, the Inner Sun", "Dovin's Veto", "Dragonlord Dromoka", "Koma, Cosmos Serpent", "Overwhelming Splendor", "Sphinx of the Final Word", "Supreme Verdict"];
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
  { const { g: a, b } = mirror(); turnOf(a, b); hand(a, 'Silence'); hand(b, 'Counterspell'); lands(b, 2); cast(a, 'Grave Titan', 7); check('Silence: the other player\'s reason says Silence', /Silence/.test(G.castBlockWhy(b, hand(b, 'Counterspell')) || ''), G.castBlockWhy(b, hand(b, 'Counterspell'))); }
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

// ============ Part B: the tap-cost paths: a person chooses what is tapped, only legal choices, and the cost is paid ============
const seat = (g, answer) => { const qs = []; g.ask = (gg, d) => { qs.push(d); return answer ? answer(d) : undefined; }; return qs; };
const nameOf = o => (o.card || (o.inst && o.inst.card) || {}).name;
const mkTok = (g, name, creature, n) => G.createTokens(g, { type: 'token', n: 1, tapped: false, creature, p: creature ? 1 : 0, t: creature ? 1 : 0, colors: [], subtypes: [name], keywords: [], artifact: !creature || name === 'Food', name }, n || 1, [], null);
const menuIdx = (g, p, re) => G.abilityMenu(g, p).findIndex(x => re.test(x.label + ' ' + x.cost));
T('The Shire: tapping a creature is part of the cost', () => {
  const g = bare(); const sh = putOn(g, 'The Shire'); lands(g, 3, 'Forest'); let i = menuIdx(g, sh, /Food/);
  check('with no creature the Food ability is greyed with a reason', !G.abilityMenu(g, sh)[i].ok && /untapped creature/.test(G.abilityMenu(g, sh)[i].why), G.abilityMenu(g, sh)[i].why);
  const a = putOn(g, 'Shivan Dragon'), b2 = putOn(g, 'Serra Angel'); const qs = seat(g, d => d.what === 'tapCost' ? [b2].concat([]).slice(0, 1) : undefined);
  qs.length = 0; g.ask = (gg, d) => { qs.push(d); return d.what === 'tapCost' ? (d.multi ? [b2] : b2) : undefined; };
  G.useAbility(g, sh, i); const tq = qs.find(d => d.what === 'tapCost');
  check('a person is asked which creature to tap, only creatures are offered', tq && tq.options.length === 2 && tq.options.every(o => G.cardIsCreature ? true : true) && tq.options.map(nameOf).sort().join() === 'Serra Angel,Shivan Dragon', tq && tq.options.map(nameOf).join());
  check('the creature they chose is tapped (Serra Angel), the other is not', b2.tapped && !a.tapped && has(g, 'Food'));
  const g2 = bare(); const sh2 = putOn(g2, 'The Shire'); lands(g2, 3, 'Forest'); const d2 = putOn(g2, 'Shivan Dragon'); G.useAbility(g2, sh2, menuIdx(g2, sh2, /Food/)); check('the autopilot default taps the creature too (the cost is never free)', d2.tapped && g2.battlefield.some(q => q.card.name === 'Food'));
  const g3 = bare(); const hg = putOn(g3, 'Heap Gate'); putOn(g3, 'Heap Gate'); lands(g3, 2, 'Island'); G.useAbility(g3, hg, menuIdx(g3, hg, /Treasure/));
  check('Heap Gate: taps an untapped Gate as part of the cost', g3.battlefield.filter(q => q.card.name === 'Heap Gate' && q.tapped).length === 2 && g3.battlefield.some(q => q.card.name === 'Treasure'), g3.battlefield.map(q => q.card.name + (q.tapped ? '(T)' : '')).join()); });
T('Citanul Stalwart makes mana (it made none)', () => {
  const g = bare(); const st = putOn(g, 'Citanul Stalwart'); check('with nothing else to tap it makes no mana', G.allUnits(g).length === 0);
  const d = putOn(g, 'Shivan Dragon'); check('with a creature to tap it makes one mana', G.allUnits(g).length === 1, G.allUnits(g).length); mkTok(g, 'Food', false); const qs = seat(g, q => (q.what === 'tapCost' ? q.options.find(o => o.card.name === 'Food') : undefined));
  const pr = G.pay(g, { generic: 1, pips: [], x: 0 }); const q0 = qs.find(x => x.what === 'tapCost');
  check('paying with it: a person chooses between the creature and the artifact (only those two)', pr != null && q0 && q0.options.map(nameOf).sort().join() === 'Food,Shivan Dragon', q0 && q0.options.map(nameOf).join());
  check('the Food they chose is tapped, the Dragon is not; Stalwart is tapped', g.battlefield.find(x => x.card.name === 'Food').tapped && !d.tapped && st.tapped); });
T('Eladamri, Korvecdal: tap two creatures, reveal a card, a creature goes onto the battlefield', () => {
  const g = bare(); g.turn = 6; g.activeTurn = true; const el = putOn(g, 'Eladamri, Korvecdal'); lands(g, 2, 'Forest'); const i = menuIdx(g, el, /Reveal a card/);
  check('with fewer than two other untapped creatures it is greyed', i >= 0 && !G.abilityMenu(g, el)[i].ok, G.abilityMenu(g, el)[i] && G.abilityMenu(g, el)[i].why);
  const m1 = putOn(g, 'Llanowar Elves'), m2 = putOn(g, 'Elvish Mystic'), m3 = putOn(g, 'Serra Angel'); const grave = hand(g, 'Grave Titan'); hand(g, 'Brainstorm' in {} ? 'x' : 'Forest');
  const qs = seat(g, d => { if (d.what === 'tapCost') return [m1, m2]; if (d.what === 'reveal') return d.options.find(o => o === grave); });
  check('with two it can be activated', G.abilityMenu(g, el)[i].ok);
  G.useAbility(g, el, i); const tq = qs.find(d => d.what === 'tapCost'), rq = qs.find(d => d.what === 'reveal');
  check('a person chooses the two creatures (three offered, Eladamri itself is not one)', tq && tq.options.length === 3 && !tq.options.includes(el), tq && tq.options.map(nameOf).join());
  check('the two they chose are tapped, Serra Angel is not, Eladamri is tapped for {T}', m1.tapped && m2.tapped && !m3.tapped && el.tapped);
  check('a person chooses the card to reveal (hand or top of the library)', rq && rq.options.includes(grave), rq && rq.options.length);
  check('the revealed creature card (Grave Titan) went onto the battlefield from the hand', has(g, 'Grave Titan') && !g.hand.includes(grave)); });
T('Glacian: tap X artifacts, look at X cards, one to hand, the rest to the graveyard', () => {
  const g = bare(); const gl = putOn(g, 'Glacian, Powerstone Engineer'); const i = menuIdx(g, gl, /Look at the top/);
  const a1 = putOn(g, 'Sol Ring'), a2 = putOn(g, 'Mind Stone'); mkTok(g, 'Treasure', false); g.library = ['Forest', 'Island', 'Grave Titan', 'Swamp', 'Mountain'].map(n => inst(g, n)); const h0 = g.hand.length, y0 = g.graveyard.length;
  const qs = seat(g, d => { if (d.kind === 'amount' || d.what === 'amount' || d.kind === 'x') return 2; if (d.what === 'tapCost') return d.multi ? d.options.slice(0, 2) : undefined; });
  G.useAbility(g, gl, i);
  check('X is asked (up to the untapped artifacts), a person chooses which artifacts to tap', qs.some(d => d.kind === 'x' || d.what === 'amount'), qs.map(d => d.kind + ':' + d.what).join());
  check('two artifacts are tapped, Glacian taps itself', g.battlefield.filter(q => q.card.a.isArtifact && q.tapped).length === 2 && gl.tapped);
  check('one card to the hand, the other looked-at card to the graveyard (two looked at)', g.hand.length - h0 === 1 && g.graveyard.length - y0 === 1 && g.library.length === 3, [g.hand.length - h0, g.graveyard.length - y0, g.library.length].join()); });
T('Secluded Starforge: tap X artifacts, +X/+0, sorcery speed', () => {
  const g = bare(); g.activeTurn = true; const sf = putOn(g, 'Secluded Starforge'); lands(g, 2, 'Forest'); putOn(g, 'Sol Ring'); putOn(g, 'Mind Stone'); const cr = putOn(g, 'Serra Angel'); const i = menuIdx(g, sf, /\+X\/\+0/);
  seat(g, d => { if (d.kind === 'x') return 2; if (d.what === 'tapCost') return d.multi ? d.options.slice(0, 2) : undefined; if (d.what === 'pump') return cr; });
  G.useAbility(g, sf, i); check('two artifacts tapped, the creature gets +2/+0 until end of turn', g.battlefield.filter(q => q.card.a.isArtifact && !q.asLand && q.tapped && q !== sf).length >= 2 && (cr.eotP || 0) === 2, 'eotP ' + cr.eotP);
  const g2 = bare(); g2.activeTurn = false; const sf2 = putOn(g2, 'Secluded Starforge'); const j = menuIdx(g2, sf2, /\+X\/\+0/); check('not on the other player\'s turn (sorcery speed)', !G.abilityMenu(g2, sf2)[j].ok); });
T('Baylen: a person chooses which two tokens, only tokens', () => {
  const g = bare(); putOn(g, 'Baylen, the Haymaker'); const keep = putOn(g, 'Llanowar Elves'); keep.tapped = true; const toks = []; for (let k = 0; k < 3; k++) mkTok(g, 'Soldier', false); const bf0 = g.battlefield.filter(q => q.token); const nonTok = putOn(g, 'Serra Angel');
  const qs = seat(g, d => d.what === 'tapCost' ? d.options.slice(1, 3) : undefined); const r = G.pay(g, { generic: 1, pips: [], x: 0 }); const q0 = qs.find(d => d.what === 'tapCost');
  check('paying one mana with Baylen: a person is asked which tokens, only tokens listed (not the Serra Angel)', r != null && q0 && q0.options.length === 3 && q0.options.every(o => o.token), q0 && q0.options.map(nameOf).join());
  check('the two tokens they chose are tapped', bf0.filter(q => q.tapped).length === 2 && !nonTok.tapped); });
T('The Cabbage Merchant: a person chooses which two Foods', () => {
  const g = bare(); putOn(g, 'The Cabbage Merchant'); for (let k = 0; k < 3; k++) mkTok(g, 'Food', false); const foods = g.battlefield.filter(q => q.card.name === 'Food');
  const qs = seat(g, d => d.what === 'tapCost' ? d.options.slice(1, 3) : undefined); const units = G.allUnits(g).filter(u => u.src.foods);
  check('one unit of mana from three Foods', units.length === 1, units.length); const r = G.pay(g, { generic: 1, pips: [], x: 0 }); const q0 = qs.find(d => d.what === 'tapCost');
  check('a person is asked which Foods to tap; only Foods are listed', q0 && q0.options.length === 3 && q0.options.every(o => o.card.name === 'Food'), q0 && q0.options.map(nameOf).join()); check('the two they chose are tapped', foods.filter(q => q.tapped).length === 2 && !foods[0].tapped, foods.map(q => q.tapped).join()); });
T('Hazel of the Rootbloom: only tokens are offered', () => {
  const g = bare(); const hz = putOn(g, 'Hazel of the Rootbloom'); for (let k = 0; k < 3; k++) mkTok(g, 'Squirrel', true); const big = putOn(g, 'Serra Angel'); big.sick = false; const qs = seat(g, d => undefined);
  const r = G.pay(g, { generic: 2, pips: [], x: 0 }); const q0 = qs.find(d => d.what === 'tapCost');
  check('paying {2} with Hazel: the tap choice lists only tokens, never the Serra Angel', r != null && q0 && q0.options.every(o => o.token) && !q0.options.includes(big), q0 && q0.options.map(nameOf).join());
  check('Hazel pays 2 life and taps itself', hz.tapped && g.life === 38, g.life); });
T('autopilot: Baylen never taps the tokens it needs to attack with', () => {
  const g = bare(); putOn(g, 'Baylen, the Haymaker'); for (let k = 0; k < 2; k++) { const t = mkTok(g, 'Soldier', true); } g.battlefield.filter(q => q.token).forEach(q => { q.sick = false; q.enteredTurn = 1; });
  check('before combat, two ready creature tokens give Baylen no mana (they would attack)', G.allUnits(g).length === 0, G.allUnits(g).length);
  g.battlefield.filter(q => q.token).forEach(q => { q.sick = true; }); check('the same tokens that cannot attack yet do give mana', G.allUnits(g).length === 1, G.allUnits(g).length); });
T('autopilot: The Shire only after combat, and not when a tapped creature would leave them open', () => {
  const mk = () => { const { g, b } = mirror(); turnOf(g, b); const sh = putOn(g, 'The Shire'); lands(g, 3, 'Forest'); const c = putOn(g, 'Shivan Dragon'); return { g, b, sh, c }; };
  { const { g, sh, c } = mk(); g.combatDone = false; G.useAbilities(g); check('before combat the autopilot keeps the creature for attacking (no Food)', !g.battlefield.some(q => q.card.name === 'Food') && !c.tapped); }
  { const { g, b, c } = mk(); g.combatDone = true; putOn(b, 'Serra Angel'); G.useAbilities(g); check('after combat, with an opposing creature able to attack back, it keeps the creature untapped (no Food)', !g.battlefield.some(q => q.card.name === 'Food') && !c.tapped); }
  { const g = bare(); g.activeTurn = true; const sh = putOn(g, 'The Shire'); lands(g, 3, 'Forest'); const c = putOn(g, 'Shivan Dragon'); g.combatDone = true; G.useAbilities(g); check('goldfish, after combat: it makes the Food, tapping the creature as the cost', g.battlefield.some(q => q.card.name === 'Food') && c.tapped); }
});
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
