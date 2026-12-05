// R17-05 (round 17, A5): every gift card promises its gift as it is cast (CR 702.174a, 601.2b), Comet Storm's cost step asks X and the {1} kicks as separate choices, Apex Altisaur's Enrage fights.
// Cards: Starfall Invocation, Parting Gust, Dawn's Truce, Into the Flood Maw, Peerless Recycling (the gift), Comet Storm (X, then kicks, then targets), Apex Altisaur (Enrage).
// Modes: Practice | Goldfish | Duel auto (both seats) | Duel seated | Pod | Remote. Each label starts with the card name and names its mode (VERBOSE=1 prints them for tools/matrix-check.js).
// Target timing: the gift question (and, in a Pod, the opponent sheet) comes FIRST as the spell is cast, then the targets (Parting Gust's creature, Flood Maw's permanent, Peerless Recycling's cards,
// Comet Storm's extras) - all at cast; Cancel backs the cast out. Starfall Invocation and Dawn's Truce have no target. Apex Altisaur's Enrage target is chosen as the trigger goes on the stack (a trigger: no Cancel).
// Run: node tests/run.js r17-05
const SF = 'Starfall Invocation', PG = 'Parting Gust', DT = "Dawn's Truce", FM = 'Into the Flood Maw', PR = 'Peerless Recycling', CS = 'Comet Storm', AA = 'Apex Altisaur';
const NAMES = [SF, PG, DT, FM, PR, CS, AA, 'Wrath of God', 'Plains', 'Mountain', 'Forest', 'Swamp', 'Island', 'Llanowar Elves', 'Serra Angel', 'Wurmcoil Engine', 'Memnite', 'Sol Ring', 'Mind Stone', 'Shivan Dragon', 'Lightning Bolt'];
const X = require('./ct51-lib.js')(NAMES);
const { G, D, L, check, putOn, lands, T } = X;
const remoteCases = [];
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.life = 40; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const duel = () => { const s = X.duel(); s.a.activeTurn = true; s.b.activeTurn = false; return s; };
const cast = (g, n) => X.cast(g, n, true);
const dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const on = (g, n) => g.battlefield.some(p => p.card.name === n), cnt = (g, n) => g.battlefield.filter(p => p.card.name === n).length, inHand = (g, n) => g.hand.some(i => i.card.name === n);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const seatPlay = (g, f, ans) => { const kinds = []; X.seated(g, d => { kinds.push(d.kind + (d.what ? ':' + d.what : '')); return ans ? ans(d) : undefined; }, f); return kinds; };
const names = o => (o || []).map(x => x && x.card ? x.card.name : x && x.pid != null ? 'seat' + x.pid : String(x));
const goldfish = (n, setup) => { const g = X.bare(5); g.opts = Object.assign({}, g.opts, { goldfish: true }); if (setup) setup(g); const r = cast(g, n); return { g, ev: r.ev }; };
const simOk = name => { let ok = true, why = ''; try { for (let s = 1; s <= 6; s++) G.simulate(X.deck, Object.assign({}, O, { turns: 8 }), s); } catch (e) { ok = false; why = String(e.stack).slice(0, 300); } check(`${name} [goldfish] six seeded simulate games, no error`, ok, why); };
const isGift = d => d.kind === 'protect' && /gift/i.test(String(d.why || d.options));
const kicks = d => d.kind === 'protect' && /Kick/.test(JSON.stringify(d.options));
const fishN = g => g.battlefield.filter(p => p.card.name === 'Fish').length;
const tappedLands = g => g.battlefield.filter(p => p.asLand && p.tapped).length;
// Remote (Play a friend): '<seat>:<kind>' in the per-device log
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
const remSetup = (n, nSeats, sd, setup) => () => { const gs = Array.from({ length: nSeats }, (_, k) => { const g = G.newGame(X.deck, O, 61 + k); g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); g.turn = 6; g.life = 40; return g; });
  if (nSeats === 2) G.linkMatch(gs[0], gs[1]); else G.linkPod(gs); gs.forEach((g, i) => { g.activeTurn = i === sd; }); setup(gs, sd); gs[sd].hand.push({ iid: gs[sd].nextIid++, card: X.by(n) }); return { gs }; };

// ================= the gift cards =================
// per card: caster's board / graveyard (mine), a foe's board (theirs), what the gift is, and what "promised" and "declined" must look like after the spell resolves
const GC = [
  { n: SF, what: 'card', mine: g => { lands(g, 5, 'Plains'); putOn(g, 'Serra Angel'); }, theirs: g => { putOn(g, 'Llanowar Elves'); }, ask: 'protect',
    yes: (a, b, h) => on(a, 'Serra Angel') && !on(b, 'Llanowar Elves') && b.hand.length === h + 1, no: (a, b, h) => !on(a, 'Serra Angel') && !on(b, 'Llanowar Elves') && b.hand.length === h,
    why: 'the gift lets the Angel come back: with it promised Serra Angel returns, the foe draws a card and its Elves die; declined: both die' },
  { n: PG, what: 'fish', mine: g => { lands(g, 2, 'Plains'); }, theirs: g => { putOn(g, 'Serra Angel'); putOn(g, 'Llanowar Elves'); }, ask: 'protect', tgt: 'removal',
    yes: (a, b) => b.exile.some(i => i.card.name === 'Serra Angel') && fishN(b) === 1 && !(b.endFlicker && b.endFlicker.length), no: (a, b) => b.exile.some(i => i.card.name === 'Serra Angel') && fishN(b) === 0 && !!(b.endFlicker && b.endFlicker.length),
    why: 'with the gift the foe gets a tapped Fish and Serra Angel stays exiled; without it Angel returns at the next end step with a +1/+1 counter' },
  { n: DT, what: 'card', mine: g => { lands(g, 2, 'Plains'); putOn(g, 'Serra Angel'); }, theirs: () => {}, ask: 'protect',
    yes: (a, b, h) => b.hand.length === h + 1 && G.hasKw(a, a.battlefield.find(p => p.card.name === 'Serra Angel'), 'indestructible'), no: (a, b, h) => b.hand.length === h && !G.hasKw(a, a.battlefield.find(p => p.card.name === 'Serra Angel'), 'indestructible') && G.hasKw(a, a.battlefield.find(p => p.card.name === 'Serra Angel'), 'hexproof'),
    why: 'with the gift your permanents also gain indestructible and the foe draws a card; without it only hexproof' },
  { n: FM, what: 'fish', mine: g => { lands(g, 1, 'Island'); }, theirs: g => { putOn(g, 'Sol Ring'); putOn(g, 'Llanowar Elves'); }, ask: 'protect', tgt: 'bounce', pickNon: true,
    yes: (a, b) => inHand(b, 'Sol Ring') && fishN(b) === 1 && on(b, 'Llanowar Elves'), no: (a, b) => inHand(b, 'Llanowar Elves') && fishN(b) === 0 && on(b, 'Sol Ring'),
    why: 'with the gift (the foe gets a tapped Fish) any nonland permanent may be returned: Sol Ring; without it only a creature: Llanowar Elves' },
  { n: PR, what: 'card', mine: g => { lands(g, 2, 'Forest'); g.graveyard.push(X.inst(g, 'Serra Angel'), X.inst(g, 'Sol Ring')); }, theirs: () => {}, ask: 'protect', tgt: 'graveyard',
    yes: (a, b, h) => inHand(a, 'Serra Angel') && inHand(a, 'Sol Ring') && b.hand.length === h + 1, no: (a, b, h) => a.hand.filter(i => i.card.name === 'Serra Angel' || i.card.name === 'Sol Ring').length === 1 && b.hand.length === h,
    why: 'with the gift the foe draws and you return TWO permanent cards; without it one' }
];
const scene = (c, nOpp) => { if (nOpp === 0) { const g = X.bare(3); c.mine(g); c.theirs(g); return { a: g }; } if (nOpp === 1) { const t = duel(); c.mine(t.a); c.theirs(t.b); return { a: t.a, b: t.b }; }
  const q = pod(); c.mine(q[0]); q.slice(1).forEach(x => c.theirs(x)); return { q, a: q[0], b: q[1] }; };
const pickOf = (c, d) => c.pickNon && d.kind === 'target' ? d.options.find(o => o && o.card && o.card.name === 'Sol Ring') : undefined;
for (const c of GC) T(c.n, () => {
  const n = c.n, ans = (yesGift, nonland) => d => { if (isGift(d)) return yesGift ? d.options[0] : null; if (nonland) return pickOf(c, d); return undefined; };
  // ---- Practice / goldfish
  { const s = scene(c, 0), r = cast(s.a, n); check(`${n} Practice (no opponent): the cast resolves and the spell is in the graveyard (no crash)`, Array.isArray(r.ev) && s.a.graveyard.some(i => i.card.name === n) && (n !== SF || on(s.a, 'Serra Angel')), r.ev.length + ' events'); }
  { const gf = goldfish(n, g => { c.mine(g); c.theirs(g); }); check(`${n} [goldfish]: the cast resolves, the spell is in the graveyard`, Array.isArray(gf.ev) && gf.g.graveyard.some(i => i.card.name === n)); }
  simOk(n);
  // ---- Duel auto, both seats: the autopilot's promise (unchanged where it was sound)
  for (const flip of [false, true]) { const t = duel(), [a, b] = flip ? [t.b, t.a] : [t.a, t.b]; c.mine(a); c.theirs(b); const h = b.hand.length; cast(a, n);
    check(`${n} Duel auto seat ${flip ? 'b' : 'a'}: the autopilot resolves it ${c.yes(a, b, h) ? 'with the gift promised' : c.no(a, b, h) ? 'with the gift declined' : 'NEITHER way'}: ${c.why}`, c.yes(a, b, h) || c.no(a, b, h), `hand ${h}->${b.hand.length} fish ${fishN(b)}`); }
  // ---- Duel seated: the gift is the FIRST question, before any target sheet (it is promised as the spell is cast); defaults = the autopilot
  const mk = () => { const t = duel(); c.mine(t.a); c.theirs(t.b); return t; };
  { const p1 = mk(), p2 = mk(); cast(p1.a, n); const kp = seatPlay(p2.a, () => cast(p2.a, n)); check(`${n} Duel seated taking every default: the same game as the autopilot (${kp.join()})`, dumpEq([p1.a, p1.b], [p2.a, p2.b]) && kp.includes('protect'), kp.join()); }
  { const t = mk(); const kp = seatPlay(t.a, () => cast(t.a, n)); const gi = kp.indexOf('protect'), ti = kp.findIndex(k => /^target/.test(k));
    check(`${n} Duel seated: the gift question is asked as it is cast, BEFORE every target sheet (${kp.join()}), and a duel asks no opponent sheet`, gi >= 0 && (ti < 0 || ti > gi) && !kp.includes('player:gift'), kp.join()); }
  { const t = mk(), h = t.b.hand.length; const kp = seatPlay(t.a, () => cast(t.a, n), ans(true, true)); check(`${n} Duel seated PROMISES the gift: ${c.why.split(';')[0]}`, c.yes(t.a, t.b, h), `${kp.join()} hand ${h}->${t.b.hand.length}`); }
  { const t = mk(), h = t.b.hand.length; const kp = seatPlay(t.a, () => cast(t.a, n), ans(false, true)); check(`${n} Duel seated DECLINES the gift: ${(c.why.split(';')[1] || c.why).trim()}`, c.no(t.a, t.b, h), `${kp.join()} hand ${h}->${t.b.hand.length}`); }
  { const t = mk(); const i0 = X.inst(t.a, n); t.a.hand.push(i0); D.seat(t.a); let asked = null; const g0 = t.b.hand.length;
    const r0 = D.resolveSync([t.a, t.b], 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i0.iid), false), d => { if (d.kind === 'resolve' || d.kind === 'counter') return 'none'; if (d.cancel) { asked = d.kind + (d.what ? ':' + d.what : ''); return 'cancel'; } return 'auto'; });
    check(`${n} Duel seated Cancel at the gift question (${asked}): backed out, the card stays in hand, nothing happened, the foe drew nothing`, asked === 'protect' && r0 === D.CANCEL && t.a.hand.some(x => x.iid === i0.iid) && t.b.hand.length === g0 && fishN(t.b) === 0 && t.a.graveyard.every(i => i.card.name !== n)); }
  if (c.tgt) { const t = mk(); const i0 = X.inst(t.a, n); t.a.hand.push(i0); D.seat(t.a); let asked = null;
    const r0 = D.resolveSync([t.a, t.b], 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i0.iid), false), d => { if (d.kind === 'resolve' || d.kind === 'counter') return 'none'; if (d.cancel && d.kind === 'target') { asked = d.kind + ':' + (d.what || ''); return 'cancel'; } if (d.kind === 'protect') return 0; return 'auto'; });
    check(`${n} Duel seated Cancel at the target sheet (${asked}), AFTER the gift was promised: backed out, the card in hand, no gift given`, !!asked && r0 === D.CANCEL && t.a.hand.some(x => x.iid === i0.iid) && fishN(t.b) === 0 && c.n !== PG ? true : !!asked && r0 === D.CANCEL && t.a.hand.some(x => x.iid === i0.iid) && fishN(t.b) === 0); }
  else na(`${n} Duel seated Cancel at a target sheet`, 'the spell has no target (the gift question is its only cast-time choice; Cancel at it is checked above)');
  // ---- Pod: the autopilot gives the nearest opponent; a person names which opponent gets it
  { const s = scene(c, 3), h = s.q.map(x => x.hand.length); cast(s.a, n); const got = [1, 2, 3].filter(i => (c.what === 'card' ? s.q[i].hand.length === h[i] + 1 : fishN(s.q[i]) === 1));
    check(`${n} Pod: the autopilot's gift (if promised) goes to the nearest opponent only: ${JSON.stringify(got)}`, got.length <= 1 && (got.length === 0 || got[0] === 1), JSON.stringify(got)); }
  for (const want of [2, 3]) { const s = scene(c, 3), h = s.q.map(x => x.hand.length); let opts = null; const kp = seatPlay(s.a, () => cast(s.a, n), d => { if (d.kind === 'player' && d.what === 'gift') { opts = names(d.options); return d.options.find(o => o.pid === want); } if (isGift(d)) return d.options[0]; return pickOf(c, d); });
    const got = [1, 2, 3].filter(i => (c.what === 'card' ? s.q[i].hand.length === h[i] + 1 : fishN(s.q[i]) === 1)); const pi = kp.indexOf('player:gift'), ti = kp.findIndex(k => /^target/.test(k));
    check(`${n} Pod seated (a person in seat 0) names seat ${want} to get the gift: the sheet lists the three opponents (${opts}), only seat ${want} receives it, and it comes before the target sheets (${kp.join()})`, !!opts && opts.length === 3 && got.length === 1 && got[0] === want && pi >= 0 && (ti < 0 || ti > pi), kp.join() + ' got=' + JSON.stringify(got)); }
  { const s = scene(c, 3); const i0 = X.inst(s.a, n); s.a.hand.push(i0); D.seat(s.a); let asked = null; const r0 = D.resolveSync(s.q, 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i0.iid), false), d => { if (d.kind === 'resolve' || d.kind === 'counter') return 'none'; if (d.kind === 'player' && d.what === 'gift') { asked = true; return 'cancel'; } if (d.kind === 'protect') return 0; return 'auto'; });
    check(`${n} Pod seated Cancel at the opponent sheet: backed out, the card in hand, no opponent received anything`, asked === true && r0 === D.CANCEL && s.a.hand.some(x => x.iid === i0.iid) && [1, 2, 3].every(i => fishN(s.q[i]) === 0)); }
  { const s = scene(c, 3); const h = s.q.map(x => x.hand.length); const kp = seatPlay(s.a, () => cast(s.a, n)); const t2 = scene(c, 3); cast(t2.a, n); check(`${n} Pod seated taking every default: the same game as the autopilot (${kp.join()})`, dumpEq(s.q, t2.q), kp.join()); }
  // ---- Remote: the gift question reaches the casting seat (seat 0 and seat 1), promised and declined; in a 3-seat pod the opponent sheet too
  const rc = async (seat, gift) => { const build = remSetup(n, 2, seat, (gs, sd) => { c.mine(gs[sd]); c.theirs(gs[1 - sd]); });
    const r = await remote(build, gs => { G.castCard(gs[seat], gs[seat].hand.find(i => i.card.name === n), false); }, q => q.kind === 'protect' ? (gift ? 0 : 'none') : q.kind === 'target' && c.pickNon ? Math.max(0, (q.options || []).findIndex(o => JSON.stringify(o).includes('Sol Ring'))) : 'auto');
    const ok = gs => { const a = gs[seat], b = gs[1 - seat]; const h = 7; return gift ? c.yes(a, b, b.hand.length - (c.what === 'card' ? 1 : 0)) : c.no(a, b, b.hand.length); };
    check(`${n} Remote seat ${seat}: the gift question reaches the seat (${seat}:protect), ${gift ? 'promised' : 'declined'}; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && r.log.includes(seat + ':protect') && ok(r.devs[0].gs) && ok(r.devs[1].gs), r.log.join(' ') + ' same=' + r.same + ' ' + (r.desync || '') + (r.hang ? ' HANG' : '')); };
  remoteCases.push(...[0, 1].flatMap(sd => [true, false].map(gf => () => rc(sd, gf))));
  const rp = async (sd, k) => { const opp = [0, 1, 2].filter(i => i !== sd), tgt = opp[k]; const build = remSetup(n, 3, sd, (gs, s2) => { c.mine(gs[s2]); gs.forEach((g, i) => { if (i !== s2) c.theirs(g); }); });
    const r = await remote(build, gs => { G.castCard(gs[sd], gs[sd].hand.find(i => i.card.name === n), false); }, q => q.kind === 'player' && q.what === 'gift' ? k : q.kind === 'protect' ? 0 : q.kind === 'target' && c.pickNon ? Math.max(0, (q.options || []).findIndex(o => JSON.stringify(o).includes('Sol Ring'))) : 'auto');
    const got = gs => opp.filter(i => (c.what === 'card' ? gs[i].hand.length === 1 : fishN(gs[i]) === 1));
    check(`${n} Remote seat ${sd} (a 3-seat pod): the opponent sheet reaches the seat (${sd}:player), it picks seat ${tgt}: that seat alone receives the gift; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && r.log.includes(sd + ':player') && JSON.stringify(got(r.devs[0].gs)) === JSON.stringify([tgt]) && JSON.stringify(got(r.devs[1].gs)) === JSON.stringify([tgt]), r.log.join(' ') + ' got=' + JSON.stringify(got(r.devs[0].gs))); };
  remoteCases.push(...[0, 1].flatMap(sd => [0, 1].map(k => () => rp(sd, k))));
});

// ================= Comet Storm: {X}{R}{R}, multikicker {1}: X and the kicks are two separate choices of the cost step =================
const castR = (g, n) => { const i = X.inst(g, n); g.hand.push(i); const ev = G.castCard(g, i) || []; try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); return { i, ev }; };
const csBoard = g => { putOn(g, 'Serra Angel'); putOn(g, 'Llanowar Elves'); putOn(g, 'Wurmcoil Engine'); };
const csMine = (g, k) => { lands(g, k, 'Mountain'); };
const csAns = (x, kick) => d => d.kind === 'x' ? x : kicks(d) ? (/kicked 0 times/.test(JSON.stringify(d)) || kick > 1 && /kicked 1 time /.test(JSON.stringify(d)) ? d.options[0] : null) : undefined;
const csNote = ev => { const m = /Comet Storm kicked (\d+)× \(X = (\d+)/.exec((ev || []).map(e => e.text || '').join('|')); return m ? { k: +m[1], x: +m[2] } : null; };
T(CS, () => {
  const g0 = X.bare(3); csMine(g0, 8); const i0 = X.inst(g0, CS); g0.hand.push(i0); i0.extraX = 3; G.castCard(g0, i0);
  check(`${CS} Practice (no opponent): X = 4 (extraX 3) goes to the practice opponent: 4 damage recorded, no kick is paid, the spell is in the graveyard`, g0.damage === 4 && g0.graveyard.some(i => i.card.name === CS) && !i0.kicks, 'damage ' + g0.damage + ' kicks ' + i0.kicks);
  { const gf = goldfish(CS, g => { csMine(g, 6); }); check(`${CS} [goldfish]: the cast resolves with no crash and no kick is paid (no creature to kick for)`, Array.isArray(gf.ev) && gf.g.graveyard.some(i => i.card.name === CS)); }
  simOk(CS);
  for (const flip of [false, true]) { const t = duel(), [a, b] = flip ? [t.b, t.a] : [t.a, t.b]; csMine(a, 9); csBoard(b); const r = castR(a, CS), nt = csNote(r.ev), paid = tappedLands(a);
    check(`${CS} Duel auto seat ${flip ? 'b' : 'a'}: the autopilot kicks for the creatures X kills; the mana paid is X + kicks + RR (${paid} = ${nt ? nt.x : '?'} + ${nt ? nt.k : '?'} + 2) and a creature of theirs is dead`, !!nt && nt.k >= 1 && nt.x >= 1 && paid === nt.x + nt.k + 2 && b.graveyard.length >= 1, JSON.stringify(nt) + ' paid ' + paid); }
  const mk = () => { const t = duel(); csMine(t.a, 9); csBoard(t.b); return t; };
  { const p1 = mk(), p2 = mk(); castR(p1.a, CS); const kp = seatPlay(p2.a, () => castR(p2.a, CS)); check(`${CS} Duel seated taking every default: the same game as the autopilot (${kp.join()})`, dumpEq([p1.a, p1.b], [p2.a, p2.b]) && kp.includes('x'), kp.join()); }
  { const t = mk(); let ev; const kp = seatPlay(t.a, () => { ev = castR(t.a, CS).ev; }, csAns(3, 3)); const nt = csNote(ev), paid = tappedLands(t.a), xi = kp.indexOf('x'), ki = kp.indexOf('protect'), ti = kp.indexOf('target:cometStorm');
    check(`${CS} Duel seated: X (3) is asked first, then the kicks (a separate question each), then the extra targets (${kp.join()}); kicked ${nt && nt.k}× with X = ${nt && nt.x}; mana paid ${paid} = X + kicks + RR`, !!nt && nt.x === 3 && nt.k >= 1 && xi >= 0 && ki > xi && (ti < 0 || ti > ki) && paid === 3 + nt.k + 2, kp.join() + ' ' + JSON.stringify(nt) + ' paid ' + paid); }
  { const t = mk(); let ev; const kp = seatPlay(t.a, () => { ev = castR(t.a, CS).ev; }, d => d.kind === 'x' ? 4 : kicks(d) ? null : undefined); const paid = tappedLands(t.a);
    check(`${CS} Duel seated declines every kick: no extra target (no 'target:cometStorm' sheet), X = 4 to one target: mana paid ${paid} = 4 + RR`, !kp.includes('target:cometStorm') && paid === 6 && !csNote(ev), kp.join() + ' paid ' + paid); }
  { const t = mk(); const i0 = X.inst(t.a, CS); t.a.hand.push(i0); D.seat(t.a); let asked = null; const r0 = D.resolveSync([t.a, t.b], 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i0.iid), false), d => { if (d.kind === 'resolve' || d.kind === 'counter') return 'none'; if (d.cancel) { asked = d.kind + (d.what ? ':' + d.what : ''); return 'cancel'; } return 'auto'; });
    check(`${CS} Duel seated Cancel at the first question of the cost step (${asked}): backed out, the card stays in hand, no mana spent, nothing damaged`, !!asked && r0 === D.CANCEL && t.a.hand.some(x => x.iid === i0.iid) && tappedLands(t.a) === 0 && t.b.battlefield.length === 3); }
  { const t = mk(); const i0 = X.inst(t.a, CS); t.a.hand.push(i0); D.seat(t.a); let asked = null; const r0 = D.resolveSync([t.a, t.b], 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i0.iid), false), d => { if (d.kind === 'resolve' || d.kind === 'counter') return 'none'; if (d.kind === 'target' && d.what === 'cometStorm') { asked = true; return 'cancel'; } if (d.kind === 'x') return 4; if (kicks(d)) return /kicked 0 times/.test(JSON.stringify(d)) ? 0 : 'none'; return 'auto'; });
    check(`${CS} Duel seated Cancel at the extra-target sheet (after X and the kick): backed out, the card in hand, nothing damaged`, asked === true && r0 === D.CANCEL && t.a.hand.some(x => x.iid === i0.iid) && t.b.battlefield.length === 3 && t.b.life === 40); }
  const pmk = () => { const q = pod(); csMine(q[0], 9); q.slice(1).forEach(csBoard); return q; };
  { const q = pmk(); const r = castR(q[0], CS); const nt = csNote(r.ev), paid = tappedLands(q[0]); check(`${CS} Pod auto: kicks for creatures of any opponent; paid ${paid} = X + kicks + RR (${JSON.stringify(nt)})`, !!nt && paid === nt.x + nt.k + 2 && [1, 2, 3].some(i => q[i].graveyard.some(x => x.card.name === 'Serra Angel')), JSON.stringify(nt)); }
  { const q = pmk(); let ev; const kp = seatPlay(q[0], () => { ev = castR(q[0], CS).ev; }, d => d.kind === 'x' ? 3 : kicks(d) ? (/kicked 0 times/.test(JSON.stringify(d)) ? d.options[0] : null) : d.what === 'cometStorm' ? d.options.filter(o => o.card.name === 'Llanowar Elves').slice(-1) : undefined);
    check(`${CS} Pod seated (a person in seat 0): X = 3, one kick, the extra target is the LAST opponent's Llanowar Elves (${kp.join()}): it dies there, the other opponents keep theirs`, q[3].graveyard.some(i => i.card.name === 'Llanowar Elves') && !q[1].graveyard.some(i => i.card.name === 'Llanowar Elves') && !q[2].graveyard.some(i => i.card.name === 'Llanowar Elves'), kp.join()); }
  const rcs = async (sd, kk) => { const build = remSetup(CS, 2, sd, (gs, s2) => { csMine(gs[s2], 9); csBoard(gs[1 - s2]); });
    const r = await remote(build, gs => { G.castCard(gs[sd], gs[sd].hand.find(i => i.card.name === CS), false); }, q => q.kind === 'x' ? 3 : kicks(q) ? (/kicked 0 times/.test(JSON.stringify(q)) && kk > 0 ? 0 : kk > 1 && /kicked 1 time /.test(JSON.stringify(q)) ? 0 : 'none') : q.kind === 'target' && q.what === 'cometStorm' ? [kk - 1] : 'auto');
    check(`${CS} Remote seat ${sd}: X (${sd}:x) and the kick (${sd}:protect) are separate questions on the seat, kicks ${kk}: both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && r.log.includes(sd + ':x') && r.log.includes(sd + ':protect') && tappedLands(r.devs[0].gs[sd]) === 3 + kk + 2 && tappedLands(r.devs[1].gs[sd]) === 3 + kk + 2, r.log.join(' ') + ' same=' + r.same + ' ' + (r.desync || '') + ' paid ' + tappedLands(r.devs[0].gs[sd])); };
  remoteCases.push(...[0, 1].flatMap(sd => [1, 2].map(kk => () => rcs(sd, kk))));
});

// ================= Apex Altisaur: Enrage - whenever it is dealt damage, it fights up to one target creature you don't control =================
const aaBoard = (g, big) => { const p = putOn(g, AA); return p; };
const hurt = (g, d, p, n) => { const ev = []; G.hurtCreature(g, p, n, d, { card: X.by('Lightning Bolt') }, ev); try { G.sba(g, ev); } catch (e) { /* none */ } return ev; };
T(AA, () => {
  check(`${AA} Practice: the Enrage line is read as an ability (ok), not neutral`, X.by(AA).a.coverage.every(r => r.status === 'ok'), JSON.stringify(X.by(AA).a.coverage.map(r => r.status)));
  { const g = X.bare(3); const p = aaBoard(g); const ev = hurt(g, g, p, 3); check(`${AA} Practice (no opponent): damage to it triggers Enrage with no creature to fight: nothing happens, no crash, it carries 3 damage`, g.battlefield.includes(p) && p.dmg === 3 && Array.isArray(ev)); }
  { const gf = goldfish('Lightning Bolt', g => { aaBoard(g); }); check(`${AA} [goldfish]: damage to it with no opponent is a no-op (no crash)`, Array.isArray(gf.ev)); }
  simOk(AA);
  const mk = () => { const t = duel(); const p = aaBoard(t.a); putOn(t.b, 'Serra Angel'); putOn(t.b, 'Llanowar Elves'); return Object.assign(t, { p }); };
  for (const flip of [false, true]) { const t = duel(); const [a, b] = flip ? [t.b, t.a] : [t.a, t.b]; const p = aaBoard(a); putOn(b, 'Serra Angel'); putOn(b, 'Llanowar Elves'); hurt(a, b, p, 2);
    check(`${AA} Duel auto seat ${flip ? 'b' : 'a'}: Enrage fights the best creature it beats (Serra Angel dies); the fight's damage is dealt to it too (4) and the loop ends`, !on(b, 'Serra Angel') && on(a, AA) && p.dmg >= 4, `apex dmg ${p.dmg}; foe ${b.battlefield.map(q => q.card.name)}`); }
  { const p1 = mk(), p2 = mk(); hurt(p1.a, p1.b, p1.p, 2); const kp = seatPlay(p2.a, () => hurt(p2.a, p2.b, p2.p, 2)); check(`${AA} Duel seated taking every default: the same game as the autopilot (${kp.join()})`, dumpEq([p1.a, p1.b], [p2.a, p2.b]) && kp.includes('target:fought'), kp.join()); }
  { const t = mk(); let opts = null; const kp = seatPlay(t.a, () => hurt(t.a, t.b, t.p, 2), d => { if (d.kind === 'target' && d.what === 'fought') { if (!opts) { opts = names(d.options); return d.options.find(o => o.card.name === 'Llanowar Elves'); } return null; } return undefined; }); check(`${AA} Duel seated: the target sheet offers only the foe's creatures (${opts}); the person picks Llanowar Elves: Elves dies, Serra Angel lives (the loop's second sheet declined), Apex took 1`, !!opts && opts.every(n => ['Serra Angel', 'Llanowar Elves'].includes(n)) && !on(t.b, 'Llanowar Elves') && on(t.b, 'Serra Angel') && t.p.dmg === 3, kp.join() + ' dmg ' + t.p.dmg); }
  { const t = mk(); const kp = seatPlay(t.a, () => hurt(t.a, t.b, t.p, 2), d => d.kind === 'target' && d.what === 'fought' ? null : undefined); check(`${AA} Duel seated picks no target ("up to one"): no fight, both foes live, Apex carries only the 2`, on(t.b, 'Serra Angel') && on(t.b, 'Llanowar Elves') && t.p.dmg === 2, kp.join() + ' dmg ' + t.p.dmg); }
  { const t = mk(); t.p.dmg = 8; const kp = seatPlay(t.a, () => hurt(t.a, t.b, t.p, 1), d => d.kind === 'target' && d.what === 'fought' ? d.options.find(o => o.card.name === 'Serra Angel') : undefined); check(`${AA} Duel seated forces a losing fight (it has 9 damage on a 10 toughness; Serra Angel deals 4): it dies, and the loop ENDS (one fight sheet, not more: ${kp.filter(k => k === 'target:fought').length})`, !on(t.a, AA) && kp.filter(k => k === 'target:fought').length === 1, kp.join()); }
  { const t = mk(); t.b.battlefield = []; const kp = seatPlay(t.a, () => hurt(t.a, t.b, t.p, 2)); check(`${AA} Duel seated, the foe has no creature: Enrage asks nothing (no target) (${kp.join() || 'no question'})`, !kp.includes('target:fought') && t.p.dmg === 2); }
  na(`${AA} Duel seated Cancel`, 'Enrage is a TRIGGER: its target is chosen as it goes on the stack and the damage cannot be taken back; the sheet\'s "none" (up to one) is checked above');
  const pmk = () => { const q = pod(); const p = aaBoard(q[0]); q.slice(1).forEach(x => { putOn(x, 'Llanowar Elves'); }); putOn(q[3], 'Serra Angel'); return { q, p }; };
  { const { q, p } = pmk(); hurt(q[0], q[1], p, 2); check(`${AA} Pod auto: Enrage fights the best creature of ANY opponent (Serra Angel of the farthest seat 3 dies)`, !on(q[3], 'Serra Angel') && on(q[0], AA), `apex dmg ${p.dmg}`); }
  { const { q, p } = pmk(); let opts = null; const kp = seatPlay(q[0], () => hurt(q[0], q[1], p, 2), d => { if (d.kind === 'target' && d.what === 'fought') { if (opts == null) { opts = d.options.length; return d.options.filter(o => o.card.name === 'Llanowar Elves').slice(-1)[0]; } return null; } return undefined; }); check(`${AA} Pod seated (a person in seat 0): the sheet reaches every opponent's creatures (${opts} options: three Elves and a Serra Angel); they pick the last Elves: it dies, Serra Angel lives`, opts === 4 && on(q[3], 'Serra Angel') && cnt(q[1], 'Llanowar Elves') + cnt(q[2], 'Llanowar Elves') + cnt(q[3], 'Llanowar Elves') === 2, kp.join()); }
  const ra = async (sd, k) => { const build = remSetup(AA, 2, sd, (gs, s2) => { const p = putOn(gs[s2], AA); putOn(gs[1 - s2], 'Serra Angel'); putOn(gs[1 - s2], 'Llanowar Elves'); }); const names2 = ['Serra Angel', 'Llanowar Elves'];
    const r = await remote(build, gs => { const p = gs[sd].battlefield.find(q => q.card.name === AA); G.hurtCreature(gs[sd], p, 2, gs[1 - sd], { card: X.by('Lightning Bolt') }, []); }, q => q.kind === 'target' && q.what === 'fought' ? ((q.options || []).length > 1 ? k : 'none') : 'auto');
    const done = gs => { const f = gs[1 - sd]; return !f.battlefield.some(q => q.card.name === names2[k]) && f.battlefield.some(q => q.card.name === names2[1 - k]); };
    check(`${AA} Remote seat ${sd}: the Enrage target question reaches the seat (${sd}:target), picks the ${names2[k]}: it dies, the other lives; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && r.log.includes(sd + ':target') && done(r.devs[0].gs) && done(r.devs[1].gs), r.log.join(' ') + ' same=' + r.same + ' ' + (r.desync || '')); };
  remoteCases.push(...[0, 1].flatMap(sd => [0, 1].map(k => () => ra(sd, k))));
});

// ================= coverage =================
for (const n of [SF, PG, DT, FM, PR, CS, AA]) T(n + ' coverage', () => { const cv = X.by(n).a.coverage || []; check(`coverage: ${n}: every line reads ok or neutral`, cv.every(r => r.status === 'ok' || r.status === 'neutral'), JSON.stringify(cv.map(r => r.status))); });
(async () => {
  for (const f of remoteCases) { try { await f(); } catch (e) { check('Remote case (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); } }
  X.done();
})();
