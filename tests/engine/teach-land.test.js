// teach-land: six-mode checks written by tools/new-card-test.js. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/teach-land.test.js
const X = require('./ct51-lib.js')(["Seismic Assault", "Borborygmos Enraged", "Rot-Tide Gargantua", "Forest", "Island", "Swamp", "Mountain", "Llanowar Elves", "Serra Angel", "Wurmcoil Engine"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast = (g, n) => X.cast(g, n, true), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const TODO = (card, what) => { throw new Error('TODO: write SPEC[' + JSON.stringify(card) + '].expect: ' + what); };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const SPEC = {};
// the caster g gets lands and an Elves; the opponent o two creatures (two legal targets); the card's SPEC.board adds more
const board = (g, o, card) => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); putOn(o, 'Serra Angel'); putOn(o, 'Wurmcoil Engine'); if (card && SPEC[card] && SPEC[card].board) SPEC[card].board(g, o); g.activeTurn = true; };
const mkRemote = (card, s) => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; board(gs[s], gs[1 - s], card); gs[1 - s].activeTurn = false; return { gs }; };          // (cast() puts its own copy in hand: a second one here would sit in hand and skew every hand count)
const REMOTE = [];
// Remote (Play a friend): the decide() sheets of a seated seat reach its device; both devices end the same, and the per-device log names '<seat>:<kind>'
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


const isLand = c => /\bLand\b/.test(c.card.type_line || ''), isCr = q => /Creature/.test(q.card.type_line || '');
const place = (g, C) => { const p = X.putOn(g, C); p.sick = false; return p; };
const sceneHand = g => { g.library = Array.from({ length: 40 }, () => X.inst(g, 'Island')); g.hand = [X.inst(g, 'Forest'), X.inst(g, 'Island'), X.inst(g, 'Swamp')]; g.activeTurn = true; };          // three land cards: one is the land drop, two are spare; no burn to draw
const sig = gs => gs.map(g => g.life + '/' + g.hand.map(h => h.card.name).join() + '/' + g.graveyard.map(h => h.card.name).join() + '/' + g.battlefield.map(q => q.card.name + (q.tapped ? 't' : '') + (q.dmg || '')).join()).join('|');

// ---- "Discard a land card: ~ deals N damage to any target": Seismic Assault (2), Borborygmos Enraged (3)
for (const [C, N] of [["Seismic Assault", 2], ["Borborygmos Enraged", 3]]) {
  const SP = SPEC[C] = {
    board: (g, o) => { place(g, C); sceneHand(g); o.life = N; },          // the opponent is in range: the autopilot's lethal use
    expect: (g, os, mode) => mode === 'practice' ? g.damage >= N && g.graveyard.some(isLand) : os.some(o => o.life <= 0) && g.graveyard.some(isLand),
  };
  const run = (g, mode) => { if (mode === 'practice') { place(g, C); sceneHand(g); g.opts = Object.assign({}, g.opts, { oppLife: N }); } G.playTurn(g); };          // the autopilot's own turn (the land drop, then the ability when it is worth it)
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); run(g, 'practice'); check(`${C} [Practice]: the autopilot discards a spare land for ${N} damage that is lethal, no throw`, SP.expect(g, [], 'practice'), g.damage + ' dmg'); });
  T(`${C} [goldfish]`, () => {
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); run(s.a, 'auto'); check(`${C} [Duel auto a]: the first seat discards a spare land: ${N} damage is lethal`, SP.expect(s.a, [s.b], 'auto'), s.b.life); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); run(s.b, 'auto'); check(`${C} [Duel auto b]: the second seat does it too (the opponent is the first seat)`, SP.expect(s.b, [s.a], 'auto'), s.a.life); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); G.playTurn(p1.a); const qs = X.seated(p2.a, undefined, () => G.playTurn(p2.a));
    check(`${C} [Duel seated] legal options: the discard sheet lists only land cards (${qs.map(x => x.d.kind).join()})`, qs.some(x => x.d.kind === 'discard') && qs.filter(x => x.d.kind === 'discard').every(x => (x.q.options || []).length > 0 && (x.d.options || []).every(isLand)));
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    // the person's own menu: land picked from a sheet with only lands, any number of times, Cancel backs out, no land in hand = not offered
    { const s = duel(); board(s.a, s.b, C); const g = s.a, o = s.b; o.life = 40; const p = g.battlefield.find(q => q.card.name === C); g.hand = [X.inst(g, 'Forest'), X.inst(g, 'Island'), X.inst(g, 'Lightning Bolt')]; const k = () => G.abilityMenu(g, p).findIndex(x => /damage/i.test(x.label)), before = sig([g, o]);
      let sheet = null; X.seated(g, d => { if (d.kind === 'discard') { sheet = d.options.map(h => h.card.name); return null; } }, () => G.useAbility(g, p, k()));
      check(`${C} [Duel seated] Cancel: Cancel on the land pick backs out (nothing discarded, nothing paid, no damage)`, !!sheet && sig([g, o]) === before, JSON.stringify(sheet));
      check(`${C} [Duel seated] only lands are offered (the Lightning Bolt in hand is not)`, !!sheet && sheet.length === 2 && !sheet.includes('Lightning Bolt'), JSON.stringify(sheet));
      X.seated(g, undefined, () => { G.useAbility(g, p, k()); G.useAbility(g, p, k()); });
      check(`${C} [Duel seated] it can be used any number of times: two lands, two hits (${2 * N} damage), the Bolt stays in hand`, o.life === 40 - 2 * N && g.graveyard.filter(isLand).length === 2 && g.hand.length === 1 && g.hand[0].card.name === 'Lightning Bolt', o.life);
      const m = G.abilityMenu(g, p)[k()];
      check(`${C} [Duel seated] with no land card in hand it cannot be activated`, !m.ok && /no land card/.test(m.why || ''), m.why); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); run(gs[0], 'pod'); check(`${C} [Pod]: the autopilot kills the opponent in range with a discarded land`, SP.expect(gs[0], gs.slice(1), 'pod'), gs.map(x => x.life).join()); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); G.playTurn(a[0]); const qs = X.seated(b[0], undefined, () => G.playTurn(b[0]));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
    // damage to EVERY opponent, not only the nearest: the person aims each use at a different opponent
    { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); const g = gs[0]; gs.forEach(x => { x.life = 40; }); g.hand = [X.inst(g, 'Forest'), X.inst(g, 'Island'), X.inst(g, 'Swamp')]; const p = g.battlefield.find(q => q.card.name === C); let k = 0;
      const qlog = []; X.seated(g, (d, q) => { qlog.push(d.kind + ':' + d.what); if (d.kind === 'target' && d.what === 'burn') return null; if (d.kind === 'player' && d.what === 'face') return d.options[k]; }, () => { for (k = 0; k < 3; k++) G.useAbility(g, p, G.abilityMenu(g, p).findIndex(x => /damage/i.test(x.label))); });
      check(`${C} [Pod with a person] every opponent can be the target: three uses, ${N} damage to each of the three opponents`, gs.slice(1).every(o => o.life === 40 - N), gs.map(x => x.life).join() + ' ' + qlog.join()); }
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // seat s discards the land at option index s (two legal lands in hand after the land drop)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => G.playTurn(gs[s]), qq => (qq.kind === 'discard' && n++ === 0) ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto');
      const done = gs => SP.expect(gs[s], [gs[1 - s]], 'remote');
      check(`${C} [Remote s${s}]: the land sheet reaches seat ${s} (${s}:discard), it picks option ${s}; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':discard'), r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}

// ---- Rot-Tide Gargantua: Exploit, then each opponent sacrifices a creature of their choice
{
  const C = "Rot-Tide Gargantua", SP = SPEC[C] = {
    board: null,
    expect: (g, os, mode) => g.battlefield.some(q => q.card.name === C) && g.graveyard.some(i => i.card.name === 'Llanowar Elves') && os.every(o => o.battlefield.filter(isCr).length === (mode === 'pod' ? 2 : 1) && o.graveyard.length === 1),
  };
  const cast = (g, n) => { if (!g.battlefield.some(q => q.card.name === 'Llanowar Elves')) X.putOn(g, 'Llanowar Elves'); return X.cast(g, n, true); };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); cast(g, C); check(`${C} [Practice]: the autopilot exploits a spare Llanowar Elves (it is sacrificed, in the graveyard), no opponent`, g.battlefield.some(q => q.card.name === C) && g.graveyard.some(i => i.card.name === 'Llanowar Elves')); });
  T(`${C} [goldfish]`, () => {
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(`${C} [Duel auto a]: exploits the Elves, the opponent sacrifices one of two creatures`, SP.expect(s.a, [s.b], 'auto'), X.names(s.b)); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(`${C} [Duel auto b]: the second seat casts it (the opponent is the first seat)`, SP.expect(s.b, [s.a], 'auto'), X.names(s.a)); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(`${C} [Duel seated] legal options: the exploit sheet lists only creatures the person controls (${qs.map(x => x.d.kind).join()})`, qs.some(x => x.d.kind === 'sacrifice') && legalQs(qs) && qs.filter(x => x.d.kind === 'sacrifice').every(x => (x.d.options || []).every(o => o.card && isCr(o) && ['Llanowar Elves', C].includes(o.card.name))), JSON.stringify(qs.filter(x => x.d.kind === 'sacrifice').map(x => (x.d.options || []).map(o => o.card && o.card.name))));
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    { const s = mk(), g = s.a, before = sig([s.a, s.b]); X.putOn(g, 'Llanowar Elves'); const b2 = sig([s.a, s.b]); let opt = null; X.seated(g, d => { if (d.kind === 'sacrifice') { opt = d.optional; return null; } }, () => { X.cast(g, C, true); });
      check(`${C} [Duel seated] Cancel: declining the exploit sacrifices nothing and the opponent sacrifices nothing (the sheet is optional)`, opt === true && g.battlefield.some(q => q.card.name === 'Llanowar Elves') && s.b.battlefield.filter(isCr).length === 2 && !g.graveyard.some(i => i.card.name === 'Llanowar Elves')); }
    { const s = mk(), g = s.a; X.seated(g, d => { if (d.kind === 'sacrifice') return d.options.find(o => o.card.name === C); }, () => { X.cast(g, C, true); });
      check(`${C} [Duel seated] it may exploit itself: the Gargantua is sacrificed, the opponent still sacrifices a creature`, g.graveyard.some(i => i.card.name === C) && s.b.battlefield.filter(isCr).length === 1); }
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(`${C} [Pod]: EVERY opponent sacrifices a creature of their choice (not only the nearest)`, SP.expect(gs[0], gs.slice(1), 'pod'), gs.slice(1).map(o => o.battlefield.filter(isCr).length).join()); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // seat s exploits option s of two legal creatures (the Elves, the Gargantua)
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => { if (qq.kind !== 'sacrifice') return 'auto'; return n++ === 0 ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'; });
      const done = gs => gs[1 - s].battlefield.filter(isCr).length === 1 && gs[s].graveyard.length >= 1;
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':sacrifice') && r.log.includes((1 - s) + ':sacrifice');
      check(`${C} [Remote s${s}]: the exploit sheet reaches seat ${s} (${s}:sacrifice), it picks option ${s}, and the opponent's seat gets its own edict sheet; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
  for (const s of [0, 1]) REMOTE.push(async () => {          // hidden information? the options are battlefield creatures (public), so only the asking device shows the sheet
    try {
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => (qq.kind === 'sacrifice' ? 0 : 'auto'));
      const mine = r.shown[s].filter(x => x.kind === 'sacrifice'), other = r.shown[1 - s].filter(x => x.kind === 'sacrifice');
      check(`${C} [Remote hidden s${s}] sacrifice: the exploit sheet (${mine.length ? mine[0].names.join('/') : ''}) shows only on the asking device; the other device shows only its own edict sheet (${other.length ? other[0].names.join('/') : ''})`, r.same && !r.desync && !r.hang && mine.length > 0 && mine[0].names.includes('Llanowar Elves') && other.length === 1 && !other[0].names.includes('Llanowar Elves') && !other[0].names.includes(C) && r.log.includes(s + ':sacrifice'), r.log.join(' '));
    } catch (e) { check(`${C} [Remote hidden s${s}] sacrifice (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}
// ==== cards: insert above ====
(async () => { for (const f of REMOTE) await f(); X.done(); })();
