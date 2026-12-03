// R4-09: engine bugs, each reproduced first (the checks fail on c15e9305, the v318 bundle), then fixed.
//  1) "for each <type> card in your graveyard" counted 0 (the word 'creature' is stripped by matchesFilter): Lotleth Giant dealt no damage; the same read
//     now serves Cyclops Electromancer (instant and sorcery cards), Worm Harvest (land cards), Diregraf Colossus (Zombie cards).
//  2) "Target player mills N" (Hedron Crab landfall, Brain Freeze, Jace Beleren -10, Ashiok -1) milled EVERY opponent in a pod: it is one player, the chosen one
//     (the autopilot's pick; a seated person is asked). Also: millTarget read the hidden split-card half index (1) as "half the library" (Brain Freeze milled half).
// Modes per fix: Practice | Goldfish (G.simulate) | Duel auto | Duel seated | Pod (auto, seated) | Remote (two devices). Run: node tests/run.js r4-09
const X = require('./ct51-lib.js')(['Lotleth Giant', 'Hedron Crab', 'Brain Freeze', 'Jace Beleren', 'Cyclops Electromancer', 'Worm Harvest', 'Diregraf Colossus', 'Diregraf Ghoul', 'Wurmcoil Engine']);
const { G, D, check, putOn, lands, T, inst } = X; const by = X.by;
// ---- the harness
// build() -> { gs: [games...] , ...ids }: called once per device, must be deterministic. run(gs, ctx) is the engine call. answer(q, seat) picks for a
// seat's own questions. pids: the seats played by a person (two of them). Returns { log, same, hang, desync, local, gsA, gsB }.
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1];
  const devs = pids.map(() => build()), ctx = devs.map(d => d);
  devs.forEach(d => d.gs.forEach(g => D.seat(g)));
  const wire = {}, waiting = {}; pids.forEach(p => { wire[p] = []; waiting[p] = null; });
  const log = [], local = pids.map(() => []), out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });   // one waiter per seat is enough: only the other device waits
  const one = async (k) => {
    const me = pids[k], d = devs[k];
    return D.resolveSeats(d.gs, pids.filter(s => !d.gs[s].dead), gs => run(gs, d), async q => {
      if (k === 0) log.push(q.seat + ':' + q.kind + (q.what ? '/' + q.what : ''));
      if (q.seat === me) { const pick = answer(q, me); local[k].push(q.seat + ':' + q.kind); give(q.seat, { sig: q.sig, pick }); return pick; }
      const a = await take(q.seat);
      if (a.sig !== q.sig) { out.desync = out.desync || (q.kind + ' ' + a.sig + ' vs ' + q.sig); return 'auto'; }
      return a.pick;
    });
  };
  const timer = new Promise(r => setTimeout(() => { out.hang = true; r('hang'); }, 4000));
  const res = await Promise.race([Promise.all(pids.map((p, k) => one(k))), timer]);
  const t = setTimeout(() => {}, 0); clearTimeout(t);
  return Object.assign(out, { log, local, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs), res });
}
const pickByName = (q, re) => q.options.findIndex(o => re.test(o.name));
const duel = () => { const s = X.duel(); return { a: s.a, b: s.b, gs: [s.a, s.b] }; };
const pod4 = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); gs[0].activeTurn = true; return { gs }; };
const O2 = { turns: 25, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const TESTS = [];
const R = (name, fn) => TESTS.push([name, fn]);
const rep = (n, r, extra) => check(n + ': both devices end identical, no desync, no hang', r.same && !r.desync && !r.hang, (r.desync || (r.hang ? 'HANG' : '')) + ' ' + (extra || ''));
// every question seat of the log must be in the expected set, in order
const STACK = /^\d+:(resolve|counter)\b/;          // the stack's own questions ("does it resolve?" for the caster, "counter it?" for the other person): the engine asks them for every spell

const yardOf = (g, n, k) => { for (let i = 0; i < k; i++) g.graveyard.push(inst(g, n)); };
const fillY = g => { yardOf(g, 'Serra Angel', 3); yardOf(g, 'Island', 2); yardOf(g, 'Lightning Bolt', 1); yardOf(g, 'Counterspell', 1); };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); gs[0].opp = gs[1]; return gs; };
const libs = gs => gs.map(x => x.library.length);
const diff = (a, gs) => gs.map((x, i) => a[i] - x.library.length).join('/');
const kinds = qs => qs.map(q => q.d.kind + (q.d.what ? ':' + q.d.what : '')).join(',');
const pickSeat = (gs, k) => (d => (d.kind === 'player' ? (d.options || []).find(o => o === gs[k] || (o && o.pid === gs[k].pid)) : undefined));
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };

// ---------------------------------------------------------------- 1) Lotleth Giant and the other graveyard counts
T('1 Duel auto: Lotleth Giant deals 1 damage per creature card in your graveyard (3 creatures, 4 other cards)', () => {
  const s = X.duel(); s.a.activeTurn = true; s.b.activeTurn = false; fillY(s.a); const l = s.b.life; putOn(s.a, 'Lotleth Giant');
  check('3 damage', l - s.b.life === 3, l - s.b.life);
});
T('1 Duel auto: no creature card in the graveyard: no damage', () => {
  const s = X.duel(); s.a.activeTurn = true; s.b.activeTurn = false; yardOf(s.a, 'Island', 3); const l = s.b.life; putOn(s.a, 'Lotleth Giant');
  check('0 damage', l - s.b.life === 0, l - s.b.life);
});
T('1 Duel seated: Lotleth Giant: no question (one opponent), 3 damage', () => {
  const s = X.duel(); s.a.activeTurn = true; s.b.activeTurn = false; fillY(s.a); const l = s.b.life; const qs = X.seated(s.a, null, () => putOn(s.a, 'Lotleth Giant'));
  check('3 damage, no player question', l - s.b.life === 3 && !qs.some(q => q.d.kind === 'player'), (l - s.b.life) + ' ' + kinds(qs));
});
T('1 Pod auto + seated: Lotleth Giant hits ONE opponent for 3; seated asks once (default = autopilot)', () => {
  let gs = pod(); fillY(gs[0]); const l = gs.map(x => x.life); putOn(gs[0], 'Lotleth Giant');
  check('auto: exactly one opponent lost 3', gs.map((x, i) => l[i] - x.life).filter(v => v).join() === '3' && gs[1].life === l[1] - 3, gs.map((x, i) => l[i] - x.life).join('/'));
  gs = pod(); fillY(gs[0]); const l2 = gs.map(x => x.life); const qs = X.seated(gs[0], pickSeat(gs, 2), () => putOn(gs[0], 'Lotleth Giant'));
  check('seated: picked seat 2 lost 3, one player question', gs[2].life === l2[2] - 3 && gs[1].life === l2[1] && gs[3].life === l2[3] && qs.filter(q => q.d.kind === 'player').length === 1, gs.map((x, i) => l2[i] - x.life).join('/') + ' ' + kinds(qs));
});
T('1 Practice: Lotleth Giant with no opponent enters without error', () => {
  const g = X.bare(5); g.activeTurn = true; fillY(g); putOn(g, 'Lotleth Giant'); check('on the battlefield', g.battlefield.some(p => p.card.name === 'Lotleth Giant'));
});
T('1 Goldfish: G.simulate with Lotleth Giant runs', () => {
  const deck = X.deck; const r = G.simulate(deck, Object.assign({}, O, { runs: 20 }), 20, 11); check('simulate returns', !!r);
});
T('1 other counts: Cyclops Electromancer (instants and sorceries), Worm Harvest (lands), Diregraf Colossus (Zombies)', () => {
  const s = X.duel(); s.a.activeTurn = true; s.b.activeTurn = false; fillY(s.a); X.small(s.b); putOn(s.a, 'Cyclops Electromancer');
  check('Cyclops: 2 instants = 2 damage kills the Elves', s.b.battlefield.length === 0, s.b.battlefield.length);
  const g = X.bare(3); fillY(g); X.cast(g, 'Worm Harvest', true);
  check('Worm Harvest: 2 land cards = 2 Worms', g.battlefield.filter(q => q.token).length === 2, g.battlefield.filter(q => q.token).length);
  const h = X.bare(3); yardOf(h, 'Diregraf Ghoul', 2); yardOf(h, 'Serra Angel', 1); const p = putOn(h, 'Diregraf Colossus');
  check('Diregraf Colossus: 2 Zombie cards = 2 counters', p.counters === 2, p.counters);
});

// ---------------------------------------------------------------- 2) target player mills: one player
T('2 Duel auto + seated: Hedron Crab landfall mills the other player 3', () => {
  let s = X.duel(); s.a.activeTurn = true; s.b.activeTurn = false; putOn(s.a, 'Hedron Crab'); let l = libs([s.a, s.b]); putOn(s.a, 'Island');
  check('auto: 0/3', diff(l, [s.a, s.b]) === '0/3', diff(l, [s.a, s.b]));
  s = X.duel(); s.a.activeTurn = true; s.b.activeTurn = false; putOn(s.a, 'Hedron Crab'); l = libs([s.a, s.b]); const qs = X.seated(s.a, null, () => putOn(s.a, 'Island'));
  check('seated: 0/3, no player question (one opponent)', diff(l, [s.a, s.b]) === '0/3' && !qs.some(q => q.d.kind === 'player'), diff(l, [s.a, s.b]) + ' ' + kinds(qs));
});
T('2 Pod auto: Hedron Crab mills ONE opponent (the one it faces), not all three', () => {
  const gs = pod(); putOn(gs[0], 'Hedron Crab'); const l = libs(gs); putOn(gs[0], 'Island');
  check('0/3/0/0', diff(l, gs) === '0/3/0/0', diff(l, gs));
});
T('2 Pod seated: Hedron Crab asks which player, mills only that one (seat 2)', () => {
  let gs = pod(); putOn(gs[0], 'Hedron Crab'); let l = libs(gs); const qs = X.seated(gs[0], pickSeat(gs, 2), () => putOn(gs[0], 'Island'));
  check('0/0/3/0, one player question', diff(l, gs) === '0/0/3/0' && qs.filter(q => q.d.kind === 'player').length === 1, diff(l, gs) + ' ' + kinds(qs));
  gs = pod(); putOn(gs[0], 'Hedron Crab'); l = libs(gs); X.seated(gs[0], null, () => putOn(gs[0], 'Island'));
  check('taking the default plays the autopilot\'s game (0/3/0/0)', diff(l, gs) === '0/3/0/0', diff(l, gs));
});
T('2 Practice: Hedron Crab with no opponent: no error', () => {
  const g = X.bare(5); g.activeTurn = true; putOn(g, 'Hedron Crab'); putOn(g, 'Island'); check('still running', g.battlefield.length === 2);
});
T('2 Goldfish: G.simulate with Hedron Crab runs', () => { check('simulate returns', !!G.simulate(X.deck, Object.assign({}, O, { runs: 20 }), 20, 12)); });
T('2 Pod: Brain Freeze mills ONE player (auto: the one it faces; seated: the one picked), 3 cards, not half the library', () => {
  let gs = pod(); gs[0].activeTurn = true; lands(gs[0], 6, 'Island'); let l = libs(gs); X.cast(gs[0], 'Brain Freeze', true);
  check('auto 0/3/0/0', diff(l, gs) === '0/3/0/0', diff(l, gs));
  gs = pod(); lands(gs[0], 6, 'Island'); l = libs(gs); const qs = X.seated(gs[0], pickSeat(gs, 3), () => X.cast(gs[0], 'Brain Freeze', true));
  check('seated, picked seat 3: 0/0/0/3', diff(l, gs) === '0/0/0/3', diff(l, gs) + ' ' + kinds(qs));
});
T('2 Practice / goldfish: Brain Freeze with no linked opponent counts the ghost library (not nothing, not half)', () => {
  const g = X.bare(3); g.activeTurn = true; lands(g, 6, 'Island'); g.oppLib = 90; X.cast(g, 'Brain Freeze', true);
  check('ghost library 90 -> 87', g.oppLib === 87, g.oppLib);
});
T('2 Duel: Brain Freeze mills the other player 3 (auto)', () => {
  const s = X.duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 6, 'Island'); const l = libs([s.a, s.b]); X.cast(s.a, 'Brain Freeze', true);
  check('0/3', diff(l, [s.a, s.b]) === '0/3', diff(l, [s.a, s.b]));
});
T('2 Pod: Jace Beleren -10 mills ONE player 20 (auto and seated)', () => {
  const ab = by('Jace Beleren').a.pwAbilities.find(a => a.cost === -10);
  let gs = pod(); let p = putOn(gs[0], 'Jace Beleren'); p.loyalty = 12; let l = libs(gs); G.activateLoyalty(gs[0], p, ab, [], false);
  check('auto: seat 1 only', gs.map((x, i) => l[i] - x.library.length > 0 ? 1 : 0).join('') === '0100', diff(l, gs));
  gs = pod(); p = putOn(gs[0], 'Jace Beleren'); p.loyalty = 12; l = libs(gs); const qs = X.seated(gs[0], pickSeat(gs, 2), () => G.activateLoyalty(gs[0], p, ab, [], false));
  check('seated: seat 2 only, one player question', gs.map((x, i) => l[i] - x.library.length > 0 ? 1 : 0).join('') === '0010' && qs.filter(q => q.d.kind === 'player').length === 1, diff(l, gs) + ' ' + kinds(qs));
});
T('2 Duel: Jace Beleren -10 mills the other player', () => {
  const ab = by('Jace Beleren').a.pwAbilities.find(a => a.cost === -10); const s = X.duel(); const p = putOn(s.a, 'Jace Beleren'); p.loyalty = 12; const l = libs([s.a, s.b]); G.activateLoyalty(s.a, p, ab, [], false);
  check('only the other player milled', s.a.library.length === l[0] && s.b.library.length < l[1], diff(l, [s.a, s.b]));
});

// ---------------------------------------------------------------- Remote: two devices
R('Remote pod (seats 0 and 1 are people): Hedron Crab asks seat 0 on its own device, mills only the chosen seat 2', async () => {
  const mk = () => { const s = pod4(); putOn(s.gs[0], 'Hedron Crab'); return s; };
  const r = await remote(mk, gs => { putOn(gs[0], 'Island'); }, q => (q.kind === 'player' ? q.options.findIndex(o => /3|three/i.test(o.name) || /Player 3/i.test(o.name)) : 'auto'), [0, 1]);
  rep('Hedron Crab', r, r.log.join(' '));
  const gs = r.devs[0].gs, base = pod4().gs;
  check('the question went to seat 0 (and only the landfall player\'s device answered)', r.log.some(x => /^0:player/.test(x)) && r.local[1].every(x => !/player/.test(x)), r.log.join() + ' ' + JSON.stringify(r.local));
  check('exactly one opponent milled 3 (the one picked)', gs.map((x, i) => base[i].library.length - x.library.length).filter(v => v).join() === '3', gs.map((x, i) => base[i].library.length - x.library.length).join('/') + ' ' + r.log.join());
});
R('Remote duel: Lotleth Giant over the wire: no question, 3 damage, both devices equal', async () => {
  const mk = () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; fillY(s.a); const g = s.a; const i = inst(g, 'Lotleth Giant'); g.hand = [i]; lands(g, 6, 'Swamp'); return { gs: s.gs, iid: i.iid }; };
  const r = await remote(mk, (gs, c) => { putOn(gs[0], 'Lotleth Giant'); }, () => 'auto');
  rep('Lotleth Giant', r, r.log.join(' '));
  check('3 damage dealt', r.devs[0].gs[1].life === 37, r.devs[0].gs[1].life);
});
(async () => { for (const [n, f] of TESTS) { try { await f(); } catch (e) { check(n + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } } X.done(); })();
