// R4-05: planeswalker attacks. One subsystem: the autopilot may attack a planeswalker when it is worth it, combat damage to it removes loyalty,
// "whenever a creature attacks you or a planeswalker you control" (Thantis, Search the Premises, Isperia, Sarkhan the Masterless) fires for attacks on
// your planeswalkers too, and a seated defender's block sheet knows which planeswalker each attacker goes at (a.attackPw / the declare event's `pws`).
// Modes: Practice + goldfish (no opponent: the autopilot plays whole games with these cards), Duel autopilot in both seats, Duel with a seated person
// (every default == the autopilot), Pod of four (each opponent), Remote (two devices).
const assert = require('node:assert/strict');
const G = require(process.env.ICEYFISH_SIM || '../../goldfish/static/sim.js');
const L = require('../../tools/engine/lib.js');
const D = require('../../goldfish/static/decide.js');
const get = (n, q) => { const c = L.db().byName.get(n); assert(c, 'missing card ' + n); return Object.assign({}, c, { qty: q || 1 }); };
const NAMES = ['Plains', 'Mountain', 'Island', 'Forest', 'Serra Angel', 'Elvish Mystic', 'Shivan Dragon', 'Jace Beleren', 'Chandra, Torch of Defiance', 'Sarkhan the Masterless', 'Thantis, the Warweaver', 'Search the Premises', 'Isperia, Supreme Judge', 'Baneslayer Angel', 'Wurmcoil Engine', 'Lightning Bolt', 'Thraben Inspector', 'Giant Growth', 'Liliana of the Veil'];
const deck = G.buildDeck(NAMES.map(n => get(n, /^(Island|Mountain|Plains|Forest)$/.test(n) ? 20 : 1)), []);
const by = n => deck.unique.find(c => c.name === n);
const O = { turns: 10, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
let pass = 0, fail = 0;
const T = (name, run) => { try { run(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.error('FAIL ' + name + ': ' + e.message); } };
const bare = g => { g.turn = 6; for (const z of ['hand', 'library', 'battlefield', 'graveyard', 'exile', 'command']) g[z] = []; return g; };
const put = (who, n, o) => { const p = G.enterWithTriggers(who, { iid: who.nextIid++, card: by(n) }, o || {}, []); p.tapped = false; p.sick = false; p.enteredTurn = 1; return p; };
const lib = who => { who.library = Array.from({ length: 8 }, () => ({ iid: who.nextIid++, card: by('Plains') })); };
const duel = () => { const g = bare(G.newGame(deck, O, 5)), b = bare(G.newGame(deck, O, 6)); G.linkMatch(g, b); lib(g); lib(b); return { g, b, games: [g, b], others: [b] }; };
const pod = () => { const P = G.newPod([0, 1, 2, 3].map(() => deck), [O, O, O, O], 7, ['A', 'B', 'C', 'D'], 0); P.games.forEach(bare); P.games.forEach(lib); return { g: P.games[0], others: P.games.slice(1), games: P.games }; };
const goldfish = () => ({ g: bare(G.newGame(deck, O, 5)), others: [] });
const bf = (g, n) => g.battlefield.filter(p => p.card.name === n);
const C = p => p.counters || 0;
const seated = (sc, pid, run) => { const qs = []; D.seat(sc.games[pid]); const ev = D.resolveSync(sc.games, pid === 0 ? 1 : 0, run, q => { qs.push(q); return 'auto'; }); return { qs, ev }; };
// the attacker (att) has two Serra Angels, the defender (me) a Jace Beleren with 3 loyalty and no blockers; att's player is at 40, so it is not a race
const scene = (att, me) => { att.opp = me; me.opp = att; const angels = [put(att, 'Serra Angel'), put(att, 'Serra Angel')]; const jace = put(me, 'Jace Beleren'); me.life = 40; return { angels, jace }; };

// ---- A: the autopilot attacks the planeswalker it can kill; the rest of the attack goes at the player
for (const mk of [duel, pod]) for (const side of mk === duel ? [0, 1] : [0, 1, 2]) {
  T(`A ${mk.name} seat ${side}: two Serra Angels, Jace (3) unblocked: one Angel kills Jace, the other hits the player`, () => {
    const sc = mk(), att = mk === duel ? (side ? sc.g : sc.b) : sc.g, me = mk === duel ? (side ? sc.b : sc.g) : sc.others[side];
    const s = scene(att, me); const ev = G.combat(att, []);
    assert(!me.battlefield.includes(s.jace), 'Jace is dead'); assert(me.graveyard.some(i => i.card.name === 'Jace Beleren'), 'Jace is in the graveyard');
    assert.equal(me.life, 36, 'only one Angel went at the player'); const d = ev.find(e => e.type === 'declare'); assert.equal(d.pws.length, 1, 'the declare event names the planeswalker attack'); assert.equal(d.pws[0].pw, s.jace);
    assert(ev.some(e => e.type === 'note' && /deals 4 combat damage to Jace Beleren \(0 loyalty left\)/.test(e.text)), 'the log says it');
    assert(s.angels.every(a => a.attackPw == null), 'attackPw is cleared after combat');
  });
}
T('A conservative: the player is in range of lethal (open power >= life) -> every attacker goes at the player and Jace lives', () => {
  const sc = duel(), s = scene(sc.b, sc.g); sc.g.life = 8; G.combat(sc.b, []); assert(sc.g.life <= 0 || sc.g.dead, 'lethal went at the player'); assert.equal(s.jace.loyalty, 3);
});
T('A conservative: a close race (life <= 2 x the open power) -> all at the player; a walker it cannot kill (loyalty 5 > one Angel, but both = 8 still ok) is judged by the blocks', () => {
  const sc = duel(), s = scene(sc.b, sc.g); sc.g.life = 15; G.combat(sc.b, []); assert.equal(sc.g.life, 7); assert.equal(s.jace.loyalty, 3, 'the race is on: Jace untouched');
  const sc2 = duel(), t = scene(sc2.b, sc2.g); const ch = put(sc2.g, 'Chandra, Torch of Defiance'); G.combat(sc2.b, []); assert(!sc2.g.battlefield.includes(t.jace) || !sc2.g.battlefield.includes(ch), 'a walker dies when there is room');
});
T('A conservative: blockers that stop the attack leave nothing to kill the planeswalker -> nothing is diverted', () => {
  const sc = duel(), s = scene(sc.b, sc.g); put(sc.g, 'Baneslayer Angel'); put(sc.g, 'Baneslayer Angel'); G.combat(sc.b, []); assert.equal(s.jace.loyalty, 3);
});
T('A a seated attacker (a person) is asked once per planeswalker (default == the autopilot: Jace dies); declining sends everything at the player; a goldfish has no planeswalker to attack', () => {
  const sc = duel(), s = scene(sc.b, sc.g); D.seat(sc.b); const qs = []; D.resolveSync(sc.games, 1, gs => G.combat(gs[1], []), q => { qs.push(q); return 'auto'; });
  assert(qs.some(q => q.kind === 'protect' && /^Attack Jace Beleren \(3 loyalty\) with Serra Angel/.test(q.options[0].name)), 'the question: ' + qs.map(q => q.kind + ':' + q.options)); assert(!sc.g.battlefield.includes(s.jace)); assert.equal(sc.g.life, 36);
  const sc2 = duel(), s2 = scene(sc2.b, sc2.g); D.seat(sc2.b); D.resolveSync(sc2.games, 1, gs => G.combat(gs[1], []), q => (q.kind === 'protect' && /^Attack Jace/.test(q.options[0].name) ? 'none' : 'auto')); assert.equal(s2.jace.loyalty, 3, 'declined'); assert.equal(sc2.g.life, 32, 'both Angels at the player');
  const gf = goldfish(); put(gf.g, 'Serra Angel'); G.combat(gf.g, []);
});

// ---- B: damage rules: trample over a chump goes to the planeswalker; lifelink; the planeswalker removed first leaves the attacker without damage
T('B Wurmcoil (lifelink) at Jace: the damage removes loyalty and gains life; the player is not "hit" (no hitters)', () => {
  const sc = duel(), att = sc.b, me = sc.g; att.opp = me; me.opp = att; const w = put(att, 'Wurmcoil Engine'); const j = put(me, 'Liliana of the Veil'); j.loyalty = 3; att.life = 10; me.life = 40; w.attackPw = j.iid;
  const r = G.combat(att, []); assert(!me.battlefield.includes(j)); assert.equal(att.life, 16, 'six lifelink damage'); assert.equal(me.life, 40);
});
T('B the planeswalker leaves before damage: the unblocked attacker deals no damage to the player', () => {
  const sc = duel(), att = sc.b, me = sc.g; att.opp = me; me.opp = att; put(att, 'Serra Angel'); const j = put(me, 'Jace Beleren'); me.life = 40;
  G.combat(att, []); assert.equal(me.life, 40, 'sent at Jace (3 loyalty): the Angel kills it and the player is not hit'); assert(!me.battlefield.includes(j));
});

// ---- C: the attack event
for (const mk of [duel, pod]) {
  T(`C ${mk.name}: Thantis and Search the Premises fire for attackers aimed at a planeswalker; attackedBy does not count a walker-only attack as an attack on the player`, () => {
    const sc = mk(), att = sc.g, me = sc.others[0]; const th = put(me, 'Thantis, the Warweaver'); put(me, 'Search the Premises'); const nb = me.battlefield.length; me.life = 40;
    att.opp = me; me.opp = att; const a1 = put(att, 'Serra Angel'), jace = put(me, 'Jace Beleren'); a1.attackPw = jace.iid; a1.mustAtk = att.turn;
    th.tapped = true; const ev = G.combat(att, []); assert.equal(C(th), 1, 'one attacker, one counter'); assert(me.battlefield.length - nb >= 1, 'a Clue');
    assert.equal(me.life, 40 - 4 * 0 - 0, 'life untouched'); assert.equal(G.attackedBy(att, att, me), false, 'attacked a planeswalker only');
  });
}
T('C Isperia: you may draw for a walker-only attack too (defaults == autopilot)', () => {
  const sc = duel(), att = sc.b, me = sc.g; put(me, 'Isperia, Supreme Judge'); att.opp = me; me.opp = att; const a1 = put(att, 'Serra Angel'), j = put(me, 'Jace Beleren'); a1.attackPw = j.iid; a1.mustAtk = att.turn; const h0 = me.hand.length; me.life = 40;
  G.combat(att, []); assert.equal(me.hand.length - h0, 1);
});

// ---- D: the seated defender: the preview names the planeswalker; every default plays the autopilot's game
T('D Duel with a seated defender: previewAttack marks the planeswalker each attacker goes at; taking every default == the autopilot game', () => {
  const run = seat => { const sc = duel(), s = scene(sc.b, sc.g); if (seat) D.seat(sc.g); let pv; if (seat) { pv = G.previewAttack(sc.b); pv.ids = pv.attackers.map(x => x.attackPw == null ? null : x.attackPw); } const out = seat ? seated(sc, 0, gs => G.combat(gs[1], [])) : { ev: G.combat(sc.b, []), qs: [] }; return { sc, s, pv, out }; };
  const a = run(false), b = run(true); assert.equal(a.sc.g.life, b.sc.g.life); assert.equal(a.sc.g.battlefield.length, b.sc.g.battlefield.length);
  assert(b.pv.ids.includes(b.s.jace.iid) && b.pv.ids.includes(null), 'the preview carries attackPw: one Angel at Jace, one at the player');
});

// ---- E: Sarkhan the Masterless
T('E Sarkhan: each Dragon you control deals 1 damage to a creature that attacks you or your planeswalker (the Angel is hit once per Dragon)', () => {
  const sc = duel(), att = sc.b, me = sc.g; att.opp = me; me.opp = att; put(me, 'Sarkhan the Masterless'); [put(me, 'Shivan Dragon'), put(me, 'Shivan Dragon')].forEach(x => { x.tapped = true; }); const jace = put(me, 'Jace Beleren'); me.life = 40;
  const a = put(att, 'Serra Angel'); a.mustAtk = att.turn; G.combat(att, []); assert.equal(a.dmg || 0, 2, 'two Dragons, two damage'); assert(att.battlefield.includes(a));
  const sc2 = duel(); put(sc2.g, 'Sarkhan the Masterless'); for (let i = 0; i < 4; i++) put(sc2.g, 'Shivan Dragon').tapped = true; sc2.g.life = 40; const x = put(sc2.b, 'Serra Angel'); x.mustAtk = sc2.b.turn; sc2.b.opp = sc2.g; sc2.g.opp = sc2.b; G.combat(sc2.b, []); assert(!sc2.b.battlefield.includes(x), 'four Dragons kill a 4/4 attacker');
});
T('E Sarkhan the Masterless is read in full: the attack trigger and the +1 (and the -3 token) are parsed, nothing ignored', () => { const a = by('Sarkhan the Masterless'); assert(a.a.pwDragonPing && a.a.attacksYouW, 'trigger'); assert(a.a.pwAbilities.some(x => x.fx.some(f => f.type === 'pwAnimateAll')), '+1'); assert(a.a.pwAbilities.length === 2, '+1 and -3'); });
T('E Sarkhan +1: each planeswalker you control is a 4/4 flying Dragon creature until end of turn and can attack; damage to it removes loyalty', () => {
  const sc = duel(), me = sc.g; me.opp = sc.b; sc.b.opp = me; const sk = put(me, 'Sarkhan the Masterless'), j = put(me, 'Jace Beleren'); sk.enteredTurn = 1;
  const ab = sk.card.a.pwAbilities.find(x => x.fx.some(f => f.type === 'pwAnimateAll')); assert(ab, 'the +1 is read'); G.applyEffects(me, ab.fx, sk, [], null);
  assert(G.isCreaturePerm(sk) && G.isCreaturePerm(j) && G.powerOf(me, sk) === 4 && G.hasKw(me, j, 'flying')); const a = put(sc.b, 'Serra Angel'); a.mustAtk = sc.b.turn; me.forcedBlocks = { [a.iid]: [sk.iid] }; G.combat(sc.b, []); me.forcedBlocks = null;
  assert.equal(sk.loyalty, 1, 'four damage to the animated walker removes four loyalty'); assert(!me.battlefield.includes(sk), 'and as a 4/4 it died');
});

// ---- F: Practice + goldfish: the autopilot plays whole games with these cards (no opponent: nothing to attack, nothing may break)
T('F goldfish / Practice: G.simulate plays whole games with Sarkhan, Jace, Chandra, Thantis, Search the Premises, Isperia without errors', () => {
  const d2 = G.buildDeck(['Sarkhan the Masterless', 'Jace Beleren', 'Chandra, Torch of Defiance', 'Thantis, the Warweaver', 'Search the Premises', 'Isperia, Supreme Judge', 'Shivan Dragon', 'Serra Angel', 'Mountain', 'Plains', 'Island'].map(n => get(n, /^(Island|Mountain|Plains)$/.test(n) ? 12 : 1)), []);
  const r = G.simulate(d2, Object.assign({}, O, { games: 20 }), 3); assert(r && (r.games || r.n || r.results || r), 'simulate returned');
});
// ---- G: a seated person defends in Duel and in Pod: the planeswalker each attacker goes at, then every default == the autopilot's game
T('G Pod with a seated defender: the autopilot attacker (seat 0) attacks the planeswalker of whichever opponent it faces; the defender answers no extra sheet, defaults == autopilot', () => {
  for (const side of [0, 1, 2]) {
    const mk = seat => { const sc = pod(), me = sc.others[side], s = scene(sc.g, me); if (seat) D.seat(me); return { sc, me, s }; };
    const a = mk(false); G.combat(a.sc.g, []); const b = mk(true); const pv = G.previewAttack(b.sc.g); const ids = pv.attackers.map(x => x.attackPw == null ? null : x.attackPw); D.resolveSync(b.sc.games, 0, gs => G.combat(gs[0], []), q => 'auto');
    assert.equal(a.me.life, b.me.life); assert.equal(a.me.battlefield.length, b.me.battlefield.length); assert(ids.includes(b.s.jace.iid), 'preview names Jace');
  }
});
// ---- H: Remote, two devices: the defender's device and the attacker's device reach the same table; the walker dies on both
async function remote(build, run, answer, pids) {
  const devs = pids.map(() => build()); devs.forEach(d => pids.forEach(p => D.seat(d.gs[p])));          // only the two people are seated: the autopilot seats around the table are not
  const wire = {}, waiting = {}; pids.forEach(p => { wire[p] = []; waiting[p] = null; }); const log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = async k => { const me = pids[k], d = devs[k]; return D.resolveSeats(d.gs, pids, gs => run(gs, d), async q => { if (k === 0) log.push(q.seat + ':' + q.kind + (q.what ? '/' + q.what : ''));
    if (q.seat === me) { const pick = answer(q); give(q.seat, { sig: q.sig, pick }); return pick; } const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = q.kind; return 'auto'; } return a.pick; }); };
  const res = await Promise.race([Promise.all(pids.map((p, k) => one(k))), new Promise(r => setTimeout(() => { out.hang = true; r('hang'); }, 4000))]);
  return Object.assign(out, { log, devs, res, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
(async () => {
  try {
    const build = () => { const P = G.newPod([0, 1, 2, 3].map(() => deck), [O, O, O, O], 7, ['A', 'B', 'C', 'D'], 0); P.games.forEach(bare); P.games.forEach(lib); const g = P.games[0]; const s = scene(P.games[2], g); put(g, 'Isperia, Supreme Judge'); return { gs: P.games, g, s }; };          // two people (seats 0 and 1) and two autopilots; autopilot seat 2 attacks person 0
    const r = await remote(build, gs => G.combat(gs[2], []), q => 'auto', [0, 1]);
    assert(!r.hang && !r.desync, 'hang/desync ' + r.hang + ' ' + r.desync); assert(r.same, 'both devices end equal');
    for (const d of r.devs) { assert(!d.gs[0].battlefield.some(p => p.card.name === 'Jace Beleren'), 'Jace died on both devices'); assert.equal(d.gs[0].life, 36); assert.equal(d.gs[0].hand.length, 2, 'Isperia drew for both attackers'); }
    assert(r.log.some(x => /^0:(protect|may)/.test(x)), 'the Isperia question goes to the defender (seat 0): ' + r.log.join(','));
    pass++; console.log('PASS H Remote: a planeswalker attack by an autopilot seat plays out identically on both devices; the defender gets the Isperia question');
  } catch (e) { fail++; console.error('FAIL H Remote: ' + e.message); }
  console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
