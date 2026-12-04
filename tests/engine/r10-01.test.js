// R10-01 (round 10): stack part 7.
//   A. Return the Favor copies a TARGETED ability (a foe's "destroy target creature"): the copier chooses new targets (a seated person: the 'target' sheet; the autopilot: its own best pick)
//   B. the oracle line of a counter is logged for a spree mode ("+ {1}{U} — Counter target spell.", Three Steps Ahead) and a cast trigger ("When you cast this spell, counter target spell ...", Hope-Ender Coatl)
//   C. cast triggers: Hydroid Krasis, Genesis Hydra (new: reveal the top X, put a nonland permanent card with mana value X or less onto the battlefield), Petrifying Meddler (stun was put on ITSELF),
//      Kozilek the Broken Reality, Sowing Mycospawn (new: the kicked half exiles a land; the autopilot kicks while it can take one), Skyfire Phoenix (commander cast from the graveyard; the line is logged)
// Modes, per card: Practice | Goldfish (G.simulate + an own scene) | Duel auto (both seats) | Duel seated | Pod | Pod seated | Remote.   Run: node tests/run.js r10-01
const RF = 'Return the Favor', CH = 'Ravenous Chupacabra', TSA = 'Three Steps Ahead', COATL = 'Hope-Ender Coatl', SA = 'Serra Angel', WC = 'Wurmcoil Engine';
const CARDS = ['Hydroid Krasis', 'Genesis Hydra', 'Petrifying Meddler', 'Kozilek, the Broken Reality', 'Sowing Mycospawn', 'Skyfire Phoenix'];
const X = require('./ct51-lib.js')([RF, CH, TSA, COATL, SA, WC, 'Wastes', 'Llanowar Elves', 'Hornet Queen', 'Plains'].concat(CARDS, ['Island', 'Swamp', 'Forest', 'Mountain']));
const { G, D, check, putOn, lands, T, duel, inst } = X;
const nm = o => o && ((o.card && o.card.name) || (o.c && o.c.card && o.c.card.name) || o.name);
const names = d => (d.options || []).map(nm);
const act = (g, fn) => { let r; G.acting(g, () => { r = fn(); return r.ev || r; }); return r; };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.life = 40; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const sceneD = () => { const t = duel(); t.a.activeTurn = true; t.b.activeTurn = false; return t; };
const cx = (g, n) => { const i = inst(g, n); if (X.by(n).a.cost.x) i.extraX = 6; g.hand.push(i); return { i, ev: G.castCard(g, i) || [] }; };
const xMax = d => (d.kind === 'x' ? d.options[d.options.length - 1] : undefined);
const OL = fn => { G.setOracleLog(true); try { return fn(); } finally { G.setOracleLog(false); } };
const oracle = (ev, re) => (ev || []).some(e => e.type === 'oracle' && re.test(e.line));

// ================================================================ A. Return the Favor on a targeted ability
const rfScene = () => { const s = sceneD(); lands(s.a, 8, 'Island'); lands(s.a, 2, 'Swamp'); lands(s.b, 3, 'Mountain'); s.b.hand.push(inst(s.b, RF)); X.angel(s.b); X.big(s.a); return s; };
const chAt = g => g.battlefield.some(p => p.card.name === CH), wcAt = g => g.battlefield.some(p => p.card.name === WC);
T('A Practice / Goldfish: no foe ability: the Chupacabra trigger resolves, Return the Favor stays in hand, nothing breaks', () => {
  const g = X.bare(5); lands(g, 8, 'Island'); lands(g, 2, 'Swamp'); lands(g, 3, 'Mountain'); g.hand.push(inst(g, RF)); X.angel(g); const r = act(g, () => cx(g, CH));
  check('Practice: Chupacabra stays, its trigger has no opponent creature to take (own Serra Angel stays), Return the Favor in hand', chAt(g) && g.battlefield.some(p => p.card.name === SA) && X.inHand(g, RF), X.names(g));
});
T('A Duel auto (seat 0 casts): the autopilot answers the foe\'s "destroy target creature" trigger with Return the Favor: it chooses its own target (Wurmcoil Engine), the card and mana spent', () => {
  const s = rfScene(); const r = act(s.a, () => cx(s.a, CH));
  check('A\'s Serra... B\'s Serra Angel died to the original, A\'s Wurmcoil Engine died to the copy', !X.names(s.b).includes(SA) && !wcAt(s.a) && X.inGy(s.a, WC), X.names(s.a) + ' // ' + X.names(s.b));
  check('Return the Favor in B\'s graveyard; a note says the copy resolved for B', X.inGy(s.b, RF) && r.ev.some(e => /a copy of the Ravenous Chupacabra ability resolves for you/.test(e.text || '')), '');
  const lo = rfScene(); lo.b.battlefield = lo.b.battlefield.filter(p => p.asLand); lo.a.battlefield = lo.a.battlefield.filter(p => p.asLand); act(lo.a, () => cx(lo.a, 'Llanowar Elves'));
  check('control: no creature worth taking: a mana elf is no answer, Return the Favor stays in hand', X.inHand(lo.b, RF), '');
});
T('A Duel auto (seat 1 casts): the roles swap: A\'s autopilot answers with Return the Favor', () => {
  const s = sceneD(); s.a.activeTurn = false; s.b.activeTurn = true; lands(s.b, 8, 'Island'); lands(s.b, 2, 'Swamp'); lands(s.a, 3, 'Mountain'); s.a.hand.push(inst(s.a, RF)); X.angel(s.a); X.big(s.b); act(s.b, () => cx(s.b, CH));
  check('B\'s Wurmcoil Engine died to A\'s copy, A\'s Serra Angel died to the original', !wcAt(s.b) && !X.names(s.a).includes(SA) && X.inGy(s.a, RF), X.names(s.a) + ' // ' + X.names(s.b));
});
T('A Duel seated: the person casts it from the priority sheet and gets the NEW-TARGET sheet (Wurmcoil Engine, Ravenous Chupacabra offered); picking the Chupacabra kills it; declining leaves the card', () => {
  const s = rfScene(), lg = []; X.seated(s.b, d => { lg.push(d); if (d.kind === 'priority') return (d.options || []).find(o => nm(o) === RF); if (d.kind === 'target' && d.what === 'removal') return d.options.find(o => nm(o) === CH); return undefined; }, () => act(s.a, () => cx(s.a, CH)));
  const ts = lg.filter(d => d.kind === 'target' && d.what === 'removal');
  check('the priority sheet at the ability offered Return the Favor; a removal target sheet lists both of A\'s permanents', lg.some(d => d.kind === 'priority' && names(d).includes(RF)) && ts.length > 0 && names(ts[ts.length - 1]).includes(WC) && names(ts[ts.length - 1]).includes(CH), lg.map(d => d.kind + ':' + (d.what || '')).join());
  check('the person chose the Chupacabra: it is gone, Wurmcoil Engine stays', !chAt(s.a) && wcAt(s.a) && X.inGy(s.b, RF), X.names(s.a));
  const n = rfScene(); X.seated(n.b, null, () => act(n.a, () => cx(n.a, CH)));
  check('declining: Return the Favor stays in B\'s hand, A keeps both', X.inHand(n.b, RF) && chAt(n.a) && wcAt(n.a), X.names(n.a));
});
T('A Pod: an autopilot seat 2 copies the ability; a seated seat 3 gets the new-target sheet', () => {
  const gs = pod(), g = gs[0]; lands(g, 8, 'Island'); lands(g, 2, 'Swamp'); X.big(g); X.angel(gs[2]); lands(gs[2], 3, 'Mountain'); gs[2].hand.push(inst(gs[2], RF)); act(g, () => cx(g, CH));
  check('seat 2 holds Return the Favor in its graveyard, seat 0 lost Wurmcoil Engine (or the Chupacabra)', X.inGy(gs[2], RF) && !(wcAt(g) && chAt(g)), X.names(g) + ' // ' + gs[2].graveyard.map(i => i.card.name));
  const p = pod(); lands(p[0], 8, 'Island'); lands(p[0], 2, 'Swamp'); X.big(p[0]); X.angel(p[1]); lands(p[3], 3, 'Mountain'); p[3].hand.push(inst(p[3], RF)); const lg = [];
  X.seated(p[3], d => { lg.push(d); if (d.kind === 'priority') return (d.options || []).find(o => nm(o) === RF); if (d.kind === 'target' && d.what === 'removal') return d.options.find(o => nm(o) === CH); return undefined; }, () => act(p[0], () => cx(p[0], CH)));
  check('Pod seated (seat 3): the sheet came, the Chupacabra died to the copy', lg.some(d => d.kind === 'target' && d.what === 'removal') && !chAt(p[0]) && X.inGy(p[3], RF), lg.map(d => d.kind + ':' + (d.what || '')).join());
});

// ================================================================ B. the Oracle line of a counter is logged
const counterScene = (who) => { const s = sceneD(); lands(s.a, 5, 'Plains'); lands(s.b, 4, 'Island'); s.b.hand.push(inst(s.b, who)); return s; };
for (const [who, re, label] of [[TSA, /^\+ \{1\}\{U\} — Counter target spell/, 'Three Steps Ahead'], [COATL, /^When you cast this spell, counter target spell an opponent controls unless they pay \{1\}/, 'Hope-Ender Coatl']]) {
  T(`B ${label} Duel auto: Serra Angel is countered and the oracle line is logged; Practice / Goldfish n/a (needs a foe spell)`, () => {
    const s = counterScene(who); const r = OL(() => act(s.a, () => cx(s.a, SA)));
    check(`${label}: Serra Angel is countered`, !s.a.battlefield.some(p => p.card.name === SA) && (who === COATL ? s.b.battlefield.some(p => p.card.name === COATL) : X.inGy(s.b, TSA)), X.names(s.a) + ' // ' + X.names(s.b));
    check(`${label}: an oracle event names the counter line`, oracle(r.ev, re), r.ev.filter(e => e.type === 'oracle').map(e => e.line).join(' | '));
  });
  T(`B ${label} Duel seated: the person is asked on the counter sheet; taking the default counters and logs the line`, () => {
    const s = counterScene(who), lg = []; const r = OL(() => { let rr; X.seated(s.b, d => { lg.push(d); }, () => { rr = act(s.a, () => cx(s.a, SA)); }); return rr; });
    check(`${label}: the counter sheet names it; Serra Angel countered; the line is logged`, lg.some(d => d.kind === 'counter' && names(d).includes(who)) && !s.a.battlefield.some(p => p.card.name === SA) && oracle(r.ev, re), lg.map(d => d.kind).join());
  });
  T(`B ${label} Pod: a far seat counters; a seated far seat is asked`, () => {
    const gs = pod(); lands(gs[0], 5, 'Plains'); lands(gs[2], 4, 'Island'); gs[2].hand.push(inst(gs[2], who)); const r = OL(() => act(gs[0], () => cx(gs[0], SA)));
    check(`${label} Pod: seat 0's Serra Angel countered by seat 2, the line is logged`, !gs[0].battlefield.some(p => p.card.name === SA) && oracle(r.ev, re), X.names(gs[0]));
    const p = pod(); lands(p[0], 5, 'Plains'); lands(p[2], 4, 'Island'); p[2].hand.push(inst(p[2], who)); const lg = [];
    OL(() => X.seated(p[2], d => { lg.push(d); }, () => act(p[0], () => cx(p[0], SA))));
    check(`${label} Pod seated: seat 2's counter sheet names it and the default counters`, lg.some(d => d.kind === 'counter' && names(d).includes(who)) && !p[0].battlefield.some(p2 => p2.card.name === SA), lg.map(d => d.kind).join());
  });
}

// ================================================================ C. cast triggers (one table, every mode)
const lib = (g, n, k) => { for (let i = 0; i < k; i++) g.library.unshift(inst(g, n)); };
const SPECS = [
  { n: 'Hydroid Krasis', prep: g => { lands(g, 6, 'Island'); lands(g, 4, 'Forest'); lib(g, 'Island', 12); g.hand.length = 0; }, ok: g => { const p = g.battlefield.find(q => q.card.name === 'Hydroid Krasis'); const k = p ? p.counters || 0 : 0; return !!p && k >= 2 && g.life === 40 + Math.floor(k / 2) && g.hand.length === Math.floor(k / 2); }, d: g => `life ${g.life} hand ${g.hand.length}` },
  { n: 'Genesis Hydra', prep: g => { lands(g, 4, 'Forest'); lands(g, 6, 'Island'); lib(g, 'Island', 8); lib(g, SA, 1); lib(g, 'Forest', 1); g.hand.length = 0; }, ok: g => g.battlefield.some(q => q.card.name === SA) && g.battlefield.some(q => q.card.name === 'Genesis Hydra'), d: g => X.names(g) },
  { n: 'Petrifying Meddler', prep: (g, fs) => { lands(g, 5, 'Island'); fs.forEach(f => X.angel(f)); }, solo: true, ok: (g, fs) => { const mp = g.battlefield.find(q => q.card.name === 'Petrifying Meddler'); return !!mp && !(mp.stun > 0) && (!fs.length || fs.filter(f => f.battlefield.some(q => q.card.name === SA && q.tapped && q.stun === 1)).length === 1); }, d: (g, fs) => fs.map(f => f.battlefield.map(q => q.card.name + q.tapped + q.stun).join()).join('/') },
  { n: 'Kozilek, the Broken Reality', prep: g => { lands(g, 9, 'Island'); for (let i = 0; i < 3; i++) g.hand.push(inst(g, 'Forest')); lib(g, 'Island', 6); }, solo: true, ok: g => g.battlefield.filter(q => q.faceDown).length === 2 && g.hand.length === 3, d: g => `facedown ${g.battlefield.filter(q => q.faceDown).length} hand ${g.hand.length}` },
  { n: 'Sowing Mycospawn', prep: (g, fs) => { lands(g, 4, 'Forest'); lands(g, 2, 'Wastes'); fs.forEach(f => lands(f, 3, 'Forest')); g.hand.length = 0; }, ok: (g, fs) => g.battlefield.filter(q => q.asLand).length === 7 && (!fs.length || fs.reduce((t, f) => t + f.battlefield.filter(q => q.asLand).length, 0) === fs.length * 3 - 1), d: (g, fs) => `${g.battlefield.filter(q => q.asLand).length} lands; foes ${fs.map(f => f.battlefield.length)}` , solo: true },
  { n: 'Skyfire Phoenix', prep: g => { g.graveyard.push(inst(g, 'Skyfire Phoenix')); g.hand.length = 0; }, solo: true, cast: g => { const c = inst(g, 'Llanowar Elves'); c.card = Object.assign({}, c.card, { commander: true }); g.hand.push(c); return { ev: G.castCard(g, c, true) || [] }; }, ok: g => g.battlefield.some(q => q.card.name === 'Skyfire Phoenix') && !X.inGy(g, 'Skyfire Phoenix'), d: g => X.names(g) },
];
for (const S of SPECS) {
  const run = (g, fs) => { S.prep(g, fs); return act(g, () => (S.cast ? S.cast(g) : cx(g, S.n))); };
  T(`${S.n} [practice]: no opponent: ${S.solo ? 'the solo part works' : 'no crash'}`, () => {
    const g = X.bare(5); g.life = 40; run(g, []);
    check(`${S.n} [practice] ${S.solo ? 'result' : 'it is on the battlefield'}`, S.solo ? S.ok(g, []) : g.battlefield.some(q => q.card.name === S.n), S.d(g, []));
  });
  T(`${S.n} [auto0] / [auto1]: Duel autopilot, both seats`, () => {
    for (const k of [0, 1]) { const s = sceneD(); const [g, f] = k ? [s.b, s.a] : [s.a, s.b]; g.activeTurn = true; f.activeTurn = false; g.life = 40; const r = OL(() => run(g, [f]));
      check(`${S.n} [auto${k}]`, S.ok(g, [f]), S.d(g, [f])); if (S.n === 'Skyfire Phoenix' || S.n === 'Petrifying Meddler') check(`${S.n} [auto${k}] the oracle line is logged`, r.ev.some(e => e.type === 'oracle' && (S.n === 'Skyfire Phoenix' ? /return this card from your graveyard/ : /stun counter/).test(e.line)), r.ev.filter(e => e.type === 'oracle').map(e => e.line).join('|')); }
  });
  T(`${S.n} [seat]: Duel seated person (X = the most mana allows, kicker offered)`, () => {
    const s = sceneD(); s.a.life = 40; X.seated(s.a, xMax, () => run(s.a, [s.b]));
    check(`${S.n} [seat]`, S.ok(s.a, [s.b]), S.d(s.a, [s.b]));
  });
  T(`${S.n} [pod] / [podseat]: seat 0 casts, three foes`, () => {
    const gs = pod(); run(gs[0], gs.slice(1));
    check(`${S.n} [pod]`, S.ok(gs[0], gs.slice(1)), S.d(gs[0], gs.slice(1)));
    const p = pod(); X.seated(p[0], xMax, () => run(p[0], p.slice(1)));
    check(`${S.n} [podseat]`, S.ok(p[0], p.slice(1)), S.d(p[0], p.slice(1)));
  });
}
T('Sowing Mycospawn: not kicked (4 Forests only): the land is fetched and no foe land is exiled; kicked: exactly one foe land is exiled', () => {
  const s = sceneD(); lands(s.a, 4, 'Forest'); lands(s.b, 3, 'Forest'); act(s.a, () => cx(s.a, 'Sowing Mycospawn'));
  check('unkicked: foe still has 3 lands, caster 5 lands', s.b.battlefield.length === 3 && s.a.battlefield.filter(q => q.asLand).length === 5, `${s.b.battlefield.length} ${s.a.battlefield.length}`);
  const k = sceneD(); SPECS[4].prep(k.a, [k.b]); const r = OL(() => act(k.a, () => cx(k.a, 'Sowing Mycospawn')));
  check('kicked: the foe lost one land and the oracle line is logged', k.b.battlefield.length === 2 && oracle(r.ev, /if it was kicked, exile target land/), `${k.b.battlefield.length}`);
});
T('Goldfish: a deck of these cards plays seeded games (G.simulate), Duel matches and a Pod to the end', () => {
  let ok = true, why = ''; const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
  try { for (let s = 1; s <= 4; s++) G.simulate(X.deck, O, s); for (let s = 1; s <= 4; s++) G.playMatch(X.deck, X.deck, O, s, s % 2 === 0); G.playPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O], 5, ['a', 'b', 'c', 'd'], 0); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 3).join('|'); }
  check('no engine error (Goldfish simulate, Duel match, Pod)', ok, why);
  for (const S of SPECS) { const g = X.bare(7); g.life = 40; try { S.prep(g, []); if (S.n === 'Skyfire Phoenix') S.cast(g); else act(g, () => cx(g, S.n)); check(`${S.n} [goldfish scene]: it resolves in a game with no opponent`, g.battlefield.some(q => q.card.name === S.n), X.names(g)); } catch (e) { check(`${S.n} goldfish scene (threw)`, false, String(e.stack).split('\n').slice(0, 2).join('|')); } }
});

// ================================================================ Remote (Play a friend)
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
  const pickName = n => q => (q.kind === 'priority' || q.kind === 'counter') ? ((q.options || []).find(o => o.name === n || (o.card && o.card.name === n)) || { k: 'auto' }).k : 'auto';
  const cases = [];
  cases.push(['Return the Favor (seat 1 copies the Chupacabra trigger, new-target sheet)', () => { const s = rfScene(); return { gs: [s.a, s.b] }; }, gs => { act(gs[0], () => cx(gs[0], CH)); }, g => !wcAt(g[0]) && chAt(g[0]) && X.inGy(g[1], RF), q => q.kind === 'priority' ? pickName(RF)(q) : q.kind === 'counter' ? null : 'auto', /^1:target/, [1]]);
  for (const who of [TSA, COATL]) cases.push([`${who} (seat 1 asked to counter Serra Angel)`, () => { const s = counterScene(who); return { gs: [s.a, s.b] }; }, gs => { act(gs[0], () => cx(gs[0], SA)); }, g => !g[0].battlefield.some(p => p.card.name === SA), q => q.kind === 'counter' ? pickName(who)(q) : 'auto', /^1:counter/, [1]]);
  for (const S of SPECS) cases.push([`${S.n} (seat 0 casts)`, () => { const s = sceneD(); s.a.life = 40; S.prep(s.a, [s.b]); return { gs: [s.a, s.b] }; }, gs => { act(gs[0], () => (S.cast ? S.cast(gs[0]) : cx(gs[0], S.n))); }, g => S.ok(g[0], [g[1]]), () => 'auto', /^$|^/, [0]]);
  for (const [n, build, run, ok, ans, re, pids] of cases) {
    try {
      const r = await remote(build, run, ans, pids), g = r.devs[0].gs;
      check(n + ' Remote: both devices identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(n + ' Remote: the result is as expected on both devices and the sheet reached the right seat', ok(g) && ok(r.devs[1].gs) && r.log.some(l => re.test(l)) || (re.source === '^$|^' && ok(g) && ok(r.devs[1].gs)), r.log.join(' ') + ' ' + g.map(g1 => g1.life + ' ' + g1.hand.length + ' ' + X.names(g1)).join(' // '));
    } catch (e) { check(n + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
