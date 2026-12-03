// R7-02: Pod reach. In a Pod the autopilot aims removal, edicts and answers at EVERY opponent, not only its faced neighbour (g.opp):
// pickRemovalTarget is the best target across all opponents (as phaseBest is), `answered` asks the target's controller, an autopilot third seat counters
// through tryCounter1(..., pa) from r602PodOthers, a single-target edict aims at the opponent it hurts most. Modes: Practice | Goldfish | Duel auto | Duel seated | Pod | Remote.
// Run: node tests/run.js r7-02
const X = require('./ct51-lib.js')(['Doom Blade', 'Go for the Throat', 'Swords to Plowshares', 'Cast Down', 'Steelbane Hydra', "Liliana's Triumph", 'Counterspell', 'Mana Leak', "Gale's Redirection", 'Oubliette', 'Cancel', 'Sudden Edict']);
const { G, D, check, putOn, lands, T, inst } = X;
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); gs[0].opp = gs[1]; return gs; };
const duel = X.duel, on = (g, n) => g.battlefield.some(p => p.card.name === n);
const txt = ev => (ev || []).map(e => e.text || '').join(' | ');
const REMOVAL = ['Doom Blade', 'Go for the Throat', 'Swords to Plowshares', 'Cast Down'];
const gone = (g, n) => !on(g, n);

for (const n of REMOVAL) {
  T(n + ': Practice/Goldfish do not crash; Duel auto both seats hit the opposing creature', () => {
    const g = X.bare(3); lands(g, 3, 'Swamp'); lands(g, 2, 'Plains'); X.cast(g, n, true); check(n + ' Practice (no opponent): nothing to hit, no crash', true);
    for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 3, 'Swamp'); lands(s[c], 2, 'Plains'); putOn(s[d], 'Serra Angel'); X.cast(s[c], n, true); check(n + ' Duel auto: seat ' + c + ' removes seat ' + d + "'s Serra Angel", gone(s[d], 'Serra Angel'), X.names(s[d])); }
  });
  T(n + ' Pod: the best creature of ANY opponent is hit (seat 0 casting; seat 3 casting)', () => {
    for (const [caster, hit] of [[0, 3], [0, 2], [3, 1]]) {
      const gs = pod(), c = gs[caster]; lands(c, 3, 'Swamp'); lands(c, 2, 'Plains'); for (const g of gs) if (g !== c) putOn(g, 'Memnite'); // below the removal bar
      putOn(gs[hit], 'Serra Angel'); c.opp = gs[(caster + 1) % 4]; X.cast(c, n, true);
      check(n + ' Pod seat ' + caster + ' (faced seat ' + ((caster + 1) % 4) + '): Serra Angel at seat ' + hit + ' is removed', gone(gs[hit], 'Serra Angel'), gs.map(X.names).join(' // '));
      check(n + ' Pod: the faced opponent is still the same afterwards', c.opp === gs[(caster + 1) % 4]);
    }
    const gs = pod(); lands(gs[0], 5, 'Swamp'); putOn(gs[1], 'Serra Angel'); putOn(gs[2], 'Wurmcoil Engine'); putOn(gs[3], 'Memnite'); X.cast(gs[0], n, true);
    if (n === 'Go for the Throat') check(n + ' Pod: an artifact creature (Wurmcoil, seat 2) is not a legal target, the Angel (seat 1) goes', gone(gs[1], 'Serra Angel') && on(gs[2], 'Wurmcoil Engine'), gs.map(X.names).join(' // '));
    else check(n + ' Pod: the biggest threat of three seats (Wurmcoil at seat 2, not the first one found) goes', gone(gs[2], 'Wurmcoil Engine') && on(gs[1], 'Serra Angel'), gs.map(X.names).join(' // '));
  });
  T(n + ' Duel seated + Pod seated: a person picks among every opponent\'s creatures; defaults = the autopilot', () => {
    const mk = () => { const gs = pod(); lands(gs[0], 5, 'Swamp'); lands(gs[0], 2, 'Plains'); putOn(gs[1], 'Memnite'); putOn(gs[2], 'Serra Angel'); putOn(gs[3], 'Wurmcoil Engine'); return gs; };
    let opts = null; const a = mk(); X.seated(a[0], (d) => { if (d.kind === 'target' && !opts) { opts = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Serra Angel'); } }, () => { X.cast(a[0], n, true); });
    check(n + ' Pod seated: the sheet lists creatures of all three opponents (as far as legal)', opts && opts.includes('Serra Angel') && (n === 'Go for the Throat' || (opts.includes('Memnite') && opts.includes('Wurmcoil Engine')) || n === 'Doom Blade' && opts.includes('Memnite')), String(opts));
    check(n + ' Pod seated: the picked Serra Angel (seat 2) is gone', gone(a[2], 'Serra Angel'), a.map(X.names).join(' // '));
    const b = mk(), c = mk(); X.cast(b[0], n, true); X.seated(c[0], null, () => { X.cast(c[0], n, true); });
    check(n + ' Pod seated taking every default: the same game as the autopilot', D.dump(b) === D.dump(c));
    const s = duel(); lands(s.a, 5, 'Swamp'); lands(s.a, 2, 'Plains'); putOn(s.b, 'Serra Angel'); const q = X.seated(s.a, null, () => { X.cast(s.a, n, true); });
    check(n + ' Duel seated: removes the Angel on the default, no stray question', gone(s.b, 'Serra Angel'), q.map(x => x.d.kind).join());
  });
}

// ---------------------------------------------------------------- counterspells from every autopilot seat
const hold = (g, n, k) => { const i = inst(g, n); g.hand.push(i); lands(g, k || 5, 'Island'); return i; };
const inGyOf = (g, n) => g.graveyard.some(i => i.card.name === n);
for (const n of ['Counterspell', 'Mana Leak', "Gale's Redirection"]) {
  T(n + ': Practice/Goldfish do not crash; Duel auto both seats counter a big spell', () => {
    const g = X.bare(3); hold(g, n); X.cast(g, 'Wurmcoil Engine', true); check(n + ' Practice (no opponent): the Wurmcoil resolves, no crash', on(g, 'Wurmcoil Engine'));
    for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; hold(s[d], n); lands(s[c], 1, 'Forest'); X.cast(s[c], 'Wurmcoil Engine', true); check(n + ' Duel auto: seat ' + d + ' counters seat ' + c + "'s Wurmcoil", gone(s[c], 'Wurmcoil Engine') && !s[d].hand.some(i => i.card.name === n), X.names(s[c])); }
  });
  T(n + ' Pod: the counterspell at EVERY seat (1, 2, 3) answers seat 0\'s big spell; a seat that does not hold one does not', () => {
    for (const seat of [1, 2, 3]) {
      const gs = pod(); hold(gs[seat], n); X.cast(gs[0], 'Wurmcoil Engine', true);
      check(n + ' Pod seat ' + seat + ': seat 0\'s Wurmcoil is countered, the card is spent', gone(gs[0], 'Wurmcoil Engine') && !gs[seat].hand.some(i => i.card.name === n) && (gs[seat].graveyard.some(i => i.card.name === n)), gs.map(X.names).join(' // '));
    }
    const gs = pod(); X.cast(gs[0], 'Wurmcoil Engine', true); check(n + ' Pod: nobody holds one: it resolves', on(gs[0], 'Wurmcoil Engine'));
    const f = pod(); hold(f[3], n); X.cast(f[2], 'Wurmcoil Engine', true); check(n + ' Pod: a FAR seat (3) answers seat 2\'s spell too (seat 2 faces seat 3: the faced path)', gone(f[2], 'Wurmcoil Engine'));
    const h = pod(); h[2].opp = h[3]; hold(h[1], n); X.cast(h[2], 'Wurmcoil Engine', true); check(n + ' Pod: seat 1 answers seat 2\'s spell although seat 2 faces seat 3', gone(h[2], 'Wurmcoil Engine') && !h[1].hand.some(i => i.card.name === n));
  });
  T(n + ' Pod seated: a seated person at a far seat is asked and may pass; a seated person who is not holding one changes nothing', () => {
    const mk = () => { const gs = pod(); hold(gs[2], n); return gs; };
    const a = mk(), b = mk(); X.cast(a[0], 'Wurmcoil Engine', true); X.seated(b[1], null, () => { X.cast(b[0], 'Wurmcoil Engine', true); });
    check(n + ' Pod seated (seat 1 holds no counter, defaults): the same game as the autopilot', D.dump(a) === D.dump(b));
    const c = mk(); const qs = X.seated(c[2], (d) => d.kind === 'counter' ? null : undefined, () => { X.cast(c[0], 'Wurmcoil Engine', true); });
    check(n + ' Pod seated (seat 2 holds it): asked, declined: the Wurmcoil resolves, the card stays', on(c[0], 'Wurmcoil Engine') && c[2].hand.some(i => i.card.name === n), qs.map(x => x.d.kind).join());
    const d2 = mk(); const q2 = X.seated(d2[2], null, () => { X.cast(d2[0], 'Wurmcoil Engine', true); });
    check(n + ' Pod seated (seat 2, default): asked, the default counters (= the autopilot seat, R7-02)', gone(d2[0], 'Wurmcoil Engine') && q2.some(x => x.d.kind === 'counter'), q2.map(x => x.d.kind).join());
    const s = duel(); hold(s.b, n); const q3 = X.seated(s.b, null, () => { X.cast(s.a, 'Wurmcoil Engine', true); });
    check(n + ' Duel seated: the default counters', gone(s.a, 'Wurmcoil Engine') && q3.some(x => x.d.kind === 'counter'), q3.map(x => x.d.kind).join());
  });
}

// ---------------------------------------------------------------- single-target edict (Sudden Edict) and Steelbane Hydra, Oubliette
T('Sudden Edict: Practice/Goldfish do nothing; Duel auto both seats; Pod aims at the opponent it hurts most (sole big creature), a far seated person gets the sacrifice sheet', () => {
  const g = X.bare(3); lands(g, 3, 'Swamp'); X.cast(g, 'Sudden Edict', true); check('Edict Practice (no opponent): no crash', true);
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; putOn(s[d], 'Serra Angel'); X.cast(s[c], 'Sudden Edict', true); check('Edict Duel auto: seat ' + d + ' sacrifices', gone(s[d], 'Serra Angel')); }
  const mk = () => { const gs = pod(); putOn(gs[1], 'Memnite'); putOn(gs[1], 'Llanowar Elves'); putOn(gs[2], 'Memnite'); putOn(gs[3], 'Serra Angel'); return gs; };
  const a = mk(); X.cast(a[0], 'Sudden Edict', true);
  check('Edict Pod: seat 3 (far, a lone Serra Angel) sacrifices it; seats 1 and 2 keep theirs', gone(a[3], 'Serra Angel') && on(a[1], 'Memnite') && on(a[1], 'Llanowar Elves') && on(a[2], 'Memnite'), a.map(X.names).join(' // '));
  const c = mk(); let sheet = null; X.seated(c[3], (d) => { if (d.kind === 'sacrifice') { sheet = d.options.map(o => o.card.name); } }, () => { X.cast(c[0], 'Sudden Edict', true); });
  check('Edict Pod seated: the far seat 3 person gets the sacrifice sheet with its legal creature', sheet && sheet.join() === 'Serra Angel', String(sheet));
  const b = mk(), e = mk(); X.cast(b[0], 'Sudden Edict', true); X.seated(e[3], null, () => { X.cast(e[0], 'Sudden Edict', true); });
  check('Edict Pod seated at seat 3 taking the defaults: the same game as the autopilot', D.dump(b) === D.dump(e));
  const f = mk(); let asked = 0; X.seated(f[1], (d) => { if (d.kind === 'sacrifice') asked++; }, () => { X.cast(f[0], 'Sudden Edict', true); });
  check('Edict Pod seated at seat 1 (not the one hit): not asked', asked === 0, asked);
  const q = pod(); putOn(q[1], 'Memnite'); X.cast(q[3], 'Sudden Edict', true); check('Edict Pod seat 3 casting: seat 1 sacrifices (the only creature on the table)', gone(q[1], 'Memnite'));
});
T('Steelbane Hydra (autopilot ability): destroys the best artifact of ANY opponent, answered by that seat; Duel auto both seats; Practice no crash', () => {
  const g = X.bare(3); lands(g, 3, 'Forest'); const h0 = putOn(g, 'Steelbane Hydra'); h0.counters = 2; G.useAbilities(g, []); check('Hydra Practice (no opponent): no crash, nothing destroyed', h0.counters === 2);
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 3, 'Forest'); const h = putOn(s[c], 'Steelbane Hydra'); h.counters = 2; putOn(s[d], 'Wurmcoil Engine'); G.useAbilities(s[c], []); check('Hydra Duel auto: seat ' + c + ' destroys seat ' + d + "'s Wurmcoil", gone(s[d], 'Wurmcoil Engine') && h.counters === 1, X.names(s[d])); }
  const gs = pod(); lands(gs[0], 3, 'Forest'); const h = putOn(gs[0], 'Steelbane Hydra'); h.counters = 2; putOn(gs[1], 'Memnite'); putOn(gs[3], 'Wurmcoil Engine'); G.useAbilities(gs[0], []);
  check('Hydra Pod: the far seat 3\'s Wurmcoil is destroyed (faced seat 1 has only a Memnite below the bar)', gone(gs[3], 'Wurmcoil Engine') && h.counters === 1 && gs[0].opp === gs[1], gs.map(X.names).join(' // '));
  const t = pod(); lands(t[3], 3, 'Forest'); const h3 = putOn(t[3], 'Steelbane Hydra'); h3.counters = 2; t[3].opp = t[0]; putOn(t[1], 'Wurmcoil Engine'); G.useAbilities(t[3], []);
  check('Hydra Pod from the far seat 3: seat 1\'s Wurmcoil (not its faced seat 0) is destroyed', gone(t[1], 'Wurmcoil Engine'), t.map(X.names).join(' // '));
});
T('Oubliette Pod: the best creature of any seat phases out, answered by its controller (R7-02 `answered`)', () => {
  const gs = pod(); lands(gs[0], 3, 'Swamp'); putOn(gs[1], 'Memnite'); putOn(gs[3], 'Wurmcoil Engine'); X.cast(gs[0], 'Oubliette', true);
  check('Oubliette Pod: the far seat 3 Wurmcoil is gone (phased) and seat 1 untouched', gone(gs[3], 'Wurmcoil Engine') && gs[0].battlefield.some(p => p.card.name === 'Oubliette' && (p.phaseLinked || []).length > 0) && on(gs[1], 'Memnite') && gs[0].opp === gs[1], gs.map(X.names).join(' // '));
  const s = duel(); putOn(s.b, 'Wurmcoil Engine'); X.cast(s.a, 'Oubliette', true); check('Oubliette Duel auto: phased out', gone(s.b, 'Wurmcoil Engine'));
});
T('no engine error: simulate, a match and a pod run with these cards', () => {
  let ok = true, why = '';
  try { for (let k = 1; k <= 3; k++) G.simulate(X.deck, O, k); for (let k = 1; k <= 3; k++) G.playMatch(X.deck, X.deck, O, k, k % 2 === 0); G.playPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O], 5, ['a', 'b', 'c', 'd'], 0); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); }
  check('Goldfish / Duel / Pod runs: no error', ok, why);
});
// ---------------------------------------------------------------- Remote (Play a friend): the questions reach the right seat's device; both devices end the same
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = {}, waiting = {}, log = [], out = { desync: null, hang: false };
  const own = k => (k === 0 ? [pids[0]] : pids.slice(1)); const give = (seat, a) => { wire[seat] = wire[seat] || []; if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => (wire[seat] = wire[seat] || []).length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (own(k).includes(q.seat)) { const pick = answer(q); give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}

(async () => {
  const podB = setup => () => { const gs = pod(); setup(gs); return { gs }; };
  for (const [n, mk, run, ok, pids] of [
    ['Doom Blade (Pod, seat 0 seated, far seat 3 hit)', podB(gs => { lands(gs[0], 3, 'Swamp'); putOn(gs[1], 'Memnite'); putOn(gs[3], 'Serra Angel'); }), gs => X.cast(gs[0], 'Doom Blade', true), gs => gone(gs[3], 'Serra Angel'), [0, 1]],
    ['Go for the Throat (Pod, seat 0 seated, far seat 3 hit)', podB(gs => { lands(gs[0], 3, 'Swamp'); lands(gs[0], 2, 'Plains'); putOn(gs[1], 'Memnite'); putOn(gs[3], 'Serra Angel'); }), gs => X.cast(gs[0], 'Go for the Throat', true), gs => gone(gs[3], 'Serra Angel'), [0, 1]],
    ['Swords to Plowshares (Pod, seat 0 seated, far seat 3 hit)', podB(gs => { lands(gs[0], 3, 'Swamp'); lands(gs[0], 2, 'Plains'); putOn(gs[1], 'Memnite'); putOn(gs[3], 'Serra Angel'); }), gs => X.cast(gs[0], 'Swords to Plowshares', true), gs => gone(gs[3], 'Serra Angel'), [0, 1]],
    ['Cast Down (Pod, seat 0 seated, far seat 3 hit)', podB(gs => { lands(gs[0], 3, 'Swamp'); lands(gs[0], 2, 'Plains'); putOn(gs[1], 'Memnite'); putOn(gs[3], 'Serra Angel'); }), gs => X.cast(gs[0], 'Cast Down', true), gs => gone(gs[3], 'Serra Angel'), [0, 1]],
    ['Oubliette (Pod, seat 0 seated, far seat 3 hit)', podB(gs => { lands(gs[0], 3, 'Swamp'); lands(gs[0], 2, 'Plains'); putOn(gs[1], 'Memnite'); putOn(gs[3], 'Serra Angel'); }), gs => X.cast(gs[0], 'Oubliette', true), gs => gone(gs[3], 'Serra Angel'), [0, 1]],
    ['Mana Leak (Pod, seat 2 seated holds it)', podB(gs => { hold(gs[2], 'Mana Leak'); }), gs => X.cast(gs[0], 'Wurmcoil Engine', true), gs => gone(gs[0], 'Wurmcoil Engine'), [0, 2]],
    ['Counterspell (Pod, seat 2 seated holds it)', podB(gs => { hold(gs[2], 'Counterspell'); }), gs => X.cast(gs[0], 'Wurmcoil Engine', true), gs => gone(gs[0], 'Wurmcoil Engine'), [0, 2]],
    ["Gale's Redirection (Pod, seat 3 seated holds it)", podB(gs => { hold(gs[3], "Gale's Redirection"); }), gs => X.cast(gs[0], 'Wurmcoil Engine', true), gs => gone(gs[0], 'Wurmcoil Engine'), [0, 3]],
    ['Sudden Edict (Pod, seat 3 seated sacrifices)', podB(gs => { putOn(gs[1], 'Memnite'); putOn(gs[1], 'Llanowar Elves'); putOn(gs[3], 'Serra Angel'); }), gs => X.cast(gs[0], 'Sudden Edict', true), gs => gone(gs[3], 'Serra Angel'), [0, 3]],
  ]) {
    try {
      const r = await remote(mk, run, q => q.options ? q.options.map((_, k) => k).slice(0, 1) : 'auto', pids);
      check(n + ' Remote: both devices end identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(n + ' Remote: the result holds on both devices', ok(r.devs[0].gs) && ok(r.devs[1].gs), r.devs[0].gs.map(X.names).join(' // '));
    } catch (e) { check(n + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
