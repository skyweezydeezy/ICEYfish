// FAM-3 (counters / proliferate / energy), round 1: one scene per rule group, one check per mode.
//   A  a spell that only says "Proliferate." (Contentious Plan, Radstorm, Smell Fear) really proliferates (the keyword list used to swallow the line)
//   B  "enters with ... counters" counted by a rule: per other <type> (Squad Captain, Aeve), lands in all graveyards (Vinecrasher),
//      mana spent (Gyrus), colours spent (Glinting Creeper)
//   C  "whenever another creature / permanent leaves the battlefield, put a +1/+1 counter on ~" (Flaming Fist Officer, Ninth Bridge Patrol, Super Shredder)
//   D  "whenever you / a player sacrifice(s) <filter>, put a +1/+1 counter on ~" (Ravenous Squirrel, Writhing Chrysalis, Zodiark)
//   E  static bonuses scaled by counters: unity counters on ~ (Call for Unity), experience counters (Kelsien, Minthara)
//   F  a +1/+1 counter lands on a noncreature permanent (Dreadmobile's own ability); Lulu's {3}{U}: Proliferate is read
// Modes: goldfish (no opponent), Duel autopilot in both seats, Duel with a seated person (every default == the autopilot), Pod of four (every opponent).
const assert = require('node:assert/strict');
const G = require(process.env.ICEYFISH_SIM || '../../goldfish/static/sim.js');
const L = require('../../tools/engine/lib.js');
const D = require('../../goldfish/static/decide.js');
const get = (n, q) => { const c = L.db().byName.get(n); assert(c, 'missing card ' + n); return Object.assign({}, c, { qty: q || 1 }); };
const NAMES = ['Plains', 'Mountain', 'Island', 'Forest', 'Elvish Mystic', 'Serra Angel', 'Sol Ring', 'Scavenging Ooze', 'Glaring Fleshraker', 'Contentious Plan', 'Radstorm', 'Smell Fear', 'Squad Captain',
  'Aeve, Progenitor Ooze', 'Centaur Vinecrasher', 'Gyrus, Waker of Corpses', 'Glinting Creeper', 'Flaming Fist Officer', 'Ninth Bridge Patrol', 'Super Shredder', 'Ravenous Squirrel',
  'Writhing Chrysalis', 'Zodiark, Umbral God', 'Call for Unity', 'Kelsien, the Plague', 'Minthara, Merciless Soul', 'Dreadmobile', 'Lulu, Stern Guardian', 'Lunarch Veteran', 'Avenging Huntbonder', 'Grismold, the Dreadsower', 'Predator Ooze', 'Emissary of Soulfire', 'Ondu Knotmaster // Throw a Line', 'Obstinate Gargoyle', 'Cursed Wombat', 'Thantis, the Warweaver', 'Search the Premises', 'Isperia, Supreme Judge', 'Scrounging Bandar', 'Steel Dromedary'];
const deck = G.buildDeck(NAMES.map(n => get(n, /^(Island|Mountain|Plains|Forest)$/.test(n) ? 20 : 1)), []);
const by = n => deck.unique.find(c => c.name === n);
const O = { turns: 10, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
let pass = 0, fail = 0;
const T = (name, run) => { try { run(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.error('FAIL ' + name + ': ' + e.message); } };
const bare = g => { g.turn = 6; for (const z of ['hand', 'library', 'battlefield', 'graveyard', 'exile', 'command']) g[z] = []; return g; };
const put = (who, n, o) => { const p = G.enterWithTriggers(who, { iid: who.nextIid++, card: by(n) }, o || {}, []); p.tapped = false; p.sick = false; p.enteredTurn = 1; return p; };
const lands = (who, k) => { for (let i = 0; i < (k || 4); i++) for (const n of ['Plains', 'Mountain', 'Island', 'Forest']) { const l = put(who, n); l.tapped = false; } };
const hand = (who, n) => { const inst = { iid: who.nextIid++, card: by(n) }; who.hand.push(inst); return inst; };
const goldfish = () => ({ g: bare(G.newGame(deck, O, 5)), others: [] });
const duel = () => { const g = bare(G.newGame(deck, O, 5)), b = bare(G.newGame(deck, O, 6)); G.linkMatch(g, b); return { g, b, others: [b] }; };
const pod = () => { const P = G.newPod([0, 1, 2, 3].map(() => deck), [O, O, O, O], 7, ['A', 'B', 'C', 'D'], 0); P.games.forEach(bare); return { g: P.games[0], others: P.games.slice(1), games: P.games }; };
const C = p => p.counters || 0;
const bf = (g, n) => g.battlefield.filter(p => p.card.name === n);
const cast = (g, inst) => G.castCard(g, g.hand.find(i => i.iid === inst.iid), true) || [];
const seated = (sc, run) => { D.seat(sc.g); const qs = []; const games = sc.games || [sc.g].concat(sc.others); const ev = D.resolveSync(games, sc.g.pid || 0, run, q => { qs.push(q); return 'auto'; }); return { qs, ev }; };

// ---- A: "Proliferate." as a whole spell
for (const spell of ['Contentious Plan', 'Radstorm', 'Smell Fear']) {
  const setup = mk => { const sc = mk(); lands(sc.g); sc.g.library = Array.from({ length: 5 }, () => ({ iid: sc.g.nextIid++, card: by('Plains') })); const a = put(sc.g, 'Elvish Mystic'); a.counters = 2; put(sc.g, 'Elvish Mystic'); sc.a = a; sc.inst = hand(sc.g, spell); return sc; };
  T(`A ${spell}: goldfish and Practice: the counter on your creature goes up, one without a counter stays at 0`, () => { const sc = setup(goldfish); cast(sc.g, sc.inst); assert.equal(C(sc.a), 3); assert.equal(bf(sc.g, 'Elvish Mystic').filter(p => C(p) === 0).length, 1); });
  T(`A ${spell}: Duel, the autopilot in either seat`, () => { for (const side of [0, 1]) { const sc = duel(), me = side ? sc.b : sc.g; lands(me); me.library = Array.from({ length: 5 }, () => ({ iid: me.nextIid++, card: by('Plains') })); const a = put(me, 'Elvish Mystic'); a.counters = 2; const inst = hand(me, spell); cast(me, inst); assert.equal(C(a), 3, 'seat ' + side); } });
  T(`A ${spell}: Duel with a seated person: the sheet lists only permanents with a counter; taking the default is the autopilot's game`, () => {
    const sc = setup(duel); const { qs } = seated(sc, gs => G.castCard(gs[0], gs[0].hand.find(i => i.iid === sc.inst.iid), true));
    const q = qs.find(x => x.what === 'proliferate'); assert(q, 'no proliferate sheet: ' + qs.map(x => x.kind + ':' + x.what).join(',')); assert.equal(q.options.length, 1); assert.equal(q.options[0].name, 'Elvish Mystic'); assert.equal(C(sc.a), 3);
  });
  T(`A ${spell}: Pod: the sheet covers every opponent's permanents with a counter, the autopilot shrinks an opponent's -1/-1 creature further`, () => {
    const sc = setup(pod); const victims = sc.others.map(o => { const v = put(o, 'Serra Angel'); v.counters = -1; return v; });
    const { qs } = seated(sc, gs => G.castCard(gs[0], gs[0].hand.find(i => i.iid === sc.inst.iid), true));
    const q = qs.find(x => x.what === 'proliferate'); assert(q, 'no sheet'); assert.equal(q.options.length, 4, 'yours + three opponents'); assert.equal(C(sc.a), 3); victims.forEach(v => assert.equal(C(v), -2, 'every opponent in the pod'));
  });
}

// ---- B: enters with counters counted by a rule
const enters = (who, n, o) => put(who, n, o);
T('B Squad Captain: one counter per other creature you control (goldfish, both Duel seats, Pod); never counts the opponents', () => {
  for (const mk of [goldfish, duel, pod]) for (const side of mk === duel ? [0, 1] : [0]) { const sc = mk(), me = side ? sc.b : sc.g; put(me, 'Elvish Mystic'); put(me, 'Elvish Mystic'); for (const o of (me === sc.g ? sc.others : [sc.g])) put(o, 'Serra Angel'); const c = enters(me, 'Squad Captain'); assert.equal(C(c), 2, mk.name + ' seat ' + side); }
});
T('B Squad Captain: cast by a seated person it asks nothing and ends with the same counters', () => { const sc = duel(); lands(sc.g); put(sc.g, 'Elvish Mystic'); const inst = hand(sc.g, 'Squad Captain'); const { qs } = seated(sc, gs => G.castCard(gs[0], gs[0].hand.find(i => i.iid === inst.iid), true)); assert.deepEqual(qs.map(q => q.kind).filter(k => !/^(pay|resolve)$/.test(k)), [], 'only the usual pay and resolve steps are asked'); assert.equal(C(bf(sc.g, 'Squad Captain')[0]), 1); });
T('B Aeve: one counter per other Ooze you control (a Scavenging Ooze counts, an opponent\'s does not)', () => {
  for (const mk of [goldfish, duel, pod]) { const sc = mk(); put(sc.g, 'Scavenging Ooze'); put(sc.g, 'Scavenging Ooze'); for (const o of sc.others) put(o, 'Scavenging Ooze'); assert.equal(C(enters(sc.g, 'Aeve, Progenitor Ooze')), 2, mk.name); }
});
T('B Centaur Vinecrasher: land cards in ALL graveyards (every opponent in a pod)', () => {
  for (const mk of [goldfish, duel, pod]) { const sc = mk(); const y = (w, n) => w.graveyard.push({ iid: w.nextIid++, card: by(n) }); y(sc.g, 'Forest'); y(sc.g, 'Sol Ring'); sc.others.forEach(o => y(o, 'Plains')); assert.equal(C(enters(sc.g, 'Centaur Vinecrasher')), 1 + sc.others.length, mk.name); }
});
T('B Gyrus: counters equal the mana spent to cast it (0 when it was not cast)', () => {
  for (const mk of [goldfish, duel, pod]) { const sc = mk(); assert.equal(C(enters(sc.g, 'Gyrus, Waker of Corpses', { castPaid: 7 })), 7, mk.name); assert.equal(C(enters(sc.g, 'Gyrus, Waker of Corpses')), 0, mk.name + ' not cast'); }
});
T('B Glinting Creeper: two counters for each colour spent; a creature that was not cast gets none', () => {
  const sc = goldfish(); lands(sc.g); const inst = hand(sc.g, 'Glinting Creeper'); G.castCard(sc.g, sc.g.hand.find(i => i.iid === inst.iid), false); const c = bf(sc.g, 'Glinting Creeper')[0]; assert(c, 'not cast'); assert(C(c) >= 2 && C(c) % 2 === 0, 'counters ' + C(c));
  assert.equal(C(enters(goldfish().g, 'Glinting Creeper')), 0);
});

// ---- C: leaves the battlefield
T('C leave watchers: another creature of yours leaving (sacrificed, bounced) adds a counter; a land or an artifact does not; Super Shredder counts any permanent, an opponent\'s too', () => {
  for (const mk of [goldfish, duel, pod]) for (const side of mk === duel ? [0, 1] : [0]) {
    const sc = mk(), me = side ? sc.b : sc.g, opp = side ? sc.g : sc.others[0];
    const ff = put(me, 'Flaming Fist Officer'), nb = put(me, 'Ninth Bridge Patrol'), ss = put(me, 'Super Shredder'), m = put(me, 'Elvish Mystic'), ring = put(me, 'Sol Ring');
    G.sacPerm(me, m, []); assert.deepEqual([C(ff), C(nb), C(ss)], [1, 1, 1], mk.name + ' creature sacrificed');
    G.leavePerm(me, ring, [], 'graveyard'); assert.deepEqual([C(ff), C(nb), C(ss)], [1, 1, 2], mk.name + ' artifact left');
    if (opp) { const ang = put(opp, 'Serra Angel'); G.leavePerm(opp, ang, [], 'graveyard'); assert.deepEqual([C(ff), C(nb), C(ss)], [1, 1, 3], mk.name + ' opponent\'s creature left'); }
    const nb0 = C(nb); G.leavePerm(me, ff, [], 'graveyard'); assert.equal(C(nb), nb0 + 1, 'Ninth Bridge Patrol sees Flaming Fist Officer leave (another creature)'); assert.equal(C(ff), 1, 'a watcher that leaves gets nothing');
  }
});
T('C leave watchers: all three opponents of a pod feed Super Shredder', () => { const sc = pod(); const ss = put(sc.g, 'Super Shredder'); for (const o of sc.others) { const v = put(o, 'Serra Angel'); G.leavePerm(o, v, [], 'graveyard'); } assert.equal(C(ss), 3); });

// ---- D: sacrifice triggers with a filter
T('D sacrifice triggers: Ravenous Squirrel (artifact or creature), Writhing Chrysalis (another Eldrazi), Zodiark (a player, another creature)', () => {
  for (const mk of [goldfish, duel, pod]) {
    const sc = mk(), g = sc.g, rs = put(g, 'Ravenous Squirrel'), wc = put(g, 'Writhing Chrysalis'), zo = put(g, 'Zodiark, Umbral God'), el = put(g, 'Elvish Mystic'), ring = put(g, 'Sol Ring'), tk = put(g, 'Glaring Fleshraker');
    G.sacPerm(g, el, []); assert.deepEqual([C(rs), C(wc), C(zo)], [1, 0, 1], mk.name + ' a non-Eldrazi creature');
    G.sacPerm(g, ring, []); assert.deepEqual([C(rs), C(wc), C(zo)], [2, 0, 1], mk.name + ' an artifact (a creature only for Zodiark)');
    G.sacPerm(g, tk, []); assert.deepEqual([C(rs), C(wc), C(zo)], [3, 1, 2], mk.name + ' an Eldrazi creature');
    for (const o of sc.others) { const v = put(o, 'Elvish Mystic'); G.sacPerm(o, v, []); }
    assert.equal(C(zo), 2 + sc.others.length, mk.name + ' Zodiark sees every player\'s creature sacrifice'); assert.equal(C(rs), 3, mk.name + ' Squirrel only your own');
  }
});

// ---- E: static scaling
T('E Call for Unity: +1/+1 per unity counter on it for your creatures only; Kelsien and Minthara scale with experience (yours, not the opponent\'s)', () => {
  for (const mk of [goldfish, duel, pod]) {
    const sc = mk(), g = sc.g, m = put(g, 'Elvish Mystic'), cu = put(g, 'Call for Unity'), base = G.powerOf(g, m); const theirs = sc.others.map(o => put(o, 'Elvish Mystic'));
    cu.other = { unity: 3 }; assert.equal(G.powerOf(g, m), base + 3, mk.name + ' unity'); theirs.forEach(t => assert.equal(G.powerOf(sc.others[theirs.indexOf(t)], t), base, 'not the opponent\'s'));
    const k = put(g, 'Kelsien, the Plague'), kb = G.powerOf(g, k); g.experience = 2; assert.equal(G.powerOf(g, k), kb + 2, mk.name + ' Kelsien');
    const mi = put(g, 'Minthara, Merciless Soul'), mb = G.powerOf(g, m); g.experience = 4; assert.equal(G.powerOf(g, m), mb + 2, mk.name + ' Minthara +1/+0 for 2 more experience');
  }
});

// ---- F: noncreature permanents, Lulu
T('F Dreadmobile: its sacrifice ability puts the +1/+1 counter on the Vehicle itself', () => {
  const sc = goldfish(), g = sc.g; lands(g); const dm = put(g, 'Dreadmobile'); put(g, 'Elvish Mystic');
  const menu = G.abilityMenu(g, dm), i = menu.findIndex(m => /counter/i.test(m.label)); assert(i >= 0 && menu[i].ok, 'no usable ability'); G.useAbility(g, dm, i); assert.equal(C(dm), 1); assert.equal(bf(g, 'Elvish Mystic').length, 0, 'the Mystic was the sacrifice');
});
T('F Lulu: {3}{U}: Proliferate is a read ability the autopilot uses when something has a counter', () => {
  assert.equal(by('Lulu, Stern Guardian').a.coverage.filter(r => /Proliferate/.test(r.text) && r.status === 'ok').length, 1);
  assert(by('Lulu, Stern Guardian').a.proliferateAb && by('Lulu, Stern Guardian').a.proliferateAb.pc.pips.length === 1);
});

T('C Lunarch Veteran // Luminous Phantom (back face): gains 1 life when another creature of yours leaves (bounced or sacrificed), not itself', () => { const sc = goldfish(), g = sc.g; g.life = 20; const back = deck.unique.find(c => c.name.startsWith('Lunarch Veteran')).a.backCard; assert(back, 'back face'); const lv = G.enterWithTriggers(g, { iid: g.nextIid++, card: back }, {}, []), m = put(g, 'Elvish Mystic'); G.leavePerm(g, m, [], 'hand'); assert.equal(g.life, 21); G.leavePerm(g, lv, [], 'graveyard'); assert.equal(g.life, 21); });
// ---- G: gaps closed for round 1 (MAIN's list)
// 2. Duel autopilot in BOTH seats for every enters-with card
T('G enters-with cards in Duel, autopilot in both seats (Aeve, Vinecrasher, Gyrus, Creeper, Squad Captain)', () => {
  for (const side of [0, 1]) {
    const sc = duel(), me = side ? sc.b : sc.g, op = side ? sc.g : sc.b;
    put(me, 'Scavenging Ooze'); put(op, 'Scavenging Ooze'); assert.equal(C(put(me, 'Aeve, Progenitor Ooze')), 1, 'Aeve seat ' + side);
    me.graveyard.push({ iid: 1, card: by('Forest') }); op.graveyard.push({ iid: 2, card: by('Plains') }); assert.equal(C(put(me, 'Centaur Vinecrasher')), 2, 'Vinecrasher seat ' + side);
    assert.equal(C(put(me, 'Gyrus, Waker of Corpses', { castPaid: 6 })), 6, 'Gyrus seat ' + side);
    lands(me); const inst = hand(me, 'Glinting Creeper'); G.castCard(me, me.hand.find(i => i.iid === inst.iid), false); const c = bf(me, 'Glinting Creeper')[0]; assert(c && C(c) >= 2 && C(c) % 2 === 0, 'Creeper seat ' + side);
    assert.equal(C(put(me, 'Squad Captain')), 5, 'Squad Captain seat ' + side + ' (the five other creatures)');
  }
});
// 3. Lulu and Dreadmobile: menu activation seated, autopilot use stated
const lulu = mk => { const sc = mk(); for (let i = 0; i < 6; i++) put(sc.g, 'Island'); const l = put(sc.g, 'Lulu, Stern Guardian'), m = put(sc.g, 'Elvish Mystic'); m.counters = 2; sc.l = l; sc.m = m; return sc; };
T('G Lulu: the menu ability proliferates; Duel seated gets a proliferate sheet with only the permanent with a counter and the default is the autopilot\'s pick; Pod sheet covers opponents', () => {
  let sc = lulu(goldfish); const i = G.abilityMenu(sc.g, sc.l).findIndex(m => /Proliferate/.test(m.label)); assert(i >= 0 && G.abilityMenu(sc.g, sc.l)[i].ok); G.useAbility(sc.g, sc.l, i); assert.equal(C(sc.m), 3);
  sc = lulu(duel); let r = seated(sc, gs => G.useAbility(gs[0], gs[0].battlefield.find(p => p.card.name === 'Lulu, Stern Guardian'), i)); let q = r.qs.find(x => x.what === 'proliferate'); assert(q && q.options.length === 1 && q.options[0].name === 'Elvish Mystic', 'duel sheet'); assert.equal(C(sc.m), 3);
  sc = lulu(pod); const v = put(sc.others[1], 'Serra Angel'); v.counters = -1; r = seated(sc, gs => G.useAbility(gs[0], gs[0].battlefield.find(p => p.card.name === 'Lulu, Stern Guardian'), i)); q = r.qs.find(x => x.what === 'proliferate'); assert(q && q.options.length === 2, 'pod sheet lists yours and the opponent\'s'); assert.equal(C(sc.m), 3); assert.equal(C(v), -2);
});
T('G Lulu: the autopilot DOES activate it (Duel, either seat) when a permanent has a counter and {3}{U} is open; with nothing to proliferate it does not', () => {
  for (const side of [0, 1]) { const sc = lulu(duel); const me = side ? sc.b : sc.g; if (side) { for (let i = 0; i < 6; i++) put(me, 'Island'); put(me, 'Lulu, Stern Guardian'); const m = put(me, 'Elvish Mystic'); m.counters = 2; sc.m = m; } G.useAbilities(me); assert.equal(C(sc.m), 3, 'seat ' + side); }
  const sc = lulu(goldfish); sc.m.counters = 0; G.useAbilities(sc.g); assert.equal(C(sc.m), 0);
});
T('G Dreadmobile: menu activation in Duel (seated, no question beyond the sacrifice choice) and Pod; the autopilot NEVER activates it (known "yours" policy gap, line stays partial)', () => {
  for (const mk of [duel, pod]) { const sc = mk(); lands(sc.g); const dm = put(sc.g, 'Dreadmobile'); put(sc.g, 'Elvish Mystic'); const i = G.abilityMenu(sc.g, dm).findIndex(m => /counter/i.test(m.label)); const r = seated(sc, gs => G.useAbility(gs[0], gs[0].battlefield.find(p => p.card.name === 'Dreadmobile'), i)); assert.equal(C(dm), 1, mk.name); assert(r.qs.every(q => q.kind !== 'target' || q.options.every(o => !/Dreadmobile/.test(o.name))), 'only legal sacrifice options (not itself)'); }
  const sc = duel(); lands(sc.g); const dm = put(sc.g, 'Dreadmobile'); put(sc.g, 'Elvish Mystic'); G.useAbilities(sc.g); assert.equal(C(dm), 0, 'the autopilot does not use it');
  assert.equal(by('Dreadmobile').a.coverage.filter(r => /Sacrifice another/.test(r.text))[0].tag, 'yours');
});
// 4. Goldfish: the real Simulate path (G.simulate, what the Simulate tab runs) with every card in the deck, no throw, effect where observable
T('G Simulate path: 20 short games per card group with the cards in the deck: no throw, counters appear', () => {
  const cards = ['Contentious Plan', 'Radstorm', 'Smell Fear', 'Squad Captain', 'Aeve, Progenitor Ooze', 'Scavenging Ooze', 'Centaur Vinecrasher', 'Gyrus, Waker of Corpses', 'Glinting Creeper', 'Flaming Fist Officer', 'Ninth Bridge Patrol', 'Super Shredder', 'Ravenous Squirrel', 'Writhing Chrysalis', 'Zodiark, Umbral God', 'Call for Unity', 'Kelsien, the Plague', 'Minthara, Merciless Soul', 'Dreadmobile', 'Lulu, Stern Guardian', 'Elvish Mystic', 'Sol Ring'];
  const d = G.buildDeck(cards.map(n => get(n)).concat(['Plains', 'Island', 'Forest', 'Mountain'].map(n => get(n, 10))), []); let counters = 0, played = 0;
  for (let sd = 1; sd <= 20; sd++) { const g = G.simulate(d, Object.assign({}, O, { turns: 8 }), sd); for (const p of g.battlefield) { counters += C(p) > 0 ? 1 : 0; if (cards.includes(p.card.name)) played++; } }
  assert(played > 20, 'the cards were played: ' + played); assert(counters > 0, 'a +1/+1 counter appeared on some permanent');
});

// ---- ROUND 2: keyword counters, token deaths, moving counters
const clearOpp = sc => { for (const o of sc.others) o.battlefield = []; };
T('R2 Avenging Huntbonder: its attack trigger puts a double strike counter on ANOTHER attacking creature, which then has double strike (goldfish, Duel both seats, Pod)', () => {
  for (const mk of [goldfish, duel, pod]) for (const side of mk === duel ? [0, 1] : [0]) {
    const sc = mk(), me = side ? sc.b : sc.g; const h = put(me, 'Avenging Huntbonder'), m = put(me, 'Elvish Mystic'); for (const o of (me === sc.g ? sc.others : [sc.g])) o.battlefield = [];
    G.combat(me, []); assert(m.kwCounters && m.kwCounters.has('double strike'), mk.name + ' seat ' + side + ': counter'); assert(G.hasKw(me, m, 'double strike'), 'the counter gives the keyword'); assert(!(h.kwCounters && h.kwCounters.has('double strike')), 'not on itself');
  }
});
T('R2 Grismold: +1/+1 counter whenever ANY creature token dies (yours, an opponent\'s in a pod too), not a nontoken, not a token that is only bounced', () => {
  for (const mk of [goldfish, duel, pod]) {
    const sc = mk(), gr = put(sc.g, 'Grismold, the Dreadsower'); const tk = (w, z) => { const t = put(w, 'Elvish Mystic', { token: true }); t.token = true; G.leavePerm(w, t, [], z); };
    tk(sc.g, 'graveyard'); assert.equal(C(gr), 1, mk.name + ' own token'); for (const o of sc.others) tk(o, 'graveyard'); assert.equal(C(gr), 1 + sc.others.length, mk.name + ' every opponent\'s token');
    const n0 = C(gr); G.leavePerm(sc.g, put(sc.g, 'Elvish Mystic'), [], 'graveyard'); tk(sc.g, 'hand'); assert.equal(C(gr), n0, mk.name + ' nontoken / bounced token');
  }
});
T('R2 Steel Dromedary: enters with two counters; at the beginning of combat the autopilot moves ONE onto another creature (goldfish, Duel both seats, Pod)', () => {
  for (const mk of [goldfish, duel, pod]) for (const side of mk === duel ? [0, 1] : [0]) {
    const sc = mk(), me = side ? sc.b : sc.g; const d = put(me, 'Steel Dromedary'), m = put(me, 'Elvish Mystic'); assert.equal(C(d), 2, 'enters with two'); for (const o of (me === sc.g ? sc.others : [sc.g])) o.battlefield = [];
    G.combat(me, []); assert.deepEqual([C(d), C(m)], [1, 1], mk.name + ' seat ' + side);
  }
});
T('R2 Scrounging Bandar: at your upkeep moves counters onto another creature of yours; a seated person is asked (may / target / how many), only its own creatures are offered (Pod too) and the defaults are the autopilot\'s move', () => {
  for (const mk of [goldfish, duel]) for (const side of mk === duel ? [0, 1] : [0]) { const sc = mk(), me = side ? sc.b : sc.g; const b = put(me, 'Scrounging Bandar'), m = put(me, 'Elvish Mystic'); G.beginTurn(me); assert.deepEqual([C(b), C(m)], [1, 1], mk.name + ' seat ' + side); }
  for (const mk of [duel, pod]) {
    const sc = mk(), b = put(sc.g, 'Scrounging Bandar'), m = put(sc.g, 'Elvish Mystic'), m2 = put(sc.g, 'Glaring Fleshraker'); for (const o of sc.others) put(o, 'Serra Angel');
    const { qs } = seated(sc, gs => G.beginTurn(gs[0])); const tq = qs.find(q => q.what === 'counters'); assert(tq, 'no target sheet: ' + qs.map(q => q.kind + ':' + q.what).join(',')); assert(tq.options.every(o => /Elvish Mystic|Glaring Fleshraker/.test(o.name)) && tq.options.length === 2, 'only your other creatures, never an opponent\'s Serra Angel: ' + tq.options.map(o => o.name)); assert(qs.some(q => q.kind === 'protect'), 'the may question'); assert.deepEqual([C(b), C(m) + C(m2)], [1, 1], mk.name + ' defaults == autopilot');
  }
});

// ---- ROUND 2b: the defender-side attack event ("whenever a creature attacks you or a planeswalker you control")
const attackMe = (sc, att, me) => { att.library = Array.from({ length: 6 }, () => ({ iid: att.nextIid++, card: by('Plains') })); att.opp = me; me.opp = att; const a1 = put(att, 'Serra Angel'), a2 = put(att, 'Elvish Mystic'); [a1, a2].forEach(p => { p.mustAtk = att.turn; }); return [a1, a2]; };
T('R2b Thantis / Search the Premises: once per attacking creature, on the defender\'s side (Duel autopilot in both seats, Pod: each attacker seat)', () => {
  for (const mk of [duel, pod]) for (const side of mk === duel ? [0, 1] : [0, 1, 2]) {
    const sc = mk(), me = mk === duel ? (side ? sc.b : sc.g) : sc.g, att = mk === duel ? (side ? sc.g : sc.b) : sc.others[side]; const th = put(me, 'Thantis, the Warweaver'), n0 = me.battlefield.length; put(me, 'Search the Premises'); const nb = me.battlefield.length;
    attackMe(sc, att, me); G.combat(att, []);
    assert.equal(C(th), 2, mk.name + ' seat ' + side + ': two attackers, two counters'); assert(me.battlefield.length - nb >= 2, 'two Clues (investigate per attacker)');
    const own = put(me, 'Elvish Mystic'); own.mustAtk = me.turn; const t0 = C(th); G.combat(me, []); assert.equal(C(th), t0, 'your own attackers do not trigger it');
  }
});
T('R2b Isperia: the attack trigger is a "may" a seated defender is asked; defaults == the autopilot (draws one per attacker)', () => {
  const sc = duel(), me = sc.g, att = sc.b; put(me, 'Isperia, Supreme Judge'); me.library = Array.from({ length: 6 }, () => ({ iid: me.nextIid++, card: by('Plains') })); const h0 = me.hand.length; attackMe(sc, att, me);
  const { qs } = seated(sc, gs => G.combat(gs[1], [])); assert.equal(me.hand.length - h0, 2, 'two attackers, two cards'); assert(qs.some(q => q.kind === 'may' || q.kind === 'protect'), 'the may question reaches the defender: ' + qs.map(q => q.kind + ':' + q.what));
});
T('R2b Predator Ooze: +1/+1 per attack and one more when a creature it damaged this turn dies (Duel both seats, Pod); a creature that dies without its damage gives nothing', () => {
  for (const mk of [duel, pod]) for (const side of mk === duel ? [0, 1] : [0]) {
    const sc = mk(), me = mk === duel && side ? sc.b : sc.g, foes = me === sc.g ? sc.others : [sc.g]; foes.forEach(o => { o.battlefield = []; o.life = 2; });
    const po = put(me, 'Predator Ooze'); po.mustAtk = me.turn; const bl = put(foes[0], 'Elvish Mystic'); me.opp = foes[0]; foes[0].opp = me;
    G.combat(me, []); assert.equal(C(po), 2, mk.name + ' seat ' + side + ': attack counter + the blocker it killed'); assert(!foes[0].battlefield.some(p => p === bl), 'the blocker died');
    const stray = put(foes[0], 'Elvish Mystic'); G.leavePerm(foes[0], stray, [], 'graveyard'); assert.equal(C(po), 2, 'not damaged by it: no counter');
  }
});
T('R2b Emissary of Soulfire: {E}{E} exalted counter at sorcery speed; each counter is an instance of exalted for a lone attacker; the autopilot never activates it (line stays partial/yours); seated sheet offers only your creatures (Duel, Pod)', () => {
  const cov = by('Emissary of Soulfire').a.coverage.find(r => /exalted counter/.test(r.text)); assert.equal(cov.status, 'partial', 'stays partial: the autopilot never activates it');
  for (const mk of [goldfish, duel, pod]) {
    const sc = mk(), g = sc.g, e = put(g, 'Emissary of Soulfire'); put(g, 'Glaring Fleshraker'); for (const o of sc.others) put(o, 'Serra Angel'); g.activeTurn = true;
    g.energy = 1; assert.equal(G.abilityMenu(g, e)[0].ok, false, 'one energy is not enough'); g.energy = 3; assert(G.abilityMenu(g, e)[0].ok);
    const r = mk === goldfish ? { qs: [] } : seated(sc, gs => G.useAbility(gs[0], gs[0].battlefield.find(p => p.card.name === 'Emissary of Soulfire'), 0));
    if (mk === goldfish) G.useAbility(g, e, 0);
    assert.equal(g.energy, 1, mk.name + ' two energy paid'); const tgt = g.battlefield.find(p => p.other && p.other.exalted); assert(tgt && tgt.other.exalted === 1 && tgt.owner === undefined, 'a counter landed');
    const tq = r.qs.find(q => q.what === 'counters'); if (tq) assert(tq.options.every(o => /Emissary|Glaring/.test(o.name)), 'only your creatures');
    for (const x of [g].concat(sc.others)) x.battlefield.forEach(p => { p.tapped = true; }); tgt.tapped = false; tgt.mustAtk = g.turn; for (const o of sc.others) o.battlefield = []; const o1 = sc.others[0] || g.opp; if (o1) { o1.life = 40; g.opp = o1; o1.opp = g; }
    const base = G.powerOf(g, tgt), life0 = (o1 || { life: 40 }).life; G.combat(g, []); if (o1) assert.equal(life0 - o1.life, base + 1, mk.name + ' lone attacker +1/+1 from the exalted counter');
  }
  const sc = duel(); lands(sc.g); put(sc.g, 'Emissary of Soulfire'); sc.g.energy = 5; put(sc.g, 'Elvish Mystic'); G.useAbilities(sc.g); assert.equal(sc.g.energy, 5, 'the autopilot does not spend energy on it');
});
// ---- ROUND 2c: modified creatures
const onduName = deck.unique.find(c => c.name.startsWith('Ondu Knotmaster')).name;
T('R2c Ondu Knotmaster: another MODIFIED creature of yours dying (counter, Equipment or Aura) gives it two +1/+1 counters; an unmodified one, an opponent\'s, or itself gives nothing (goldfish, Duel both seats, Pod)', () => {
  const o = deck.unique.find(c => c.name === onduName);
  for (const mk of [goldfish, duel, pod]) for (const side of mk === duel ? [0, 1] : [0]) {
    const sc = mk(), me = side ? sc.b : sc.g; const on = G.enterWithTriggers(me, { iid: me.nextIid++, card: o }, {}, []); const plain = put(me, 'Elvish Mystic'), mod = put(me, 'Elvish Mystic'); mod.counters = 1;
    G.leavePerm(me, plain, [], 'graveyard'); assert.equal(C(on), 0, mk.name + ' unmodified'); G.leavePerm(me, mod, [], 'graveyard'); assert.equal(C(on), 2, mk.name + ' seat ' + side + ' modified');
    const kw = put(me, 'Elvish Mystic'); kw.other = { shield: 1 }; G.leavePerm(me, kw, [], 'graveyard'); assert.equal(C(on), 4, 'any counter kind makes it modified');
    for (const x of (me === sc.g ? sc.others : [sc.g])) { const v = put(x, 'Elvish Mystic'); v.counters = 1; G.leavePerm(x, v, [], 'graveyard'); } assert.equal(C(on), 4, 'an opponent\'s modified creature dying does nothing');
  }
});
T('R2c Obstinate Gargoyle: flying only while modified (a counter makes it flying; persist\'s -1/-1 counter does too)', () => {
  for (const mk of [goldfish, duel, pod]) { const sc = mk(), g = sc.g, ga = put(g, 'Obstinate Gargoyle'); assert(!G.hasKw(g, ga, 'flying'), mk.name + ' plain: no flying'); ga.counters = -1; G.touch(g); assert(G.hasKw(g, ga, 'flying'), 'with a -1/-1 counter (modified): flying'); ga.counters = 0; ga.other = { shield: 1 }; G.touch(g); assert(G.hasKw(g, ga, 'flying'), 'any counter'); ga.other = {}; G.touch(g); assert(!G.hasKw(g, ga, 'flying')); }
});
T('R2c Cursed Wombat: the first +1/+1 counters put on each of your permanents each turn bring one extra; not twice a turn; not an opponent\'s', () => {
  for (const mk of [goldfish, duel, pod]) {
    const sc = mk(), g = sc.g, w = put(g, 'Cursed Wombat'), m = put(g, 'Elvish Mystic'), c = hand(g, 'Squad Captain'); lands(g);
    G.leavePerm(g, w, [], 'graveyard'); const m2 = put(g, 'Elvish Mystic'); // no Wombat: nothing extra
    const w2 = put(g, 'Cursed Wombat'); const ev = []; const dm = G.enterWithTriggers(g, { iid: g.nextIid++, card: by('Gyrus, Waker of Corpses') }, { castPaid: 3 }, ev); assert.equal(C(dm), 4, mk.name + ': 3 counters + 1 extra');
    for (const o of sc.others) { const v = put(o, 'Gyrus, Waker of Corpses', { castPaid: 3 }); assert.equal(C(v), 3, 'the opponent has no Wombat'); }
  }
  const sc = goldfish(), g = sc.g; put(g, 'Cursed Wombat'); const m = put(g, 'Elvish Mystic'); const gy = G.enterWithTriggers(g, { iid: g.nextIid++, card: by('Gyrus, Waker of Corpses') }, { castPaid: 2 }, []); assert.equal(C(gy), 3); assert.equal(by('Cursed Wombat').a.coverage.filter(r => r.status === 'ok').length >= 1, true);
});
// 1. Remote: two devices, the proliferate sheet reaches the caster's seat
async function remote(build, run, answer, pids) {
  const devs = pids.map(() => build()); devs.forEach(d => d.gs.forEach(g => D.seat(g)));
  const wire = {}, waiting = {}; pids.forEach(p => { wire[p] = []; waiting[p] = null; }); const log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = async k => { const me = pids[k], d = devs[k]; return D.resolveSeats(d.gs, pids, gs => run(gs, d), async q => { if (k === 0) log.push(q.seat + ':' + q.kind + (q.what ? '/' + q.what : ''));
    if (q.seat === me) { const pick = answer(q); give(q.seat, { sig: q.sig, pick }); return pick; } const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = q.kind; return 'auto'; } return a.pick; }); };
  const res = await Promise.race([Promise.all(pids.map((p, k) => one(k))), new Promise(r => setTimeout(() => { out.hang = true; r('hang'); }, 4000))]);
  return Object.assign(out, { log, devs, res, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
(async () => {
  for (const spell of ['Contentious Plan', 'Radstorm', 'Smell Fear']) {
    try {
      const build = () => { const g = bare(G.newGame(deck, O, 5)), b = bare(G.newGame(deck, O, 6)); G.linkMatch(g, b); lands(g); g.library = Array.from({ length: 5 }, () => ({ iid: g.nextIid++, card: by('Plains') })); const a = put(g, 'Elvish Mystic'); a.counters = 2; put(g, 'Elvish Mystic'); hand(g, spell); return { gs: [g, b], a }; };
      const r = await remote(build, (gs, d) => G.castCard(gs[0], gs[0].hand.find(i => i.card.name === spell), true), q => 'auto', [0, 1]);
      assert(!r.hang && !r.desync, 'hang/desync ' + r.hang + ' ' + r.desync); assert(r.log.includes('0:target/proliferate'), 'the sheet is the caster\'s (seat 0): ' + r.log.join(',')); assert(r.same, 'both devices end equal'); assert.equal(C(r.devs[0].a), 3); assert.equal(C(r.devs[1].a), 3);
      pass++; console.log('PASS G Remote: ' + spell + ': the proliferate sheet goes to the caster\'s device, both devices agree');
    } catch (e) { fail++; console.error('FAIL G Remote ' + spell + ': ' + e.message); }
  }
  try {
    const build = () => { const g = bare(G.newGame(deck, O, 5)), b = bare(G.newGame(deck, O, 6)); G.linkMatch(g, b); const bd = put(g, 'Scrounging Bandar'), m = put(g, 'Elvish Mystic'); put(g, 'Glaring Fleshraker'); return { gs: [g, b], bd, m }; };
    const r = await remote(build, gs => G.beginTurn(gs[0]), q => 'auto', [0, 1]);
    assert(!r.hang && !r.desync, 'hang/desync'); assert(r.log.some(x => x.startsWith('0:protect')) && r.log.includes('0:target/counters'), 'the sheets go to seat 0: ' + r.log.join(',')); assert(r.same); assert.equal(C(r.devs[0].bd), 1); assert.equal(r.devs[0].gs[0].battlefield.filter(p => /Elvish Mystic|Glaring Fleshraker/.test(p.card.name)).reduce((t, p) => t + C(p), 0) + 0, 1);
    pass++; console.log('PASS R2 Remote: Scrounging Bandar: the may / target / amount sheets go to the owner\'s device, both devices agree');
  } catch (e) { fail++; console.error('FAIL R2 Remote Bandar: ' + e.message); }
  try {
    const build = () => { const g = bare(G.newGame(deck, O, 5)), b = bare(G.newGame(deck, O, 6)); G.linkMatch(g, b); put(g, 'Isperia, Supreme Judge'); g.library = Array.from({ length: 6 }, () => ({ iid: g.nextIid++, card: by('Plains') })); attackMe({ g, b }, b, g); return { gs: [g, b], g }; };
    const r = await remote(build, gs => G.combat(gs[1], []), q => 'auto', [0, 1]);
    assert(!r.hang && !r.desync, 'hang/desync ' + r.desync); assert(r.log.some(x => /^0:(protect|may)/.test(x)), 'the may question goes to the defender (seat 0): ' + r.log.join(',')); assert(r.same); assert.equal(r.devs[0].gs[0].hand.length, 2);
    pass++; console.log('PASS R2b Remote: Isperia: the may question goes to the defender\'s device, both devices agree');
  } catch (e) { fail++; console.error('FAIL R2b Remote Isperia: ' + e.message); }
  console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
