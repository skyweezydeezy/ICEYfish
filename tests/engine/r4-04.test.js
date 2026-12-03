// R4-04 (family 3 leftovers), one scene per card group, one check per mode (goldfish / Practice, Duel autopilot both seats, Duel seated person, Pod of four).
//   M  Marshal's Anthem: multikicker, then return up to X creature cards (X = times kicked) from your graveyard
//   G  Guardian of the Forgotten: a modified creature you control dies (itself included) -> manifest the top card
//   D  Danny Pink: the first time counters (any kind) are put on a creature you control each turn, draw a card
//   A  Arna Kennerud (double each kind of counter on an attacking modified creature, copy what is attached) and Akki Battle Squad (untap modified creatures, extra combat)
//   H  Hidetsugu Consumes All // Vessel of the All-Consuming: a +1/+1 counter whenever it deals damage (combat or not); 10 damage to one player in a turn: they lose
//   B  bolster (Anafenza, Kin-Tree Spirit; Elite Scaleguard); counter-aware leave triggers: Nikara, Alharu, Ich-Tekik
//   L  loyalty counters on entry: Oath of Gideon, Dakkon (one per land), Gatewatch Beacon (+ its move line), Dakkon's -6 (artifact from hand or graveyard)
// Remote (two devices) is the same decide() sheet as the Duel seated check: the question comes from the engine, the device only answers it.
const assert = require('node:assert/strict');
const G = require(process.env.ICEYFISH_SIM || '../../goldfish/static/sim.js');
const L = require('../../tools/engine/lib.js');
const D = require('../../goldfish/static/decide.js');
const get = (n, q) => { const c = L.db().byName.get(n); assert(c, 'missing card ' + n); return Object.assign({}, c, { qty: q || 1 }); };
const NAMES = ['Plains', 'Mountain', 'Island', 'Forest', 'Elvish Mystic', 'Serra Angel', 'Sol Ring', 'Lightning Bolt',
  'Oath of Gideon', 'Dakkon, Shadow Slayer', 'Gatewatch Beacon', 'Jace Beleren', 'Chandra, Torch of Defiance', 'Mind Stone', 'Wurmcoil Engine', "Marshal's Anthem", 'Guardian of the Forgotten', 'Danny Pink', 'Squad Captain', 'Arna Kennerüd, Skycaptain', 'Akki Battle Squad', 'Bonesplitter', 'Hidetsugu Consumes All // Vessel of the All-Consuming', 'Anafenza, Kin-Tree Spirit', 'Elite Scaleguard', 'Nikara, Lair Scavenger', 'Alharu, Solemn Ritualist', 'Ich-Tekik, Salvage Splicer', 'Llanowar Elves'];
const deck = G.buildDeck(NAMES.map(n => get(n, /^(Island|Mountain|Plains|Forest)$/.test(n) ? 20 : 1)), []);
const by = n => deck.unique.find(c => c.name === n);
const O = { turns: 10, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
let pass = 0, fail = 0;
const T = (name, run) => { try { run(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.error('FAIL ' + name + ': ' + (e.stack || e.message).split('\n').slice(0, 3).join(' | ')); } };
const bare = g => { g.turn = 6; for (const z of ['hand', 'library', 'battlefield', 'graveyard', 'exile', 'command']) g[z] = []; return g; };
const put = (who, n, o) => { const p = G.enterWithTriggers(who, { iid: who.nextIid++, card: by(n) }, o || {}, []); p.tapped = false; p.sick = false; p.enteredTurn = 1; return p; };
const lands = (who, k) => { for (let i = 0; i < (k || 1); i++) for (const n of ['Plains', 'Mountain', 'Island', 'Forest']) put(who, n); };
const hand = (who, n) => { const inst = { iid: who.nextIid++, card: by(n) }; who.hand.push(inst); return inst; };
const goldfish = () => ({ g: bare(G.newGame(deck, O, 5)), others: [] });
const duel = () => { const g = bare(G.newGame(deck, O, 5)), b = bare(G.newGame(deck, O, 6)); G.linkMatch(g, b); return { g, b, others: [b] }; };
const pod = () => { const P = G.newPod([0, 1, 2, 3].map(() => deck), [O, O, O, O], 7, ['A', 'B', 'C', 'D'], 0); P.games.forEach(bare); return { g: P.games[0], others: P.games.slice(1), games: P.games }; };
const bf = (g, n) => g.battlefield.filter(p => p.card.name === n);
const seated = (sc, run) => { D.seat(sc.g); const qs = []; const games = sc.games || [sc.g].concat(sc.others); const ev = D.resolveSync(games, sc.g.pid || 0, run, q => { qs.push(q); return 'auto'; }); return { qs, ev }; };
const castH = (g, inst) => G.castCard(g, g.hand.find(i => i.iid === inst.iid), true) || [];
const MODES = [['goldfish', goldfish, [0]], ['duel', duel, [0, 1]], ['pod', pod, [0, 1, 2]]];
const me = (sc, side) => sc.games ? sc.games[side] : side ? sc.b : sc.g;
const foes = (sc, m) => (sc.games || [sc.g].concat(sc.others)).filter(x => x !== m);

// ---- L: loyalty counters on entry
for (const [mn, mk, sides] of MODES) for (const side of sides) {
  T(`L Dakkon: one loyalty counter per land YOU control (${mn}, seat ${side}); the opponents' lands do not count`, () => {
    const sc = mk(), m = me(sc, side); lands(m, 2); for (const o of foes(sc, m)) lands(o, 3);
    assert.equal(put(m, 'Dakkon, Shadow Slayer').loyalty, 8);
  });
  T(`L Oath of Gideon: each planeswalker you control enters with one more (${mn}, seat ${side}); an opponent's Oath does nothing for you`, () => {
    const sc = mk(), m = me(sc, side); lands(m, 1); for (const o of foes(sc, m)) put(o, 'Oath of Gideon');
    assert.equal(put(m, 'Jace Beleren').loyalty, 3, 'no Oath of yours: printed 3');
    put(m, 'Oath of Gideon'); assert.equal(put(m, 'Chandra, Torch of Defiance').loyalty, 5, '4 + 1'); assert.equal(put(m, 'Dakkon, Shadow Slayer').loyalty, 5, '4 lands + 1');
  });
  T(`L Gatewatch Beacon: enters with three loyalty counters; a planeswalker entering gets one moved onto it (${mn}, seat ${side})`, () => {
    const sc = mk(), m = me(sc, side), b = put(m, 'Gatewatch Beacon'); assert.equal(b.loyalty, 3);
    assert.equal(bf(m, 'Gatewatch Beacon').length, 1, 'an artifact with loyalty counters stays on the battlefield');
    const pw = put(m, 'Jace Beleren'); assert.equal(pw.loyalty, 4); assert.equal(b.loyalty, 2);
    put(m, 'Chandra, Torch of Defiance'); put(m, 'Dakkon, Shadow Slayer'); assert.equal(b.loyalty, 0, 'three planeswalkers use all three counters'); const j2 = put(m, 'Oath of Gideon'); assert(j2);
  });
  T(`L Gatewatch Beacon: it is the entering planeswalker of an opponent's that does NOT trigger it (${mn}, seat ${side})`, () => {
    const sc = mk(), m = me(sc, side), b = put(m, 'Gatewatch Beacon'); for (const o of foes(sc, m)) { lands(o, 1); const pw = put(o, 'Jace Beleren'); assert.equal(pw.loyalty, 3); } assert.equal(b.loyalty, 3);
  });
  T(`L Dakkon -6: put an artifact card from hand or graveyard onto the battlefield (${mn}, seat ${side}); the most expensive one`, () => {
    const sc = mk(), m = me(sc, side); lands(m, 3); const pw = put(m, 'Dakkon, Shadow Slayer'); pw.loyalty = 7;
    hand(m, 'Mind Stone'); m.graveyard.push({ iid: m.nextIid++, card: by('Wurmcoil Engine') });
    G.activateLoyalty(m, pw, pw.card.a.pwAbilities.find(a => a.cost === -6), [], false);
    assert.equal(pw.loyalty, 1); assert.equal(bf(m, 'Wurmcoil Engine').length, 1); assert.equal(m.graveyard.length, 0); assert.equal(m.hand.length, 1, 'the Mind Stone stays');
  });
}
T('L seated person: Beacon asks one "may" sheet (taking the default moves the counter); casting Dakkon asks nothing else; Dakkon -6 lists hand and graveyard artifacts only', () => {
  const sc = duel(); lands(sc.g, 2); const b = put(sc.g, 'Gatewatch Beacon'); const inst = hand(sc.g, 'Jace Beleren');
  const { qs } = seated(sc, gs => castH(gs[0], inst));
  const q = qs.find(x => x.kind === 'may' && /loyalty/i.test(x.title || '')); assert(q, 'no may sheet: ' + qs.map(x => x.kind).join(','));
  assert.equal(b.loyalty, 2); assert.equal(bf(sc.g, 'Jace Beleren')[0].loyalty, 4);
  const sc2 = duel(); lands(sc2.g, 2); const b2 = put(sc2.g, 'Gatewatch Beacon'); const i2 = hand(sc2.g, 'Jace Beleren');
  D.seat(sc2.g); const r = D.resolveSync([sc2.g, sc2.b], 0, gs => castH(gs[0], i2), q2 => /loyalty/i.test(q2.title || '') ? 1 : 'auto');
  assert.equal(b2.loyalty, 3, 'declined: it keeps its counters'); assert.equal(bf(sc2.g, 'Jace Beleren')[0].loyalty, 3);
  const sc3 = duel(); lands(sc3.g, 3); const pw = put(sc3.g, 'Dakkon, Shadow Slayer'); pw.loyalty = 7; hand(sc3.g, 'Mind Stone'); hand(sc3.g, 'Serra Angel'); sc3.g.graveyard.push({ iid: sc3.g.nextIid++, card: by('Wurmcoil Engine') }); sc3.g.graveyard.push({ iid: sc3.g.nextIid++, card: by('Elvish Mystic') });
  const s3 = seated(sc3, gs => G.activateLoyalty(gs[0], pw, pw.card.a.pwAbilities.find(a => a.cost === -6), [], false)); const q3 = s3.qs.find(x => x.what === 'putPerm'); assert(q3, 'no sheet: ' + s3.qs.map(x => x.kind + ':' + x.what).join(','));
  assert.deepEqual(q3.options.map(o => o.card.name).sort(), ['Mind Stone', 'Wurmcoil Engine'], 'artifact cards only, from hand and graveyard'); assert.equal(bf(sc3.g, 'Wurmcoil Engine').length, 1);
});
// ---- M: Marshal's Anthem
const plains = (who, k) => { for (let i = 0; i < k; i++) put(who, 'Plains'); };
const yard = (who, names) => names.forEach(n => who.graveyard.push({ iid: who.nextIid++, card: by(n) }));
for (const [mn, mk, sides] of MODES) for (const side of sides) {
  T(`M Marshal's Anthem: kicked twice returns the two best creature cards (${mn}, seat ${side}); the opponents' graveyards stay`, () => {
    const sc = mk(), m = me(sc, side); plains(m, 8); yard(m, ['Elvish Mystic', 'Serra Angel', 'Wurmcoil Engine', 'Lightning Bolt']); for (const o of foes(sc, m)) yard(o, ['Serra Angel']);
    const inst = hand(m, "Marshal's Anthem"); castH(m, inst);
    assert.equal(bf(m, "Marshal's Anthem").length, 1); assert.deepEqual(m.battlefield.filter(p => p.card.a.isCreature).map(p => p.card.name).sort(), ['Serra Angel', 'Wurmcoil Engine']); assert.deepEqual(m.graveyard.map(i => i.card.name).sort(), ['Elvish Mystic', 'Lightning Bolt']);
    for (const o of foes(sc, m)) assert.equal(o.graveyard.length, 1);
  });
  T(`M Marshal's Anthem: not kicked (four Plains) returns nothing (${mn}, seat ${side})`, () => {
    const sc = mk(), m = me(sc, side); plains(m, 4); yard(m, ['Serra Angel']); castH(m, hand(m, "Marshal's Anthem")); assert.equal(bf(m, "Marshal's Anthem").length, 1); assert.equal(m.battlefield.filter(p => p.card.a.isCreature).length, 0); assert.equal(m.graveyard.length, 1);
  });
}
T('M Marshal\'s Anthem: put onto the battlefield without being cast it returns nothing (X = 0)', () => { const sc = duel(); yard(sc.g, ['Serra Angel']); put(sc.g, "Marshal's Anthem"); assert.equal(sc.g.battlefield.filter(p => p.card.a.isCreature).length, 0); });
T('M Marshal\'s Anthem seated: the kick sheet, then one graveyard pick per kick listing only your creature cards; the default is the autopilot\'s game', () => {
  const sc = duel(); plains(sc.g, 8); yard(sc.g, ['Elvish Mystic', 'Serra Angel', 'Wurmcoil Engine', 'Lightning Bolt']); yard(sc.b, ['Serra Angel']); const inst = hand(sc.g, "Marshal's Anthem");
  const { qs } = seated(sc, gs => castH(gs[0], inst)); const gy = qs.filter(x => x.kind === 'target' && /graveyard|battlefield/i.test(String(x.what) + (x.title || ''))); 
  assert.deepEqual(sc.g.battlefield.filter(p => p.card.a.isCreature).map(p => p.card.name).sort(), ['Serra Angel', 'Wurmcoil Engine'], qs.map(x => x.kind + ':' + x.what).join(','));
  for (const q of qs.filter(x => x.kind === 'target')) for (const o of q.options || []) if (o.card) assert(!/Lightning Bolt/.test(o.card.name) || q.what !== 'gy', 'no noncreature in a creature pick');
  const sc2 = duel(); plains(sc2.g, 8); yard(sc2.g, ['Elvish Mystic', 'Serra Angel', 'Wurmcoil Engine']); const i2 = hand(sc2.g, "Marshal's Anthem");
  D.seat(sc2.g); D.resolveSync([sc2.g, sc2.b], 0, gs => castH(gs[0], i2), q => q.kind === 'target' && q.options && q.options.some(o => o.card && o.card.name === 'Elvish Mystic') ? q.options.findIndex(o => o.card.name === 'Elvish Mystic') : 'auto');
  assert(sc2.g.battlefield.some(p => p.card.name === 'Elvish Mystic'), 'a person can choose the cheaper creature: ' + sc2.g.battlefield.map(p => p.card.name).join(','));
});
// ---- G: Guardian of the Forgotten
const libN = (who, n) => { who.library = Array.from({ length: 6 }, () => ({ iid: who.nextIid++, card: by(n || 'Forest') })); };
const kill = (who, p) => { const ev = []; G.leavePerm(who, p, ev); G.flushLeaves(who, ev); return ev; };
const faceDown = who => who.battlefield.filter(p => p.faceDown || p.manifest || p.card.name !== 'Forest' && p.card.name === '' || (p.fd));
const nBf = who => who.battlefield.length;
for (const [mn, mk, sides] of MODES) for (const side of sides) {
  T(`G Guardian of the Forgotten: another creature with a counter dies -> manifest (${mn}, seat ${side}); an unmodified one, or an opponent's modified one, does not`, () => {
    const sc = mk(), m = me(sc, side); libN(m); put(m, 'Guardian of the Forgotten'); const plain = put(m, 'Elvish Mystic'), mod = put(m, 'Serra Angel'); mod.counters = 1;
    let n0 = nBf(m); kill(m, plain); assert.equal(nBf(m), n0 - 1, 'unmodified: nothing manifested'); assert.equal(m.library.length, 6);
    n0 = nBf(m); kill(m, mod); assert.equal(nBf(m), n0 - 1 + 1, 'modified: the Angel dies, one manifest comes in'); assert.equal(m.library.length, 5, 'the top card left the library');
    for (const o of foes(sc, m)) { libN(o); const v = put(o, 'Serra Angel'); v.counters = 2; const b0 = nBf(m); kill(o, v); assert.equal(nBf(m), b0, 'an opponent\'s modified creature does not count'); assert.equal(o.library.length, 6); }
  });
  T(`G Guardian of the Forgotten: it counts itself when it dies modified, and not when it is not (${mn}, seat ${side})`, () => {
    const sc = mk(), m = me(sc, side); libN(m); const gd = put(m, 'Guardian of the Forgotten'); kill(m, gd); assert.equal(m.library.length, 6, 'unmodified Guardian: nothing');
    const g2 = put(m, 'Guardian of the Forgotten'); g2.counters = 1; const n0 = nBf(m); kill(m, g2); assert.equal(nBf(m), n0, 'modified Guardian dies and manifests one'); assert.equal(m.library.length, 5);
  });
}
T('G seated person: the manifest asks nothing and the table matches the autopilot\'s', () => {
  const sc = duel(); libN(sc.g); put(sc.g, 'Guardian of the Forgotten'); const mod = put(sc.g, 'Serra Angel'); mod.counters = 1; const n0 = nBf(sc.g);
  const { qs } = seated(sc, gs => kill(gs[0], mod)); assert.equal(nBf(sc.g), n0, qs.map(q => q.kind).join(',')); assert.equal(sc.g.library.length, 5);
});
// ---- D: Danny Pink
const addC = (who, p, kind, n) => { const ev = []; G.addCounters(who, p, kind, n, ev, null); return ev; };
for (const [mn, mk, sides] of MODES) for (const side of sides) {
  T(`D Danny Pink: one card the first time each turn counters go on a creature you control, per creature (${mn}, seat ${side}); any kind counts; not an opponent's creature`, () => {
    const sc = mk(), m = me(sc, side); libN(m); put(m, 'Danny Pink'); const a = put(m, 'Elvish Mystic'), b = put(m, 'Serra Angel'); const h0 = m.hand.length;
    addC(m, a, '+1/+1', 1); assert.equal(m.hand.length, h0 + 1, 'first counters on a'); addC(m, a, '+1/+1', 1); addC(m, a, 'flying', 1); assert.equal(m.hand.length, h0 + 1, 'not again for a this turn');
    addC(m, b, 'shield', 1); assert.equal(m.hand.length, h0 + 2, 'first counters on b: another card'); addC(m, b, '-1/-1', 1); assert.equal(m.hand.length, h0 + 2);
    (m.match || m).seq = ((m.match || m).seq || 0) + 1; addC(m, a, '+1/+1', 1); assert.equal(m.hand.length, h0 + 3, 'a new turn: a again');
    for (const o of foes(sc, m)) { const v = put(o, 'Serra Angel'); addC(o, v, '+1/+1', 1); } assert.equal(m.hand.length, h0 + 3, 'an opponent\'s creature does not draw for you');
  });
  T(`D Danny Pink: Danny himself counts, a creature that ENTERS with counters does not (${mn}, seat ${side}); it needs Danny on the battlefield`, () => {
    const sc = mk(), m = me(sc, side); libN(m); const x = put(m, 'Elvish Mystic'); const h0 = m.hand.length; addC(m, x, '+1/+1', 1); assert.equal(m.hand.length, h0, 'no Danny, no card');
    const d = put(m, 'Danny Pink'); addC(m, d, '+1/+1', 1); assert.equal(m.hand.length, h0 + 1, 'Danny himself');
    put(m, 'Elvish Mystic'); const sq = put(m, 'Squad Captain'); assert(sq.counters > 0); assert.equal(m.hand.length, h0 + 1, 'entering with counters is not putting them on it');
  });
}
T('D seated person: the draw asks nothing; the game with every default taken is the autopilot\'s', () => {
  const sc = duel(); libN(sc.g); put(sc.g, 'Danny Pink'); const a = put(sc.g, 'Elvish Mystic'); const h0 = sc.g.hand.length;
  const { qs } = seated(sc, gs => addC(gs[0], a, '+1/+1', 1)); assert.equal(sc.g.hand.length, h0 + 1); assert.deepEqual(qs.map(q => q.kind), []);
});
// ---- A: Arna Kennerud, Akki Battle Squad
const fight = who => { who.combatDone = false; const d0 = who.damage || 0; const ev = G.combat(who) || []; return { ev, dmg: (who.damage || 0) - d0 }; };
const ready = p => { p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
for (const [mn, mk, sides] of MODES) for (const side of sides) {
  T(`A Arna: an attacking modified creature doubles each kind of counter on it; an unmodified one, and Arna herself unmodified, do not (${mn}, seat ${side})`, () => {
    const sc = mk(), m = me(sc, side); put(m, 'Arna Kennerüd, Skycaptain'); const x = put(m, 'Elvish Mystic'); x.counters = 2; x.other = { shield: 1, flying: 1 }; const y = put(m, 'Serra Angel');
    for (const o of foes(sc, m)) { const v = put(o, 'Elvish Mystic'); v.counters = 1; }
    fight(m); assert.equal(x.counters, 4); assert.equal(x.other.shield, 2); assert.equal(x.other.flying, 2); assert.equal(y.counters || 0, 0, 'unmodified: no trigger'); assert.equal((m.battlefield.find(p => p.card.name.startsWith('Arna')).counters || 0), 0);
  });
  T(`A Arna: a token copy of each nontoken Equipment attached is created and attached; a token Equipment is not copied (${mn}, seat ${side})`, () => {
    const sc = mk(), m = me(sc, side); put(m, 'Arna Kennerüd, Skycaptain'); const x = put(m, 'Elvish Mystic'); const eq = put(m, 'Bonesplitter'); eq.attachedTo = x.iid; const tk = put(m, 'Bonesplitter'); tk.token = true; tk.attachedTo = x.iid;
    fight(m); const on = m.battlefield.filter(p => p.attachedTo === x.iid); assert.equal(on.length, 3, 'two real + one new token copy'); assert.equal(on.filter(p => p.token && p !== tk).length, 1, 'one new token copy of the nontoken Bonesplitter'); assert.equal(on.filter(p => p.card.name === 'Bonesplitter').length, 3);
  });
  T(`A Akki Battle Squad: modified attackers untap and there is one additional combat phase, where they hit again (${mn}, seat ${side})`, () => {
    const sc = mk(), m = me(sc, side); const ak = put(m, 'Akki Battle Squad'); const x = put(m, 'Elvish Mystic'); x.counters = 1; const base = fight((() => { const s2 = mk(), m2 = me(s2, side); put(m2, 'Akki Battle Squad'); put(m2, 'Elvish Mystic'); return m2; })()).dmg;
    const r = fight(m); assert.equal(r.ev.filter(e => e.type === 'note' && /Additional combat phase/.test(e.text || '')).length, 1, 'one extra combat from the trigger');
    assert.equal(r.dmg - base, 3, 'Mystic with its counter hits for 2 in each combat (4) against 1 once (1)');
  });
  T(`A Akki Battle Squad: no modified creature attacking: no extra combat (${mn}, seat ${side})`, () => {
    const sc = mk(), m = me(sc, side); put(m, 'Akki Battle Squad'); put(m, 'Serra Angel'); const r = fight(m); assert.equal(r.ev.filter(e => /Additional combat phase/.test(e.text || '')).length, 0);
  });
}
T('A seated person: attacking with the defaults is the autopilot\'s combat (Arna doubles, no extra sheet)', () => {
  const mkS = () => { const sc = duel(); put(sc.g, 'Arna Kennerüd, Skycaptain'); const x = put(sc.g, 'Elvish Mystic'); x.counters = 3; sc.x = x; return sc; };
  const a = mkS(); fight(a.g); const b = mkS(); const { qs } = seated(b, gs => fight(gs[0])); assert.equal(b.x.counters, a.x.counters); assert.equal(b.x.counters, 6); assert.deepEqual(qs.filter(q => /doubl|counter/i.test(q.title || '')), []);
});
// ---- H: Hidetsugu Consumes All // Vessel of the All-Consuming
const VES = 'Hidetsugu Consumes All // Vessel of the All-Consuming';
const vessel = who => { const p = G.enterWithTriggers(who, { iid: who.nextIid++, card: by(VES).a.backCard }, {}, []); p.tapped = false; p.sick = false; p.enteredTurn = 1; return p; };
const lost = (sc, m) => sc.games ? sc.games.some(x => x.dead) : sc.b ? (m.match && m.match.winner === m.pid) : m.killTurn != null;
T('H the Saga turns into the Vessel on chapter III, and the Vessel reads both damage lines', () => {
  const sc = goldfish(), m = sc.g; libN(m); const sg = put(m, VES); sg.lore = 2; m.battlefield = [sg]; G.playTurn(m);
  assert.deepEqual(m.battlefield.filter(p => /Vessel/.test(p.card.name)).map(p => p.card.name), ['Vessel of the All-Consuming']);
  assert(m.battlefield.find(p => /Vessel/.test(p.card.name)).card.a.r404Hid);
});
for (const [mn, mk, sides] of MODES) for (const side of sides) {
  T(`H Vessel: combat damage to the player puts a +1/+1 counter on it, once per damage event (${mn}, seat ${side})`, () => {
    const sc = mk(), m = me(sc, side), v = vessel(m); fight(m); assert.equal(v.counters, 1);
  });
  T(`H Vessel: 10 or more damage to one player in a turn: they lose the game; 9 does not, and the next turn starts again (${mn}, seat ${side})`, () => {
    const a = mk(), m = me(a, side), v = vessel(m); v.counters = 7; fight(m); assert(lost(a, m), 'ten damage in one hit');
    if (a.games) assert(a.games.filter(x => x.dead).length === 1 && !a.games[0].dead, 'exactly one player, the damaged one, is out of the pod');
    const b = mk(), m2 = me(b, side), v2 = vessel(m2); v2.counters = 6; fight(m2); assert(!lost(b, m2), 'nine damage'); assert.equal(v2.counters, 7);
    G.damageOpp(m2, 1, [], v2); assert(lost(b, m2), 'nine in combat + one noncombat from the Vessel = ten this turn');
    const c = mk(), m3 = me(c, side), v3 = vessel(m3); v3.counters = 6; fight(m3); (m3.match || m3).seq = ((m3.match || m3).seq || 0) + 1; G.damageOpp(m3, 1, [], v3); assert(!lost(c, m3), 'the total starts again on a new turn');
  });
  if (mn !== 'goldfish') T(`H Vessel: noncombat damage to a creature (it fights) also puts a counter on it; a spell's damage to the player has no Vessel source (${mn}, seat ${side})`, () => {
    const sc = mk(), m = me(sc, side), v = vessel(m); const tgt = put(m.opp || foes(sc, m)[0], 'Elvish Mystic'); G.applyEffects(m, [{ type: 'fight', selfFight: true }], v, [], null); assert(!m.opp.battlefield.includes(tgt) || m.opp.battlefield.some(q => q.dmg), 'the fight happened'); assert.equal(v.counters, 1);
    G.damageOpp(m, 2, [], null); assert.equal(v.counters, 1, 'a spell\'s damage has no Vessel source');
  });
}
T('H Vessel blocked: damage to the blocker and a trampling excess to the player is ONE damage event (one counter); dealt-to-a-blocker alone counts too (Duel)', () => {
  for (const [lbl, blk, trample] of [['a 4/4 blocker, the Vessel (6/6) survives', 'Serra Angel', true], ['chump blocker, trample excess', 'Elvish Mystic', true]]) {
    const sc = duel(), m = sc.g, v = vessel(m); v.counters = 2; const bl = put(sc.b, blk); sc.b.forcedBlocks = { [v.iid]: [bl.iid] }; m.forceAttackers = [v.iid]; fight(m); m.forceAttackers = null; sc.b.forcedBlocks = null;
    assert.equal(v.counters, 3, lbl); if (trample) assert.equal(sc.b.life < 40, true, 'the excess trampled over: ' + sc.b.life);
  }
});
T('H seated person: attacking with every default is the autopilot\'s game: the counter, and the lose-the-game line, ask nothing', () => {
  const mkS = () => { const sc = duel(); const v = vessel(sc.g); v.counters = 7; sc.v = v; return sc; };
  const a = mkS(); fight(a.g); const b = mkS(); const { qs } = seated(b, gs => fight(gs[0])); assert(lost(a, a.g) && lost(b, b.g)); assert.equal(b.v.counters, a.v.counters); assert.deepEqual(qs.filter(q => /Vessel|Hidetsugu/.test(q.title || '')), []);
});
// ---- B: bolster, and the counter-aware leave triggers
for (const [mn, mk, sides] of MODES) for (const side of sides) {
  T(`B Elite Scaleguard: bolster 2 puts two +1/+1 counters on the creature with the least toughness you control (${mn}, seat ${side}); an opponent's smaller creature is not a candidate`, () => {
    const sc = mk(), m = me(sc, side); const lo = put(m, 'Elvish Mystic'), hi = put(m, 'Serra Angel'); for (const o of foes(sc, m)) put(o, 'Elvish Mystic');
    put(m, 'Elite Scaleguard'); assert.equal(lo.counters, 2); assert.equal(hi.counters || 0, 0);
  });
  T(`B Anafenza, Kin-Tree Spirit: bolster 1 as another nontoken creature enters, never for itself or a token or an opponent's creature (${mn}, seat ${side})`, () => {
    const sc = mk(), m = me(sc, side); const an = put(m, 'Anafenza, Kin-Tree Spirit'); assert.equal(an.counters || 0, 0, 'not for itself');
    const x = put(m, 'Elvish Mystic'); assert.equal(x.counters, 1, 'the Mystic (toughness 1) is the least-toughness creature, Anafenza is not'); assert.equal(an.counters || 0, 0);
    const tot = () => (x.counters || 0) + (an.counters || 0), y = put(m, 'Serra Angel'); assert.equal(tot(), 2, 'the Mystic and Anafenza are both 2 toughness now: one of them got it'); assert.equal(y.counters || 0, 0);
    put(m, 'Serra Angel', { token: true }); assert.equal(tot(), 2, 'a token entering does not trigger');
    for (const o of foes(sc, m)) put(o, 'Serra Angel'); assert.equal(tot(), 2, 'an opponent\'s creature does not');
  });
}
T('B seated person: a tie for the least toughness asks which creature (only the tied ones); no tie asks nothing', () => {
  const sc = duel(); const a = put(sc.g, 'Elvish Mystic'), b = put(sc.g, 'Llanowar Elves'), big = put(sc.g, 'Serra Angel'); const inst = hand(sc.g, 'Elite Scaleguard'); lands(sc.g, 1);
  const { qs } = seated(sc, gs => castH(gs[0], inst)); const q = qs.find(x => x.what === 'bolster'); assert(q, 'no bolster sheet: ' + qs.map(x => x.kind + ':' + x.what).join(',')); assert.deepEqual(q.options.map(o => o.card.name).sort(), ['Elvish Mystic', 'Llanowar Elves']);
  assert.equal((a.counters || 0) + (b.counters || 0), 2); assert.equal(big.counters || 0, 0);
  const s2 = duel(); put(s2.g, 'Elvish Mystic'); lands(s2.g, 1); const i2 = hand(s2.g, 'Elite Scaleguard'); const r2 = seated(s2, gs => castH(gs[0], i2)); assert(!r2.qs.some(x => x.what === 'bolster'), 'a single least-toughness creature: nothing to ask');
});
for (const [mn, mk, sides] of MODES) for (const side of sides) {
  T(`B Nikara: another creature of yours with a counter leaves: draw a card and lose 1 life; none without counters, none for an opponent's (${mn}, seat ${side})`, () => {
    const sc = mk(), m = me(sc, side); libN(m); put(m, 'Nikara, Lair Scavenger'); const plain = put(m, 'Elvish Mystic'), ctr = put(m, 'Serra Angel'); ctr.other = { shield: 1 }; const h0 = m.hand.length, l0 = m.life;
    kill(m, plain); assert.equal(m.hand.length, h0); const l1 = m.life; kill(m, ctr); assert.equal(m.hand.length, h0 + 1); assert.equal(m.life, l1 - 1);
    for (const o of foes(sc, m)) { const v = put(o, 'Serra Angel'); v.counters = 1; kill(o, v); } assert.equal(m.hand.length, h0 + 1);
  });
  T(`B Alharu: a nontoken creature of yours with a +1/+1 counter dies (itself included): a 1/1 flying Spirit; not a token, not without a +1/+1 counter, not an opponent's (${mn}, seat ${side})`, () => {
    const sc = mk(), m = me(sc, side); const al = put(m, 'Alharu, Solemn Ritualist'); const spirits = () => m.battlefield.filter(p => p.card.name === 'Spirit').length;
    const a = put(m, 'Elvish Mystic'); kill(m, a); assert.equal(spirits(), 0, 'no counter'); const b = put(m, 'Elvish Mystic'); b.counters = 1; kill(m, b); assert.equal(spirits(), 1);
    const t = put(m, 'Elvish Mystic'); t.token = true; t.counters = 1; kill(m, t); assert.equal(spirits(), 1, 'a token does not count');
    for (const o of foes(sc, m)) { const v = put(o, 'Serra Angel'); v.counters = 1; kill(o, v); } assert.equal(spirits(), 1);
    al.counters = 1; kill(m, al); assert.equal(spirits(), 2, 'Alharu itself with a +1/+1 counter');
  });
  T(`B Ich-Tekik: an artifact of any player goes to a graveyard: a counter on it and on each Golem you control (${mn}, seat ${side})`, () => {
    const sc = mk(), m = me(sc, side); const ich = put(m, 'Ich-Tekik, Salvage Splicer'); const golem = m.battlefield.find(p => /Golem/.test(p.card.type_line || '')); assert(golem, 'the Golem token'); const c0 = ich.counters || 0, g0 = golem.counters || 0;
    kill(m, put(m, 'Mind Stone')); assert.equal(ich.counters, c0 + 1); assert.equal(golem.counters, g0 + 1);
    for (const o of foes(sc, m)) { kill(o, put(o, 'Mind Stone')); } assert.equal(ich.counters, c0 + 1 + foes(sc, m).length, 'an opponent\'s artifact counts too');
    kill(m, put(m, 'Elvish Mystic')); assert.equal(ich.counters, c0 + 1 + foes(sc, m).length, 'a creature that is not an artifact does not');
  });
}
T('B seated person: these triggers ask nothing', () => {
  const sc = duel(); libN(sc.g); put(sc.g, 'Nikara, Lair Scavenger'); const c = put(sc.g, 'Serra Angel'); c.counters = 1; const h0 = sc.g.hand.length;
  const { qs } = seated(sc, gs => kill(gs[0], c)); assert.equal(sc.g.hand.length, h0 + 1); assert.deepEqual(qs.map(q => q.kind), []);
});
T('L Duel autopilot vs autopilot plays whole games with these cards without throwing', () => {
  for (let s = 1; s <= 6; s++) { const a = G.newGame(deck, O, s), b = G.newGame(deck, O, s + 50); G.linkMatch(a, b); for (let t = 0; t < 12; t++) { try { G.playTurn(a); G.playTurn(b); } catch (e) { throw e; } } }
});
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
