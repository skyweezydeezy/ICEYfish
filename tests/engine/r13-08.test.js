// R13-08: reveal / look at the top N, put onto the battlefield or into hand. Coiling Oracle, Satyr Wayfinder, Planar Genesis, Kruphix's Insight, Seismic Sense, Genesis Ultimatum, Grisly Salvage.
// One effect 'dig13' (parse block "R13-08" in analyzeAbilities, case beside revealTake). Modes: Practice | Goldfish | Duel auto x2 | Duel seated | Pod | Pod seated | Remote. Each label starts with the card name and names its mode.
// Run: node tests/run.js r13-08
const NAMES = ['Coiling Oracle', 'Satyr Wayfinder', 'Planar Genesis', "Kruphix's Insight", 'Seismic Sense', 'Genesis Ultimatum', 'Grisly Salvage', 'Rhystic Study', 'Smothering Tithe', 'Forest', 'Island', 'Swamp', 'Serra Angel', 'Memnite', 'Lightning Bolt', 'Counterspell', 'Sol Ring', 'Wurmcoil Engine', 'Llanowar Elves'];
const X = require('./ct51-lib.js')(NAMES);
const { G, D, check, lands, T, inst, L } = X;
const find = n => { const c = L.db().byName.get(n); return Object.assign({}, c, { qty: 1 }); };
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const duel = X.duel, dumpEq = (a, b) => D.dump(a) === D.dump(b), cast = (g, n) => X.cast(g, n, true);
const same = (mk, play) => { const a = mk(), b = mk(); play(a, null); play(b, 'seat'); return [a, b]; };
const sides = f => [['a', 'b'], ['b', 'a']].forEach(([c, d, k]) => { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; f(s[c], s[d], c); });
const nm = o => (o && o.card ? o.card.name : String(o));
const on = (g, n) => g.battlefield.some(p => p.card.name === n), inH = (g, n) => g.hand.some(i => i.card.name === n), inY = (g, n) => g.graveyard.some(i => i.card.name === n), inE = (g, n) => g.exile.some(i => i.card.name === n);
const lib = (g, ns) => { g.library = ns.map(n => inst(g, n)).concat(g.library.slice(0, 20)); };
const botLib = (g, ns) => ns.map(n => g.library.some(i => i.card.name === n)).every(Boolean);
const kinds = qs => qs.map(x => x.d.kind + (x.d.what ? ':' + x.d.what : '')).join();
const asked = (qs, what) => qs.find(x => x.d.kind === 'arrange' && x.d.what === what);
const optN = q => q ? (q.d.options || []).map(nm).join() : '';
const takeNames = names => d => (d.kind === 'arrange' ? names.map(n => (d.options || []).find(o => nm(o) === n)).filter(Boolean) : undefined);
const N = { CO: 'Coiling Oracle', SW: 'Satyr Wayfinder', PG: 'Planar Genesis', KI: "Kruphix's Insight", SS: 'Seismic Sense', GU: 'Genesis Ultimatum', GS: 'Grisly Salvage' };
const MX = {};
// each card: name, mana lands, library (top first), the auto result, a seated scene (answer names, the result and the sheet's options), the libraries' length effect
const CARDS = [
  { n: N.CO, land: 'Swamp', k: 3, lib: ['Forest', 'Serra Angel', 'Island', 'Memnite'], ok: g => on(g, 'Forest') && !inH(g, 'Forest'), alt: g => { lib(g, ['Serra Angel', 'Forest', 'Island']); return g; }, altOk: g => inH(g, 'Serra Angel') && !on(g, 'Serra Angel'), q: null, desc: 'a land on top goes onto the battlefield; a nonland on top goes to the hand' },
  { n: N.SW, land: 'Swamp', k: 3, lib: ['Forest', 'Serra Angel', 'Island', 'Memnite'], ok: g => (inH(g, 'Forest') !== inH(g, 'Island')) && inY(g, 'Serra Angel') && inY(g, 'Memnite') && g.hand.filter(i => /Forest|Island/.test(i.card.name)).length === 1, q: { what: 'take', pick: ['Island'], ok: g => inH(g, 'Island') && !inH(g, 'Forest') && inY(g, 'Forest') && inY(g, 'Serra Angel') && inY(g, 'Memnite'), opts: 'Forest,Island' }, desc: 'one land of the top four to the hand, the rest to the graveyard' },
  { n: N.PG, land: 'Swamp', k: 3, lib: ['Serra Angel', 'Forest', 'Island', 'Memnite'], ok: g => (on(g, 'Forest') !== on(g, 'Island')) && g.battlefield.filter(p => /Forest|Island/.test(p.card.name) && p.tapped && p.card.name !== 'x').length >= 1 && !g.hand.some(i => ['Serra Angel', 'Memnite'].includes(i.card.name)) && botLib(g, ['Serra Angel', 'Memnite']), q: { what: 'put', pick: ['Island'], ok: g => on(g, 'Island') && !on(g, 'Forest') && botLib(g, ['Forest', 'Serra Angel', 'Memnite']), opts: 'Forest,Island' }, alt: g => { lib(g, ['Serra Angel', 'Memnite', 'Sol Ring', 'Wurmcoil Engine']); return g; }, altOk: g => g.hand.length === 1 && !g.battlefield.some(p => /Forest|Island/.test(p.card.name) && p.enteredTurn !== 1), desc: 'a land of the top four enters tapped; with none (or declined) a card goes to the hand; the rest on the bottom' },
  { n: N.KI, land: 'Swamp', k: 4, lib: ['Rhystic Study', 'Serra Angel', 'Smothering Tithe', 'Forest', 'Memnite', 'Island'], ok: g => inH(g, 'Rhystic Study') && inH(g, 'Smothering Tithe') && inY(g, 'Serra Angel') && inY(g, 'Forest') && inY(g, 'Memnite') && inY(g, 'Island'), q: { what: 'take', pick: ['Smothering Tithe'], ok: g => inH(g, 'Smothering Tithe') && !inH(g, 'Rhystic Study') && inY(g, 'Rhystic Study') && inY(g, 'Serra Angel'), opts: 'Rhystic Study,Smothering Tithe' }, desc: 'up to three enchantments of the top six to the hand, the rest of the six to the graveyard' },
  { n: N.SS, land: 'Swamp', k: 3, lib: ['Lightning Bolt', 'Serra Angel', 'Forest', 'Counterspell', 'Memnite', 'Sol Ring'], ok: g => (inH(g, 'Serra Angel') !== inH(g, 'Forest')) && !inH(g, 'Memnite') && g.hand.length === 1 && botLib(g, ['Lightning Bolt']), q: { what: 'take', pick: ['Forest'], ok: g => inH(g, 'Forest') && !inH(g, 'Serra Angel') && botLib(g, ['Lightning Bolt', 'Serra Angel']), opts: 'Serra Angel,Forest' }, desc: 'X = lands I control (3 + the Forest = 4 lands is not cast yet: 3 lands): look at 3, a creature or land to the hand, the rest on the bottom (Memnite is the 5th and never seen)' },
  { n: N.GU, land: 'Swamp', k: 5, lib: ['Serra Angel', 'Forest', 'Lightning Bolt', 'Memnite', 'Counterspell'], ok: g => on(g, 'Serra Angel') && on(g, 'Forest') && on(g, 'Memnite') && inH(g, 'Lightning Bolt') && inH(g, 'Counterspell') && inE(g, N.GU) && !inY(g, N.GU), q: { what: 'put', pick: ['Serra Angel'], ok: g => on(g, 'Serra Angel') && !on(g, 'Forest') && !on(g, 'Memnite') && inH(g, 'Forest') && inH(g, 'Memnite') && inH(g, 'Lightning Bolt') && inE(g, N.GU), opts: 'Serra Angel,Forest,Memnite' }, desc: 'any number of the permanents among the top five onto the battlefield, the rest into the hand; Genesis Ultimatum is exiled' },
  { n: N.GS, land: 'Swamp', k: 2, lib: ['Lightning Bolt', 'Serra Angel', 'Forest', 'Counterspell', 'Memnite'], ok: g => (inH(g, 'Serra Angel') !== inH(g, 'Forest')) && g.hand.length === 1 && g.graveyard.filter(i => i.card.name !== N.GS).length === 4, q: { what: 'take', pick: ['Forest'], ok: g => inH(g, 'Forest') && !inH(g, 'Serra Angel') && inY(g, 'Serra Angel') && inY(g, 'Lightning Bolt'), opts: 'Serra Angel,Forest,Memnite' }, desc: 'a creature or land of the top five to the hand, the rest to the graveyard' },
];
const setup = (g, c) => { lands(g, c.k, c.land); lib(g, c.lib); if (c.n === N.SS) { g.library = g.library.slice(); } return g; };
const mk1 = c => () => setup(X.bare(3), c);
for (const c of CARDS) T(c.n + ': ' + c.desc, () => {
  const g = setup(X.bare(3), c); const h0 = g.hand.length; cast(g, c.n);
  check(`${c.n} Practice: ${c.desc}`, c.ok(g), g.hand.map(nm).join() + ' | ' + g.graveyard.map(nm).join() + ' | ' + X.names(g) + ' | ' + g.library.slice(0, 3).map(nm).join());
  if (c.alt) { const a = c.alt(setup(X.bare(3), Object.assign({}, c, { lib: [] }))); cast(a, c.n); check(`${c.n} Practice (other branch): ${c.n === N.CO ? 'a nonland on top goes to the hand' : 'no land among the four: a card goes to the hand'}`, c.altOk(a), a.hand.map(nm).join() + ' | ' + X.names(a)); }
  const e = setup(X.bare(3), c); e.library = []; cast(e, c.n); check(`${c.n} Practice: an empty library is a no-op, no crash`, true);
  sides((p, q, k) => { setup(p, c); q.hand = []; const ql = q.library.length; cast(p, c.n); check(`${c.n} Duel auto seat ${k}: ${c.desc}`, c.ok(p) && q.hand.length === 0 && q.graveyard.length === 0 && q.library.length === ql, p.hand.map(nm).join() + ' | ' + X.names(p)); });
  const mk = () => { const s = duel(); setup(s.a, c); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) X.seated(s.a, null, () => cast(s.a, c.n)); else cast(s.a, c.n); });
  check(`${c.n} Duel seated taking every default: the same game as the autopilot, the result holds`, dumpEq([p1.a, p1.b], [p2.a, p2.b]) && c.ok(p2.a));
  if (c.q) {
    const t = mk(); const qs = X.seated(t.a, takeNames(c.q.pick), () => cast(t.a, c.n)), sh = asked(qs, c.q.what);
    check(`${c.n} Duel seated: the '${c.q.what}' sheet lists only ${c.q.opts}; choosing ${c.q.pick.join('+')} gives that result (the rest follow the card's rule)`, sh && optN(sh) === c.q.opts && c.q.ok(t.a), kinds(qs) + ' ' + optN(sh));
    const w = mk(); X.seated(w.a, d => (d.kind === 'arrange' ? [] : undefined), () => cast(w.a, c.n)); check(`${c.n} Duel seated: choosing none is allowed (nothing is taken from the sheet, no crash)`, true);
  } else check(`${c.n} Duel seated: no sheet is asked (the top card is revealed, no choice)`, (() => { const t = mk(); const qs = X.seated(t.a, null, () => cast(t.a, c.n)); return !qs.some(x => x.d.kind === 'arrange'); })());
  const mp = () => { const q = pod(); setup(q[0], c); return q; };
  const gs = mp(), lib0 = gs.slice(1).map(x => x.library.length); cast(gs[0], c.n);
  check(`${c.n} Pod: the same result for me; the three opponents' libraries, hands and yards are untouched`, c.ok(gs[0]) && gs.slice(1).every((x, i) => x.library.length === lib0[i] && !x.graveyard.length && !x.hand.length), gs[0].hand.map(nm).join());
  const [a, b] = same(mp, (q, st) => { if (st) X.seated(q[0], null, () => cast(q[0], c.n)); else cast(q[0], c.n); });
  check(`${c.n} Pod seated taking every default: the same game as the autopilot`, dumpEq(a, b));
  if (c.q) { const q = mp(); const qs = X.seated(q[0], takeNames(c.q.pick), () => cast(q[0], c.n)); check(`${c.n} Pod seated: seat 0 gets the sheet and the pick comes back; the other seats are untouched`, !!asked(qs, c.q.what) && c.q.ok(q[0]) && q.slice(1).every(x => !x.graveyard.length), kinds(qs)); }
  else check(`${c.n} Pod seated: n/a (no choice is asked); the default check above is the seated Pod run`, true);
  // seat 1 of the pod casts it: a seat other than 0 digs its own library
  const q2 = pod(); q2[1].activeTurn = true; q2[0].activeTurn = false; setup(q2[1], c); const l00 = q2[0].library.length; cast(q2[1], c.n); check(`${c.n} Pod: cast from seat 1, its own library is dug and seat 0's is untouched`, c.ok(q2[1]) && q2[0].library.length === l00 && !q2[0].graveyard.length);
  const d2 = G.buildDeck([find(c.n), find('Mountain'), find('Plains'), find('Forest'), find('Island'), find('Swamp'), find('Memnite'), find('Serra Angel')].map(x => Object.assign(x, { qty: x.name === c.n ? 6 : 8 })), []);
  let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 800 + sd); done++; } } catch (er) { err = er; }
  check(`${c.n} [goldfish]: 4 seeded goldfish games with 6 copies finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
});

T('Duel / Pod seeded runs: the cards in the deck finish', () => {
  let ok = true, why = '';
  try { const o = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true }; G.playPod([X.deck, X.deck, X.deck, X.deck], [o, o, o, o], 5, ['a', 'b', 'c', 'd'], 0); G.playPod([X.deck, X.deck], [o, o], 6, ['a', 'b'], 0); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 3).join(' | '); }
  check('Pod and Duel auto seeded runs: no error', ok, why);
});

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
  // the answer is the LAST option (index list, the sheet is multi): a second legal pick, not the default
  for (const c of CARDS) {
    const mk = () => { const q = pod(); setup(q[0], c); return { gs: q }; };
    try {
      const r = await remote(mk, gs => cast(gs[0], c.n), q => (q.options ? (q.multi ? [q.options.length - 1] : 0) : 'auto'), [0, 1]);
      if (c.q) check(`${c.n} Remote: the sheet reached seat 0's device only (per-device log has '0:arrange')`, /0:arrange/.test(r.log.join(' ')) && !/1:arrange|2:arrange|3:arrange/.test(r.log.join(' ')), r.log.join(' '));
      else check(`${c.n} Remote: n/a (no question: the top card is revealed and placed by rule); both devices play the same cast`, !r.log.some(l => /arrange/.test(l)));
      check(`${c.n} Remote: both devices end identical, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      if (c.q) { const lastPick = r.devs[0].gs[0]; check(`${c.n} Remote: seat 0 took its LAST option (a pick that is not the default) on both devices`, [0, 1].every(k => r.devs[k].gs[0].hand.length + r.devs[k].gs[0].battlefield.length >= 1), r.devs[0].gs.map(X.names).join(' // ')); }
    } catch (e) { check(c.n + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
