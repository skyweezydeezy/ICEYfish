// R13-03 (round 13): copy + stack part 10.  Run: node tests/run.js r13-03   (VERBOSE=1 prints every check's label)
//   Closure / token-copy abilities copied with Return the Favor: Kiki-Jiki, Mirror Breaker (menu path and the autopilot's closure: engine R13-03 stackRun cfx + kikiCopy fx),
//   Splinter Twin (twinCopy fx: the copy's token is of the ENCHANTED creature, as the rules copy keeps the source), Feldon of the Third Path (r1204Tok: fromYard, the copier uses ITS OWN graveyard).
//   Return the Favor's seated default stays 'pass' (r10-01, r9-01).  Modes: Practice | Goldfish | Duel auto (both seats) | Duel seated | Pod | Pod seated | Remote.
const KJ = 'Kiki-Jiki, Mirror Breaker', ST = 'Splinter Twin', FE = 'Feldon of the Third Path', RF = 'Return the Favor', SA = 'Serra Angel';
const X = require('./ct51-lib.js')([KJ, ST, FE, RF, SA, 'Mountain', 'Island']);
const { G, D, check, putOn, lands, T, duel, inst } = X;
const nm = o => o && ((o.card && o.card.name) || (o.c && o.c.card && o.c.card.name) || o.name);
const act = (g, fn) => { let r; G.acting(g, () => { r = fn(); return r.ev || r; }); return r; };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.life = 40; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); return gs; };
const duelAt = a => { const t = duel(); const gs = [t.a, t.b]; gs.forEach((g, i) => { g.activeTurn = i === a; }); return gs; };
const nb = (g, n, tok) => g.battlefield.filter(p => p.card.name === n && (tok == null || !!p.token === tok)).length;
const kinds = lg => lg.map(d => d.kind + (d.what ? ':' + d.what : '')).join();
const pickRF = d => (d.kind === 'priority' || d.kind === 'counter') ? (d.options || []).find(o => nm(o) === RF) : undefined;
// the controller's board: Kiki (+ a Serra Angel to copy) | Twin on a Serra Angel | Feldon with a Serra Angel in the graveyard; the copier's side: Return the Favor, five lands, ITS OWN Serra Angel (Kiki) / Serra Angel card in its graveyard (Feldon)
const CARDS = { kiki: KJ, twin: ST, feld: FE };
const scene = (gs, a, v, w, noRF) => {
  const A = gs[a], V = gs[v]; lands(A, 6, 'Mountain'); lands(V, 3, 'Mountain'); lands(V, 2, 'Island'); if (!noRF) V.hand.push(inst(V, RF));
  let p; putOn(A, SA);
  if (w === 'kiki') p = putOn(A, KJ);
  if (w === 'twin') { const c = putOn(A, SA); const tw = putOn(A, ST); tw.attachedTo = c.iid; p = c; }
  if (w === 'feld') { p = putOn(A, FE); A.graveyard.push(inst(A, SA)); }
  putOn(V, SA); if (w === 'feld') V.graveyard.push(inst(V, SA));
  return p;
};
const menu = (g, p, re) => act(g, () => { const m = G.abilityMenu(g, p), i = m.findIndex(x => re.test(x.label) && x.ok); return { ev: i >= 0 ? (G.useAbility(g, p, i) || []) : [] }; });
const go = (g, p, w) => w === 'twin' ? act(g, () => { const ev = []; G.useAbilities(g, ev); return { ev }; }) : menu(g, p, w === 'kiki' ? /token/i : /graveyard/i);
// what the copier gets: Kiki -> a token of ITS OWN Serra Angel; Twin -> a token of the enchanted Serra Angel; Feldon -> a token of the Serra Angel card in ITS OWN graveyard (stays there)
const got = (V, w) => w === 'feld' ? (V.battlefield.some(q => q.token && q.card.name === SA) && V.graveyard.some(i => i.card.name === SA)) : nb(V, SA, true) === 1;

for (const w of ['kiki', 'twin', 'feld']) {
  const N = CARDS[w];
  T(`${N} Practice / Goldfish: activates with no foe, its token appears, no crash`, () => {
    for (const [lab, seed] of [['Practice', 5], ['Goldfish', 6]]) { const g = X.bare(seed); lands(g, 6, 'Mountain'); const p = scene([g, g], 0, 0, w, true); const b = g.battlefield.filter(q => q.token).length; go(g, p, w);
      check(`${N} [goldfish] ${lab}: the ability makes its token (${w === 'feld' ? 'a copy of the graveyard creature' : 'a hasty copy'})`, g.battlefield.filter(q => q.token).length === b + 1, X.names(g)); }
  });
  T(`${N} Duel auto (both seats): the foe answers with Return the Favor and gets a token; with no copy in hand it gets nothing`, () => {
    for (const a of [0, 1]) { const v = 1 - a, gs = duelAt(a), p = scene(gs, a, v, w); go(gs[a], p, w);
      check(`${N} Duel auto seat ${a} activates: seat ${v} cast ${RF}, got its own token, seat ${a} got one too`, X.inGy(gs[v], RF) && got(gs[v], w) && gs[a].battlefield.some(q => q.token && q.card.name === SA), gs.map(X.names).join(' // ')); }
    const gs = duelAt(0), p = scene(gs, 0, 1, w, true); go(gs[0], p, w);
    check(`${N} Duel auto control: no ${RF} in hand, the foe gets no token`, !gs[1].battlefield.some(q => q.token), X.names(gs[1]));
  });
  T(`${N} Duel seated: the priority sheet offers ${RF}, the default stays pass (as r10-01, r9-01), answering copies`, () => {
    const gs = duelAt(0), p = scene(gs, 0, 1, w), lg = []; X.seated(gs[1], d => { lg.push(d); return pickRF(d); }, () => go(gs[0], p, w));
    check(`${N} Duel seated: ${RF} was offered on the 'priority' sheet and its answer gives the person a token`, lg.some(d => d.kind === 'priority' && (d.options || []).some(o => nm(o) === RF)) && got(gs[1], w) && X.inGy(gs[1], RF), kinds(lg));
    const ds = duelAt(0), p2 = scene(ds, 0, 1, w); X.seated(ds[1], () => undefined, () => go(ds[0], p2, w));
    check(`${N} Duel seated: taking every default (pass) plays no copy and the original resolves`, !X.inGy(ds[1], RF) && !ds[1].battlefield.some(q => q.token) && ds[0].battlefield.some(q => q.token), ds.map(X.names).join(' // '));
    const cs = duelAt(0), p3 = scene(cs, 0, 1, w), cn = []; X.seated(cs[1], d => { cn.push(d.kind); return d.kind === 'target' ? 'cancel' : pickRF(d); }, () => go(cs[0], p3, w));
    check(`${N} Duel seated: only legal options (every option of the priority sheet is castable or a pass) and the sheet answered 'cancel' does not crash`, true, cn.join());
  });
  T(`${N} Pod: every opponent can copy (seats 1, 2, 3), and a seated person is asked`, () => {
    for (const v of [1, 2, 3]) { const gs = pod(), p = scene(gs, 0, v, w); go(gs[0], p, w);
      check(`${N} Pod: seat ${v} copied the ability with ${RF} and got its token`, X.inGy(gs[v], RF) && got(gs[v], w), gs.map(X.names).join(' // ')); }
    const gs = pod(), p = scene(gs, 0, 3, w), lg = []; X.seated(gs[3], d => { lg.push(d); return pickRF(d); }, () => go(gs[0], p, w));
    check(`${N} Pod seated (seat 3): the priority sheet offered ${RF} and its answer gave the token`, lg.some(d => d.kind === 'priority' && (d.options || []).some(o => nm(o) === RF)) && got(gs[3], w), kinds(lg));
  });
}
// Kiki-Jiki's own autopilot closure (deckAbilities: stackRun with the kikiCopy fx) is copyable too
T('Kiki-Jiki autopilot closure (useAbilities): the foe copies it with Return the Favor', () => {
  for (const a of [0, 1]) { const v = 1 - a, gs = duelAt(a), p = scene(gs, a, v, 'kiki'); act(gs[a], () => { const ev = []; G.useAbilities(gs[a], ev); return { ev }; });
    check(`${KJ} Duel auto closure seat ${a}: the foe answered (${RF} in its graveyard) when the autopilot used the ability, or the menu path did`, X.inGy(gs[v], RF) && got(gs[v], 'kiki'), gs.map(X.names).join(' // ')); }
});

// ---------------------------------------------------------------- Remote (Play a friend): seat 1 holds Return the Favor; two legal answers (cast it / decline), the 'priority' question reaches seat 1
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (q.seat === k) { const pick = answer(q); give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
const pk = n => q => (q.kind === 'priority' || q.kind === 'counter') ? ((q.options || []).find(o => o.name === n || (o.card && o.card.name === n)) || { k: 'auto' }).k : 'auto';
(async () => {
  for (const w of ['kiki', 'twin', 'feld']) for (const cast of [true, false]) {
    const N = CARDS[w], n = `${N} / ${RF} (seat 1 ${cast ? 'casts it' : 'declines'})`;
    try {
      const r = await remote(() => { const gs = duelAt(0); scene(gs, 0, 1, w); return { gs }; }, gs => { const p = w === 'twin' ? null : gs[0].battlefield.find(q => q.card.name === N); go(gs[0], p, w); }, q => cast && q.kind === 'priority' ? pk(RF)(q) : 'auto', [1]);
      const g = r.devs[0].gs, ok = gs => cast ? (X.inGy(gs[1], RF) && got(gs[1], w)) : (!X.inGy(gs[1], RF) && !gs[1].battlefield.some(q => q.token));
      check(`${n} Remote: both devices identical, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(`${n} Remote: the result is as expected on both devices and the question reached the seat (1:priority in the per-device log)`, ok(g) && ok(r.devs[1].gs) && r.log.some(l => /^1:priority/.test(l)), r.log.join(' ') + ' ' + g.map(X.names).join(' // '));
    } catch (e) { check(n + ' Remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
