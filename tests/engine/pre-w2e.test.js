// pre-w2e: six-mode checks for the precon wave 2 cards arm-for-battle + token-triumph (PRE-W2E). One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Each card's SPEC.pre / after play its scene in every mode and SPEC.expect checks what it left. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/pre-w2e.test.js --strict
const X = require('./ct51-lib.js')(["Blazing Sunsteel", "Condemn", "Devouring Light", "Karametra's Favor", "Master Warcraft", "On Serra's Wings", "Presence of Gond", "Relic Seeker", "Slate of Ancestry", "Sylvan Reclamation", "Tiana, Ship's Caretaker", "Trostani Discordant", "Bonesplitter", "Memnite", "Mind Stone", "Sol Ring", "Rhystic Study", "Plains"]);
const { G, D, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const SPEC = {};
// SPEC.pre(g) runs before the cast, .after(g, r) after it (the scene), .expect reads the facts the scene recorded (fact(g)) for that game; .board(g, o) adds to the standard board
const castWith = (g, n) => { const sp = SPEC[n]; if (sp && sp.pre) sp.pre(g); const r = X.cast(g, n, true); if (sp && sp.after) sp.after(g, r); return r; };
const cast = castWith;
const FACTS = new WeakMap(); let lastFact = null; const fact = g => { let f = FACTS.get(g); if (!f) FACTS.set(g, f = {}); lastFact = f; return f; };
const safe = o => { try { return JSON.stringify(o, (k, v) => v && typeof v === 'object' && (v.battlefield || v.card) ? '#' + (v.pid != null ? 'game' + v.pid : v.card && v.card.name) : v).slice(0, 400); } catch (e) { return 'unprintable'; } };
const check = (n, ok, d) => X.check(n, ok, d !== undefined ? d : !ok && lastFact ? safe(lastFact) : undefined);
const find = (g, n) => g.battlefield.find(p => p.card.name === n), pw = (g, p) => G.powerOf(g, p) + '/' + G.toughnessOf(g, p);
const foes = g => g.match && g.match.players ? g.match.players.filter(x => x !== g && !x.dead) : g.opp ? [g.opp] : [];
const isC = q => /Creature/.test(q.card.type_line || '');
const names = zone => zone.map(p => (p.card || p).name).join();
// the caster g gets lands, a Llanowar Elves; the opponent o two creatures (two legal targets); the card's SPEC.board adds more
const board = (g, o, card) => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); putOn(o, 'Serra Angel'); putOn(o, 'Wurmcoil Engine'); if (card && SPEC[card] && SPEC[card].board) SPEC[card].board(g, o); g.activeTurn = true; };
const mkRemote = (card, s) => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; board(gs[s], gs[1 - s], card); gs[1 - s].activeTurn = false; return { gs }; };
const REMOTE = [];
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const shown = { 0: [], 1: [] }, wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async qq => {
    if (k === 0) log.push(qq.seat + ':' + qq.kind);
    if (qq.seat === k) shown[k].push({ kind: qq.kind, names: (qq.options || []).map(o => String(o && o.card ? o.card.name : o && o.name || o)) });          // only the asking device presents the sheet
    if (qq.seat === k) { const pick = answer(qq); give(qq.seat, { sig: qq.sig, pick }); return pick; }
    const a = await take(qq.seat); if (a.sig !== qq.sig) { out.desync = out.desync || qq.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, shown, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}

// ---- the six-mode suite of one card. S: { board, pre, after, expect, practice, kinds: the question kinds a seated person gets (['target']...), cancel: kind of the cast-time pick or a reason string, remote: 'why n/a' when no question reaches a seat }
function suite(C, S) {
  SPEC[C] = S; const exp = (g, os, mode, s) => S.expect(g, os, mode, s);
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 3, 'Plains'); lands(g, 2, 'Forest'); lands(g, 2, 'Mountain'); lands(g, 2, 'Swamp'); (S.practice || (gg => cast(gg, C)))(g); check(`${C} [Practice]: ${S.practiceWhat || 'cast with no opponent, no throw, and the result'}`, exp(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, exp(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, exp(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && (!S.kinds || S.kinds.every(k => qs.some(x => x.d.kind === k))), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    if (S.cancelPay) {          // an Aura chooses what it enchants as it resolves (the engine's rule for every friendly Aura, deckverify-3): the first question of the cast (how to pay) carries Cancel
      const t = duel(); board(t.a, t.b, C); if (S.pre) S.pre(t.a); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null; const before = D.dump([t.a, t.b]);
      const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (n++ === 0 && qq.cancel) { asked = qq.kind; return 'cancel'; } return 'auto'; });
      check(`${C} [Duel seated] Cancel: the first question of the cast (${asked}) carries Cancel; cancelling backs the cast out (card back in hand, nothing attached or resolved; Auras choose their host as they resolve)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C) && !X.has(t.a, i) && !t.a.battlefield.some(p => p.card.name === C), 'asked ' + asked + ' result ' + String(r));
    } else if (S.cancel && typeof S.cancel === 'string' && S.cancel.length < 12) {
      const t = duel(); board(t.a, t.b, C); if (S.pre) S.pre(t.a); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let n = 0, asked = null;
      const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (qq.kind !== S.cancel) return 'auto'; if (n++ === 0 && qq.cancel) { asked = qq.kind; return 'cancel'; } return 'auto'; });
      check(`${C} [Duel seated] Cancel: the ${S.cancel} pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing resolved)`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C) && !X.has(t.a, i), 'asked ' + asked + ' result ' + String(r));
    } else na(`${C} [Duel seated] Cancel`, S.cancel || 'the card asks no cast-time question');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: all three opponents (not only the nearest) are handled`, exp(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  if (S.remote) na(`${C} [Remote]`, S.remote);
  else for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      let n = 0; const K = S.kinds[0];
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (qq.kind !== K) return 'auto'; if (S.answerAll) return S.answerAll(qq, s); return n++ === 0 ? (S.pickOf ? S.pickOf(qq, s) : Math.min(s, Math.max(0, (qq.options || []).length - 1))) : 'auto'; });
      const done = gs => exp(gs[s], [gs[1 - s]], 'remote', s);
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':' + K);
      if (process.env.DBG && !ok) console.log('DBG', C, s, r.same, r.desync, r.hang, done(r.devs[0].gs), done(r.devs[1].gs), r.log.join(' '), safe(fact(r.devs[0].gs[s])), safe(fact(r.devs[1].gs[s])));
      check(`${C} [Remote s${s}]: a question reaches seat ${s} (${s}:${K}), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Blazing Sunsteel: Equipment; +1/+0 for each opponent; equipped creature dealt damage: that much to any target (a target question at equip and at the damage)
suite("Blazing Sunsteel", {
  kinds: ['target'], cancel: 'a permanent spell asks nothing as it is cast: the equip target and the damage target are chosen when the abilities happen',
  board: g => { putOn(g, 'Memnite'); }, practice: g => { putOn(g, 'Llanowar Elves'); putOn(g, 'Memnite'); cast(g, "Blazing Sunsteel"); }, practiceWhat: 'equipped (no opponent: +0/+0), it is dealt damage and nothing throws',
  after(g) {
    const C = "Blazing Sunsteel", f = fact(g), sw = find(g, C), fs = foes(g); f.opps = fs.length;
    const m = G.abilityMenu(g, sw), k = m.findIndex(x => /equip/i.test(x.label)); f.eqOk = k >= 0 && m[k].ok; if (f.eqOk) G.useAbility(g, sw, k);
    const h = g.battlefield.find(p => p.iid === sw.attachedTo); f.host = h ? h.card.name : null; f.pw = h ? pw(g, h) : null;
    const snap = () => JSON.stringify(fs.map(o => [o.life, o.battlefield.filter(isC).map(q => q.card.name + (q.dmg || 0)).join()]));
    if (h) { f.before = snap(); const ev = []; G.hurtCreature(g, h, 2, fs[0] || g, fs[0] ? fs[0].battlefield.find(isC) : h, ev); G.sba(g, ev); G.flushLeaves(g, ev); f.after = snap(); f.log = ev.some(e => /Blazing Sunsteel/.test(e.text || '')) || !fs.length; }
  },
  expect: (g, os) => { const f = fact(g), b = f.host && X.by(f.host).a; return !!f.eqOk && !!b && f.pw === (b.power + os.length) + '/' + b.toughness && f.log && (!os.length || f.after !== f.before); },
});
// ---- On Serra's Wings: Aura; the creature is legendary, +1/+1, flying, vigilance, lifelink
suite("On Serra's Wings", {
  kinds: ['target'], cancelPay: true, board: g => { putOn(g, 'Memnite'); }, practice: g => { putOn(g, 'Llanowar Elves'); putOn(g, 'Memnite'); cast(g, "On Serra's Wings"); }, practiceWhat: 'the Aura goes on one of my creatures and its text works',
  after(g) { const C = "On Serra's Wings", f = fact(g), a = find(g, C), h = g.battlefield.find(p => p.iid === a.attachedTo); f.host = h ? h.card.name : null; if (h) { f.pw = pw(g, h); f.kw = ['flying', 'vigilance', 'lifelink'].every(k => G.hasKw(g, h, k)); f.leg = G.typesOf(g, h).supertypes.has('Legendary'); f.plain = ['Llanowar Elves', 'Memnite'].filter(n => n !== h.card.name).map(n => { const q = find(g, n); return q && !G.hasKw(g, q, 'lifelink') && !G.typesOf(g, q).supertypes.has('Legendary'); }); } },
  expect: g => { const f = fact(g); const b = f.host && X.by(f.host).a; return !!b && f.pw === (b.power + 1) + '/' + (b.toughness + 1) && f.kw && f.leg && f.plain.every(Boolean); },
});
// ---- Karametra's Favor: Aura; draw a card; the creature taps for one mana of any color
suite("Karametra's Favor", {
  kinds: ['target'], cancelPay: true, board: g => { putOn(g, 'Memnite'); }, practice: g => { putOn(g, 'Llanowar Elves'); putOn(g, 'Memnite'); cast(g, "Karametra's Favor"); }, practiceWhat: 'the Aura goes on one of my creatures and its text works',
  pre: g => { fact(g).h0 = g.hand.length; },
  after(g) {
    const C = "Karametra's Favor", f = fact(g), a = find(g, C), h = g.battlefield.find(p => p.iid === a.attachedTo); f.host = h ? h.card.name : null; f.drew = g.hand.length === f.h0 + 1;
    g.battlefield.forEach(p => { if (p.asLand) p.tapped = true; }); G.touch(g);
    f.blue = G.canPay({ generic: 0, pips: [['U']], x: 0 }, G.allUnits(g)); f.red = G.canPay({ generic: 0, pips: [['R']], x: 0 }, G.allUnits(g));          // only the Aura's creature can make mana now
    if (h) { f.before = G.allUnits(g).filter(u => u.src === h).length; h.tapped = true; G.touch(g); f.after = G.allUnits(g).filter(u => u.src === h).length; }
  },
  expect: g => { const f = fact(g); return !!f.host && f.drew && !!f.blue && !!f.red && f.before === 1 && f.after === 0; },
});
// ---- Presence of Gond: Aura; the creature has {T}: create a 1/1 Elf Warrior
suite("Presence of Gond", {
  kinds: ['target'], cancelPay: true, board: g => { putOn(g, 'Memnite'); }, practice: g => { putOn(g, 'Llanowar Elves'); putOn(g, 'Memnite'); cast(g, "Presence of Gond"); }, practiceWhat: 'the Aura goes on one of my creatures and its text works',
  after(g) {
    const C = "Presence of Gond", f = fact(g), a = find(g, C), h = g.battlefield.find(p => p.iid === a.attachedTo); f.host = h ? h.card.name : null;
    const m = G.abilityMenu(g, a), k = m.findIndex(x => /Elf Warrior/.test(x.label)); f.listed = k >= 0 && m[k].ok; const t0 = g.battlefield.filter(p => p.token).length;
    if (f.listed) G.useAbility(g, a, k); f.tokens = g.battlefield.filter(p => p.token && p.card.name === 'Elf Warrior').length - 0; f.tapped = !!h && h.tapped; f.pt = f.tokens ? pw(g, g.battlefield.find(p => p.card.name === 'Elf Warrior')) : null;
    const m2 = G.abilityMenu(g, a), k2 = m2.findIndex(x => /Elf Warrior/.test(x.label)); f.again = k2 >= 0 && m2[k2].ok;          // the creature is tapped: not twice
  },
  expect: g => { const f = fact(g); return !!f.host && f.listed && f.tokens === 1 && f.tapped && f.pt === '1/1' && !f.again; },
});

// ---- the attackers / blockers of the opponents, flagged as combat leaves them (Condemn, Devouring Light)
const flagAtk = (g, o) => { o.battlefield.forEach(p => { if (isC(p)) p.attacking = true; }); };
const snapFoes = g => foes(g).map(o => [o, o.life, o.battlefield.filter(isC).map(p => p.card.name)]);
// one opposing creature left the battlefield: [controller, name, life before] (or null)
const goneOf = f => { const out = []; for (const [o, l, ns] of f.fl) for (const n of ns) if (!o.battlefield.some(p => p.card.name === n)) out.push([o, n, l]); return out; };
const tough = n => X.by(n).a.toughness;
// ---- Condemn: put target attacking creature on the bottom of its owner's library; its controller gains life equal to its toughness
suite("Condemn", {
  kinds: ['target'], cancel: 'target', board: flagAtk,
  pre: g => { const f = fact(g); f.life0 = g.life; f.fl = snapFoes(g); },
  practice: g => { const e = putOn(g, 'Serra Angel'); e.attacking = true; cast(g, "Condemn"); }, practiceWhat: 'my own attacking creature is the only legal target: it goes to the bottom of my library and I gain life equal to its toughness',
  expect: (g, os, mode) => { const f = fact(g); if (!os.length) return !find(g, 'Serra Angel') && g.library[g.library.length - 1].card.name === 'Serra Angel' && g.life === f.life0 + 4;
    const gn = goneOf(f); return gn.length === 1 && gn.every(([o, n, l]) => o.library[o.library.length - 1].card.name === n && o.life === l + tough(n) && !o.graveyard.some(i => i.card.name === n) && !o.exile.some(i => i.card.name === n)); },
});
// Condemn answers an attack: the defending autopilot casts it at the attacker worth most (declare attackers); a seated defender is asked, picks any attacker or declines
const attackScene = (C, atkSide) => { const s = duel(), a = atkSide === 'a' ? s.a : s.b, d = atkSide === 'a' ? s.b : s.a; lands(d, 4, 'Plains'); const w = putOn(a, 'Wurmcoil Engine'); a.activeTurn = true; d.activeTurn = false; a.combatDone = false; const i = X.inst(d, C); d.hand.push(i); return { s, a, d, w, i }; };
for (const side of ['a', 'b']) T(`Condemn [Duel auto ${side}]`, () => { const { a, d, w, i } = attackScene("Condemn", side), l0 = a.life; G.combat(a);
  check(`Condemn [Duel auto ${side}]: the defending autopilot casts it on the attacking Wurmcoil Engine: it is on the bottom of its owner's library, its controller gains 6, nothing reaches the defender`, !X.has(a, w) && a.library[a.library.length - 1].card.name === 'Wurmcoil Engine' && a.life === l0 + 6 && d.life === 40 && X.inGy(d, "Condemn") && !d.hand.includes(i)); });
T(`Condemn [Duel seated] defender`, () => {
  const run = pick => { const { a, d, w, i } = attackScene("Condemn", 'a'); const qs = X.seated(d, (dd, q) => dd.kind === 'target' && dd.what === 'pre2eHit' ? (pick ? dd.options[0] : null) : undefined, () => G.combat(a)); return { a, d, w, i, qs }; };
  const y = run(true), n = run(false), q0 = y.qs.find(x => x.d.what === 'pre2eHit');
  check(`Condemn [Duel seated] defender: a seated defender is asked which attacker (only the attacking Wurmcoil Engine is listed); picking it casts Condemn, declining keeps it in hand and takes the hit`, !!q0 && q0.d.options.length === 1 && q0.d.options.every(o => o.attacking !== false) && !X.has(y.a, y.w) && X.inGy(y.d, "Condemn") && X.has(n.a, n.w) && n.d.hand.includes(n.i) && n.d.life === 34);
});
T(`Condemn [Pod with a person] sheet`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], "Condemn")); const hs = new Set(); X.seated(gs[0], (d, q) => { if (d.kind === 'target' && d.what === 'pre2eHit') (d.options || []).forEach(o => hs.add(gs.findIndex(x => x.battlefield.includes(o)))); }, () => cast(gs[0], "Condemn"));
  check(`Condemn [Pod with a person]: the target sheet lists attackers of all three opponents (seats ${[...hs].sort().join(',')})`, [1, 2, 3].every(k => hs.has(k))); });
T(`Condemn [Duel auto a] no attacker`, () => { const s = duel(); board(s.a, s.b); const i = X.inst(s.a, "Condemn"); s.a.hand.push(i); check(`Condemn [Duel auto a]: with no attacking creature it cannot be cast (castBlockWhy: ${G.castBlockWhy(s.a, i)})`, !!G.castBlockWhy(s.a, i)); });

// ---- Devouring Light: exile target attacking or blocking creature (convoke)
suite("Devouring Light", {
  kinds: ['target'], cancel: 'target', board: (g, o) => { const [a, b] = o.battlefield.filter(isC); a.attacking = true; b.blocking = a.iid; },
  pre: g => { const f = fact(g); f.fl = snapFoes(g); },
  practice: g => { const e = putOn(g, 'Serra Angel'); e.attacking = true; cast(g, "Devouring Light"); }, practiceWhat: 'my own attacking creature is the only legal target: it is exiled',
  expect: (g, os) => { const f = fact(g); if (!os.length) return !find(g, 'Serra Angel') && X.inEx(g, 'Serra Angel'); const gn = goneOf(f); return gn.length === 1 && gn.every(([o, n]) => o.exile.some(i => i.card.name === n) && !o.graveyard.some(i => i.card.name === n)); },
});
T(`Devouring Light [Duel auto a] convoke`, () => { const s = duel(), g = s.a; lands(g, 1, 'Plains'); const sa = putOn(g, 'Serra Angel'), mm = putOn(g, 'Memnite'); const w = putOn(s.b, 'Wurmcoil Engine'); w.attacking = true; g.activeTurn = true; g.combatDone = true; const i = X.inst(g, "Devouring Light"); g.hand.push(i);          // after combat: creatures that will not attack may convoke
  X.seated(g, undefined, () => { const ev = G.castCard(g, i, false) || []; G.flushLeaves(g, ev); });
  check(`Devouring Light [Duel auto a]: convoke: one Plains and two creatures (Serra Angel for {W}, Memnite for {1}) pay {1}{W}{W}; the attacker is exiled`, X.inEx(s.b, 'Wurmcoil Engine') && sa.tapped && mm.tapped && X.inGy(g, "Devouring Light")); });
T(`Devouring Light [Duel seated] blocker`, () => {          // a real combat: the defender blocks, the attacker (a seated person) answers after blockers with Devouring Light on the blocking creature
  const s = duel(), a = s.a, d = s.b; lands(a, 3, 'Plains'); a.activeTurn = true; d.activeTurn = false; const w = putOn(a, 'Wurmcoil Engine'), sa = putOn(d, 'Serra Angel'); const i = X.inst(a, "Devouring Light"); a.hand.push(i); d.forcedBlocks = { [w.iid]: [sa.iid] }; a.combatDone = false; a.forceAttackers = [w.iid];
  let listed = null; X.seated(a, (dd, q) => { if (dd.kind === 'priority') { const o = (dd.options || []).find(x => x.card && x.card.name === "Devouring Light"); return o && !X.inGy(a, "Devouring Light") ? o : undefined; } if (dd.kind === 'target' && dd.what === 'pre2eHit') { listed = dd.options.map(o => o.card.name + (o.attacking ? ':atk' : '') + (o.blocking ? ':blk' : '')); return dd.options.find(o => o.card.name === 'Serra Angel'); } }, () => G.combat(a));
  check(`Devouring Light [Duel seated]: after blockers the attacker exiles the blocking Serra Angel (the sheet lists ${listed})`, !!listed && X.inEx(d, 'Serra Angel') && !d.battlefield.some(p => p.blocking)); });

// ---- Sylvan Reclamation: exile up to two target artifacts and/or enchantments; basic landcycling {2}
suite("Sylvan Reclamation", {
  kinds: ['target'], cancel: 'target', board: (g, o) => { putOn(o, 'Sol Ring'); putOn(o, 'Mind Stone'); putOn(o, 'Rhystic Study'); },
  pre: g => { const f = fact(g); f.fl = foes(g).map(o => [o, o.battlefield.filter(p => p.card.a.isArtifact || p.card.a.isEnchantment).length]); f.own = g.battlefield.filter(p => p.card.a.isArtifact || p.card.a.isEnchantment).length; },
  practice: g => { putOn(g, 'Sol Ring'); putOn(g, 'Mind Stone'); putOn(g, 'Rhystic Study'); cast(g, "Sylvan Reclamation"); }, practiceWhat: 'with no opponent the table has no one to aim at (the engine\'s rule for every removal spell): nothing is exiled, the three permanents stay and the spell is spent, and the result',
  expect: (g, os) => { const f = fact(g); if (!os.length) return g.exile.length === 0 && X.inGy(g, 'Sylvan Reclamation') && g.battlefield.filter(p => p.card.a.isArtifact || p.card.a.isEnchantment).length === 3;
    return f.fl.reduce((t, [o, n]) => t + (n - o.battlefield.filter(p => p.card.a.isArtifact || p.card.a.isEnchantment).length), 0) === 2 && f.fl.every(([o]) => o.exile.every(i => i.card.a.isArtifact || i.card.a.isEnchantment)); },
});
T(`Sylvan Reclamation [Duel auto a] landcycling`, () => { const s = duel(), g = s.a; lands(g, 3, 'Island'); const i = X.inst(g, "Sylvan Reclamation"); g.hand.push(i); g.library.unshift(X.inst(g, 'Plains'));
  const ok0 = !!i.card.a.typecycle; const h0 = g.hand.length; if (ok0) G.landcycleCard(g, i, []);
  check(`Sylvan Reclamation [Duel auto a]: basic landcycling {2}: discard it from hand, search for a basic land card into hand (the hand ${h0}: the Reclamation out, a basic land in)`, ok0 && X.inGy(g, "Sylvan Reclamation") && g.hand.length === h0 && g.hand.some(x => x.card.a.isLand && /Basic/.test(x.card.type_line || ''))); });
T(`Sylvan Reclamation [Duel seated] landcycling`, () => { const s = duel(), g = s.a; lands(g, 3, 'Island'); const i = X.inst(g, "Sylvan Reclamation"); g.hand.push(i); g.library.unshift(X.inst(g, 'Plains'));
  const qs = X.seated(g, undefined, () => G.landcycleCard(g, i, []));
  check(`Sylvan Reclamation [Duel seated]: basic landcycling (the hand menu's action) asks only legal options (${qs.map(x => x.d.kind).join()}) and puts a basic land in hand`, legalQs(qs) && qs.some(x => x.d.kind === 'search') && g.hand.some(x => x.card.a.isLand && /Basic/.test(x.card.type_line || '')) && X.inGy(g, "Sylvan Reclamation")); });

// ---- Master Warcraft: you choose which creatures attack and how creatures block this turn (before attackers are declared)
// the caster's board: Wurmcoil Engine + Serra Angel (attackers); the opponent: two chump blockers and 14 life, so a normal defender would block
suite("Master Warcraft", {
  kinds: ['target'], cancel: 'a spell with no target or mode asks nothing as it is cast: the choices come at the declare attackers and declare blockers steps',
  board: (g, o) => { putOn(g, 'Wurmcoil Engine'); putOn(g, 'Serra Angel'); g.battlefield.filter(p => p.card.name === 'Llanowar Elves').forEach(p => { p.tapped = true; }); o.battlefield.filter(isC).forEach(p => { p.tapped = true; }); putOn(o, 'Memnite'); putOn(o, 'Llanowar Elves'); o.life = 14; },
  pre: g => { const f = fact(g); f.fl = foes(g).map(o => [o, o.life]); },
  after(g) { const f = fact(g); g.combatDone = false; const ev = G.combat(g); G.flushLeaves(g, ev); f.war = !!(g.match || g).warcraft; f.atk = g.battlefield.filter(p => p.attackedTurn === g.turn).map(p => p.card.name).sort().join(); f.blocks = ev.filter(e => /blocks/.test(e.text || '')).length; },
  expect: (g, os, mode) => { const f = fact(g); if (mode === 'pod') return f.war && f.blocks === 0; return f.war && f.blocks === 0 && f.fl.every(([o, l]) => o.battlefield.some(p => p.card.name === 'Memnite') && o.battlefield.some(p => p.card.name === 'Llanowar Elves') && o.life < l); },
  practice: g => { putOn(g, 'Serra Angel'); cast(g, "Master Warcraft"); }, practiceWhat: 'cast alone it opens the window (no opponent to block): no throw, and the result',
});
// the blocks without it, to show what the autopilot defender does with the same board
T(`Master Warcraft [Duel auto a] baseline`, () => { const s = duel(); SPEC["Master Warcraft"].board(s.a, s.b); s.a.activeTurn = true; s.a.combatDone = false; const ev = G.combat(s.a); const bl = ev.filter(e => /blocks/.test(e.text || '')).length;
  check(`Master Warcraft [Duel auto a]: without it the same defender blocks (${bl} blocks), so the Warcraft check above is a real change`, bl >= 1); });
T(`Master Warcraft [Duel auto b]`, () => { const s = duel(), a = s.a, d = s.b; lands(d, 4, 'Plains'); lands(d, 2, 'Mountain'); a.activeTurn = true; d.activeTurn = false; putOn(a, 'Wurmcoil Engine'); putOn(a, 'Serra Angel'); d.life = 12; const i = X.inst(d, "Master Warcraft"); d.hand.push(i); a.combatDone = false;
  const ev = G.combat(a); check(`Master Warcraft [Duel auto b]: the defending autopilot casts it before attackers are declared when the attack is big, and chooses that nothing attacks`, X.inGy(d, "Master Warcraft") && d.life === 12 && !a.battlefield.some(p => p.attackedTurn === a.turn) && (a.match || a).warcraft && ev.some(e => /choose which creatures attack/.test(e.text || ''))); });
T(`Master Warcraft [Duel seated] defender`, () => {          // a seated defender is asked before attackers are declared; the default (yes) is the autopilot's cast, so taking every default plays the autopilot's game
  const mk = () => { const s = duel(), a = s.a, d = s.b; lands(d, 4, 'Plains'); lands(d, 2, 'Mountain'); a.activeTurn = true; d.activeTurn = false; putOn(a, 'Wurmcoil Engine'); putOn(a, 'Serra Angel'); d.life = 12; d.hand.push(X.inst(d, "Master Warcraft")); a.combatDone = false; return s; };
  const p1 = mk(), p2 = mk(); G.combat(p1.a); const qs = X.seated(p2.b, undefined, () => G.combat(p2.a));
  check(`Master Warcraft [Duel seated]: a seated defender is asked first (${qs.map(x => x.d.kind).join()}); taking the default casts it and plays the autopilot's game`, qs.some(x => x.d.kind === 'protect') && legalQs(qs) && X.inGy(p2.b, "Master Warcraft") && dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  const p3 = mk(); X.seated(p3.b, (d) => (d.kind === 'protect' ? null : undefined), () => G.combat(p3.a));
  check(`Master Warcraft [Duel seated]: declining keeps it in hand and the attack goes through`, p3.b.hand.some(i => i.card.name === "Master Warcraft") && p3.b.life < 12); });
T(`Master Warcraft [Duel auto a] too late`, () => { const s = duel(), a = s.a; lands(a, 4, 'Plains'); lands(a, 2, 'Mountain'); a.activeTurn = true; const e = putOn(a, 'Serra Angel'); a.atkCountTurn = a.turn; const i = X.inst(a, "Master Warcraft"); a.hand.push(i); const before = G.castBlockWhy(a, i); a.atkCountTurn = null; const after = G.castBlockWhy(a, i);
  check(`Master Warcraft [Duel auto a]: only before attackers are declared (blocked once they were: ${before}; castable before)`, !!before && !after); });
T(`Master Warcraft [Duel seated] sheets`, () => {          // a seated caster chooses the attackers (a warAttack sheet: the creatures that can attack) and each blocker's attacker (a warBlock sheet per blocker); the defaults are the autopilot's: nothing attacks / nothing blocks
  const mk = () => { const s = duel(); SPEC["Master Warcraft"].board(s.a, s.b); s.a.activeTurn = true; s.a.combatDone = false; return s; };
  const p1 = mk(), p2 = mk(); X.cast(p1.a, "Master Warcraft", true); X.cast(p2.a, "Master Warcraft", true); G.combat(p1.a); const qs = X.seated(p2.a, undefined, () => G.combat(p2.a));
  check(`Master Warcraft [Duel seated]: the sheets are legal (${qs.map(x => x.d.what || x.d.kind).join()}) and a person who takes every default plays the autopilot's game`, legalQs(qs) && qs.some(x => x.d.what === 'warAttack') && dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  const q = mk(); X.cast(q.a, "Master Warcraft", true); const seen = []; X.seated(q.a, (d, qq) => { if (d.what === 'warAttack') { seen.push('A' + d.options.length); return d.options; } if (d.what === 'warBlock') { seen.push('B' + d.options.length); return d.options[0]; } }, () => G.combat(q.a));
  check(`Master Warcraft [Duel seated]: choosing every attacker sends them, and each of the defender's blockers is asked how it blocks (${seen.join()})`, seen[0] === 'A2' && seen.some(x => x[0] === 'B') && q.b.battlefield.filter(p => p.card.name === 'Memnite').length <= 1); });
T(`Master Warcraft [Pod with a person] choose`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], "Master Warcraft")); const g = gs[0]; X.cast(g, "Master Warcraft", true); g.combatDone = false; const seen = []; const qs = X.seated(g, (d) => { if (d.what === 'warAttack') { seen.push(d.options.length); return d.options; } if (d.what === 'warBlock') return null; }, () => { const ev = G.combat(g); seen.push('blocks' + ev.filter(e => /blocks/.test(e.text || '')).length); });
  check(`Master Warcraft [Pod with a person]: the caster sends every creature and the attacked opponent's creatures block nothing (${seen.join()}; the blockers are each asked how they block: ${qs.filter(x => x.d.what === 'warBlock').length})`, (g.match || g).warcraft && seen[0] === 2 && seen[seen.length - 1] === 'blocks0' && qs.filter(x => x.d.what === 'warBlock').length >= 2); });

// ---- Relic Seeker: renown 1; when it becomes renowned, you may search for an Equipment card
suite("Relic Seeker", {
  kinds: ['search'], cancel: 'a creature spell asks nothing as it is cast: the search question comes at combat damage', pickOf: (qq, s) => Math.min(s, Math.max(0, (qq.options || []).length - 1)),
  board: (g, o) => { o.battlefield.forEach(p => { p.tapped = true; }); g.library.unshift(X.inst(g, 'Blazing Sunsteel'), X.inst(g, 'Bonesplitter')); },
  after(g) { const f = fact(g), r = find(g, "Relic Seeker"); r.sick = false; f.h0 = g.hand.length; f.pw0 = pw(g, r); g.combatDone = false; const ev = G.combat(g); G.flushLeaves(g, ev); f.pw1 = pw(g, r); f.ren = !!r.renowned; f.eq = g.hand.filter(i => /Equipment/.test(i.card.type_line || '')).map(i => i.card.name);
    g.battlefield.forEach(p => { p.tapped = false; }); g.combatDone = false; r.attackedTurn = null; const ev2 = G.combat(g); f.pw2 = pw(g, r); f.eq2 = g.hand.filter(i => /Equipment/.test(i.card.type_line || '')).length; },
  expect: g => { const f = fact(g); return f.pw0 === '2/2' && f.pw1 === '3/3' && f.ren && f.eq.length === 1 && f.pw2 === '3/3' && f.eq2 === 1; },          // once: a renowned creature does not become renowned again
  pre: g => { g.library.unshift(X.inst(g, 'Blazing Sunsteel'), X.inst(g, 'Bonesplitter')); },
  practice: g => { const f = fact(g); g.library.unshift(X.inst(g, 'Blazing Sunsteel'), X.inst(g, 'Bonesplitter')); const r = putOn(g, "Relic Seeker"); f.pw0 = pw(g, r); g.combatDone = false; const ev = G.combat(g); f.pw1 = pw(g, r); f.ren = !!r.renowned; f.eq = g.hand.filter(i => /Equipment/.test(i.card.type_line || '')).map(i => i.card.name); g.battlefield.forEach(p => { p.tapped = false; }); g.combatDone = false; r.attackedTurn = null; G.combat(g); f.pw2 = pw(g, r); f.eq2 = g.hand.filter(i => /Equipment/.test(i.card.type_line || '')).length; },
  practiceWhat: 'it attacks the empty table, becomes renowned (+1/+1 counter) and fetches an Equipment card once',
});

// ---- Slate of Ancestry: {4}, {T}, discard your hand: draw a card for each creature you control
suite("Slate of Ancestry", {
  kinds: null, remote: 'no question reaches a seat: the cost discards the whole hand and the draw is not a choice (a seated person is asked only to pay)', cancel: 'a noncreature artifact spell asks nothing as it is cast',
  board: g => { putOn(g, 'Memnite'); putOn(g, 'Memnite'); putOn(g, 'Memnite'); g.hand.push(X.inst(g, 'Rhystic Study'), X.inst(g, 'Rhystic Study')); },
  after(g) { const C = "Slate of Ancestry", f = fact(g), sl = find(g, C); f.n = g.battlefield.filter(isC).length; f.h0 = g.hand.length; f.gy0 = g.graveyard.length; const m = G.abilityMenu(g, sl), k = m.findIndex(x => /creature/.test(x.label)); f.ok = k >= 0 && m[k].ok; if (f.ok) G.useAbility(g, sl, k); f.h1 = g.hand.length; f.gy1 = g.graveyard.length; f.tapped = sl.tapped; },
  expect: g => { const f = fact(g); return f.ok && f.n >= 3 && f.h1 === f.n && f.gy1 === f.gy0 + f.h0 && f.tapped; },
  practice: g => { putOn(g, 'Memnite'); putOn(g, 'Memnite'); putOn(g, 'Memnite'); g.hand.push(X.inst(g, 'Rhystic Study'), X.inst(g, 'Rhystic Study')); cast(g, "Slate of Ancestry"); },
});
T(`Slate of Ancestry [Duel auto a] autopilot`, () => { const s = duel(), g = s.a; lands(g, 5, 'Island'); for (let k = 0; k < 4; k++) putOn(g, 'Memnite'); const sl = putOn(g, 'Slate of Ancestry'); g.hand = [X.inst(g, 'Rhystic Study')]; g.combatDone = true; g.activeTurn = true; const n = g.battlefield.filter(isC).length; G.useAbilities(g);
  check(`Slate of Ancestry [Duel auto a]: after combat with four creatures and one spare card the autopilot uses it (hand ${g.hand.length}, ${n} creatures)`, sl.tapped && g.hand.length === n); });
T(`Slate of Ancestry [Duel auto a] empty hand`, () => { const s = duel(), g = s.a; lands(g, 5, 'Island'); putOn(g, 'Memnite'); putOn(g, 'Memnite'); const sl = putOn(g, 'Slate of Ancestry'); g.hand = []; const m = G.abilityMenu(g, sl), k = m.findIndex(x => /creature/.test(x.label)); G.useAbility(g, sl, k);
  check(`Slate of Ancestry [Duel auto a]: an empty hand is still discarded in full (nothing): it draws a card for each creature (hand ${g.hand.length} of 2 creatures)`, g.hand.length === 2 && sl.tapped); });

// ---- Tiana, Ship's Caretaker: an Aura or Equipment you control goes to a graveyard from the battlefield: return it to your hand at the next end step
suite("Tiana, Ship's Caretaker", {
  kinds: ['protect'], remote: null, cancel: 'a creature spell asks nothing as it is cast', answerAll: (qq, s) => (s === 0 ? 0 : 'none'),
  board: (g, o) => { putOn(o, 'Bonesplitter'); },
  after(g) {
    const C = "Tiana, Ship's Caretaker", f = fact(g), fs = foes(g); const host = putOn(g, 'Memnite'), au = putOn(g, "On Serra's Wings"); au.attachedTo = host.iid; const eq = putOn(g, 'Bonesplitter'); G.touch(g); f.h0 = g.hand.length;
    const ev = []; G.leavePerm(g, eq, ev); G.leavePerm(g, host, ev); G.sba(g, ev); G.flushLeaves(g, ev); for (const o of fs) { const oe = find(o, 'Bonesplitter'); if (oe) { G.leavePerm(o, oe, ev); G.flushLeaves(o, ev); } }
    f.gyBefore = g.graveyard.filter(i => /Aura|Equipment/.test(i.card.type_line || '')).length; const e2 = G.endTurn(g) || []; f.back = g.hand.filter(i => /Aura|Equipment/.test(i.card.type_line || '')).map(i => i.card.name).sort().join(); f.foeGy = fs.every(o => o.graveyard.some(i => i.card.name === 'Bonesplitter') && !o.hand.some(i => i.card.name === 'Bonesplitter'));
  },
  expect: (g, os, mode, s) => { const f = fact(g); const want = s === 1 ? '' : "Bonesplitter,On Serra's Wings"; return f.gyBefore === 2 && f.back === want && f.foeGy; },
});
T(`Tiana, Ship's Caretaker [Duel seated] decline`, () => { const s = duel(), g = s.a; const t = putOn(g, "Tiana, Ship's Caretaker"), eq = putOn(g, 'Bonesplitter'); const ev = []; G.leavePerm(g, eq, ev); G.flushLeaves(g, ev); const qs = X.seated(g, () => null, () => G.endTurn(g));
  check(`Tiana, Ship's Caretaker [Duel seated]: a person is asked (${qs.map(x => x.d.kind).join()}) and may decline: the Equipment stays in the graveyard`, qs.some(x => x.d.kind === 'protect') && X.inGy(g, 'Bonesplitter') && !X.inHand(g, 'Bonesplitter')); });

// ---- Trostani Discordant: other creatures +1/+1; two 1/1 lifelink Soldiers; at your end step each player gains control of all creatures they own
suite("Trostani Discordant", {
  kinds: null, remote: 'no question reaches a seat: the soldiers and the end step control change involve no choice', cancel: 'a creature spell asks nothing as it is cast',
  board: (g, o) => { const m = putOn(g, 'Memnite'); G.handOver(g, m, o); const t = putOn(o, 'Memnite'); G.handOver(o, t, g); },          // mine is on their side, theirs on mine: both go home
  after(g) {
    const f = fact(g), fs = foes(g), tr = find(g, "Trostani Discordant"); f.soldiers = g.battlefield.filter(p => p.token && p.card.name === 'Soldier').length; f.ll = g.battlefield.filter(p => p.token).every(p => G.hasKw(g, p, 'lifelink')); const el = find(g, 'Llanowar Elves'); f.el = pw(g, el);
    f.mine = g.battlefield.filter(p => p.card.name === 'Memnite').length; f.theirs = fs.map(o => o.battlefield.filter(p => p.card.name === 'Memnite').length);
    g.activeTurn = true; const ev = G.endTurn(g) || []; f.mine1 = g.battlefield.filter(p => p.card.name === 'Memnite' && !p.stolen).length; f.theirs1 = fs.map(o => o.battlefield.filter(p => p.card.name === 'Memnite' && !p.stolen).length); f.stolen1 = [g].concat(fs).every(x => x.battlefield.every(p => !p.stolen));
  },
  expect: (g, os) => { const f = fact(g); const base = f.soldiers === 2 && f.ll && f.el === '2/2'; if (!os.length) return base; return base && f.mine >= 1 && f.stolen1 && f.mine1 >= 1 && f.theirs1.every(n => n >= 1); },
  practice: g => { const tr = X.cast(g, "Trostani Discordant", true); putOn(g, 'Llanowar Elves'); const f = fact(g); f.soldiers = g.battlefield.filter(p => p.token && p.card.name === 'Soldier').length; f.ll = g.battlefield.filter(p => p.token).every(p => G.hasKw(g, p, 'lifelink')); f.el = pw(g, find(g, 'Llanowar Elves')); },
  practiceWhat: 'two lifelink Soldiers and +1/+1 for the others',
});

// ==== cards: insert above ====
(async () => { for (const f of REMOTE) await f(); X.done(); })();
