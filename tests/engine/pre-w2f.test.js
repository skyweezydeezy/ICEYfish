// pre-w2f: six-mode checks for the precon wave 2 part F cards (Corrupting Influence, Dance of the Elements). Every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Each card's SPEC.after plays its scene in every mode and SPEC.expect checks what it left. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/pre-w1b.test.js
const X = require('./ct51-lib.js')(["Cavalier of Thorns", "Elemental Spectacle", "Expand the Sphere", "Feed the Infection", "Geth's Summons", "Hoofprints of the Stag", "Horde of Notions", "Impulsivity", "Mass of Mysteries", "Noxious Assault", "Phyrexian Atlas", "Harmonize"]);
const { G, D, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast = (g, n) => castWith(g, n), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const TODO = (card, what) => { throw new Error('TODO: write SPEC[' + JSON.stringify(card) + '].expect: ' + what); };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const SPEC = {};
// PRE-W1B helpers: SPEC[card].pre(g) runs before the cast, .after(g) after it (the scene: combat, a sacrifice, an activation ...), .expect reads the facts after() recorded (fact(g)) for that game
const castWith = (g, n) => { const sp = SPEC[n]; if (sp && sp.pre) sp.pre(g); const r = X.cast(g, n, true); if (sp && sp.after) sp.after(g, r); return r; };
const FACTS = new WeakMap(); let lastFact = null; const fact = g => { let f = FACTS.get(g); if (!f) FACTS.set(g, f = {}); lastFact = f; return f; };          // a failing check prints the facts its scene recorded
const check = (n, ok, d) => X.check(n, ok, d !== undefined ? d : !ok && lastFact ? JSON.stringify(lastFact).slice(0, 400) : undefined);
const find = (g, n) => g.battlefield.find(p => p.card.name === n), pw = (g, p) => G.powerOf(g, p) + '/' + G.toughnessOf(g, p);
const foes = g => g.match && g.match.players ? g.match.players.filter(x => x !== g && !x.dead) : g.opp ? [g.opp] : [];
const cmdr = (g, n) => { const p = putOn(g, n || 'Serra Angel'); p.card = Object.assign({}, p.card, { commander: true }); G.touch(g); return p; };
const sumPow = g => g.battlefield.filter(p => G.isCreaturePerm(p) && !p.phased).reduce((t, p) => t + Math.max(0, G.powerOf(g, p)), 0);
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


// ---- PRE-W2F helpers
const stack = (g, names) => { g.library.unshift(...names.map(n => X.inst(g, n))); };          // names[0] ends on top
const yard = (g, names) => names.forEach(n => g.graveyard.push(X.inst(g, n)));
const poison = (g, o, n) => { if (o) { g.poisonOn = g.poisonOn || {}; g.poisonOn[o.pid] = n; } g.poisonDealt = Math.max(g.poisonDealt || 0, n); };          // n poison counters on o (the goldfish opponent: no o)
const tapAll = (g, pred) => g.battlefield.filter(pred).forEach(p => { p.tapped = true; });
const elemTok = (g, n, p, t, col) => { const k0 = g.battlefield.length; G.createTokens(g, { type: 'token', n: 1, tapped: false, creature: true, p, t, colors: [col], subtypes: ['Elemental'], keywords: [], artifact: false, name: 'Elemental' }, n, [], null); const ps = g.battlefield.slice(k0); ps.forEach(q => { q.sick = false; q.enteredTurn = 1; }); return ps; };
const kill = (g, p) => { const ev = []; G.hurtCreature(g, p, 99, g, { card: X.by('Lightning Bolt') }, ev); try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); return ev; };
const menuItem = (g, p, re) => { const m = G.abilityMenu(g, p), i = m.findIndex(x => re.test(x.label || '')); return { i, it: m[i], menu: m }; };
const use = (g, p, re) => { const { i, it } = menuItem(g, p, re); if (i < 0 || !it.ok) return null; return G.useAbility(g, p, i); };
const colorsHere = g => new Set(g.battlefield.reduce((t, p) => t.concat(G.colorsOf(g, p.card)), [])).size;
const nonLands = names => names.filter(n => n);

// the six-mode checks of one card: S = { board(g, o), podBoard(gs), after(g), expect(g, os, mode), cancel: reason | null, podOpts(qs, gs) } and R = { kinds: [question kinds in order] | null, why (when none), hidden: [kinds] }
function six(C, S, R) {
  SPEC[C] = S; R = R || {};
  const cast1 = (g) => castWith(g, C);
  const bd = (g, o) => board(g, o, C), pods = () => { const gs = pod(); gs.forEach((x, i) => bd(x, i < 3 ? gs[i + 1] : X.bare(9))); /* seat 3's foe is a throwaway game: no card scene ends up on seat 0 through the ring */ if (S.podBoard) S.podBoard(gs); return gs; };
  T(`${C} [Practice]`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); if (S.board) S.board(g, null); cast1(g); check(`${C} [Practice]: cast with no opponent, and the result`, S.expect(g, [], 'practice')); });
  T(`${C} [goldfish]`, () => {
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); bd(s.a, s.b); cast1(s.a); check(`${C} [Duel auto a]: the first seat casts it against the autopilot, and the result`, S.expect(s.a, [s.b], 'auto')); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); bd(s.b, s.a); cast1(s.b); check(`${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result`, S.expect(s.b, [s.a], 'auto')); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); bd(s.a, s.b); return s; };
    const p1 = mk(), p2 = mk(); cast1(p1.a); const qs = X.seated(p2.a, undefined, () => cast1(p2.a));
    check(`${C} [Duel seated] legal options: every question this card asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    if (S.cancel) S.cancel(); else na(`${C} [Duel seated] Cancel`, R.cancelWhy || 'no target is chosen as it is cast: it asks only what the resolving effect asks (the revealed cards or a may), so there is no cast-time pick to back out of');
  });
  T(`${C} [Pod]`, () => { const gs = pods(); cast1(gs[0]); check(`${C} [Pod]: all three opponents (not only the nearest) are handled, and the result`, S.expect(gs[0], gs.slice(1), 'pod')); });
  T(`${C} [Pod with a person]`, () => {
    const a = pods(), b = pods(); cast1(a[0]); const qs = X.seated(b[0], undefined, () => cast1(b[0]));
    check(`${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
    if (S.podOpts) check(`${C} [Pod with a person] sheet: ${S.podOptsWhy}`, S.podOpts(qs, b), qs.map(x => x.d.kind + ':' + ((x.q && x.q.options) || []).length).join());
  });
  const kinds = R.kinds;
  if (!kinds || !kinds.length) {
    na(`${C} [Remote]`, R.why || 'the card asks no question of its own (a state-only scene: its effect needs no choice)');
    REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast1(gs[0]), () => 'auto'); const ok = r.same && !r.desync && !r.hang && S.expect(r.devs[0].gs[0], [r.devs[0].gs[1]], 'remote') && S.expect(r.devs[1].gs[0], [r.devs[1].gs[1]], 'remote'); check(`${C} [Remote] n/a: no question, both devices play the same scene to the same result, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '')); });
    return;
  }
  kinds.forEach((kd, k) => { for (const s of [0, 1]) REMOTE.push(async () => {
    try {
      let n = 0;
      const r = await remote(() => mkRemote(C, s), gs => cast1(gs[s]), qq => { if (!kinds.includes(qq.kind)) return 'auto'; if (n++ !== k) return 'auto'; return R.pick ? R.pick(qq, s) : Math.min(s, Math.max(0, (qq.options || []).length - 1)); });
      const done = gs => S.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':' + kd);
      check(`${C} [Remote s${s}${kinds.length > 1 ? ' step ' + (k + 1) : ''}]: a question reaches seat ${s} (${s}:${kd}), it picks option ${s}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${C} [Remote s${s}] (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }); });
  for (const hk of (R.hidden || [])) for (const s of [0, 1]) REMOTE.push(async () => {
    try {
      const r = await remote(() => mkRemote(C, s), gs => cast1(gs[s]), qq => (qq.kind === hk ? 0 : 'auto'));
      const mine = r.shown[s].filter(x => x.kind === hk), other = r.shown[1 - s].filter(x => x.kind === hk);
      check(`${C} [Remote hidden s${s}] ${hk}: the asking device shows the sheet with ${mine.length ? mine[0].names.length : 0} card names, the other device shows none (${s}:${hk})`, r.same && !r.desync && !r.hang && mine.length > 0 && mine[0].names.length > 0 && other.length === 0 && r.log.includes(s + ':' + hk), r.log.join(' ') + ' | sheet ' + mine.map(x => x.names.join(',')).join(';').slice(0, 80) + ' | other device ' + other.length);
    } catch (e) { check(`${C} [Remote hidden s${s}] ${hk} (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  });
}
const lc = g => g.battlefield.filter(p => p.asLand).length;
const gyNames = g => g.graveyard.map(i => i.card.name).sort();
const exNames = g => g.exile.map(i => i.card.name).sort();

// ---- Cavalier of Thorns: ETB reveals the top five, one land onto the battlefield, the rest into the graveyard; dies: exile it, another graveyard card on top of the library
six('Cavalier of Thorns', {
  board(g) { stack(g, ['Forest', 'Island', 'Memnite', 'Lightning Bolt', 'Sol Ring']); },
  pre(g) { const f = fact(g); f.lands0 = lc(g); f.lib0 = g.library.length; },
  expect(g, os) { const f = fact(g), gy = gyNames(g);
    return !!find(g, 'Cavalier of Thorns') && lc(g) === f.lands0 + 1 && gy.length === 4 && ['Memnite', 'Lightning Bolt', 'Sol Ring'].every(n => gy.includes(n)) && (gy.includes('Forest') !== gy.includes('Island')) && g.library.length === f.lib0 - 5 && os.every(o => o.graveyard.length === 0); },
}, { kinds: ['arrange'], hidden: ['arrange'] });
{
  const C = 'Cavalier of Thorns', kills = (g, o) => { const f = fact(g); X.cast(g, C, true); g.graveyard.splice(0); yard(g, ['Sol Ring', 'Memnite', 'Serra Angel']); const p = find(g, C); f.before = gyNames(g); const ev = kill(g, p); f.gone = !find(g, C); f.ex = exNames(g); f.gy = gyNames(g); f.top = g.library[0] && g.library[0].card.name; return ev; };
  const scene = (g, o) => { board(g, o, null); kills(g, o); };
  const ok = g => { const f = fact(g); return f.gone && f.ex.includes(C) && !f.gy.includes(C) && f.top && f.before.includes(f.top) && f.gy.length === f.before.length - 1 && !f.gy.includes(f.top); };
  T(`${C} [Duel auto a] dies`, () => { const s = duel(); scene(s.a, s.b); check(`${C} [Duel auto a] dies: it is exiled and another graveyard card goes on top of the library (the result)`, ok(s.a), JSON.stringify(fact(s.a))); });
  T(`${C} [Practice] dies`, () => { const g = X.bare(3); lands(g, 6, 'Island'); kills(g, null); check(`${C} [Practice] dies: it is exiled and another graveyard card goes on top of your library (the result)`, ok(g), JSON.stringify(fact(g))); });
  T(`${C} [Duel seated] dies`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, null); X.cast(s.a, C, true); s.a.graveyard.splice(0); yard(s.a, ['Sol Ring', 'Memnite', 'Serra Angel']); return s; };
    const p1 = mk(), p2 = mk(); kill(p1.a, find(p1.a, C)); const qs = X.seated(p2.a, undefined, () => kill(p2.a, find(p2.a, C)));
    check(`${C} [Duel seated] dies legal options: only graveyard cards other than the Cavalier are offered (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && qs.filter(x => x.d.kind === 'target').every(x => (x.q.options || []).every(o => !/Cavalier/.test(o.name || ''))), qs.length + ' questions');
    check(`${C} [Duel seated] dies defaults: a person who takes every default plays exactly the autopilot's game`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    const p3 = mk(); const q3 = X.seated(p3.a, d => (d.kind === 'protect' ? null : undefined), () => kill(p3.a, find(p3.a, C)));
    check(`${C} [Duel seated] dies decline: a person who says no to "you may exile it" keeps it in the graveyard and nothing goes on top (${q3.map(x => x.d.kind).join()})`, !!p3.a.graveyard.find(i => i.card.name === C) && !exNames(p3.a).includes(C) && p3.a.library[0].card.name !== 'Serra Angel', gyNames(p3.a).join());
  });
  T(`${C} [Pod] dies`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], null)); kills(gs[0], gs[1]); check(`${C} [Pod] dies: in a pod the same: exiled, another card on top (opponents untouched)`, ok(gs[0]) && gs.slice(1).every(o => !exNames(o).includes(C)), JSON.stringify(fact(gs[0]))); });
  REMOTE.push(async () => { for (const s of [0, 1]) { try { let n = 0; const r = await remote(() => mkRemote(C, s), gs => { X.cast(gs[s], C, true); gs[s].graveyard.splice(0); yard(gs[s], ['Sol Ring', 'Memnite', 'Serra Angel']); kill(gs[s], find(gs[s], C)); }, qq => (qq.kind === 'target' ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto')); const top = gs => gs[s].library[0] && gs[s].library[0].card.name;
    check(`${C} [Remote s${s}] dies: a question reaches seat ${s} (${s}:target), the card it picks goes on top of the library on both devices; no desync or hang`, r.same && !r.desync && !r.hang && r.log.includes(s + ':target') && top(r.devs[0].gs) === top(r.devs[1].gs) && !!top(r.devs[0].gs), r.log.join(' ') + ' top ' + top(r.devs[0].gs)); } catch (e) { check(`${C} [Remote s${s}] dies (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); } } });
}

// ---- Elemental Spectacle: Vivid: 5/5 red and green Elementals equal to the colors among your permanents, then gain life equal to your creatures
six('Elemental Spectacle', {
  board(g, o) { putOn(g, 'Serra Angel'); },
  pre(g) { const f = fact(g); f.cols = colorsHere(g); f.creat = g.battlefield.filter(p => G.isCreaturePerm(p)).length; f.life0 = g.life; },
  expect(g, os) { const f = fact(g), toks = g.battlefield.filter(p => p.token && p.card.name === 'Elemental');
    return f.cols >= 1 && toks.length === f.cols && toks.every(p => G.powerOf(g, p) === 5 && G.toughnessOf(g, p) === 5 && /Elemental/.test(p.card.type_line || '') && [].concat(p.card.colors || []).sort().join('') === 'GR') && g.life === f.life0 + f.creat + f.cols && os.every(o => !o.battlefield.some(p => p.token && p.card.name === 'Elemental')); },
});
{
  const C = 'Elemental Spectacle';
  T(`${C} [Duel auto a] colorless`, () => { const s = duel(), g = s.a; lands(g, 3, 'Island'); putOn(g, 'Memnite'); putOn(g, 'Sol Ring'); const l0 = g.life; X.cast(g, C, true); check(`${C} [Duel auto a] colorless: with only colorless permanents (zero colors) no token is made, and you still gain life equal to your creatures (1)`, !g.battlefield.some(p => p.token) && g.life === l0 + 1, 'life ' + g.life); });
  T(`${C} [Duel auto a] tokens do not count`, () => { const s = duel(), g = s.a; putOn(g, 'Llanowar Elves'); const l0 = g.life; X.cast(g, C, true); check(`${C} [Duel auto a] tokens do not count: the colors are counted as it resolves (one: green), so one 5/5 token, and 2 life for Elves + the token`, g.battlefield.filter(p => p.token).length === 1 && g.life === l0 + 2, 'life ' + g.life + ' ' + X.names(g)); });
}

// ---- Expand the Sphere: look at six, up to two lands tapped, the rest on the bottom, proliferate the shortfall
six('Expand the Sphere', {
  board(g) { stack(g, ['Forest', 'Island', 'Memnite', 'Swamp', 'Lightning Bolt', 'Sol Ring']); },
  pre(g) { const f = fact(g); f.lands0 = lc(g); f.lib0 = g.library.length; f.before = new Set(g.battlefield); },
  expect(g, os) { const f = fact(g), bottom = g.library.slice(-4).map(i => i.card.name), gy = g.graveyard.length;
    const nw = g.battlefield.filter(p => !f.before.has(p));
    return lc(g) === f.lands0 + 2 && nw.length === 2 && nw.every(p => p.asLand && p.tapped) && gy === 1 && g.library.length === f.lib0 - 2 && bottom.filter(n => ['Forest', 'Island', 'Swamp'].includes(n)).length === 1 && ['Memnite', 'Lightning Bolt', 'Sol Ring'].every(n => bottom.includes(n)); },
}, { kinds: ['arrange'], pick: (qq, s) => s === 0 ? [0, 1] : [1, 2], hidden: ['arrange'], cancelWhy: 'the cards are looked at as the spell resolves: it asks nothing as it is cast, so there is no cast-time pick to back out of' });
{
  const C = 'Expand the Sphere';
  const scene = (names, k0) => { const s = duel(), g = s.a; const e = putOn(g, 'Llanowar Elves'); G.addCounters(g, e, '+1/+1', k0, [], null); stack(g, names); const l0 = lc(g); X.cast(g, C, true); return { g, e, put: lc(g) - l0 }; };
  T(`${C} [Duel auto a] one land`, () => { const r = scene(['Forest', 'Memnite', 'Lightning Bolt', 'Sol Ring', 'Mind Stone', 'Rhystic Study'], 1); check(`${C} [Duel auto a] one land: only one land among the six goes onto the battlefield, so proliferate once (the +1/+1 counter on the Elves: 1 to 2)`, r.put === 1 && (r.e.counters || 0) === 2, 'put ' + r.put + ' counters ' + r.e.counters); });
  T(`${C} [Duel auto a] no land`, () => { const r = scene(['Memnite', 'Lightning Bolt', 'Sol Ring', 'Mind Stone', 'Rhystic Study', 'Counterspell'], 1); check(`${C} [Duel auto a] no land: no land among the six, so proliferate twice (the Elves' counter: 1 to 3)`, r.put === 0 && (r.e.counters || 0) === 3, 'put ' + r.put + ' counters ' + r.e.counters); });
  T(`${C} [Duel auto a] two lands`, () => { const r = scene(['Forest', 'Island', 'Memnite', 'Lightning Bolt', 'Sol Ring', 'Mind Stone'], 1); check(`${C} [Duel auto a] two lands: two lands in, no proliferate (the Elves' counter stays 1)`, r.put === 2 && (r.e.counters || 0) === 1, 'put ' + r.put + ' counters ' + r.e.counters); });
}

// ---- Feed the Infection: draw three, lose 3; Corrupted: each opponent with three or more poison counters loses 3 life
six('Feed the Infection', {
  board(g, o) { if (o) poison(g, o, 3); else g.poisonDealt = 3; },
  pre(g) { const f = fact(g); f.life0 = g.life; f.hand0 = g.hand.length; f.d0 = g.damage || 0; f.oLife = foes(g).map(o => o.life); },
  podBoard(gs) { const g = gs[0]; gs.forEach(x => { x.poisonOn = {}; x.poisonDealt = 0; }); poison(g, gs[1], 3); poison(g, gs[2], 3); poison(g, gs[3], 2); },
  expect(g, os, mode) { const f = fact(g);
    const me = g.life === f.life0 - 3 && g.hand.length === f.hand0 + 3;
    if (mode === 'practice') return me && (g.damage || 0) === f.d0 + 3;
    if (mode === 'pod') return me && os[0].life === f.oLife[0] - 3 && os[1].life === f.oLife[1] - 3 && os[2].life === f.oLife[2];
    return me && os[0].life === f.oLife[0] - 3; },
});
T('Feed the Infection [Duel auto a] below three', () => { const s = duel(), g = s.a; board(g, s.b, null); poison(g, s.b, 2); X.cast(g, 'Feed the Infection', true); check('Feed the Infection [Duel auto a] below three: with two poison counters the opponent loses nothing (life 40), you still draw and lose 3', s.b.life === 40 && g.life === 37, 'opp ' + s.b.life); });

// ---- Geth's Summons: your creature back, and Corrupted: a creature from each poisoned opponent's graveyard (as you cast it)
six("Geth's Summons", {
  board(g, o) { yard(g, ['Memnite']); if (o) { yard(o, ['Serra Angel', 'Wurmcoil Engine']); poison(g, o, 3); } else g.poisonDealt = 3; },
  podBoard(gs) { gs.forEach(x => { x.graveyard = []; }); const g = gs[0]; yard(g, ['Memnite']); gs.slice(1).forEach(o => yard(o, ['Serra Angel', 'Wurmcoil Engine'])); gs.forEach(x => { x.poisonOn = {}; x.poisonDealt = 0; }); poison(g, gs[1], 3); poison(g, gs[2], 3); poison(g, gs[3], 2); },
  pre(g) { fact(g).before = new Set(g.battlefield); },
  expect(g, os, mode) {
    const f = fact(g), nw = g.battlefield.filter(p => !f.before.has(p)), stolen = nw.filter(p => ['Serra Angel', 'Wurmcoil Engine'].includes(p.card.name)), mem = nw.some(p => p.card.name === 'Memnite');
    if (mode === 'practice') return mem && stolen.length === 0 && g.graveyard.length === 1;
    if (mode === 'pod') return mem && stolen.length === 2 && os[0].graveyard.length === 1 && os[1].graveyard.length === 1 && os[2].graveyard.length === 2;
    return mem && stolen.length === 1 && os[0].graveyard.length === 1 && g.graveyard.length === 1; },
  cancel() {
    const t = duel(); board(t.a, t.b, "Geth's Summons"); const i = X.inst(t.a, "Geth's Summons"); t.a.hand.push(i); D.seat(t.a); let asked = 0, c = 0;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (qq.cancel && qq.kind === 'target') { asked++; if (++c === 2) return 'cancel'; } return 'auto'; });
    check("Geth's Summons [Duel seated] Cancel step 2: the corrupted creature pick is made as the card is cast, Cancel on it backs the cast out (card back in hand, nothing returned, the opponent's graveyard intact)", r === D.CANCEL && t.a.hand.includes(i) && !X.inGy(t.a, "Geth's Summons") && t.b.graveyard.length === 2 && !find(t.a, 'Memnite'), 'asked ' + asked + ' result ' + String(r));
  },
  podOptsWhy: 'the corrupted pick lists only creature cards of the opponents who have three or more poison counters (two graveyards, not the third)',
}, { kinds: ['target', 'target'] });

// ---- Hoofprints of the Stag: four draws put four counters on it, then {2}{W} and the four counters: a 4/4 flying white Elemental (your turn only)
six('Hoofprints of the Stag', {
  after(g) { const f = fact(g), h = find(g, 'Hoofprints of the Stag'); for (let k = 0; k < 4; k++) G.draw(g, 1, []); f.c4 = (h.other && h.other.hoofprint) || 0; f.hand = g.hand.length; f.tapped0 = g.battlefield.filter(p => p.tapped).length; f.ok = !!use(g, h, /elemental creature token/i); f.cAfter = (h.other && h.other.hoofprint) || 0; },
  expect(g) { const f = fact(g), t = g.battlefield.filter(p => p.token && p.card.name === 'Elemental');
    return f.c4 === 4 && f.ok && f.cAfter === 0 && t.length === 1 && G.powerOf(g, t[0]) === 4 && G.toughnessOf(g, t[0]) === 4 && G.hasKw(g, t[0], 'flying') && [].concat(t[0].card.colors || []).join('') === 'W' && g.battlefield.filter(p => p.tapped).length === f.tapped0 + 3; },
}, { kinds: null, why: 'the draw trigger "you may put a hoofprint counter" is taken for you (a free option that never hurts): nothing is asked of a seat, the ability itself has no target (state-only scene: four draws, then the activation)' });
{
  const C = 'Hoofprints of the Stag';
  T(`${C} [Duel auto a] four counters needed`, () => { const s = duel(), g = s.a; board(g, s.b, null); X.cast(g, C, true); const h = find(g, C); for (let k = 0; k < 3; k++) G.draw(g, 1, []); const m = menuItem(g, h, /elemental creature token/i); check(`${C} [Duel auto a] four counters needed: with three hoofprint counters the ability cannot be activated (${(m.it && m.it.why) || 'no entry'})`, !!m.it && !m.it.ok && !g.battlefield.some(p => p.token), JSON.stringify(m.it && { ok: m.it.ok, why: m.it.why })); });
  T(`${C} [Duel auto a] your turn only`, () => { const s = duel(), g = s.a; board(g, s.b, null); X.cast(g, C, true); const h = find(g, C); for (let k = 0; k < 4; k++) G.draw(g, 1, []); g.activeTurn = false; const m = menuItem(g, h, /elemental creature token/i); check(`${C} [Duel auto a] your turn only: on the opponent's turn the ability cannot be activated (${(m.it && m.it.why) || 'no entry'})`, !!m.it && !m.it.ok, JSON.stringify(m.it && { ok: m.it.ok, why: m.it.why })); });
}

// ---- Horde of Notions: {W}{U}{B}{R}{G}: you may play target Elemental card from your graveyard without paying its mana cost
six('Horde of Notions', {
  board(g, o) { yard(g, ['Hoofprints of the Stag', 'Mass of Mysteries', 'Memnite']); if (o) yard(o, ['Hoofprints of the Stag']); ['Swamp', 'Mountain', 'Forest', 'Plains', 'Island'].forEach(b => lands(g, 1, b)); },
  podBoard(gs) { gs.forEach(x => { x.graveyard = []; }); yard(gs[0], ['Hoofprints of the Stag', 'Mass of Mysteries', 'Memnite']); gs.slice(1).forEach(o => yard(o, ['Hoofprints of the Stag'])); },
  pre(g) { fact(g).oy = foes(g).map(o => o.graveyard.length); },
  after(g) { const f = fact(g), h = find(g, 'Horde of Notions'); tapAll(g, () => false); g.battlefield.forEach(p => { p.tapped = false; }); f.tapped1 = 0; f.ok = !!use(g, h, /elemental card from your graveyard|play target elemental/i); },
  expect(g, os, mode) { const f = fact(g), gy = gyNames(g), cast = ['Hoofprints of the Stag', 'Mass of Mysteries'].filter(n => !!find(g, n));
    return f.ok && cast.length === 1 && gy.includes('Memnite') && gy.length === 2 && !gy.includes(cast[0]) && os.every((o, i) => o.graveyard.length === f.oy[i]) && g.battlefield.filter(p => p.tapped).length >= f.tapped1 + 5; },
  cancel() {
    const t = duel(); board(t.a, t.b, 'Horde of Notions'); X.cast(t.a, 'Horde of Notions', true); const h = find(t.a, 'Horde of Notions'); t.a.activeTurn = true; D.seat(t.a); const { i } = menuItem(t.a, h, /elemental card from your graveyard|play target elemental/i); let asked = 0;
    const r = i < 0 ? null : D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.useAbility(gs[0], gs[0].battlefield.find(p => p.card.name === 'Horde of Notions'), i), qq => { if (qq.cancel) { asked++; return 'cancel'; } return 'auto'; });
    check('Horde of Notions [Duel seated] Cancel: the Elemental card is chosen as the ability is activated, Cancel on it backs the activation out (all five lands still untapped, both Elemental cards still in the graveyard)', i >= 0 && r === D.CANCEL && asked === 1 && gyNames(t.a).includes('Mass of Mysteries') && !find(t.a, 'Mass of Mysteries'), 'asked ' + asked + ' result ' + String(r));
  },
}, { kinds: ['target'] });

// ---- Impulsivity: when it enters, you may cast target instant or sorcery card from a graveyard free; it is exiled instead of going to a graveyard
six('Impulsivity', {
  board(g, o) { yard(g, ['Harmonize']); if (o) yard(o, ['Lightning Bolt']); },
  pre(g) { fact(g).hand0 = g.hand.length; },
  podBoard(gs) { gs.forEach(x => { x.graveyard = []; }); yard(gs[0], ['Harmonize']); gs.slice(1).forEach(o => yard(o, ['Lightning Bolt'])); },
  expect(g, os, mode) { const f = fact(g), div = exNames(g).includes('Harmonize') && !gyNames(g).includes('Harmonize'), bolts = [g].concat(os).reduce((n, o) => n + exNames(o).filter(x => x === 'Lightning Bolt').length, 0);          // exiled (the engine keeps a spell cast from their graveyard in the caster's exile list)
    const bg = os.reduce((n, o) => n + gyNames(o).filter(x => x === 'Lightning Bolt').length, 0), mg = gyNames(g).filter(n => n === 'Harmonize').length;
    if (mode === 'practice') return div && g.hand.length === f.hand0 + 3 && mg === 0;
    return div ? g.hand.length === f.hand0 + 3 && bolts === 0 && bg === os.length && mg === 0 : bolts === 1 && g.hand.length === f.hand0 && bg === os.length - 1 && mg === 1; },  podOptsWhy: 'the sheet lists the instant or sorcery cards of every graveyard (yours and all three opponents), not only the nearest opponent',
  podOpts: qs => { const t = qs.find(x => x.d.kind === 'target' && x.d.what === 'graveyard'); return !!t && (t.q.options || []).length === 4; },
}, { kinds: ['target'] });

// ---- Mass of Mysteries: at the beginning of combat, another target Elemental you control gains myriad until end of turn
six('Mass of Mysteries', {
  board(g, o) { elemTok(g, 1, 3, 3, 'R'); elemTok(g, 1, 2, 2, 'G'); if (o) { tapAll(o, p => G.isCreaturePerm(p)); } },
  podBoard(gs) { gs.slice(1).forEach(o => tapAll(o, p => G.isCreaturePerm(p))); },
  after(g, r) { const f = fact(g), me = find(g, 'Mass of Mysteries'); f.toks = g.battlefield.filter(p => p.token && p.card.name === 'Elemental').sort((x, y) => G.powerOf(g, y) - G.powerOf(g, x)); f.n0 = g.battlefield.filter(p => p.token).length; g.activeTurn = true; g.combatDone = false; const e = G.combat(g); f.notes = (e || []).filter(x => x && /myriad: a token copy attacks/.test(x.text || '')).map(x => x.text); f.seq = G.turnSeq(g); f.myr = f.toks.filter(t => t.eotMyriad === f.seq); f.me = me; G.flushLeaves(g, e || []); },
  expect(g, os, mode) { const f = fact(g), toks = g.battlefield.filter(p => p.token).length;
    const one = f.myr.length === 1 && (mode === 'remote' || f.myr[0] === f.toks[0]) && f.myr[0] !== f.me;          // the bigger Elemental (it can attack), never Mass of Mysteries itself
    if (mode === 'pod') return one && f.notes.length === 2 && new Set(f.notes.map(t => t.replace(/^.*attacks /, ''))).size === 2 && toks === f.n0;
    return one && f.notes.length === 0 && toks === f.n0; },
  podOptsWhy: 'the target sheet lists only other Elementals you control (the two Elemental tokens, never Mass of Mysteries itself)',
  podOpts: qs => { const t = qs.find(x => x.d.kind === 'target' && x.d.what === 'p2fMyriad'); return !!t && (t.q.options || []).length === 2 && t.q.options.every(o => !/Mass of Mysteries/.test(o.name || '')); },
}, { kinds: ['target'], cancelWhy: 'the target is chosen as the beginning-of-combat trigger goes on the stack: a trigger is not cast, there is nothing to back out of' });

// ---- Noxious Assault: creatures you control get +2/+2 until end of turn; whenever a creature blocks this turn, its controller gets a poison counter
six('Noxious Assault', {
  board(g, o) { const w = putOn(g, 'Wurmcoil Engine'); w.sick = false; putOn(g, 'Llanowar Elves'); if (o) { o.battlefield = o.battlefield.filter(p => !G.isCreaturePerm(p)); putOn(o, 'Memnite'); o.life = 5; } },
  podBoard(gs) { gs.slice(1).forEach(o => { o.battlefield = o.battlefield.filter(p => !G.isCreaturePerm(p)); putOn(o, 'Memnite'); o.life = 5; }); },
  after(g) { const f = fact(g), els = find(g, 'Llanowar Elves'); f.w = find(g, 'Wurmcoil Engine'); f.elves = G.powerOf(g, els) + '/' + G.toughnessOf(g, els); f.wurm = G.powerOf(g, f.w); g.activeTurn = true; g.combatDone = false; const ev = G.combat(g); G.flushLeaves(g, ev || []); f.seq = G.turnSeq(g); },
  expect(g, os, mode) { const f = fact(g), els = find(g, 'Llanowar Elves');
    const pumped = f.elves === '3/3' && f.wurm === 8;
    if (!os.length) return pumped && !g.poisonDealt;
    const per = os.map(o => { const blocked = !o.battlefield.some(p => p.card.name === 'Memnite'),          // a Memnite that blocked an 8/8 or a 3/3 dies, one that did not is still there
       ps = (g.poisonOn && g.poisonOn[o.pid]) || 0; return { blocked, ps }; });
    return pumped && per.every(x => x.ps === (x.blocked ? 1 : 0)) && per.some(x => x.blocked) && os.every(o => !o.poisonDealt && !(o.poisonOn && Object.keys(o.poisonOn).length)); },
});
T('Noxious Assault [Duel auto a] only this turn', () => {
  const s = duel(), g = s.a, o = s.b; board(g, o, 'Noxious Assault'); const w = putOn(g, 'Wurmcoil Engine'); w.sick = false; o.battlefield = o.battlefield.filter(p => !G.isCreaturePerm(p)); putOn(o, 'Memnite'); o.life = 5;
  X.cast(g, 'Noxious Assault', true); g.p2fNoxious = G.turnSeq(g) - 1; g.activeTurn = true; g.combatDone = false; const ev = G.combat(g); G.flushLeaves(g, ev || []);
  check('Noxious Assault [Duel auto a] only this turn: once the turn it was cast in is over a block gives no poison counter (the result)', !((g.poisonOn && g.poisonOn[o.pid]) || 0) && !g.poisonDealt, 'poison ' + g.poisonDealt);
});
T('Noxious Assault [Duel auto a] blockers of both sides', () => {
  const s = duel(), g = s.a, o = s.b; board(g, o, null); const w = putOn(g, 'Wurmcoil Engine'); w.sick = false; o.battlefield = o.battlefield.filter(p => !G.isCreaturePerm(p)); const m1 = putOn(o, 'Memnite'), m2 = putOn(o, 'Memnite'); o.life = 5;
  X.cast(g, 'Noxious Assault', true); g.activeTurn = true; g.combatDone = false; const ev = G.combat(g); G.flushLeaves(g, ev || []);
  const blockers = [m1, m2].filter(m => m.blkSeq === G.turnSeq(g)).length, ps = (g.poisonOn && g.poisonOn[o.pid]) || 0;
  check('Noxious Assault [Duel auto a] one counter per blocker: every creature that blocks is its own trigger (' + blockers + ' blockers, ' + ps + ' poison counters)', blockers >= 1 && ps === blockers, 'blockers ' + blockers + ' poison ' + ps);
});

// ---- Phyrexian Atlas: {T}: add one mana of any color. Corrupted: whenever it becomes tapped, each opponent with three or more poison counters loses 1 life
six('Phyrexian Atlas', {
  board(g, o) { if (o) poison(g, o, 3); else g.poisonDealt = 3; },
  pre(g) { const f = fact(g); f.d0 = g.damage || 0; f.oLife = foes(g).map(o => o.life); },
  podBoard(gs) { const g = gs[0]; gs.forEach(x => { x.poisonOn = {}; x.poisonDealt = 0; }); poison(g, gs[1], 4); poison(g, gs[2], 3); poison(g, gs[3], 2); },
  after(g) { const f = fact(g), a = find(g, 'Phyrexian Atlas'); tapAll(g, p => p.asLand || p.card.name === 'Llanowar Elves'); f.landsTapped = g.battlefield.filter(p => p.asLand && p.tapped).length; X.cast(g, 'Llanowar Elves', false); f.tapped = a.tapped; f.elves = g.battlefield.filter(p => p.card.name === 'Llanowar Elves').length; },
  expect(g, os, mode) { const f = fact(g);
    if (mode === 'practice') return f.tapped && (g.damage || 0) === f.d0 + 1;
    if (mode === 'pod') return f.tapped && os[0].life === f.oLife[0] - 1 && os[1].life === f.oLife[1] - 1 && os[2].life === f.oLife[2];
    return f.tapped && os[0].life === f.oLife[0] - 1; },
});
T('Phyrexian Atlas [Duel auto a] below three', () => { const s = duel(), g = s.a; board(g, s.b, null); poison(g, s.b, 2); X.cast(g, 'Phyrexian Atlas', true); tapAll(g, p => p.asLand || p.card.name === 'Llanowar Elves'); X.cast(g, 'Llanowar Elves', false); check('Phyrexian Atlas [Duel auto a] below three: with two poison counters the opponent loses no life when it is tapped (life 40)', s.b.life === 40 && find(g, 'Phyrexian Atlas').tapped, 'opp ' + s.b.life); });
T('Phyrexian Atlas [Duel auto a] each tap', () => { const s = duel(), g = s.a; board(g, s.b, null); poison(g, s.b, 3); X.cast(g, 'Phyrexian Atlas', true); const a = find(g, 'Phyrexian Atlas'); tapAll(g, p => p.asLand || p.card.name === 'Llanowar Elves'); X.cast(g, 'Llanowar Elves', false); const l1 = s.b.life; a.tapped = false; tapAll(g, p => p.asLand || p.card.name === 'Llanowar Elves'); X.cast(g, 'Llanowar Elves', false); check('Phyrexian Atlas [Duel auto a] each tap: every time it becomes tapped the opponent loses 1 life (40, 39, 38)', l1 === 39 && s.b.life === 38, l1 + ' ' + s.b.life); });
// ==== cards: insert above ====

(async () => { for (const f of REMOTE) await f(); X.done(); })();
