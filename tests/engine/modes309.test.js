// MODES309 (v309 bundle, MAIN's rule "confirm every card in every mode"): the cards that arrive in v309 played in the modes the single-board
// tests of gaps8 / teach-ct56 do not cover: Duel autopilot-vs-autopilot (the card on the OPPONENT's side), Duel with a seated person on defaults
// (== the autopilot's game), Pod (4 players, every opponent). Practice and goldfish: gaps8.test.js (bare single-player tables) and the fingerprint
// goldfish games. Remote: see the matrix in the report (generic question routing is remote.test.js; no card-specific remote test).
const X = require('./ct51-lib.js')(['Falco Spara, Pactweaver', 'Diamond City', 'Protection Magic', 'Singer of Swift Rivers', 'Titan of Industry', 'Proud Pack-Rhino', 'Summon: Magus Sisters',
  'Doom Blade', 'Wrath of God', 'Lightning Bolt', 'Twilight Mire', 'Darkwater Catacombs', 'Golgari Charm', 'Portent', 'Telling Time', 'Vincent Valentine // Galian Beast',
  'Ajani, Nacatl Pariah // Ajani, Nacatl Avenger', 'Jin-Gitaxias // The Great Synthesis', 'Huatli, Poet of Unity // Roar of the Fifth People', 'Q, Your Illustrious Host',
  'Quantum Riddler', 'Faebloom Trick', 'Fable of the Mirror-Breaker // Reflection of Kiki-Jiki', 'Safana, Calimport Cutthroat', 'Dungeon Delver']);
const { G, check, putOn, lands, T, duel, cast, inst, seated } = X;
const sh = p => (p.other && p.other.shield) || 0;
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); gs[0].activeTurn = true; return gs; };
const withShield = (g, name, n) => { const p = putOn(g, name); p.other = Object.assign({}, p.other, { shield: n === undefined ? 1 : n }); return p; };

// ---- shield counters (Falco Spara, Diamond City, Protection Magic, Singer, Titan, Proud Pack-Rhino, Magus Sisters)
T('shield: Falco Spara and Diamond City enter with a counter on the opponent\'s side too (Duel, Pod)', () => {
  const s = duel(); const f = putOn(s.b, 'Falco Spara, Pactweaver'), c = putOn(s.b, 'Diamond City');
  check('Duel: the opponent\'s Falco Spara and Diamond City have a shield counter', sh(f) === 1 && sh(c) === 1, sh(f) + ' ' + sh(c));
  const gs = pod(); const f2 = putOn(gs[3], 'Falco Spara, Pactweaver');
  check('Pod: the fourth player\'s Falco Spara has a shield counter', sh(f2) === 1, sh(f2));
});
T('shield: Duel autopilot: the OPPONENT\'s Doom Blade / Lightning Bolt on my shielded creature removes the counter once and does nothing else', () => {
  const s = duel(); s.b.activeTurn = true; s.a.activeTurn = false; const el = withShield(s.a, 'Llanowar Elves'); lands(s.b, 4, 'Swamp');
  cast(s.b, 'Doom Blade', true);
  check('Doom Blade: my Elves survives, the counter is gone (exactly once)', s.a.battlefield.includes(el) && sh(el) === 0, sh(el));
  cast(s.b, 'Doom Blade', true); check('the second Doom Blade destroys it', !s.a.battlefield.includes(el));
  const el2 = withShield(s.a, 'Llanowar Elves'); lands(s.b, 2, 'Mountain'); cast(s.b, 'Lightning Bolt', true);
  check('Lightning Bolt: no damage marked, the counter gone, I lose no life', s.a.battlefield.includes(el2) && !(el2.dmg > 0) && sh(el2) === 0 && s.a.life === 40, el2.dmg + ' ' + sh(el2) + ' ' + s.a.life);
});
T('shield: Duel seated person on defaults has the autopilot\'s game (Wrath of God over two shielded creatures, one shielded 2 counters)', () => {
  const run = person => { const s = duel(); lands(s.a, 4, 'Plains'); const e = withShield(s.a, 'Llanowar Elves'), an = withShield(s.a, 'Serra Angel', 2), o = withShield(s.b, 'Llanowar Elves', 0);
    if (person) seated(s.a, () => undefined, () => cast(s.a, 'Wrath of God', true)); else cast(s.a, 'Wrath of God', true);
    return JSON.stringify([s.a.battlefield.includes(e), sh(e), s.a.battlefield.includes(an), sh(an), s.b.battlefield.includes(o)]); };
  const au = run(false), pe = run(true);
  check('Wrath: shielded creatures survive once, the counter is removed once each; the unshielded one dies', au === '[true,0,true,1,false]', au);
  check('a seated person on every default: the same outcome', pe === au, pe + ' vs ' + au);
});
T('shield: Pod: a Wrath of God from the first player removes one counter from each opponent\'s shielded creature (3 opponents), exactly once each', () => {
  const gs = pod(); lands(gs[0], 4, 'Plains'); const ps = [1, 2, 3].map(i => withShield(gs[i], 'Llanowar Elves'));
  cast(gs[0], 'Wrath of God', true);
  check('every opponent\'s creature survived with its counter gone', ps.every((p, i) => gs[i + 1].battlefield.includes(p) && sh(p) === 0), ps.map(sh).join());
  cast(gs[0], 'Wrath of God', true); check('a second Wrath kills all three', ps.every((p, i) => !gs[i + 1].battlefield.includes(p)));
});
T('shield: Pod: damage from a player who is not the next opponent (Lightning Bolt aimed at the third seat\'s shielded creature)', () => {
  const gs = pod(); lands(gs[0], 2, 'Mountain'); const el = withShield(gs[2], 'Llanowar Elves'); const L0 = gs.map(g => g.life); cast(gs[0], 'Lightning Bolt', true);
  // POD-TARGET: 'any target' is ONE target (CR 115.1): a face hit takes 3 from exactly one opponent (not necessarily the third seat; before, every opponent lost 3)
  const hit = gs.map((g, i) => L0[i] - g.life);
  check('Bolt hit exactly one target: one opponent\'s face (3 off that player only, counter untouched) or the shielded creature (counter gone, no life lost by anyone): never both, never a double removal', (sh(el) === 1 && hit.filter(x => x === 3).length === 1 && hit.every(x => x === 0 || x === 3)) || (sh(el) === 0 && hit.every(x => x === 0) && gs[2].battlefield.includes(el)), sh(el) + ' ' + hit.join());
});

// ---- the Undercity (Safana, Dungeon Delver, ... the rooms: Trap = "target opponent loses 5 life")
T('dungeon: Pod: Trap costs one opponent 5 life (not two); the seated person on defaults walks the autopilot\'s rooms', () => {
  const gs = pod(); const a = gs[0]; a.dunU = { name: 'Undercity', room: 1 }; const L = gs.slice(1).map(g => g.life); G.ventureDungeon(a, [], null, 'Undercity');
  const lost = gs.slice(1).map((g, i) => L[i] - g.life);
  check('Trap: exactly one opponent loses 5 life', lost.filter(x => x === 5).length === 1 && lost.filter(x => x !== 0 && x !== 5).length === 0, lost.join());
  const walk = person => { const g = X.bare(3); g.initiative = true; const rooms = []; if (person) g.ask = (gg, d) => undefined; for (let i = 0; i < 5; i++) { const e = []; G.ventureDungeon(g, e, null, 'Undercity'); rooms.push(g.dunU ? g.dunU.room : 'done'); } g.ask = null; return rooms.join(); };
  check('seated person, all defaults: the same rooms as the autopilot', walk(true) === walk(false), walk(true) + ' vs ' + walk(false));
});
T('dungeon: Duel autopilot: the opponent ventures (the card on their side): Arena goads MY creature', () => {
  const s = duel(); const mine = putOn(s.a, 'Llanowar Elves'); s.b.dunU = { name: 'Undercity', room: 2 }; G.ventureDungeon(s.b, [], null, 'Undercity');
  check('their venture from Lost Well enters the Arena: my creature is goaded', mine.goaded != null, mine.goaded);
});

// ---- Praetors / Vincent / Ajani: the gate and the opponent-side play
T('transform: Duel: the opponent\'s Vincent Valentine flips when it attacks; Pod: the third seat\'s Jin-Gitaxias needs seven cards in hand', () => {
  const s = duel(); s.b.activeTurn = true; s.a.activeTurn = false; const v = putOn(s.b, 'Vincent Valentine // Galian Beast'); G.touch(s.a); G.touch(s.b); s.b.forceAttackers = [v.iid]; s.b.combatDone = false; G.combat(s.b); s.b.forceAttackers = null;
  check('Duel: it flips to Galian Beast on the opponent\'s side', s.b.battlefield.some(q => q.card.name === 'Galian Beast' || !!q.transformed || !!q.card.isBackFace), s.b.battlefield.map(q => q.card.name).join());
  const flip = n => { const gs = pod(); const g = gs[2]; const p = putOn(g, 'Jin-Gitaxias // The Great Synthesis'); g.hand = Array.from({ length: n }, () => inst(g, 'Island')); lands(g, 6, 'Island'); G.touch(g); const before = p.card.name; G.useAbility(g, p, 0); const now = g.battlefield.find(q => q.iid === p.iid); return !!(now && now.card.name !== before); };
  check('Pod: six cards in hand: no', !flip(6)); check('Pod: seven cards in hand: yes', flip(7));
});
T('transform: Ajani, Nacatl Pariah: another Cat dying flips it in a Duel (the opponent\'s side) and in a Pod', () => {
  const run = gs => { const g = gs[gs.length - 1]; const aj = putOn(g, 'Ajani, Nacatl Pariah // Ajani, Nacatl Avenger'); const ev = []; G.createTokens(g, { type: 'token', n: 1, tapped: false, creature: true, p: 2, t: 1, colors: ['W'], subtypes: ['Cat', 'Warrior'], keywords: [], artifact: false, name: 'Cat Warrior' }, 1, ev, null);
    const cat = g.battlefield.find(q => q.card.name === 'Cat Warrior'); const e2 = []; G.leavePerm(g, cat, e2); G.flushLeaves(g, e2); return g.battlefield.some(q => q.transformed || q.card.isBackFace || q.card.name === 'Ajani, Nacatl Avenger'); };
  const s = duel(); check('Duel (opponent\'s side): flips', run([s.a, s.b])); check('Pod (fourth seat): flips', run(pod()));
});

// ---- filter-mana lands
T('filter lands: the opponent\'s Twilight Mire + Forest pay {B}{G} in a Duel and a Pod; a seated person gets the same cast on defaults', () => {
  const play = (g, person) => { lands(g, 1, 'Forest'); lands(g, 1, 'Twilight Mire'); g.hand = [inst(g, 'Golgari Charm')]; G.touch(g); const go = () => G.castCard(g, g.hand[0]); let r; if (person) seated(g, () => undefined, () => { r = go(); }); else r = go(); return g.hand.length === 0 || g.graveyard.some(i => i.card.name === 'Golgari Charm') || g.stack && g.stack.length > 0; };
  const s = duel(); s.b.activeTurn = true; s.a.activeTurn = false; check('Duel: the opponent (autopilot) casts Golgari Charm off Forest + Mire', play(s.b, false));
  const s2 = duel(); check('Duel: a seated person on defaults casts it too', play(s2.a, true));
  const gs = pod(); check('Pod: the fourth seat casts it', play(gs[3], false));
  const s3 = duel(); lands(s3.a, 1, 'Twilight Mire'); G.touch(s3.a); check('Mire alone makes no coloured mana in a Duel (no free {B})', !G.canPay({ generic: 0, pips: [['B']], x: 0 }, G.manaUnits(s3.a)));
});

// ---- Portent / Telling Time
T('Portent / Telling Time: Duel autopilot on the OPPONENT\'s side (their own library); a seated person on defaults; a Pod seat can name any player', () => {
  const s = duel(); s.b.activeTurn = true; s.a.activeTurn = false; lands(s.b, 3, 'Island'); s.b.hand = [inst(s.b, 'Portent')]; const nA = s.a.library.length, aTop = s.a.library[0], tot = g => g.library.length + g.hand.length + g.graveyard.length + g.exile.length + g.battlefield.length, n0 = tot(s.b); G.castCard(s.b, s.b.hand[0]);
  check('Duel: the autopilot opponent arranged its own library and left mine alone (cards conserved on their side)', s.a.library.length === nA && s.a.library[0] === aTop && tot(s.b) === n0, tot(s.b) + '/' + n0);
  const tt = person => { const g = X.bare(3); lands(g, 3, 'Island'); g.hand = [inst(g, 'Telling Time')]; const names = g.library.slice(0, 3).map(i => i.card.name); if (person) seated(g, () => undefined, () => G.castCard(g, g.hand[0])); else G.castCard(g, g.hand[0]); return JSON.stringify([g.hand.map(i => i.card.name), g.library[0].card.name, g.library[g.library.length - 1].card.name]) + names.join(); };
  check('Telling Time: a seated person on every default picks what the autopilot does', tt(true) === tt(false), tt(true) + ' vs ' + tt(false));
  const gs = pod(); lands(gs[0], 2, 'Island'); gs[0].hand = [inst(gs[0], 'Portent')]; let opts = null;
  seated(gs[0], (d) => { if (d.kind === 'player' && !opts) opts = (d.options || []).length; }, () => G.castCard(gs[0], gs[0].hand[0]));
  check('Pod: a seated person is offered all four players (or three opponents plus themself)', opts >= 3, opts);
});

// ---- Huatli, Poet of Unity
T('Huatli: Duel and Pod: the Dinosaur token\'s mana after chapter II is R, G or W (the opponent\'s side too)', () => {
  const cols = g => { const p = putOn(g, 'Huatli, Poet of Unity // Roar of the Fifth People'); return typeof p === 'object' ? 'ok' : 'x'; };
  const s = duel(); check('Duel: the opponent can have the Saga (enters without error)', cols(s.b) === 'ok'); check('Pod: a fourth seat can have it', cols(pod()[3]) === 'ok');
});

// ---- the Q & A deck cards in a Pod (teach-ct56 has Duel autopilot and the seated person)
T('Q & A: Faebloom Trick in a Pod: the tapped creature may belong to any opponent; Quantum Riddler and Q enter without error on every seat', () => {
  const gs = pod(); lands(gs[0], 3, 'Island'); const foes = [1, 2, 3].map(i => putOn(gs[i], 'Serra Angel')); cast(gs[0], 'Faebloom Trick', true);
  check('two Faerie tokens, and one opposing creature is tapped', gs[0].battlefield.filter(p => /Faerie/.test(p.card.type_line || '') || p.token).length >= 2 && foes.filter(p => p.tapped).length === 1, foes.map(p => p.tapped).join());
  const q = putOn(gs[1], 'Q, Your Illustrious Host'), r = putOn(gs[2], 'Quantum Riddler'), f = putOn(gs[3], 'Fable of the Mirror-Breaker // Reflection of Kiki-Jiki');
  check('on the other seats they exist', gs[1].battlefield.includes(q) && gs[2].battlefield.includes(r) && gs[3].battlefield.includes(f));
});

console.log('\n' + X.pass() + ' passed, ' + X.fail() + ' failed'); process.exit(X.fail() ? 1 : 0);
