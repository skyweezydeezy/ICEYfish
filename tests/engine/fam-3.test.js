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
  'Writhing Chrysalis', 'Zodiark, Umbral God', 'Call for Unity', 'Kelsien, the Plague', 'Minthara, Merciless Soul', 'Dreadmobile', 'Lulu, Stern Guardian'];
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
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
