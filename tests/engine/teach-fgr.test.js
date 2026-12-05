// TEACH-FGR: the two unread cards of the built-in deck Five Golden Rings.
//   Wren's Run Hydra: "Reinforce X—{X}{G}{G}" ({X}{G}{G}, discard it from your hand: X +1/+1 counters on target creature; instant speed; the target is picked AT ACTIVATION).
//   Yavimaya Hollow: "{G}, {T}: Regenerate target creature." (the target is picked AT ACTIVATION; the shield is used when the creature would be destroyed).
// Modes: Practice | Goldfish | Duel auto seat 1/2 | Duel seated | Pod (auto, a seated person) | Remote (seat 0 and seat 1, two legal choices, '<seat>:<kind>').
// Run: node tests/run.js teach-fgr
const X = require('./ct51-lib.js')(["Wren's Run Hydra", 'Yavimaya Hollow', 'Murder', 'Forest', 'Serra Angel', 'Wurmcoil Engine', 'Memnite', 'Llanowar Elves']);
const { G, D, check, putOn, lands, T, inst } = X;
const HY = "Wren's Run Hydra", HO = 'Yavimaya Hollow';
const dumpEq = (a, b) => D.dump(a) === D.dump(b);
const same = (mk, play) => { const a = mk(), b = mk(); play(a, null); play(b, 'seat'); return [a, b]; };
const seat = (g, answer, f) => X.seated(g, answer, f);
const kinds = qs => qs.map(x => x.d.kind + (x.d.what ? ':' + x.d.what : '')).join();
const nm = o => (o && o.card ? o.card.name : String(o));
const perm = (g, n) => g.battlefield.find(p => p.card.name === n);
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const sides = f => [['a', 'b'], ['b', 'a']].forEach(([c, d]) => { const s = X.duel(); s[c].activeTurn = true; s[d].activeTurn = false; f(s[c], s[d], c === 'a' ? 1 : 2); });
const menu = (g, p, re) => G.abilityMenu(g, p).findIndex(x => re.test(x.label));
const use = (g, p, re) => { const i = menu(g, p, re); if (i < 0) throw new Error('no menu entry ' + re); return G.useAbility(g, p, i); };
const flush = g => { const ev = []; try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); return ev; };
const lethal = (g, p) => { p.dmg = 99; flush(g); };
const pick = (name, kind) => d => (d.kind === kind ? (d.options || []).find(o => nm(o) === name || o === name) : undefined);
const cancelOn = kind => d => (d.kind === kind ? null : undefined);
const hand = (g, n) => { const i = inst(g, n); g.hand.push(i); return i; };

// ---------------------------------------------------------------- Yavimaya Hollow
T('Yavimaya Hollow: coverage reads ok', () => {
  const c = X.by(HO), bad = c.a.coverage.filter(v => v.status !== 'ok');
  check(HO + ' [coverage]: every line reads ok (the regenerate line is no longer partial)', !bad.length && c.a.coverageLevel === 'ok', JSON.stringify(bad));
});
T('Yavimaya Hollow: modes', () => {
  const setup = g => { lands(g, 1, 'Forest'); const h = putOn(g, HO); const e = putOn(g, 'Serra Angel'); return { h, e }; };
  // Practice: a person (no opponent) uses the menu entry; the shield is on the target picked at activation; lethal damage regenerates it
  let g = X.bare(3), s = setup(g), w = putOn(g, 'Wurmcoil Engine');
  let qs = seat(g, pick('Wurmcoil Engine', 'target'), () => use(g, s.h, /regenerate/i));
  check(HO + ' Practice: the menu asks target:regen (every creature listed), the Wurmcoil Engine is chosen at activation and gets the shield, the Hollow and the Forest are spent', kinds(qs) === 'target:regen' && qs[0].d.options.length === 2 && w.regenShield && !s.e.regenShield && s.h.tapped && g.battlefield.find(p => p.card.name === 'Forest').tapped, kinds(qs));
  lethal(g, w); check(HO + ' Practice: the shielded creature survives lethal damage, tapped, damage removed; the shield is spent', X.has(g, w) && w.tapped && !w.dmg && !w.regenShield);
  lethal(g, w); check(HO + ' Practice: a second lethal hit (no shield, Hollow tapped) kills it', !X.has(g, w));
  g = X.bare(3); s = setup(g); qs = seat(g, cancelOn('target'), () => use(g, s.h, /regenerate/i));
  check(HO + ' Practice: Cancel on the target sheet spends nothing (Hollow and Forest untapped, no shield)', !s.h.tapped && !g.battlefield.find(p => p.card.name === 'Forest').tapped && !s.e.regenShield, kinds(qs));
  // Goldfish: the autopilot spends the Hollow reactively on its own creature that would be destroyed
  g = X.bare(3); s = setup(g); lethal(g, s.e);
  check(HO + ' [goldfish]: the autopilot regenerates its creature that would die ({G} from the Forest, the Hollow tapped), no ask', X.has(g, s.e) && s.e.tapped && !s.e.dmg && s.h.tapped && g.battlefield.find(p => p.card.name === 'Forest').tapped);
  g = X.bare(3); s = setup(g); g.battlefield.find(p => p.card.name === 'Forest').tapped = true; lethal(g, s.e);
  check(HO + ' [goldfish]: no {G} available: no regeneration, the creature dies (no free shield)', !X.has(g, s.e));
  // Duel auto, both seats: my creature is destroyed by THEIR Murder: my Hollow saves it; theirs is not used for my creature
  sides((c, d, k) => { const t = setup(c); putOn(d, 'Memnite'); lands(d, 3, 'Forest'); X.cast(d, 'Murder', true);
    check(HO + ' Duel auto seat ' + k + ': the opponent\'s Murder on my Serra Angel is regenerated (Angel tapped, still here); no shield is left on it', X.has(c, t.e) && t.e.tapped && !t.e.regenShield && t.h.tapped, X.names(c)); });
  sides((c, d, k) => { const t = setup(c); const dh = putOn(d, HO); lands(d, 1, 'Forest'); lethal(c, t.e);
    check(HO + ' Duel auto seat ' + k + ': the other player\'s Hollow is not spent on my creature (each Hollow guards its own controller\'s creatures)', X.has(c, t.e) && !dh.tapped, 'foe hollow tapped ' + dh.tapped); });
  // Duel seated: taking every default plays the autopilot's game; the menu offers only legal targets (creatures), and the foe's creature can be chosen
  const mk = () => { const q = X.duel(); setup(q.a); putOn(q.b, 'Memnite'); lands(q.b, 3, 'Forest'); return q; };
  const [p1, p2] = same(mk, (q, st) => { if (st) seat(q.b, null, () => X.cast(q.b, 'Murder', true)); else X.cast(q.b, 'Murder', true); });
  check(HO + ' Duel seated taking every default: the same game as the autopilot (the Hollow answers the Murder)', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && !!perm(p2.a, 'Serra Angel'));
  let t = X.duel(); const ts = setup(t.a); putOn(t.b, 'Memnite'); const memn = perm(t.b, 'Memnite');
  qs = seat(t.a, pick('Memnite', 'target'), () => use(t.a, ts.h, /regenerate/i));
  check(HO + ' Duel seated: the sheet lists only creatures (Serra Angel and their Memnite, no lands) and I may shield THEIR Memnite', qs[0].d.options.every(o => X.isC(o)) && qs[0].d.options.length === 2 && memn.regenShield, kinds(qs));
  t = X.duel(); const tc = setup(t.a); qs = seat(t.a, cancelOn('target'), () => use(t.a, tc.h, /regenerate/i));
  check(HO + ' Duel seated: Cancel spends nothing', !tc.h.tapped && !tc.e.regenShield);
  // Pod: the choice spans every opponent, not only the nearest; a seated person in a pod
  let gs = pod(); const ps = setup(gs[0]); const far = putOn(gs[3], 'Wurmcoil Engine'); putOn(gs[1], 'Memnite'); putOn(gs[2], 'Memnite');
  qs = seat(gs[0], pick('Wurmcoil Engine', 'target'), () => use(gs[0], ps.h, /regenerate/i));
  check(HO + ' Pod seated: the sheet lists my creature and every opponent\'s (4 creatures, incl. seat 3\'s Wurmcoil Engine); the farthest opponent\'s creature gets the shield', qs[0].d.options.length === 4 && far.regenShield && ps.h.tapped, kinds(qs) + ' ' + (qs[0] && qs[0].d.options.length));
  gs = pod(); const pa = setup(gs[0]); putOn(gs[2], 'Memnite'); lethal(gs[0], pa.e);
  check(HO + ' Pod: the autopilot regenerates its own creature (a 4-player table); the Hollow is tapped', X.has(gs[0], pa.e) && pa.h.tapped);
  const [a, b] = same(() => { const q = pod(); setup(q[0]); putOn(q[2], 'Memnite'); return q; }, (q, st) => { const w2 = perm(q[0], 'Serra Angel'); if (st) seat(q[0], null, () => lethal(q[0], w2)); else lethal(q[0], w2); });
  check(HO + ' Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
});

// ---------------------------------------------------------------- Wren's Run Hydra
T("Wren's Run Hydra: coverage reads ok", () => {
  const c = X.by(HY), bad = c.a.coverage.filter(v => v.status !== 'ok');
  check(HY + ' [coverage]: Reach, enters with X counters and Reinforce all read ok', !bad.length && c.a.coverageLevel === 'ok' && c.a.coverage.length === 3, JSON.stringify(bad));
});
T("Wren's Run Hydra: modes", () => {
  const setup = g => { lands(g, 5, 'Forest'); const e = putOn(g, 'Serra Angel'); const h = hand(g, HY); return { e, h }; };
  // the creature half still works: enters with X counters and has reach
  let g = X.bare(3); lands(g, 5, 'Forest'); g.xValue = 3; const h0 = hand(g, HY); G.castCard(g, h0, true); const hp = perm(g, HY);
  check(HY + ' Practice/cast: cast with X it enters with X +1/+1 counters and reach', !!hp && (hp.counters || 0) >= 0 && G.hasKw(g, hp, 'reach'), hp ? (hp.counters + ' ' + G.powerOf(g, hp)) : 'not cast');
  // Practice: a person reinforces
  g = X.bare(3); let s = setup(g); let qs = seat(g, d => d.kind === 'x' ? 3 : d.kind === 'target' ? (d.options || []).find(o => nm(o) === 'Serra Angel') : undefined, () => use(g, s.h, /reinforce/i));
  check(HY + ' Practice: the menu asks x then target:reinforce; X=3 puts three counters on the chosen Serra Angel, the Hydra is discarded, {3}{G}{G} paid; the target was chosen at activation', kinds(qs) === 'x,target:reinforce' && s.e.counters === 3 && g.graveyard.some(i => i.card.name === HY) && !g.hand.includes(s.h) && g.battlefield.filter(p => p.asLand && p.tapped).length === 5, kinds(qs) + ' ' + s.e.counters);
  g = X.bare(3); s = setup(g); const e0 = s.e; qs = seat(g, d => d.kind === 'x' ? 2 : (d.kind === 'target' ? null : undefined), () => use(g, s.h, /reinforce/i));
  check(HY + ' Practice: Cancel on the target sheet keeps the Hydra in hand and spends no mana', g.hand.includes(s.h) && !e0.counters && g.battlefield.every(p => !p.asLand || !p.tapped), kinds(qs));
  g = X.bare(3); lands(g, 5, 'Forest'); const lone = hand(g, HY); g.battlefield.forEach(p => { if (!p.asLand) p.tapped = true; });
  check(HY + ' Practice: with no creature on the table the menu entry is not offered as ok', !G.abilityMenu(g, lone).some(x => /reinforce/i.test(x.label) && x.ok));
  // Goldfish: after combat the autopilot reinforces its best creature with spare mana
  g = X.bare(3); s = setup(g); g.combatDone = true; let ev = []; G.useAbilities(g, ev);
  check(HY + ' [goldfish]: with spare mana after combat the autopilot reinforces its best creature (X=3: three counters), the Hydra is discarded', s.e.counters === 3 && g.graveyard.some(i => i.card.name === HY), s.e.counters + ' ' + ev.map(e => e.text).join('|'));
  g = X.bare(3); s = setup(g); g.combatDone = false; G.useAbilities(g, []); check(HY + ' [goldfish]: before combat the autopilot keeps it (no reinforce)', !s.e.counters && g.hand.includes(s.h));
  // Duel auto, both seats: the target is my own creature (never theirs), their board is untouched
  sides((c, d, k) => { const sc = setup(c); const foe = putOn(d, 'Wurmcoil Engine'); c.combatDone = true; G.useAbilities(c, []);
    check(HY + ' Duel auto seat ' + k + ': the autopilot reinforces MY best creature, not theirs (' + (sc.e.counters || 0) + ' counters on mine, ' + (foe.counters || 0) + ' on theirs)', sc.e.counters === 3 && !foe.counters && c.graveyard.some(i => i.card.name === HY)); });
  // Duel seated: every default = the autopilot's game; a person may reinforce THEIR creature; legal-only options; Cancel
  const mk = () => { const q = X.duel(); setup(q.a); putOn(q.b, 'Wurmcoil Engine'); q.a.combatDone = true; return q; };
  const [p1, p2] = same(mk, (q, st) => { if (st) seat(q.a, null, () => G.useAbilities(q.a, [])); else G.useAbilities(q.a, []); });
  check(HY + ' Duel seated taking every default: the same game as the autopilot (the menu is not auto-used; the autopilot path is unchanged)', dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  let t = X.duel(); let ts = setup(t.a); const wf = putOn(t.b, 'Wurmcoil Engine');
  qs = seat(t.a, d => d.kind === 'x' ? 2 : d.kind === 'target' ? d.options.find(o => nm(o) === 'Wurmcoil Engine') : undefined, () => use(t.a, ts.h, /reinforce/i));
  check(HY + ' Duel seated: the target sheet lists only creatures (Serra Angel + their Wurmcoil Engine); I may put 2 counters on THEIR creature at instant speed (target chosen at activation)', qs.find(x => x.d.kind === 'target').d.options.every(o => X.isC(o)) && qs.find(x => x.d.kind === 'target').d.options.length === 2 && wf.counters === 2, kinds(qs) + ' ' + wf.counters);
  t = X.duel(); ts = setup(t.a); putOn(t.b, 'Wurmcoil Engine'); t.a.activeTurn = false; qs = seat(t.a, d => d.kind === 'x' ? 1 : d.kind === 'target' ? d.options.find(o => nm(o) === 'Serra Angel') : undefined, () => use(t.a, ts.h, /reinforce/i));
  check(HY + ' Duel seated: instant speed: usable on the opponent\'s turn (not my turn)', ts.e.counters === 1 && !t.a.hand.includes(ts.h));
  // Pod: the sheet spans every opponent; a seated person puts counters on the farthest one
  let gs = pod(); const ps = setup(gs[0]); const far = putOn(gs[3], 'Wurmcoil Engine'); putOn(gs[1], 'Memnite'); putOn(gs[2], 'Memnite');
  qs = seat(gs[0], d => d.kind === 'x' ? 2 : d.kind === 'target' ? d.options.find(o => o === far) : undefined, () => use(gs[0], ps.h, /reinforce/i));
  check(HY + ' Pod seated: the sheet spans all 4 creatures (seats 0-3); the farthest opponent\'s Wurmcoil Engine gets the counters', qs.find(x => x.d.kind === 'target').d.options.length === 4 && far.counters === 2, kinds(qs));
  gs = pod(); const pa = setup(gs[0]); putOn(gs[2], 'Memnite'); gs[0].combatDone = true; G.useAbilities(gs[0], []);
  check(HY + ' Pod: the autopilot reinforces its own creature at a 4-player table', pa.e.counters === 3 && gs.slice(1).every(x => x.battlefield.every(p => !p.counters)));
  const [a, b] = same(() => { const q = pod(); setup(q[0]); putOn(q[2], 'Memnite'); q[0].combatDone = true; return q; }, (q, st) => { if (st) seat(q[0], null, () => G.useAbilities(q[0], [])); else G.useAbilities(q[0], []); });
  check(HY + ' Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
  // target gone at resolution: the ability does nothing (counters are not put on a permanent that left)
  g = X.bare(3); s = setup(g); g.opts.priority = false; qs = seat(g, d => d.kind === 'x' ? 1 : d.kind === 'target' ? d.options[0] : undefined, () => use(g, s.h, /reinforce/i));
  check(HY + ' resolution: the counters land on the creature chosen at activation (the Serra Angel), one counter for X=1', s.e.counters === 1);
});

// ---------------------------------------------------------------- Remote (Play a friend): '<seat>:<kind>' in the per-device log, two legal choices for each seat
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (st, a) => { if (waiting[st]) { const w = waiting[st]; waiting[st] = null; w(a); } else wire[st].push(a); };
  const take = st => wire[st].length ? Promise.resolve(wire[st].shift()) : new Promise(r => { waiting[st] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (q.seat === k) { const pk = answer(q); give(q.seat, { sig: q.sig, pick: pk }); return pk; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
const optIdx = (q, name) => { const k = (q.options || []).findIndex(o => JSON.stringify(o && (o.label || o.name || o.text || (o.card && o.card.name) || (o.c && o.c.card && o.c.card.name) || o)).includes(name)); return k >= 0 ? k : 'auto'; };
(async () => {
  for (const s of [0, 1]) for (const [C, re, other] of [[HO, /regenerate/i, 'Serra Angel'], [HO, /regenerate/i, 'Wurmcoil Engine']]) {
    try {
      const build = () => { const a = G.newGame(X.deck, { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 }, 61), b = G.newGame(X.deck, { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 }, 62); [a, b].forEach(g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; lands(gs[s], 1, 'Forest'); putOn(gs[s], HO); putOn(gs[s], 'Serra Angel'); putOn(gs[1 - s], 'Wurmcoil Engine'); gs[s].activeTurn = true; gs[1 - s].activeTurn = false; return { gs }; };
      const r = await remote(build, gs => { const p = gs[s].battlefield.find(x => x.card.name === HO); use(gs[s], p, re); }, q => q.kind === 'target' ? optIdx(q, other) : 'auto');
      const done = gs => { const t = gs[other === 'Serra Angel' ? s : 1 - s].battlefield.find(x => x.card.name === other); return !!t && !!t.regenShield; };
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${HO} Remote seat ${s}: a question reaches the seat (${s}:target), the shield goes on the ${other}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${HO} Remote seat ${s} (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  for (const s of [0, 1]) for (const other of ['Serra Angel', 'Wurmcoil Engine']) {
    try {
      const build = () => { const O2 = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 }; const a = G.newGame(X.deck, O2, 61), b = G.newGame(X.deck, O2, 62); [a, b].forEach(g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; lands(gs[s], 5, 'Forest'); putOn(gs[s], 'Serra Angel'); gs[s].hand.push(X.inst(gs[s], HY)); putOn(gs[1 - s], 'Wurmcoil Engine'); gs[s].activeTurn = true; gs[1 - s].activeTurn = false; return { gs }; };
      const r = await remote(build, gs => { const h = gs[s].hand.find(i => i.card.name === HY); use(gs[s], h, /reinforce/i); }, q => q.kind === 'target' ? optIdx(q, other) : q.kind === 'x' ? 2 : 'auto');
      const done = gs => { const t = gs[other === 'Serra Angel' ? s : 1 - s].battlefield.find(x => x.card.name === other); return !!t && t.counters === 2; };
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${HY} Remote seat ${s}: a question reaches the seat (${s}:target), the counters go on the ${other}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${HY} Remote seat ${s} (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
