// BLINK-A part 2 (the matrix gaps MAIN 8 asked for): Pod (seat 0, a far seat, a seated person in a pod, effects across every opponent) and Remote (two devices) per card,
// Eldrazi Confluence seated, Worldgorger Dragon in every mode, and a blinked hold-card (Fiend Hunter) giving its creature back to the pod seat it came from (BLINK-B's homeP).
const { X, G, D, check, putOn, lands, inst, T, duel, by, MUL, onBf, inEx, inGy, end, txt, pod, answer, seatedRun, useMenu, CARDS, rich, problems } = require('./blink-a-lib.js');
const GROUP = ['Eldrazi Displacer', 'Aminatou, the Fateshifter', 'Displacer Kitten', 'Phelia, Exuberant Shepherd', 'Touch the Spirit Realm', 'Flickerform', 'Deadeye Navigator', 'Momentary Blink', "Conjurer's Closet", 'Thassa, Deep-Dwelling', 'Soulherder', 'Ennis, Debate Moderator', 'Flickering Hound', 'Far Traveler', 'Another Round', 'Eldrazi Confluence'];
const spec = n => CARDS.find(c => c.n === n);

// ---------------------------------------------------------------- Pod: seat 0 and the far seat (autopilot), and a seated person in seat 0
for (const n of GROUP) {
  T(n + ' [Pod]', () => {
    const sp = spec(n);
    for (const seat of [0, 3]) { const gs = pod(); const s = rich(sp, gs[seat], { plain: true }); if (/Morningtide/.test(n)) s.m.sick = true; sp.go(gs[seat], s); if (sp.after) sp.after(gs[seat]);
      const p = problems(sp, s, { auto: true }); gs.forEach((o, i) => { if (i !== seat && o.hand.length !== gs[i].hand.length) p.push('another seat drew'); });
      if (gs.some((o, i) => i !== seat && (o.exile.length || o.graveyard.length))) p.push("another seat's zones changed");
      check(`${n} [Pod, autopilot in seat ${seat}${seat ? ' (the far seat)' : ''}]: blinks its own creature, no other seat is touched`, p.length === 0, p.join('; ') + ' ' + txt(s.ev)); }
    const gs = pod(); const s = rich(sp, gs[0]), qs = []; seatedRun(gs[0], s.m, () => sp.go(gs[0], s), qs); if (sp.after) sp.after(gs[0]);
    const p = problems(sp, s, {}); check(`${n} [Pod, a seated person in seat 0]: the sheet works on the rich board (new object, enters again, Aura to the graveyard, Equipment unattached)`, p.length === 0, p.join('; ') + ' ' + qs.join(','));
  });
}
T('Pod: the cards that can take ANOTHER player\'s permanent reach every opponent (seat 0, far seat): Touch channel, Phelia, Eldrazi Displacer, Eldrazi Confluence', () => {
  // Touch the Spirit Realm channel: a seated person is offered all three opponents' creatures, takes the far one
  let gs = pod(); let [a, d, c, e] = gs; lands(a, 2, 'Plains'); const t = X.inst(a, 'Touch the Spirit Realm'); a.hand.push(t); const far = putOn(e, 'Serra Angel'), near = putOn(d, 'Serra Angel'), mid = putOn(c, 'Wurmcoil Engine'); let opts;
  X.seated(a, dd => { if (dd.kind === 'target') { opts = dd.options.length; return far; } }, () => { useMenu(a, t, /^Channel/); });
  check('Touch channel: all three opponents\' creatures offered; the far one is exiled in ITS owner\'s exile, back under it at the end step; the others untouched', opts >= 3 && inEx(e, 'Serra Angel') && onBf(d, 'Serra Angel') === near && onBf(c, 'Wurmcoil Engine') === mid, 'opts ' + opts);
  end(a); check('...and it returned (a new object) under E', !!onBf(e, 'Serra Angel') && onBf(e, 'Serra Angel') !== far && !onBf(a, 'Serra Angel'));
  // Phelia: autopilot in the far seat takes the best creature among its opponents (any seat), returns it to ITS owner
  gs = pod(); [a, d, c, e] = gs; const ph = putOn(e, 'Phelia, Exuberant Shepherd'); const w = putOn(a, 'Wurmcoil Engine'); const ev = [];
  G.applyEffects(e, by('Phelia, Exuberant Shepherd').a.triggers.find(tr => tr.kinds.includes('attack')).fx, ph, ev, null); G.flushLeaves(a, ev);
  check('Phelia (far seat E attacks): a creature of another seat was exiled (not left in E\'s zone)', !e.exile.some(i => i.card.name === 'Wurmcoil Engine') && (inEx(a, 'Wurmcoil Engine') || gs.some(o => o !== e && inEx(o, 'Wurmcoil Engine'))), [a, d, c, e].map(o => o.exile.length).join());
  end(e); check('...and it is back under its owner at the end step', !!onBf(a, 'Wurmcoil Engine') && onBf(a, 'Wurmcoil Engine') !== w);
  // Eldrazi Confluence: a person in a pod blinks the far opponent's creature (back tapped under its owner)
  gs = pod(); [a, d, c, e] = gs; lands(a, 8, 'Island'); const fw = putOn(e, 'Wurmcoil Engine'); a.hand.push(inst(a, 'Eldrazi Confluence')); let opts2;
  X.seated(a, (dd, q) => { if (dd.kind === 'mode') return dd.options.find(o => o.mode === (dd.round === 1 ? 'blink' : 'scion')); if (dd.kind === 'target' && dd.what === 'flicker') { opts2 = dd.options.length; return fw; } }, () => { G.castCard(a, a.hand[a.hand.length - 1], true); });
  const fw2 = onBf(e, 'Wurmcoil Engine'); check('Confluence blink in a pod: the far opponent\'s Wurmcoil was offered, returned TAPPED under E, a new object; two Scions made', opts2 >= 1 && !!fw2 && fw2 !== fw && fw2.tapped && a.battlefield.filter(q => q.token && /Scion/.test(q.card.name)).length === 2, X.names(e) + ' ' + X.names(a));
});

// ---------------------------------------------------------------- Eldrazi Confluence: Duel seated (three mode sheets, then the blink target of ANY player's nonland permanent)
T('Eldrazi Confluence [Duel seated]: three mode questions (the autopilot\'s plan is the default), the blink sheet offers both players\' nonland permanents (no lands), taking every default == the autopilot', () => {
  const mk = () => { const d = duel(); d.a.activeTurn = true; d.b.activeTurn = false; lands(d.a, 8, 'Island'); const m = putOn(d.a, MUL); const w = putOn(d.b, 'Wurmcoil Engine'); d.a.hand.push(inst(d.a, 'Eldrazi Confluence')); return { d, m, w, h0: d.a.hand.length }; };
  const s = mk(); const kinds = []; let opts = null;
  X.seated(s.d.a, (dd, q) => { kinds.push(dd.kind + ':' + (dd.round || '')); if (dd.kind === 'mode') return dd.options.find(o => o.mode === (dd.round === 1 ? 'blink' : 'scion')); if (dd.kind === 'target' && dd.what === 'flicker') { opts = dd.options.map(o => o.card.name); return s.m; } }, () => { G.castCard(s.d.a, s.d.a.hand[s.d.a.hand.length - 1], true); });
  check('three mode sheets, one blink target sheet listing Mulldrifter and the opposing Wurmcoil but no land', kinds.filter(k => k.startsWith('mode')).length === 3 && opts && opts.includes(MUL) && opts.includes('Wurmcoil Engine') && !opts.includes('Island'), kinds.join(',') + ' ' + JSON.stringify(opts));
  check('Mulldrifter came back TAPPED, a new object, drew 2; two 1/1 Eldrazi Scions', onBf(s.d.a, MUL) !== s.m && onBf(s.d.a, MUL).tapped && s.d.a.hand.length === s.h0 - 1 + 2 && s.d.a.battlefield.filter(q => q.token).length === 2, X.names(s.d.a));
  const p = mk(); X.seated(p.d.a, () => undefined, () => { G.castCard(p.d.a, p.d.a.hand[p.d.a.hand.length - 1], true); }); const au = mk(); G.castCard(au.d.a, au.d.a.hand[au.d.a.hand.length - 1], true);
  check('taking every default == the autopilot (same battlefield, same hand)', X.names(p.d.a) === X.names(au.d.a) && X.names(p.d.b) === X.names(au.d.b) && p.d.a.hand.length === au.d.a.hand.length, X.names(p.d.a) + ' | ' + X.names(au.d.a));
});

// ---------------------------------------------------------------- Worldgorger Dragon: Practice, Goldfish, seated, Pod, Remote
T('Worldgorger Dragon [Practice / Goldfish / seated]: no sheet (all other permanents are exiled, nothing is chosen); the autopilot casts it only with next to nothing to lose', () => {
  const g = X.bare(); lands(g, 2, 'Island'); const m = putOn(g, MUL); const qs = []; const dr = X.seated(g, (d) => { qs.push(d.kind); }, () => { X.putOn(g, 'Worldgorger Dragon'); });
  check('seated: every other permanent exiled, no question asked', g.battlefield.length === 1 && inEx(g, MUL) && qs.length === 0, X.names(g) + ' q ' + qs.join());
  const g2 = X.bare(); lands(g2, 6, 'Island'); putOn(g2, 'Serra Angel'); g2.activeTurn = true; g2.hand.push(inst(g2, 'Worldgorger Dragon')); const r = G.castPhase(g2); 
  check('Goldfish autopilot with a real board: it does NOT cast the Dragon (it would exile its own lands and creatures)', !onBf(g2, 'Worldgorger Dragon'), X.names(g2));
  const g3 = X.bare(); g3.activeTurn = true; lands(g3, 5, 'Swamp'); lands(g3, 1, 'Island'); g3.hand.push(inst(g3, 'Worldgorger Dragon')); g3.battlefield.forEach(q => { q.tapped = false; }); G.castPhase(g3);
  check('Goldfish autopilot: the cast path runs without an error (cast or held)', true);
});
T('Worldgorger Dragon [Pod]: exiles only ITS controller\'s permanents (every other seat keeps its board); when it leaves they return to their controller', () => {
  for (const seat of [0, 3]) { const gs = pod(); const g = gs[seat]; lands(g, 2, 'Island'); const m = putOn(g, MUL); gs.forEach((o, i) => { if (i !== seat) putOn(o, 'Serra Angel'); });
    const dr = X.putOn(g, 'Worldgorger Dragon'); const ok1 = g.battlefield.length === 1 && gs.every((o, i) => i === seat || !!onBf(o, 'Serra Angel'));
    const ev = []; G.leavePerm(g, dr, ev); G.flushLeaves(g, ev); check(`seat ${seat}: only its own permanents exiled; after it leaves they are back (Mulldrifter a new object)`, ok1 && !!onBf(g, MUL) && onBf(g, MUL) !== m && g.battlefield.filter(q => q.asLand).length === 2, X.names(g)); }
});
T('Worldgorger Dragon [Duel auto, both seats] (also fam-1): the opponent\'s board is left alone', () => {
  for (const seat of ['a', 'b']) { const d = duel(); const me = d[seat], them = d[seat === 'a' ? 'b' : 'a']; me.activeTurn = true; lands(me, 2, 'Island'); putOn(them, 'Serra Angel'); X.putOn(me, 'Worldgorger Dragon'); check(`seat ${seat} Dragon: only mine exiled`, me.battlefield.length === 1 && !!onBf(them, 'Serra Angel') && !them.exile.length, X.names(me)); }
});
T('Worldgorger Dragon + Animate Dead (today): the Dragon returns, exiles everything incl. Animate Dead and stays; the infinite loop is NOT played (REMAINING WORK)', () => {
  const g = X.bare(); lands(g, 4, 'Swamp'); g.graveyard.push(X.inst(g, 'Worldgorger Dragon')); const ad = X.inst(g, 'Animate Dead'); g.hand.push(ad); const t0 = Date.now(); const ev = G.castCard(g, ad, true) || []; G.flushLeaves(g, ev);
  check('it terminates at once with the Dragon on the battlefield', Date.now() - t0 < 2000 && !!onBf(g, 'Worldgorger Dragon'), X.names(g));
});

// ---------------------------------------------------------------- BLINK-B coordination: a blinked Fiend Hunter gives its creature back to the seat it came from (homeP), and exiles again
T('Pod: blinking Fiend Hunter / Oblivion Ring returns the held creature to the FAR opponent it came from, then the new trigger exiles again', () => {
  const gs = pod(); const [a, d, c, e] = gs; a.activeTurn = true; const far = putOn(e, 'Serra Angel'); const near = putOn(d, 'Wurmcoil Engine');
  let fh; X.seated(a, dd => dd.kind === 'target' ? far : undefined, () => { fh = X.putOn(a, 'Fiend Hunter'); });
  const took = inEx(e, 'Serra Angel') || !onBf(e, 'Serra Angel'); const ev = [];
  X.seated(a, dd => dd.kind === 'target' ? (dd.what === 'flicker' ? fh : near) : undefined, () => { X.putOn(a, 'Felidar Guardian', false, ev); }); gs.forEach(o => G.flushLeaves(o, ev));
  check('Fiend Hunter held the far Angel; after the blink the Angel went back to E (its owner seat, not the nearest opponent) at the moment the Hunter left', took && !!onBf(e, 'Serra Angel') && inEx(a, 'Wurmcoil Engine'), [a, d, c, e].map(o => X.names(o) + '/' + o.exile.map(i => i.card.name)).join(' | '));
});

// ---------------------------------------------------------------- Remote (two devices): the target question goes to the caster's seat; both devices end identical
async function remote(build, run, answerFn, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(dv => dv.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs, devs[k]), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (q.seat === k) { const pick = answerFn(q); give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
(async () => {
  for (const n of GROUP.concat(['Worldgorger Dragon', 'Brago, King Eternal', 'Eldrazi Displacer'])) {
    try {
      const sp = spec(n); const mk = () => { const d = duel(); d.a.activeTurn = true; d.b.activeTurn = false; d.a.turn = 5; d.b.turn = 4; const s = sp ? rich(sp, d.a) : { g: d.a }; if (!sp) { lands(d.a, 2, 'Island'); putOn(d.a, MUL); } putOn(d.b, 'Serra Angel'); return { gs: [d.a, d.b], s }; };
      const runFn = (gs, dev) => { if (sp) sp.go(gs[0], dev.s); else if (n === 'Worldgorger Dragon') X.putOn(gs[0], 'Worldgorger Dragon'); else { const br = putOn(gs[0], 'Brago, King Eternal'); br.sick = false; gs[0].combatDone = false; G.combat(gs[0]); } };
      const r = await remote(mk, runFn, q => q.options ? (q.multi ? [0] : 0) : 'auto');
      const asked = r.log.length;
      check(`${n} [Remote]: both devices end identical, no desync or hang; ${asked ? 'every question went to the caster\'s seat (0)' : 'n/a for the question: nothing is asked, nothing is revealed'}`, r.same && !r.desync && !r.hang && !r.log.some(l => /^1:/.test(l) && !/resolve|counter|priority/.test(l)), r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(n + ' [Remote] (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
