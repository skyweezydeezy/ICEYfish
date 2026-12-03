// R5-07: probe family 10 (return to hand / phase out). Guardian of Faith (any number of other creatures you control phase out, with their Auras and Equipment, and phase in at your untap step),
//  Baral's Expertise's bounce half (up to three target artifacts and/or creatures; its free cast is R5-02's), Galestrike (return target tapped creature).
// Modes, per card: Practice | Goldfish (G.simulate) | Duel auto | Duel seated | Pod | Remote. Run: node tests/run.js r5-07
const X = require('./ct51-lib.js')(['Guardian of Faith', 'Baral\'s Expertise', 'Galestrike', 'Serra Angel', 'Llanowar Elves', 'Memnite', 'Wurmcoil Engine', 'Bonesplitter', 'Sol Ring', 'Lightning Bolt']);
const { G, D, check, putOn, lands, T, duel, inst } = X;
const on = (g, n) => g.battlefield.some(p => p.card.name === n);
const ph = (g, n) => (g.phased || []).some(p => p.card.name === n);
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); return gs; };
const pickNames = ns => (d, q) => d.kind === 'target' ? d.options.filter(o => ns.includes(o.card.name)) : undefined;

// ---------------------------------------------------------------- Guardian of Faith
T('Guardian: the line is read; Practice (no opponent): a person phases out Serra Angel + Llanowar Elves, Bonesplitter goes with the Angel, they phase in at my untap', () => {
  check('the line is no longer ignored', !X.by('Guardian of Faith').a.coverage.some(r => /ignored/.test(r.status)));
  const g = X.bare(3); lands(g, 3, 'Plains'); const sa = putOn(g, 'Serra Angel'), el = putOn(g, 'Llanowar Elves'), mm = putOn(g, 'Memnite'); const bs = putOn(g, 'Bonesplitter'); bs.attachedTo = sa.iid;
  const qs = X.seated(g, pickNames(['Serra Angel', 'Llanowar Elves']), () => { X.cast(g, 'Guardian of Faith', true); });
  const q = qs.find(x => x.d.what === 'phaseMany');
  check('the sheet offers the other creatures only (not Guardian), several may be chosen', !!q && q.d.multi && !q.d.options.some(o => o.card.name === 'Guardian of Faith') && q.d.options.length === 3, q && q.d.options.map(o => o.card.name).join());
  check('Angel and Elves phased out, Memnite and Guardian stay', ph(g, 'Serra Angel') && ph(g, 'Llanowar Elves') && !on(g, 'Serra Angel') && !on(g, 'Llanowar Elves') && on(g, 'Memnite') && on(g, 'Guardian of Faith'), X.names(g));
  check('the Equipment phased out with its creature', ph(g, 'Bonesplitter') && !on(g, 'Bonesplitter'));
  check('phased-out creatures are not creatures on the table (no mana, no attack, no count)', !g.battlefield.some(p => X.isC(p) && /Serra|Llanowar/.test(p.card.name)));
  G.beginTurn(g);
  check('they phased in at my untap step, still attached, no enter trigger loop', on(g, 'Serra Angel') && on(g, 'Llanowar Elves') && on(g, 'Bonesplitter') && !g.phased && g.battlefield.find(p => p.card.name === 'Bonesplitter').attachedTo === g.battlefield.find(p => p.card.name === 'Serra Angel').iid, X.names(g));
});
T('Guardian Duel auto: the autopilot phases out none (nothing is lost); Duel seated: a person may phase out any number, including none; taking the default = the autopilot', () => {
  const mk = () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Plains'); putOn(s.a, 'Serra Angel'); putOn(s.a, 'Memnite'); putOn(s.b, 'Wurmcoil Engine'); return s; };
  const s1 = mk(); X.cast(s1.a, 'Guardian of Faith', true);
  check('auto: nothing phased, its Guardian is on the table', !s1.a.phased && on(s1.a, 'Guardian of Faith') && on(s1.a, 'Serra Angel'), X.names(s1.a));
  const s2 = mk(); X.seated(s2.a, (d, q) => d.kind === 'target' ? [] : undefined, () => { X.cast(s2.a, 'Guardian of Faith', true); });
  check('seated, default (none chosen): identical to the autopilot', D.dump([s1.a, s1.b]) === D.dump([s2.a, s2.b]));
  const s3 = mk(); X.seated(s3.a, pickNames(['Serra Angel', 'Memnite']), () => { X.cast(s3.a, 'Guardian of Faith', true); });
  check('seated, both chosen: both phased out; the opponent\'s creature is untouched', ph(s3.a, 'Serra Angel') && ph(s3.a, 'Memnite') && on(s3.b, 'Wurmcoil Engine'));
  check('a phased-out creature is not on the battlefield (nothing can target or sweep it)', !s3.a.battlefield.some(p => p.card.name === 'Serra Angel' || p.card.name === 'Memnite'));
});
T('Guardian Pod: only my own creatures are offered (no opponent\'s), a seated person in a pod can phase theirs out; they come back at my untap', () => {
  const gs = pod(); lands(gs[0], 3, 'Plains'); putOn(gs[0], 'Serra Angel'); putOn(gs[1], 'Wurmcoil Engine'); putOn(gs[2], 'Memnite'); putOn(gs[3], 'Llanowar Elves');
  let opts = null; X.seated(gs[0], (d, q) => { if (d.kind === 'target' && d.what === 'phaseMany') { opts = d.options.map(o => o.card.name); return d.options; } }, () => { X.cast(gs[0], 'Guardian of Faith', true); });
  check('options are only mine', opts && opts.join() === 'Serra Angel', opts && opts.join());
  check('Serra Angel phased out; nobody else\'s board changed', ph(gs[0], 'Serra Angel') && on(gs[1], 'Wurmcoil Engine') && on(gs[2], 'Memnite') && on(gs[3], 'Llanowar Elves'));
  G.beginTurn(gs[1]); check('another player\'s untap does not bring it back', ph(gs[0], 'Serra Angel'));
  G.beginTurn(gs[0]); check('mine does', on(gs[0], 'Serra Angel') && !gs[0].phased);
});

// ---------------------------------------------------------------- Baral's Expertise (bounce half) and Galestrike
const BE = 'Baral\'s Expertise', GS = 'Galestrike';
T('Baral\'s Expertise: Duel auto returns up to three of their best artifacts/creatures; Galestrike returns only a tapped creature', () => {
  check('the lines are read', !X.by(BE).a.coverage.concat(X.by(GS).a.coverage).some(r => /ignored/.test(r.status) || (r.status === 'neutral' && r.tag !== 'opp')));
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 6, 'Plains');
  putOn(s.b, 'Wurmcoil Engine'); putOn(s.b, 'Serra Angel'); putOn(s.b, 'Sol Ring'); putOn(s.b, 'Memnite'); lands(s.b, 2, 'Island');
  X.cast(s.a, BE, true);
  const back = ['Wurmcoil Engine', 'Serra Angel', 'Sol Ring', 'Memnite'].filter(n => X.inHand(s.b, n)).length;
  check('their two real threats returned to their owner\'s hand (at most three), lands untouched', X.inHand(s.b, 'Wurmcoil Engine') && X.inHand(s.b, 'Serra Angel') && back <= 3 && s.b.battlefield.filter(p => /Island/.test(p.card.name)).length === 2, X.names(s.b));
  const t = duel(); t.a.activeTurn = true; t.b.activeTurn = false; lands(t.a, 3, 'Plains'); putOn(t.b, 'Wurmcoil Engine'); const sa = putOn(t.b, 'Serra Angel', true);
  X.cast(t.a, GS, true);
  check('Galestrike took the tapped Serra Angel, not the untapped Wurmcoil', X.inHand(t.b, 'Serra Angel') && on(t.b, 'Wurmcoil Engine'), X.names(t.b));
  const u = duel(); u.a.activeTurn = true; u.b.activeTurn = false; putOn(u.b, 'Wurmcoil Engine'); X.cast(u.a, GS, true);
  check('Galestrike with no tapped creature does nothing', on(u.b, 'Wurmcoil Engine'));
});
T('Baral\'s Expertise Duel seated: a person chooses up to three (own artifacts/creatures allowed), Galestrike offers only tapped creatures; default = autopilot', () => {
  const mk = () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 6, 'Plains'); putOn(s.a, 'Llanowar Elves'); putOn(s.b, 'Wurmcoil Engine'); putOn(s.b, 'Serra Angel'); putOn(s.b, 'Memnite'); return s; };
  const s = mk(); let opts = null, evs = []; X.seated(s.a, (d, q) => { if (d.what === 'bounceMany') { opts = d.options.map(o => o.card.name); return d.options.filter(o => o.card.name === 'Llanowar Elves' || o.card.name === 'Memnite'); } }, () => { evs = X.cast(s.a, BE, true).ev; });
  check('own Llanowar Elves is offered too (up to three, any player\'s)', opts && opts.includes('Llanowar Elves') && opts.includes('Wurmcoil Engine'), opts && opts.join());
  check('exactly the two chosen returned: own Elves to my hand, their Memnite to theirs', evs.some(e => /Returned your Llanowar Elves to hand/.test(e.text || '')) && X.inHand(s.b, 'Memnite') && on(s.b, 'Wurmcoil Engine') && on(s.b, 'Serra Angel'), X.names(s.a) + ' // ' + X.names(s.b));
  const a = mk(), b = mk(); X.cast(a.a, BE, true); X.seated(b.a, undefined, () => { X.cast(b.a, BE, true); });
  check('a person taking every default plays the autopilot\'s game', D.dump([a.a, a.b]) === D.dump([b.a, b.b]));
  const t = duel(); t.a.activeTurn = true; t.b.activeTurn = false; putOn(t.b, 'Wurmcoil Engine'); putOn(t.b, 'Serra Angel', true); let o2 = null;
  X.seated(t.a, (d, q) => { if (d.kind === 'target' && !o2) o2 = d.options.map(o => o.card.name); }, () => { X.cast(t.a, GS, true); });
  check('Galestrike offers only the tapped creature', o2 && o2.join() === 'Serra Angel', o2 && o2.join());
});
T('Baral\'s Expertise / Galestrike Pod: every opponent\'s artifacts and creatures are reachable, not only the nearest', () => {
  const gs = pod(); lands(gs[0], 6, 'Plains'); putOn(gs[1], 'Memnite'); putOn(gs[2], 'Serra Angel'); putOn(gs[3], 'Wurmcoil Engine');
  let opts = null; X.seated(gs[0], (d, q) => { if (d.what === 'bounceMany') { opts = d.options.map(o => o.card.name); return d.options; } }, () => { X.cast(gs[0], BE, true); });
  check('all three opponents\' permanents are offered and returned', opts && ['Memnite', 'Serra Angel', 'Wurmcoil Engine'].every(n => opts.includes(n)) && X.inHand(gs[1], 'Memnite') && X.inHand(gs[2], 'Serra Angel') && X.inHand(gs[3], 'Wurmcoil Engine'), opts && opts.join());
});

// R5-11 gap fill: Galestrike in a Pod (targets across every opponent, a seated person in a pod, the autopilot in a pod)
T('Galestrike Pod seated (R5-11): tapped creatures of all three opponents are offered, an untapped one is not; a person can bounce the FARTHEST one', () => {
  const gs = pod(); lands(gs[0], 3, 'Plains'); putOn(gs[1], 'Memnite', true); putOn(gs[2], 'Serra Angel', true); putOn(gs[3], 'Wurmcoil Engine', true); putOn(gs[2], 'Llanowar Elves');
  let opts = null; X.seated(gs[0], (d, q) => { if (d.kind === 'target' && !opts) { opts = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Wurmcoil Engine'); } }, () => { X.cast(gs[0], GS, true); });
  check('all three tapped creatures offered, untapped Elves not', opts && ['Memnite', 'Serra Angel', 'Wurmcoil Engine'].every(n => opts.includes(n)) && !opts.includes('Llanowar Elves'), opts && opts.join());
  check('the farthest opponent\'s Wurmcoil Engine went back to its owner; the others stayed', X.inHand(gs[3], 'Wurmcoil Engine') && !on(gs[3], 'Wurmcoil Engine') && on(gs[1], 'Memnite') && on(gs[2], 'Serra Angel') && on(gs[2], 'Llanowar Elves'), gs.map(X.names).join(' // '));
});
T('Galestrike Pod auto (R5-11): the autopilot takes a tapped creature from some opponent; with none tapped nothing happens; a person taking the default = the autopilot', () => {
  const mk = () => { const gs = pod(); lands(gs[0], 3, 'Plains'); putOn(gs[1], 'Memnite', true); putOn(gs[2], 'Serra Angel', true); putOn(gs[3], 'Wurmcoil Engine', true); return gs; };
  const a = mk(); X.cast(a[0], GS, true);
  check('exactly one tapped creature was returned', [['Memnite', 1], ['Serra Angel', 2], ['Wurmcoil Engine', 3]].filter(([n, i]) => X.inHand(a[i], n)).length === 1, a.map(X.names).join(' // '));
  const b = mk(); X.seated(b[0], undefined, () => { X.cast(b[0], GS, true); });
  check('seated default plays the autopilot\'s game', D.dump(a) === D.dump(b));
  const c = pod(); lands(c[0], 3, 'Plains'); putOn(c[2], 'Serra Angel'); X.cast(c[0], GS, true);
  check('no tapped creature: nothing returned', on(c[2], 'Serra Angel'));
});

// ---------------------------------------------------------------- Goldfish, matches, pods of these cards play to the end
T('Goldfish / Duel auto / Pod: a deck of these cards plays seeded games and matches to the end; Goldfish casts them with no opponent without a crash', () => {
  let ok = true, why = '';
  try {
    for (let s = 1; s <= 4; s++) G.simulate(X.deck, O, s); for (let s = 1; s <= 4; s++) G.playMatch(X.deck, X.deck, O, s, s % 2 === 0); G.playPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O], 5, ['a', 'b', 'c', 'd'], 0);
    const g = X.bare(3); lands(g, 6, 'Plains'); putOn(g, 'Memnite'); for (const n of ['Guardian of Faith', BE, GS]) X.cast(g, n, true);
  } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); }
  check('no engine error', ok, why);
});

// ---------------------------------------------------------------- Remote (Play a friend): the phase-out question reaches the caster's device; both devices end the same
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
(async () => {
  for (const [n, card, mk, ok] of [
    ['Guardian', 'Guardian of Faith', () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Plains'); putOn(s.a, 'Serra Angel'); putOn(s.b, 'Wurmcoil Engine'); return { gs: [s.a, s.b] }; }, g => ph(g[0], 'Serra Angel') && on(g[1], 'Wurmcoil Engine')],
    ['Galestrike', GS, () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Plains'); putOn(s.b, 'Wurmcoil Engine', true); putOn(s.b, 'Serra Angel', true); return { gs: [s.a, s.b] }; }, g => !on(g[1], 'Serra Angel') || !on(g[1], 'Wurmcoil Engine')],
    ['Baral\'s Expertise', BE, () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 6, 'Plains'); putOn(s.b, 'Wurmcoil Engine'); return { gs: [s.a, s.b] }; }, g => !on(g[1], 'Wurmcoil Engine') && X.inHand(g[1], 'Wurmcoil Engine')],
  ]) {
    try {
      const r = await remote(mk, gs => { const i = inst(gs[0], card); gs[0].hand.push(i); G.castCard(gs[0], i, true); }, q => q.options ? q.options.map((_, k) => k) : 'auto');
      const g = r.devs[0].gs;
      check(n + ' Remote: both devices end identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      if (n === 'Galestrike') check('Galestrike Remote: the target question went to the caster\'s seat (0), not the opponent\'s', r.log.includes('0:target') && !r.log.includes('1:target'), r.log.join(' '));
      check(n + ' Remote: the result is the same on both devices', ok(g) && ok(r.devs[1].gs), g.map(X.names).join(' // '));
    } catch (e) { check(n + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
