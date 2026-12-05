// r19-05: the autopilot plays the Star Trek abilities R18-02 left to a person (Picard, Scott, Gaseous / Subspace Anomaly) and Võx's main-phase trigger.
const X = require('./ct51-lib.js')(["Gaseous Anomaly", "Subspace Anomaly", "U.S.S. Stargazer, Here and There", "Captain Jean-Luc Picard", "Chief Montgomery Scott", "Võx, Child of the Collective", "U.S.S. Enterprise-D, Galaxy-Class"]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast = (g, n) => { const r = X.cast(g, n, true); const sp = SPEC[n]; if (sp && sp.act) sp.act(g, r); return r; }, dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const TODO = (card, what) => { throw new Error('TODO: write SPEC[' + JSON.stringify(card) + '].expect: ' + what); };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const by = (g, n) => g.battlefield.find(p => p.card.name === n);
const menuIdx = (g, p, re) => G.abilityMenu(g, p).findIndex(e => re.test(e.label + ' ' + e.cost) && e.ok);
const planets = g => g.battlefield.filter(p => p.card.name === 'New Planet');
const GA = 'Gaseous Anomaly', SA = 'Subspace Anomaly', STZ = 'U.S.S. Stargazer, Here and There', PIC = 'Captain Jean-Luc Picard', SCOTT = 'Chief Montgomery Scott', VOX = 'Võx, Child of the Collective';
const fresh = (g, p) => { p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const SPEC = {};
const board = (g, o, card) => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); putOn(o, 'Serra Angel'); putOn(o, 'Wurmcoil Engine'); if (card && SPEC[card] && SPEC[card].board) SPEC[card].board(g, o); g.activeTurn = true; };
const mkRemote = (card, s) => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; board(gs[s], gs[1 - s], card); gs[1 - s].activeTurn = false; return { gs }; };          // (cast() puts its own copy in hand: a second one here would sit in hand and skew every hand count)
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


const ENT = 'U.S.S. Enterprise-D, Galaxy-Class', OFF = { type: 'token', n: 1, tapped: false, creature: true, p: 1, t: 1, colors: ['R'], subtypes: ['Officer'], keywords: [], artifact: false, name: 'Officer' };
const ready = g => { g.battlefield.forEach(q => { q.sick = false; q.enteredTurn = 1; }); g.combatDone = true; g.activeTurn = true; };
const picScene = (g, n) => { g.battlefield = []; lands(g, 6, 'Swamp'); const p = fresh(g, putOn(g, PIC)); for (let i = 0; i < n; i++) G.applyEffects(g, [OFF], null, [], null); g.library = [STZ, ENT, 'Island', 'Plains'].map(x => X.inst(g, x)); g.hand = []; ready(g); return p; };
const scoScene = (g, hand) => { g.battlefield = []; const p = fresh(g, putOn(g, SCOTT)); lands(g, 3, 'Swamp'); lands(g, 3, 'Island'); lands(g, 2, 'Plains'); g.hand = hand.map(x => X.inst(g, x)); ready(g); return p; };
const anoScene = (g, name, hand) => { g.battlefield = []; lands(g, 7, 'Island'); lands(g, 2, 'Plains'); putOn(g, name); g.hand = hand.map(x => X.inst(g, x)); ready(g); return by(g, name); };
const auto = g => G.useAbilities(g);
const gone = (g, n) => !by(g, n) && g.graveyard.some(i => i.card.name === n);
const SCENES = {
  [PIC]: { yes: g => { picScene(g, 6); auto(g); const e = by(g, STZ) || by(g, ENT); return !!e && e.charge === 7 && g.battlefield.filter(q => q.tapped && (q.card.name === 'Officer' || q.card.name === PIC)).length === 7; }, no: g => { picScene(g, 5); auto(g); return !by(g, STZ) && !by(g, ENT); } },
  [SCOTT]: { yes: g => { const p = scoScene(g, ['Wurmcoil Engine']); auto(g); const w = by(g, 'Wurmcoil Engine'); return !!w && w.counters === 3 && p.tapped; }, no: g => { const p = scoScene(g, ['Memnite', 'Island']); auto(g); return !by(g, 'Memnite') && !p.tapped; } },
  [GA]: { yes: g => { anoScene(g, GA, ['Island']); const h = g.hand.length; auto(g); return gone(g, GA) && g.hand.length === h + 2 && planets(g).length === 1; }, no: g => { anoScene(g, GA, ['Island', 'Island', 'Island', 'Island', 'Island', 'Island']); auto(g); return !!by(g, GA); } },
  [SA]: { yes: g => { anoScene(g, SA, []); auto(g); return gone(g, SA) && g.battlefield.filter(q => q.card.name === 'Officer').length === 2 && planets(g).length === 1; }, no: g => { anoScene(g, SA, []); g.combatDone = false; auto(g); return !!by(g, SA); } },
};
for (const C of [PIC, SCOTT, GA, SA]) {
  const S = SCENES[C];
  T(`${C} [Practice]`, () => { const g = X.bare(3); check(`${C} [Practice]: the autopilot uses it with the payoff, no throw`, S.yes(g)); const g2 = X.bare(3); check(`${C} [Practice]: and leaves it alone without the payoff`, S.no(g2)); });
  T(`${C} [goldfish]`, () => {
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel', STZ].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 6; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 14 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(`${C} [goldfish]: 6 seeded goldfish games with six copies in the deck finish, no throw or hang`, !err && done === 6, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(`${C} [Duel auto a]`, () => { const s = duel(); check(`${C} [Duel auto a]: the first seat's autopilot uses it with the payoff`, S.yes(s.a)); const s2 = duel(); check(`${C} [Duel auto a]: and not without it`, S.no(s2.a)); });
  T(`${C} [Duel auto b]`, () => { const s = duel(); check(`${C} [Duel auto b]: the second seat's autopilot uses it with the payoff (the first seat's board untouched)`, S.yes(s.b) && s.a.battlefield.length === 0); const s2 = duel(); check(`${C} [Duel auto b]: and not without it`, S.no(s2.b)); });
  T(`${C} [Duel seated]`, () => {
    const mk = () => { const s = duel(); return s; };
    const p1 = mk(), p2 = mk(); S.yes(p1.a); let ok = null; const qs = X.seated(p2.a, undefined, () => { ok = S.yes(p2.a); });
    check(`${C} [Duel seated] legal options: every question it asks lists only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs), qs.length + ' questions');
    check(`${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game`, ok && dumpEq([p1.a, p1.b], [p2.a, p2.b]));
    na(`${C} [Duel seated] Cancel`, 'an activated ability with no cast to back out of; its menu entry was proven in r18-02');
  });
  T(`${C} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => putOn(gs[(i + 1) % 4], 'Serra Angel')); const before = gs.slice(1).map(o => o.battlefield.length); check(`${C} [Pod]: the autopilot uses it; the three opponents' boards are untouched`, S.yes(gs[0]) && gs.slice(1).every((o, i) => o.battlefield.length === before[i]) && gs.slice(1).every(o => !o.battlefield.some(q => q.card.name === 'New Planet' || q.card.name === 'Officer'))); });
  T(`${C} [Pod with a person]`, () => {
    const mk = () => { const gs = pod(); S.yes(gs[0]); return gs; };
    const a = pod(), b = pod(); S.yes(a[0]); const qs = X.seated(b[0], undefined, () => S.yes(b[0]));
    check(`${C} [Pod with a person]: a person taking every default plays the autopilot's pod game, only legal options (${qs.map(x => x.d.kind).join()})`, legalQs(qs) && dumpEq(a, b));
  });
}
// Picard and Scott ask a search sheet when a person plays; with the autopilot in the other device both seats must stay equal
REMOTE.push(async () => {
  for (const s of [0, 1]) for (const C of [PIC, SCOTT, GA, SA]) {
    const r = await remote(() => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; if (C === PIC) picScene(gs[s], 6); else if (C === SCOTT) scoScene(gs[s], ['Wurmcoil Engine', 'Memnite', STZ]); else anoScene(gs[s], C, ['Island']); gs[1 - s].activeTurn = false; return { gs }; }, gs => auto(gs[s]), q => 'auto');
    check(`${C} [Remote s${s}] the autopilot play is the same on both devices, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' '));
  }
});
// ---- Võx's main-phase trigger (R18-02 left only the ETB proven)
T(`${VOX} [Duel auto] the first-main-phase trigger`, () => {
  const t = duel(), g = t.a; lands(g, 20, 'Island'); X.cast(g, VOX, true); g.voxUnd = null; const w = X.inst(g, 'Wurmcoil Engine'); g.hand.push(w); 
  G.endTurn(g); G.beginTurn(t.b); G.endTurn(t.b); G.beginTurn(g); g.activeTurn = true; g.hand.push(X.inst(g, 'Wurmcoil Engine'));
  G.castPhase(g);
  check(`${VOX} [Duel auto] the main-phase trigger ran (g.voxUnd turn is this turn)`, !!g.voxUnd && g.voxUnd.turn === g.turn, JSON.stringify(g.voxUnd));
});

// Võx: the first-main-phase trigger in every mode (the cast-time ETB is proven in r18-02)
const voxMain = g => { lands(g, 6, 'Island'); X.cast(g, VOX, true); g.voxUnd = null; g.activeTurn = true; G.endTurn(g); G.beginTurn(g); g.activeTurn = true; return !!g.voxUnd && g.voxUnd.turn === g.turn; };
T(`${VOX} [Practice]`, () => { const g = X.bare(3); check(`${VOX} [Practice]: the first-main-phase trigger sets the undaunted discount`, voxMain(g)); });
T(`${VOX} [goldfish]`, () => {
  const d2 = G.buildDeck([VOX, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel', STZ].map(n => Object.assign(X.find(n), { qty: n === VOX ? 6 : 8 })), []);
  let err = null, done = 0; try { for (let sd = 1; sd <= 6; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 14 }), 800 + sd); done++; } } catch (e) { err = e; }
  check(`${VOX} [goldfish]: 6 seeded goldfish games with six copies finish, no throw or hang`, !err && done === 6, err ? String(err.stack || err).slice(0, 200) : done);
});
T(`${VOX} [Duel seated]`, () => { const p1 = duel(), p2 = duel(); voxMain(p1.a); let ok = null; const qs = X.seated(p2.a, undefined, () => { ok = voxMain(p2.a); }); check(`${VOX} [Duel seated]: a person taking every default plays the autopilot's game, the trigger asks nothing illegal (${qs.length} questions)`, ok && legalQs(qs) && dumpEq([p1.a, p1.b], [p2.a, p2.b])); });
T(`${VOX} [Pod]`, () => { const gs = pod(); gs.forEach((x, i) => putOn(gs[(i + 1) % 4], 'Serra Angel')); check(`${VOX} [Pod] main-phase trigger: with three opponents the discount is {3} less`, voxMain(gs[0]) && (w => { gs[0].hand.push(w); return G.effectiveCost(gs[0], w).generic === 3; })(X.inst(gs[0], 'Wurmcoil Engine'))); });
REMOTE.push(async () => { for (const s of [0, 1]) { const r = await remote(() => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; gs[1 - s].activeTurn = false; return { gs }; }, gs => voxMain(gs[s]), () => 'auto'); check(`${VOX} [Remote s${s}] n/a: no question, both devices play the same main-phase trigger, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ')); } });
(async () => { for (const f of REMOTE) await f(); X.done(); })();
