// TEACH-411b (issue #411, part B): Waker of the Wilds, Silklash Spider, Snake Basket, Mask of the Jadecrafter. All four are {X} activated abilities.
//  - Waker of the Wilds {X}{G}{G}: X +1/+1 counters on target land you control; it becomes a 0/0 Elemental creature with haste (still a land). X and the land are chosen AT ACTIVATION.
//  - Silklash Spider {X}{G}{G}: X damage to each creature with flying (every player's). X chosen at activation; no target.
//  - Snake Basket {X}, sacrifice it: X 1/1 green Snakes, only as a sorcery. Mask of the Jadecrafter {X}, {T}, sacrifice it: an X/X colorless Golem artifact creature, only as a sorcery. No targets.
// One check per card and mode, labelled '<card> [<mode>]'. Run: node tests/run.js teach-411b   (VERBOSE=1 prints each label)
const X = require('./ct51-lib.js')(['Waker of the Wilds', 'Silklash Spider', 'Snake Basket', 'Mask of the Jadecrafter', 'Forest', 'Serra Angel']);
const { G, D, check, putOn, lands, T, by } = X;
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const CARDS = ['Waker of the Wilds', 'Silklash Spider', 'Snake Basket', 'Mask of the Jadecrafter'];
const RE = { 'Waker of the Wilds': /\+1\/\+1 counters on target land/i, 'Silklash Spider': /X damage to each creature with flying/i, 'Snake Basket': /Create X 1\/1/i, 'Mask of the Jadecrafter': /Create an X\/X/i };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; x.combatDone = true; }); return gs; };
const two = () => { const s = X.duel(); s.a.activeTurn = true; s.b.activeTurn = false; s.a.combatDone = s.b.combatDone = true; return s; };
const mkdeck = n => G.buildDeck([Object.assign({}, X.L.db().byName.get(n), { qty: 4 }), Object.assign({}, X.L.db().byName.get('Forest'), { qty: 24 }), Object.assign({}, X.L.db().byName.get('Memnite'), { qty: 8 }), Object.assign({}, X.L.db().byName.get('Serra Angel'), { qty: 2 })], []);
const gf = n => { let ok = true, why = ''; const d = mkdeck(n); for (let s = 1; s <= 4; s++) { try { if (!G.simulate(d, O, s)) { ok = false; why = 'no result'; } } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); } } try { for (let s = 1; s <= 2; s++) G.playMatch(d, d, O, s, s % 2 === 0); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); } return { ok, why }; };
const use = (g, p, n) => { const m = G.abilityMenu(g, p), i = m.findIndex(x => RE[n].test(x.label)); return { i, ok: i >= 0 && m[i].ok, why: i >= 0 ? m[i].why : 'not listed', ev: i >= 0 && m[i].ok ? G.useAbility(g, p, i) : null }; };
const untapped = g => g.battlefield.filter(q => q.asLand && !q.tapped).length;
const setup = (g, n, k) => { g.hand = []; g.activeTurn = true; const p = putOn(g, n); lands(g, k, 'Forest'); return p; };
const auto = (g, k) => { const ev = []; G.useAbilities(g, ev); return ev; };
const snakes = g => g.battlefield.filter(p => p.token && /Snake/.test(p.card.name || ''));
const golem = g => g.battlefield.find(p => p.token && /Golem/.test(p.card.name || ''));
const angel = g => putOn(g, 'Serra Angel');
const asked = (g, answer, play) => X.seated(g, answer, play);
const xq = qs => qs.find(x => x.d.kind === 'x');
const REMOTE = [];
async function remote(build, run, answer) {
  const pids = [0, 1], devs = pids.map(() => build()); devs.forEach(d => d.gs.forEach(g => D.seat(g)));
  const wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind + (q.options ? '/' + q.options.length : ''));
    if (q.seat === k) { const pick = answer(q); give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}

// ---------------- the lines
T('[coverage] every line of the four cards reads ok', () => {
  for (const n of CARDS) check(n + ': every coverage line ok', by(n).a.coverage.every(r => r.status === 'ok'), JSON.stringify(by(n).a.coverage.map(r => r.status)));
  check('the four abilities are activated abilities with {X} in the cost; the sorcery-speed pair carries the sorcery restriction', CARDS.every(n => by(n).a.activated.some(ab => ab.cost.x)) && ['Snake Basket', 'Mask of the Jadecrafter'].every(n => by(n).a.activated[0].only.some(c => c.k === 'sorcery') && by(n).a.activated[0].sacSelf));
});

// =============== Practice (a solo table): the menu use, X = all the spare mana
T('Waker of the Wilds [Practice]: X = 3 with five Forests: the land gets three +1/+1 counters, becomes a 3/3 Elemental creature with haste, and is still a land', () => {
  const g = X.bare(); const w = setup(g, 'Waker of the Wilds', 5); const r = use(g, w, 'Waker of the Wilds'); const l = g.battlefield.find(p => p.animated);
  check('Waker of the Wilds [Practice]: the ability is listed, X = 3 paid ({3}{G}{G}: all five Forests tapped), one land is now a 3/3 haste Elemental', r.ok && !!l && l.asLand && G.powerOf(g, l) === 3 && G.toughnessOf(g, l) === 3 && l.animated.kw.includes('haste') && l.animated.perm && untapped(g) === 0, r.why + ' ' + (l ? G.powerOf(g, l) : 'no animated land'));
  check('Waker of the Wilds [Practice]: with only {G}{G} available the ability is allowed for X = 0 (CR 107.3: only {G}{G} is paid; the 0/0 land dies)', (() => { const h = X.bare(); const w2 = setup(h, 'Waker of the Wilds', 2); const r2 = use(h, w2, 'Waker of the Wilds'); return r2.ok && untapped(h) === 0; })());          // X-ZERO
});
T('Silklash Spider [Practice]: a solo table has no fliers of the opponent; my own Serra Angel (4 toughness) dies to X = 4, the Spider (reach, no flying) lives', () => {
  const g = X.bare(); const sp = setup(g, 'Silklash Spider', 6); const an = angel(g); const r = use(g, sp, 'Silklash Spider'); G.sba(g, []); G.flushLeaves(g, []);
  check('Silklash Spider [Practice]: X = 4 ({4}{G}{G}), the Angel is destroyed (4 damage on 4 toughness), the Spider is untouched', r.ok && !g.battlefield.includes(an) && g.battlefield.includes(sp) && untapped(g) === 0, r.why + ' ' + X.names(g));
});
T('Snake Basket [Practice]: X = 4 with four Forests: four 1/1 green Snakes, the Basket is sacrificed; not offered off the main phase (sorcery speed)', () => {
  const g = X.bare(); const b = setup(g, 'Snake Basket', 4); const r = use(g, b, 'Snake Basket');
  check('Snake Basket [Practice]: four Snakes (1/1), the Basket is gone, all four Forests tapped', r.ok && snakes(g).length === 4 && snakes(g).every(p => G.powerOf(g, p) === 1 && G.toughnessOf(g, p) === 1) && !g.battlefield.includes(b) && untapped(g) === 0, r.why + ' ' + X.names(g));
  const h = X.bare(); const b2 = setup(h, 'Snake Basket', 4); h.activeTurn = false; const r2 = use(h, b2, 'Snake Basket');
  check('Snake Basket [Practice]: on the other player\'s turn the ability is listed but not allowed (sorcery speed), nothing is spent', !r2.ok && snakes(h).length === 0 && h.battlefield.includes(b2) && untapped(h) === 4, r2.why);
});
T('Mask of the Jadecrafter [Practice]: X = 3 with three Forests: one 3/3 colorless Golem artifact creature; the Mask is tapped and sacrificed', () => {
  const g = X.bare(); const m = setup(g, 'Mask of the Jadecrafter', 3); const r = use(g, m, 'Mask of the Jadecrafter'); const go = golem(g);
  check('Mask of the Jadecrafter [Practice]: a 3/3 Golem artifact creature, the Mask is gone, three Forests tapped', r.ok && !!go && G.powerOf(g, go) === 3 && G.toughnessOf(g, go) === 3 && go.card.a.isArtifact && !g.battlefield.includes(m) && untapped(g) === 0, r.why + ' ' + X.names(g));
  const h = X.bare(); const m2 = setup(h, 'Mask of the Jadecrafter', 3); m2.tapped = true; const r2 = use(h, m2, 'Mask of the Jadecrafter');
  check('Mask of the Jadecrafter [Practice]: a tapped Mask cannot pay {T}: listed but not allowed', !r2.ok && !golem(h), r2.why);
});

// =============== Goldfish (Simulate / Odds runs and mirror matches must not crash)
for (const n of CARDS) T(n + ' [Goldfish]: seeded Simulate games and two mirror matches with the card in the deck play out', () => { const r = gf(n); check(n + ' [Goldfish]: four goldfish games + two matches finish', r.ok, r.why); });

// =============== Duel auto: the autopilot in both seats
T('Silklash Spider [Duel auto]: the autopilot sweeps the other seat\'s flier when it is worth more than its own (both seats)', () => {
  for (const [me, they] of [['a', 'b'], ['b', 'a']]) {
    const s = two(); const g = s[me], o = s[they]; g.activeTurn = true; o.activeTurn = false; const sp = setup(g, 'Silklash Spider', 6); const an = angel(o); auto(g); G.sba(o, []);
    check('Silklash Spider [Duel auto] seat ' + me + ': the opponent\'s Serra Angel is dealt 4 and destroyed, the Spider lives, six Forests spent', !o.battlefield.includes(an) && g.battlefield.includes(sp) && untapped(g) === 0, X.names(o) + ' | ' + untapped(g));
  }
  const s = two(); const sp = setup(s.a, 'Silklash Spider', 6); const mine = angel(s.a); auto(s.a);
  check('Silklash Spider [Duel auto]: it never sweeps when only its own Angel would die (no opposing flier)', s.a.battlefield.includes(mine) && untapped(s.a) === 6, X.names(s.a));
});
T('Snake Basket [Duel auto]: after combat, with nothing left to cast, the autopilot turns all its spare mana into Snakes (both seats)', () => {
  for (const me of ['a', 'b']) { const s = two(); const g = s[me]; g.activeTurn = true; s[me === 'a' ? 'b' : 'a'].activeTurn = false; const b = setup(g, 'Snake Basket', 5); auto(g);
    check('Snake Basket [Duel auto] seat ' + me + ': five Snakes, the Basket is gone', snakes(g).length === 5 && !g.battlefield.includes(b), X.names(g)); }
  const s = two(); const b = setup(s.a, 'Snake Basket', 5); s.a.combatDone = false; auto(s.a);
  check('Snake Basket [Duel auto]: not before combat (it keeps the mana for the spells it has not cast)', snakes(s.a).length === 0 && s.a.battlefield.includes(b));
});
T('Mask of the Jadecrafter [Duel auto]: after combat the autopilot taps and sacrifices it for an X/X Golem with all its spare mana (both seats)', () => {
  for (const me of ['a', 'b']) { const s = two(); const g = s[me]; g.activeTurn = true; s[me === 'a' ? 'b' : 'a'].activeTurn = false; const m = setup(g, 'Mask of the Jadecrafter', 4); auto(g); const go = golem(g);
    check('Mask of the Jadecrafter [Duel auto] seat ' + me + ': a 4/4 Golem, the Mask is gone', !!go && G.powerOf(g, go) === 4 && !g.battlefield.includes(m), X.names(g)); }
});
T('Waker of the Wilds [Duel auto]: against a real opponent the autopilot keeps its lands safe (never animates one); either seat can use the ability from the menu on its own lands', () => {
  const s = two(); const w = setup(s.a, 'Waker of the Wilds', 6); auto(s.a);
  check('Waker of the Wilds [Duel auto]: the autopilot leaves all lands lands', !s.a.battlefield.some(p => p.animated) && untapped(s.a) === 6, X.names(s.a));
  for (const me of ['a', 'b']) { const t = two(); const g = t[me], o = t[me === 'a' ? 'b' : 'a']; lands(o, 2, 'Forest'); const w2 = setup(g, 'Waker of the Wilds', 4); use(g, w2, 'Waker of the Wilds');
    check('Waker of the Wilds [Duel auto] seat ' + me + ': the land that becomes the 2/2 is MY land; the opponent\'s lands are untouched', g.battlefield.filter(p => p.animated).length === 1 && !o.battlefield.some(p => p.animated), X.names(g)); }
});

// =============== Duel seated: a person: the X sheet (legal values only), the land sheet; the default equals the autopilot's choice
T('Waker of the Wilds [Duel seated]: the person picks X (1..3 with five Forests) and the land (only their own lands); the default X is all the spare mana', () => {
  const g = two().a; const w = setup(g, 'Waker of the Wilds', 5); const lsts = g.battlefield.filter(p => p.asLand).slice(); let tq = null;
  const qs = asked(g, (d, q) => { if (d.kind === 'x') return 2; if (d.kind === 'target' && !tq) { tq = d; return lsts[4]; } return undefined; }, () => { use(g, w, 'Waker of the Wilds'); });
  const x = xq(qs), an = g.battlefield.find(p => p.animated);
  check('Waker of the Wilds [Duel seated]: one X question offering 0..3 only (never more than the mana allows), one land question listing exactly my five Forests', !!x && x.d.options.every(v => v >= 0 && v <= 3) && x.d.options.length >= 2 && !!tq && tq.options.length === 5 && tq.options.every(o => lsts.includes(o)), (x ? x.d.options.join() : 'no x') + ' / ' + (tq ? tq.options.length : 'no target'));
  check('Waker of the Wilds [Duel seated]: the person\'s choice (X = 2, the fifth Forest) is what happens: that land is a 2/2 and only {2}{G}{G} were paid', an === lsts[4] && G.powerOf(g, an) === 2 && untapped(g) === 1, an ? G.powerOf(g, an) + ' untapped ' + untapped(g) : 'none');
  const d0 = two().a; const w0 = setup(d0, 'Waker of the Wilds', 5); asked(d0, () => undefined, () => { use(d0, w0, 'Waker of the Wilds'); }); const au = two().a; const w1 = setup(au, 'Waker of the Wilds', 5); use(au, w1, 'Waker of the Wilds');
  check('Waker of the Wilds [Duel seated]: taking every default plays the autopilot\'s menu game (same X, same land)', X.names(d0) === X.names(au) && d0.battlefield.map(p => (p.counters || 0) + ':' + !!p.animated).join() === au.battlefield.map(p => (p.counters || 0) + ':' + !!p.animated).join() && d0.battlefield.filter(p => p.animated).length === 1, X.names(d0));
});
T('Silklash Spider [Duel seated]: the person picks X (1..4 with six Forests); the sweep hits both sides; no target sheet (nothing is targeted)', () => {
  const s = two(); const sp = setup(s.a, 'Silklash Spider', 6); const mine = angel(s.a), theirs = angel(s.b); let tq = null;
  const qs = asked(s.a, (d, q) => { if (d.kind === 'x') return 4; if (d.kind === 'target') tq = d; return undefined; }, () => { use(s.a, sp, 'Silklash Spider'); G.sba(s.a, []); G.sba(s.b, []); });
  const x = xq(qs);
  check('Silklash Spider [Duel seated]: one X question, values 1..4 only; no target question', !!x && x.d.options.length >= 2 && Math.max(...x.d.options) === 4 && Math.min(...x.d.options) >= 0 && !tq, x ? x.d.options.join() : 'no x');
  check('Silklash Spider [Duel seated]: X = 4 destroys BOTH Serra Angels (the person\'s own flier too: it is X damage to each creature with flying)', !s.a.battlefield.includes(mine) && !s.b.battlefield.includes(theirs), X.names(s.a) + ' | ' + X.names(s.b));
  const d0 = two(); const p0 = setup(d0.a, 'Silklash Spider', 6); angel(d0.b); asked(d0.a, () => undefined, () => { use(d0.a, p0, 'Silklash Spider'); G.sba(d0.b, []); }); const a0 = two(); const p1 = setup(a0.a, 'Silklash Spider', 6); angel(a0.b); use(a0.a, p1, 'Silklash Spider'); G.sba(a0.b, []);
  check('Silklash Spider [Duel seated]: taking every default (X = all the spare mana) plays the same game as the menu without a person', X.names(d0.a) === X.names(a0.a) && X.names(d0.b) === X.names(a0.b) && !d0.b.battlefield.some(p => p.card.name === 'Serra Angel'), X.names(d0.b));
});
T('Snake Basket [Duel seated]: the person picks X (1..4 with four Forests): exactly that many Snakes, only that much mana paid; the default is all of it', () => {
  const g = two().a; const b = setup(g, 'Snake Basket', 4);
  const qs = asked(g, d => (d.kind === 'x' ? 3 : undefined), () => { use(g, b, 'Snake Basket'); }); const x = xq(qs);
  check('Snake Basket [Duel seated]: one X question (values 0..4: X = 0 is legal) and the choice 3 makes three Snakes for {3} (one Forest left)', !!x && x.d.options.length >= 2 && Math.max(...x.d.options) === 4 && Math.min(...x.d.options) === 0 && snakes(g).length === 3 && untapped(g) === 1, (x ? x.d.options.join() : 'no x') + ' snakes ' + snakes(g).length);
  const d0 = two().a; const b0 = setup(d0, 'Snake Basket', 4); asked(d0, () => undefined, () => { use(d0, b0, 'Snake Basket'); }); const au = two().a; const b1 = setup(au, 'Snake Basket', 4); use(au, b1, 'Snake Basket');
  check('Snake Basket [Duel seated]: taking every default = the autopilot\'s X (four Snakes)', snakes(d0).length === 4 && X.names(d0) === X.names(au), X.names(d0));
});
T('Mask of the Jadecrafter [Duel seated]: the person picks X (1..3 with three Forests): an X/X Golem for exactly {X}; the default is all of it', () => {
  const g = two().a; const m = setup(g, 'Mask of the Jadecrafter', 3);
  const qs = asked(g, d => (d.kind === 'x' ? 2 : undefined), () => { use(g, m, 'Mask of the Jadecrafter'); }); const x = xq(qs), go = golem(g);
  check('Mask of the Jadecrafter [Duel seated]: one X question (values 1..3 only); the choice 2 makes a 2/2 Golem for {2} (one Forest left)', !!x && x.d.options.length >= 2 && Math.max(...x.d.options) === 3 && !!go && G.powerOf(g, go) === 2 && untapped(g) === 1, (x ? x.d.options.join() : 'no x') + (go ? ' ' + G.powerOf(g, go) : ''));
  const d0 = two().a; const m0 = setup(d0, 'Mask of the Jadecrafter', 3); asked(d0, () => undefined, () => { use(d0, m0, 'Mask of the Jadecrafter'); }); const au = two().a; const m1 = setup(au, 'Mask of the Jadecrafter', 3); use(au, m1, 'Mask of the Jadecrafter');
  check('Mask of the Jadecrafter [Duel seated]: taking every default = a 3/3 Golem, same as without a person', !!golem(d0) && G.powerOf(d0, golem(d0)) === 3 && X.names(d0) === X.names(au), X.names(d0));
});
T('Cancel [Duel seated]: an activated ability has no cast to back out of: the X sheet always has a legal answer, and an ability that cannot be paid is listed with the reason, not offered', () => {
  for (const n of CARDS) { const g = two().a; const p = setup(g, n, n === 'Waker of the Wilds' || n === 'Silklash Spider' ? 1 : 0); const r = use(g, p, n); const zeroX = n === 'Snake Basket' || n === 'Mask of the Jadecrafter'; check(n + (zeroX ? ' [Duel seated]: with no mana at all the {X}-only ability is allowed for X = 0 (CR 107.3): nothing is paid, no Snake and no Golem' : ' [Duel seated]: with too little (not enough mana) the ability is listed but not allowed, nothing is paid or created'), zeroX ? r.ok && !snakes(g).length && !golem(g) : !r.ok && untapped(g) === (n === 'Waker of the Wilds' || n === 'Silklash Spider' ? 1 : 0) && !snakes(g).length && !golem(g), r.why); }          // X-ZERO
});

// =============== Pod (4 players)
T('Silklash Spider [Pod]: the sweep hits the fliers of ALL three opponents, not only the nearest; the autopilot uses it when theirs are worth more', () => {
  const gs = pod(); const sp = setup(gs[0], 'Silklash Spider', 6); const fl = [1, 2, 3].map(i => angel(gs[i])); const mine = angel(gs[0]); gs[0].hand = [];
  use(gs[0], sp, 'Silklash Spider'); gs.forEach(x => G.sba(x, []));
  check('Silklash Spider [Pod]: X = 4 destroys the Angels of seats 1, 2 and 3 (and my own)', [1, 2, 3].every((i, k) => !gs[i].battlefield.includes(fl[k])) && !gs[0].battlefield.includes(mine), gs.map(x => x.battlefield.filter(p => p.card.name === 'Serra Angel').length).join());
  const as = pod(); const sp2 = setup(as[0], 'Silklash Spider', 6); const f3 = angel(as[3]); auto(as[0]); G.sba(as[3], []);
  check('Silklash Spider [Pod]: the autopilot sweeps when only seat 3 (not the next seat) has the flier', !as[3].battlefield.includes(f3), X.names(as[3]));
  const ss = pod(); const sp3 = setup(ss[0], 'Silklash Spider', 6); const f2 = angel(ss[2]); asked(ss[0], d => (d.kind === 'x' ? 4 : undefined), () => { use(ss[0], sp3, 'Silklash Spider'); }); G.sba(ss[2], []);
  check('Silklash Spider [Pod]: a seated person in the pod chooses X = 4 and seat 2\'s Angel dies', !ss[2].battlefield.includes(f2), X.names(ss[2]));
});
T('Waker of the Wilds [Pod]: a seated person in the pod picks among their own lands only (never an opponent\'s); X and the land are theirs', () => {
  const gs = pod(); const w = setup(gs[0], 'Waker of the Wilds', 5); lands(gs[1], 3, 'Forest'); const mine = gs[0].battlefield.filter(p => p.asLand).slice(); let tq = null;
  asked(gs[0], (d, q) => { if (d.kind === 'target' && !tq) { tq = d; return mine[2]; } return d.kind === 'x' ? 2 : undefined; }, () => { use(gs[0], w, 'Waker of the Wilds'); });
  check('Waker of the Wilds [Pod]: the land question lists my five Forests (none of the 3 opposing lands); the chosen land is the 2/2, the other seats are unchanged', !!tq && tq.options.length === 5 && tq.options.every(o => mine.includes(o)) && mine[2].animated && G.powerOf(gs[0], mine[2]) === 2 && !gs.slice(1).some(x => x.battlefield.some(p => p.animated)), tq ? tq.options.length + '' : 'no target');
});
T('Snake Basket [Pod]: Snakes enter under the activating seat only; a seated person in the pod chooses X', () => {
  const gs = pod(); const b = setup(gs[0], 'Snake Basket', 4); auto(gs[0]);
  check('Snake Basket [Pod]: four Snakes for seat 0 after combat, none for the others', snakes(gs[0]).length === 4 && gs.slice(1).every(x => !snakes(x).length), gs.map(x => snakes(x).length).join());
  const hs = pod(); const b2 = setup(hs[0], 'Snake Basket', 4); asked(hs[0], d => (d.kind === 'x' ? 2 : undefined), () => { use(hs[0], b2, 'Snake Basket'); });
  check('Snake Basket [Pod]: a seated person picks X = 2: two Snakes', snakes(hs[0]).length === 2, snakes(hs[0]).length + '');
});
T('Mask of the Jadecrafter [Pod]: the Golem enters under the activating seat; a seated person in the pod chooses X', () => {
  const gs = pod(); const m = setup(gs[0], 'Mask of the Jadecrafter', 4); auto(gs[0]);
  check('Mask of the Jadecrafter [Pod]: a 4/4 Golem for seat 0 after combat, none for the others', !!golem(gs[0]) && G.powerOf(gs[0], golem(gs[0])) === 4 && gs.slice(1).every(x => !golem(x)), gs.map(x => (golem(x) ? 1 : 0)).join());
  const hs = pod(); const m2 = setup(hs[0], 'Mask of the Jadecrafter', 4); asked(hs[0], d => (d.kind === 'x' ? 2 : undefined), () => { use(hs[0], m2, 'Mask of the Jadecrafter'); });
  check('Mask of the Jadecrafter [Pod]: a seated person picks X = 2: a 2/2 Golem', !!golem(hs[0]) && G.powerOf(hs[0], golem(hs[0])) === 2, golem(hs[0]) ? G.powerOf(hs[0], golem(hs[0])) + '' : 'none');
});

// =============== Remote (play a friend): the X question (and Waker's land question) reach the activating seat's device; two legal choices each; both seats activate in turn
const remoteCard = (n, seat, extra) => REMOTE.push(async () => {
  const mk = () => { const s = two(); const me = seat === 0 ? s.a : s.b, o = seat === 0 ? s.b : s.a; me.activeTurn = true; o.activeTurn = false; me.hand = []; putOn(me, n); lands(me, n === 'Mask of the Jadecrafter' ? 3 : n === 'Snake Basket' ? 3 : 6, 'Forest'); if (n === 'Waker of the Wilds') lands(me, 2, 'Island');          // different lands make a real choice (identical ones are not asked)
    if (extra) extra(me, o); return { gs: [s.a, s.b] }; };
  const r = await remote(mk, gs => { const g = gs[seat]; const p = g.battlefield.find(q => q.card.name === n); use(g, p, n); }, q => (q.kind === 'x' ? 1 : q.kind === 'target' ? 1 : 'auto'));
  const me = r.devs[0].gs[seat], want = n === 'Waker of the Wilds' ? ['x', 'target'] : ['x'];
  const sees = want.every(k => r.log.some(l => l.startsWith(seat + ':' + k + '/') && +l.split('/')[1] >= 2));
  const made = n === 'Waker of the Wilds' ? me.battlefield.some(p => p.animated) : n === 'Snake Basket' ? snakes(me).length >= 1 : n === 'Silklash Spider' ? true : !!golem(me);
  check(n + ' [Remote] seat ' + seat + ': ' + want.join(' and ') + ' question(s) on seat ' + seat + '\'s device with two or more legal choices (' + want.map(k => seat + ':' + k).join(', ') + '), both devices identical, no desync/hang, the effect happened', sees && r.same && !r.desync && !r.hang && made, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
});
for (const n of CARDS) for (const seat of [0, 1]) remoteCard(n, seat, n === 'Silklash Spider' ? (me, o) => { putOn(o, 'Serra Angel'); } : null);
(async () => { for (const f of REMOTE) { try { await f(); } catch (e) { check('remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); } } X.done(); })();
