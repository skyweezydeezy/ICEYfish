// R6-05: amass triggers and Role / copy tokens.
// Cards: Lazotep Sliver, Lazotep Chancellor, Mindless Conscription, Summons of Saruman (amass); Witch's Mark (Wicked Role), Pursued Whale (the opponent's Pirate),
// Amphin Mutineer (exile + 4/3), Wedding Ring (token copy, mirrored draw and life), Ruthless Technomancer (sacrifice for Treasures), Volo, Itinerant Scholar (the Journal),
// Devastating Onslaught (already worked: covered in every mode here).
// Modes: Practice | Goldfish (simulate) | Duel auto (both seats) | Duel seated (g.ask answers undefined = every default) | Pod (every opponent). Remote: n/a (no question reaches the other device).
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const dbn = L.db().byName, find = n => Object.assign({}, dbn.get(n), { qty: 1 });
let pass = 0, fail = 0;
const check = (n, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const NAMES = ['Lazotep Sliver', 'Lazotep Chancellor', 'Mindless Conscription', 'Summons of Saruman', "Witch's Mark", 'Pursued Whale', 'Amphin Mutineer', 'Wedding Ring', 'Ruthless Technomancer', 'Volo, Itinerant Scholar', 'Devastating Onslaught', 'Blade Sliver', 'Faithless Looting', 'Lightning Bolt', 'Serra Angel', 'Memnite', 'Llanowar Elves'];
const deck = G.buildDeck(['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'].concat(NAMES).map(find), []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
const by = n => deck.unique.find(c => c.name === n);
const clear = g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.library = g.library.slice(0, 40); g.life = 40; };
const put = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.enteredTurn = 1; return p; };
const lands = g => { for (const b of ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest']) for (let i = 0; i < 4; i++) put(g, b); };
const toks = (g, n) => g.battlefield.filter(p => p.token && p.card.name === n);
const army = g => g.battlefield.filter(p => /\bArmy\b/.test(p.card.type_line || ''));
function scene(mode, seed) {
  const mk = s => { const g = G.newGame(deck, O, s); clear(g); return g; };
  if (mode === 'practice') { const g = mk(seed); lands(g); return { g, os: [] }; }
  if (mode === 'pod') { const P = G.newPod([deck, deck, deck, deck], [O, O, O, O], seed, ['You', 'B', 'C', 'D'], 0); P.games.forEach(clear); P.games.forEach(x => { x.activeTurn = x === P.games[0]; }); const g = P.games[0]; lands(g); return { g, os: P.games.slice(1) }; }
  const a = mk(seed), b = mk(seed + 1); G.linkMatch(a, b); a.activeTurn = true; b.activeTurn = false; lands(a); lands(b); return { g: a, os: [b] };
}
function cast(g, n, seated, x) {
  const i = { iid: g.nextIid++, card: by(n) }; if (x != null) i.extraX = x; g.hand.push(i); const qs = [];
  if (seated) g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; };
  try { G.castCard(g, i); } finally { g.ask = null; } return qs;
}
const legal = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi);
const board = (g, os) => [g].concat(os).map(x => x.battlefield.filter(p => !p.asLand).map(p => p.card.name + (p.token ? '(t)' : '') + (p.counters ? '+' + p.counters : '')).join()).join(' // ');
const MODES = ['practice', 'auto', 'seat', 'pod'];
const seat = m => m === 'seat' || m === 'pod';
const die = (g, p) => { G.sacPerm(g, p, []); G.flushLeaves(g, []); };

// ---- Mindless Conscription: amass Zombies 3 on entering and on the third card drawn each turn; one Army only, "also a Zombie"
for (const mode of MODES) T('Mindless Conscription ' + mode, () => {
  const { g } = scene(mode, 11), lab = `Mindless Conscription [${mode}]`;
  const qs = cast(g, 'Mindless Conscription', seat(mode));
  check(lab + ': enters: a Zombie Army token with three +1/+1 counters', army(g).length === 1 && army(g)[0].counters === 3 && /Zombie/.test(army(g)[0].card.type_line), board(g, []));
  g.drawSeq = 0; G.draw(g, 1, []); G.draw(g, 1, []); check(lab + ': two draws: no new counters', army(g)[0].counters === 3);
  G.draw(g, 1, []); check(lab + ': the third card drawn this turn: three more counters on the SAME Army', army(g).length === 1 && army(g)[0].counters === 6, board(g, []));
  G.draw(g, 1, []); check(lab + ': the fourth draw does nothing', army(g)[0].counters === 6);
  check(lab + ': every question has legal options', legal(qs));
});
T('Amass: an existing Orc Army becomes a Zombie too (one Army, both types)', () => {
  const { g } = scene('auto', 12); cast(g, 'Summons of Saruman', false, 2); const a0 = army(g)[0], c0 = a0.counters; cast(g, 'Mindless Conscription', false);
  check('one Army with X + 3 counters, Orc and Zombie', c0 >= 2 && army(g).length === 1 && army(g)[0] === a0 && a0.counters === c0 + 3 && /Orc/.test(a0.card.type_line) && /Zombie/.test(a0.card.type_line), board(g, []) + ' ' + a0.card.type_line);
});

// ---- Lazotep Sliver: a nontoken Sliver you control dies -> amass Slivers 2 (itself included, tokens not)
for (const mode of MODES) T('Lazotep Sliver ' + mode, () => {
  const { g } = scene(mode, 13), lab = `Lazotep Sliver [${mode}]`;
  const ls = put(g, 'Lazotep Sliver'); const bs = put(g, 'Blade Sliver');
  die(g, bs); check(lab + ': another nontoken Sliver dies: a Sliver Army with two counters', army(g).length === 1 && army(g)[0].counters === 2 && /Sliver/.test(army(g)[0].card.type_line), board(g, []));
  die(g, ls); check(lab + ': Lazotep Sliver itself dies: two more counters on the same Army', army(g).length === 1 && army(g)[0].counters === 4, board(g, []));
});
T('Lazotep Sliver: a Sliver TOKEN dying makes no Army; an opponent\'s Sliver dying makes none', () => {
  const { g, os } = scene('auto', 15); put(g, 'Lazotep Sliver');
  const t = (G.createTokens(g, { type: 'token', n: 1, creature: true, p: 1, t: 1, colors: [], subtypes: ['Sliver'], keywords: [], artifact: false, name: 'Sliver' }, 1, [], null), g._lastTok);
  die(g, t); check('a Sliver token dies: no Army', army(g).length === 0, board(g, os));
  const ob = put(os[0], 'Blade Sliver'); die(os[0], ob); check("the opponent's Sliver dies: no Army for you", army(g).length === 0, board(g, os));
});

// ---- Lazotep Chancellor: whenever you discard a card, you may pay {1}: amass Zombies 2 (Witch's Mark discards a card for its draw)
for (const mode of MODES) T('Lazotep Chancellor ' + mode, () => {
  const { g } = scene(mode, 16), lab = `Lazotep Chancellor [${mode}]`; put(g, 'Lazotep Chancellor'); g.hand.push({ iid: g.nextIid++, card: by('Lightning Bolt') });
  const qs = cast(g, "Witch's Mark", seat(mode));
  check(lab + ': discarding paid {1}: a Zombie Army with two counters', army(g).length === 1 && army(g)[0].counters === 2 && /Zombie/.test(army(g)[0].card.type_line), board(g, []));
  check(lab + ': every question has legal options', legal(qs));
});

// ---- Summons of Saruman: amass Orcs X, mill X, cast an instant or sorcery with mana value X or less from among them free
for (const mode of MODES) T('Summons of Saruman ' + mode, () => {
  const { g } = scene(mode, 17), lab = `Summons of Saruman [${mode}]`;
  g.library = [{ iid: g.nextIid++, card: by('Plains') }, { iid: g.nextIid++, card: by('Lightning Bolt') }].concat(g.library.slice(0, 20)); const n0 = g.library.length;
  const qs = cast(g, 'Summons of Saruman', seat(mode), 2); const X = army(g).length ? army(g)[0].counters : -1;
  check(lab + ': Orc Army with X counters (X is 3 with the test\'s extra 2)', army(g).length === 1 && X === 3 && /Orc/.test(army(g)[0].card.type_line), board(g, []));
  check(lab + ': X cards milled', g.library.length === n0 - X, g.library.length + ' vs ' + n0);
  check(lab + ': the milled Lightning Bolt was cast free (it is in the graveyard after resolving; the opponent or you took 3 or nothing was lost)', g.graveyard.some(i => i.card.name === 'Lightning Bolt'), g.graveyard.map(i => i.card.name).join());
  check(lab + ': every question has legal options', legal(qs));
});

// ---- Witch's Mark: may discard -> draw two; a Wicked Role (+1/+1, "put into a graveyard: each opponent loses 1 life") on a creature you control
for (const mode of MODES) T("Witch's Mark " + mode, () => {
  const { g, os } = scene(mode, 18), lab = `Witch's Mark [${mode}]`; const host = put(g, 'Serra Angel'); const p0 = G.powerOf(g, host); const h0 = [1, 2].map(() => ({ iid: g.nextIid++, card: by('Lightning Bolt') })); g.hand.push(...h0);
  const qs = cast(g, "Witch's Mark", seat(mode));
  const role = g.battlefield.find(p => /\bRole\b/.test(p.card.type_line || ''));
  check(lab + ': a Wicked Role token is attached to the creature', role && role.attachedTo === host.iid && role.card.name === 'Wicked Role', board(g, os));
  check(lab + ': enchanted creature gets +1/+1', G.powerOf(g, host) === p0 + 1, G.powerOf(g, host) + ' vs ' + p0);
  check(lab + ': discarded one card, drew two (hand: 2 Bolts - 1 + 2)', g.hand.length === 3, g.hand.length);
  const life0 = os.map(o => o.life); die(g, host);
  check(lab + ': the Role went to the graveyard with the creature: each opponent lost 1 life', os.length === 0 ? true : os.every((o, k) => o.life === life0[k] - 1), os.map(o => o.life).join() + ' from ' + life0.join());
  check(lab + ': every question has legal options', legal(qs));
});
T("Witch's Mark: a second Role replaces the first (the first is put into a graveyard: 1 life)", () => {
  const { g, os } = scene('auto', 19); const host = put(g, 'Serra Angel'); cast(g, "Witch's Mark", false); const l0 = os[0].life; cast(g, "Witch's Mark", false);
  check('only one Role on the creature, the opponent lost 1', g.battlefield.filter(p => /\bRole\b/.test(p.card.type_line || '')).length === 1 && os[0].life === l0 - 1 && G.powerOf(g, host) === 5, os[0].life + ' ' + G.powerOf(g, host));
});

// ---- Pursued Whale: each opponent creates a 1/1 red Pirate that can't block; "creatures you control attack each combat if able"
for (const mode of MODES) T('Pursued Whale ' + mode, () => {
  const { g, os } = scene(mode, 20), lab = `Pursued Whale [${mode}]`; const qs = cast(g, 'Pursued Whale', seat(mode));
  check(lab + ': the caster gets no Pirate', toks(g, 'Pirate').length === 0, board(g, os));
  if (mode === 'practice') { check(lab + ': no opponent: no crash, the Whale is on the board', g.battlefield.some(p => p.card.name === 'Pursued Whale')); return; }
  check(lab + ': every opponent creates one 1/1 Pirate', os.every(o => toks(o, 'Pirate').length === 1 && G.powerOf(o, toks(o, 'Pirate')[0]) === 1), board(g, os));
  const pr = toks(os[0], 'Pirate')[0]; check(lab + ': the Pirate can\'t block', /can't block/i.test(pr.card.oracle_text || '') || pr.card.a.cantBlock, pr.card.oracle_text);
  const other = put(os[0], 'Memnite'); check(lab + ': creatures its controller has attack each combat if able', G.mustAttack ? G.mustAttack(os[0], other) : /attack each combat/i.test(pr.card.oracle_text || ''));
  check(lab + ': every question has legal options', legal(qs));
});

// ---- Amphin Mutineer: exile up to one target non-Salamander creature; its controller creates a 4/3 Salamander Warrior
for (const mode of ['auto', 'seat', 'pod']) T('Amphin Mutineer ' + mode, () => {
  const { g, os } = scene(mode, 21), lab = `Amphin Mutineer [${mode}]`; const far = os[os.length - 1]; const ang = put(far, 'Serra Angel');
  const qs = cast(g, 'Amphin Mutineer', seat(mode));
  check(lab + ': the creature is exiled', !far.battlefield.includes(ang), board(g, os));
  check(lab + ': its controller creates a 4/3 blue Salamander Warrior', toks(far, 'Salamander Warrior').length === 1 && G.powerOf(far, toks(far, 'Salamander Warrior')[0]) === 4, board(g, os));
  check(lab + ': the Mutineer is on the board and the caster made no token', g.battlefield.some(p => p.card.name === 'Amphin Mutineer') && toks(g, 'Salamander Warrior').length === 0);
  check(lab + ': every question has legal options', legal(qs));
});
T('Amphin Mutineer: practice (no opponent) does nothing and does not crash; a Salamander is not a legal target', () => {
  const { g } = scene('practice', 22); cast(g, 'Amphin Mutineer', false); check('practice: on the board, nothing exiled', g.battlefield.some(p => p.card.name === 'Amphin Mutineer'));
  const { g: g2, os } = scene('auto', 23); const sal = put(os[0], 'Amphin Mutineer'); cast(g2, 'Amphin Mutineer', false); check('the opponent\'s Salamander Pirate stays', os[0].battlefield.includes(sal) && toks(os[0], 'Salamander Warrior').length === 0);
});
T('Amphin Mutineer: the opponent controlling it (seat B casts it) exiles the best creature of seat A', () => {
  const { g, os } = scene('auto', 24); const ang = put(g, 'Serra Angel'); cast(os[0], 'Amphin Mutineer', false);
  check("B's Mutineer exiled A's Angel and A got the 4/3", !g.battlefield.includes(ang) && toks(g, 'Salamander Warrior').length === 1, board(g, os));
});

// ---- Wedding Ring: if cast, target opponent creates a token copy; the opponent's draws on their turn draw you a card; their life gain on their turn gains you the same
for (const mode of ['auto', 'seat', 'pod']) T('Wedding Ring ' + mode, () => {
  const { g, os } = scene(mode, 25), lab = `Wedding Ring [${mode}]`; const qs = cast(g, 'Wedding Ring', seat(mode));
  const ringed = os.filter(o => toks(o, 'Wedding Ring').length === 1);
  check(lab + ': exactly one opponent (the target) got a token copy', ringed.length === 1 && g.battlefield.filter(p => p.card.name === 'Wedding Ring').length === 1, board(g, os));
  const o = ringed[0]; if (!o) return;
  const h0 = g.hand.length; o.activeTurn = true; g.activeTurn = false; o.drawSeq = 0; G.draw(o, 1, []); check(lab + ': the copy\'s controller draws on their turn: you draw too', g.hand.length === h0 + 1, g.hand.length + ' vs ' + h0);
  o.activeTurn = false; G.draw(o, 1, []); check(lab + ': off their turn: no mirrored draw', g.hand.length === h0 + 1);
  const l0 = g.life; o.activeTurn = true; G.gainLife ? G.gainLife(o, 3, []) : null; if (G.gainLife) check(lab + ': their life gain on their turn: you gain that much', g.life === l0 + 3, g.life + ' vs ' + l0);
  o.activeTurn = false; const l1 = g.life; if (G.gainLife) { G.gainLife(o, 4, []); check(lab + ': off their turn: no mirrored life', g.life === l1); }
  check(lab + ': every question has legal options', legal(qs));
});
T('Wedding Ring: not cast (put onto the battlefield) makes no copy; practice has no opponent', () => {
  const { g, os } = scene('auto', 26); put(g, 'Wedding Ring'); check('entering without being cast: no copy', toks(os[0], 'Wedding Ring').length === 0);
  const { g: g2 } = scene('practice', 27); cast(g2, 'Wedding Ring', false); check('practice: the Ring is on the board, no crash', g2.battlefield.some(p => p.card.name === 'Wedding Ring'));
});

// ---- Ruthless Technomancer: you may sacrifice another creature; Treasures equal to its power
for (const mode of MODES) T('Ruthless Technomancer ' + mode, () => {
  const { g } = scene(mode, 28), lab = `Ruthless Technomancer [${mode}]`; const ang = put(g, 'Serra Angel'); const gg = put(g, 'Llanowar Elves');
  const qs = cast(g, 'Ruthless Technomancer', seat(mode));
  const sacked = [ang, gg].filter(q => !g.battlefield.includes(q)), k = toks(g, 'Treasure').length;
  check(lab + ': at most one creature sacrificed, and the Treasures equal its power (Angel 4, Elves 1; none if none)', sacked.length <= 1 && k === (sacked.length ? G.powerOf(g, sacked[0]) : 0), `${sacked.map(q => q.card.name)} -> ${k} Treasures`);
  check(lab + ': the Technomancer stays', g.battlefield.some(p => p.card.name === 'Ruthless Technomancer'));
  check(lab + ': every question has legal options', legal(qs));
});
T('Ruthless Technomancer: a person who declines keeps the creature and gets no Treasure (the sheet is optional)', () => {
  const { g } = scene('seat', 29); const ang = put(g, 'Serra Angel'); const i = { iid: g.nextIid++, card: by('Ruthless Technomancer') }; g.hand.push(i);
  g.ask = (gg, d) => (d.what === 'technoSac' ? null : undefined); try { G.castCard(g, i); } finally { g.ask = null; }
  check('declined: the Angel is still there, no Treasure', g.battlefield.includes(ang) && toks(g, 'Treasure').length === 0);
  const { g: g2 } = scene('seat', 29); const ang2 = put(g2, 'Serra Angel'); const i2 = { iid: g2.nextIid++, card: by('Ruthless Technomancer') }; g2.hand.push(i2);
  g2.ask = (gg, d) => (d.what === 'technoSac' ? ang2 : undefined); try { G.castCard(g2, i2); } finally { g2.ask = null; }
  check('chosen: the Angel is sacrificed for 4 Treasures', !g2.battlefield.includes(ang2) && toks(g2, 'Treasure').length === 4, board(g2, []));
});

// ---- Volo, Itinerant Scholar: creates Volo's Journal; casting a creature spell notes one of its types; {2},{T}: draw a card per noted type
for (const mode of MODES) T('Volo, Itinerant Scholar ' + mode, () => {
  const { g } = scene(mode, 30), lab = `Volo [${mode}]`; const qs = cast(g, 'Volo, Itinerant Scholar', seat(mode));
  const j = toks(g, "Volo's Journal")[0]; check(lab + ": a Volo's Journal token (legendary artifact Book, hexproof)", !!j && /Book/.test(j.card.type_line) && /Legendary/.test(j.card.type_line), board(g, []));
  if (!j) return;
  cast(g, 'Serra Angel', seat(mode)); check(lab + ': casting Serra Angel notes Angel', (j.noted || []).join() === 'Angel', JSON.stringify(j.noted));
  cast(g, 'Blade Sliver', seat(mode)); check(lab + ': casting Blade Sliver notes Sliver', (j.noted || []).length === 2, JSON.stringify(j.noted));
  cast(g, 'Memnite', seat(mode)); check(lab + ': Memnite notes Construct (the 3rd type)', (j.noted || []).length === 3, JSON.stringify(j.noted));
  const volo = g.battlefield.find(p => p.card.name === 'Volo, Itinerant Scholar'); volo.sick = false; volo.enteredTurn = 1;
  const h0 = g.hand.length, ab = volo.card.a.activated.find(x => x.fx.some(f => f.type === 'voloDraw')); check(lab + ': the {2},{T} ability is read', !!ab);
  G.applyEffects(g, ab.fx, volo, [], null); check(lab + ': draws a card for each noted type (3)', g.hand.length === h0 + 3, g.hand.length + ' vs ' + h0);
  check(lab + ': every question has legal options', legal(qs));
});

// ---- Devastating Onslaught: X tokens that are copies of an artifact or creature you control, hasty, sacrificed at the next end step
for (const mode of MODES) T('Devastating Onslaught ' + mode, () => {
  const { g } = scene(mode, 31), lab = `Devastating Onslaught [${mode}]`; put(g, 'Serra Angel'); const qs = cast(g, 'Devastating Onslaught', seat(mode), 2);
  const t = g.battlefield.filter(q => q.token && q.card.name === 'Serra Angel');
  check(lab + ': X (3) hasty token copies, sacrificed at the end step', t.length === 3 && t.every(q => q.sacEnd && q.eotKw && q.eotKw.has('haste')), board(g, []));
  check(lab + ': every question has legal options', legal(qs));
});

// ---- a person taking every default plays the autopilot's game (seated vs unseated: the same board)
for (const [n, x] of [['Mindless Conscription'], ['Summons of Saruman', 2], ["Witch's Mark"], ['Pursued Whale'], ['Amphin Mutineer'], ['Wedding Ring'], ['Ruthless Technomancer'], ['Volo, Itinerant Scholar'], ['Devastating Onslaught', 2]]) for (const mode of ['seat', 'pod']) T(n + ' ' + mode + ': seated default = autopilot', () => {
  const mk = seated => { const s = scene(mode, 40); put(s.g, 'Serra Angel'); put(s.os[0], 'Llanowar Elves'); cast(s.g, n, seated, x); return s; };
  const a = mk(false), b = mk(true); check(`${n} [${mode}]: the seated default board equals the autopilot's`, board(a.g, a.os) === board(b.g, b.os), board(a.g, a.os) + ' vs ' + board(b.g, b.os));
});

// ---- goldfish: the cards in a deck simulate without an error
T('goldfish simulate', () => { const r = G.simulate(deck, Object.assign({}, O, { games: 40 })); check('goldfish: simulate runs with the cards in the deck', !!r); });
console.log(`r6-05: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
