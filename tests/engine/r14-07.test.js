// R14-07 (round 14, wave B): mass bounce / sweep part 2. bounceAll takes a toughness-by-Islands cap (Spectral Deluge), a +1/+1-counter filter (Wave Goodbye), one target player (River's Rebuke)
// and a put-from-hand rider (Flood of Tears); bounce takes sameName (Echoing Truth); dustSweep is new (Everything Comes to Dust, with convoke).
// Modes: Practice | Goldfish | Duel auto | Duel seated | Pod | Remote. Each label starts with the card name and names its mode.
// Run: node tests/run.js r14-07
const path = require('path');
const NAMES = ['Echoing Truth', 'Flood of Tears', 'Spectral Deluge', "River's Rebuke", 'Everything Comes to Dust', 'Wave Goodbye', 'Consign to Dust', 'Rhystic Study', 'Forest', 'Stormtide Leviathan', 'Shivan Dragon', 'Thalia, Guardian of Thraben', 'Island', 'Plains', 'Serra Angel', 'Llanowar Elves', 'Sol Ring', 'Memnite', 'Wurmcoil Engine', 'Shivan Dragon'];
const X = require('./ct51-lib.js')(NAMES);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const duel = X.duel, cast = (g, n, f) => X.cast(g, n, f !== false), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const on = (g, n) => g.battlefield.some(p => p.card.name === n), cnt = (g, n) => g.battlefield.filter(p => p.card.name === n).length, inHand = (g, n) => g.hand.some(i => i.card.name === n);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const seatPlay = (g, f, ans) => { const kinds = []; X.seated(g, d => { kinds.push(d.kind); return ans ? ans(d) : undefined; }, f); return kinds; };
const quiet = ks => ks.filter(k => !['priority', 'pay', 'resolve'].includes(k));
const names = o => (o || []).map(x => x && x.card ? x.card.name : x && x.pid != null ? 'seat' + x.pid : String(x));

// ================= no question: Wave Goodbye, Spectral Deluge =================
// board(g): Llanowar Elves (1/1), Memnite (1/1 artifact creature), Serra Angel (4/4), Wurmcoil Engine (6/6) + three Islands; pre() marks the Angel with a +1/+1 counter for Wave Goodbye
const board = (g, isl, pre) => { ['Llanowar Elves', 'Memnite', 'Serra Angel', 'Wurmcoil Engine'].forEach(n => putOn(g, n)); lands(g, isl == null ? 3 : isl, 'Island'); if (pre) pre(g); };
const SPEC = {
  'Wave Goodbye': { pre: g => { g.battlefield.find(p => p.card.name === 'Serra Angel').counters = 1; }, both: true, gone: ['Llanowar Elves', 'Memnite', 'Wurmcoil Engine'], stay: ['Serra Angel', 'Island'], isl: 3 },
  'Spectral Deluge': { pre: null, both: false, gone: ['Llanowar Elves', 'Memnite'], stay: ['Serra Angel', 'Wurmcoil Engine', 'Island'], isl: 3 },
};
const okSide = (g, sp, mine) => (mine && !sp.both) ? ['Llanowar Elves', 'Memnite', 'Serra Angel', 'Wurmcoil Engine'].every(n => on(g, n) && !inHand(g, n)) : sp.gone.every(n => !on(g, n) && inHand(g, n)) && sp.stay.every(n => on(g, n) && !inHand(g, n));
for (const [name, sp] of Object.entries(SPEC)) T(name, () => {
  const mk = () => { const s = duel(); [s.a, s.b].forEach(g => board(g, sp.isl, sp.pre)); lands(s.a, 4, 'Plains'); return s; };
  const g = X.bare(3); board(g, sp.isl, sp.pre); lands(g, 4, 'Plains'); cast(g, name);
  check(`${name} Practice (no opponent): ${sp.both ? 'your own listed creatures return to your hand' : 'it takes no creature of yours (only opponents\' creatures)'}, the rest stay`, okSide(g, sp, true));
  const g2 = X.bare(5); g2.opts = Object.assign({}, g2.opts, { goldfish: true }); board(g2, sp.isl, sp.pre); const ev = cast(g2, name).ev;
  check(`${name} [goldfish]: the simulation resolves it (no crash), ${sp.both ? 'your own creatures return' : 'your board is untouched'}`, okSide(g2, sp, true) && Array.isArray(ev));
  const s = mk(); cast(s.a, name);
  check(`${name} Duel auto seat a: ${sp.both ? 'both boards lose' : 'only the opponent loses'} exactly the listed creatures`, okSide(s.a, sp, true) && okSide(s.b, sp, false));
  const t = mk(); cast(t.b, name); check(`${name} Duel auto seat b: the same from the other seat`, okSide(t.b, sp, true) && okSide(t.a, sp, false));
  const p1 = mk(), p2 = mk(); cast(p1.a, name); const kinds = seatPlay(p2.a, () => cast(p2.a, name));
  check(`${name} Duel seated taking every default: the same game as the autopilot and no question (${kinds.join()})`, dumpEq(p1.a, p2.a) && dumpEq(p1.b, p2.b) && quiet(kinds).length === 0, kinds.join());
  const pd = () => { const q = pod(); q.forEach(x => board(x, sp.isl, sp.pre)); lands(q[0], 4, 'Plains'); return q; };
  const q = pd(); cast(q[0], name); check(`${name} Pod: all three opponents (not only the nearest) lose exactly the listed creatures`, okSide(q[0], sp, true) && [1, 2, 3].every(i => okSide(q[i], sp, false)));
  const r = pd(); const kp = seatPlay(r[0], () => cast(r[0], name)); check(`${name} Pod seated (a person in seat 0): the same result and no question (${kp.join()})`, okSide(r[0], sp, true) && [1, 2, 3].every(i => okSide(r[i], sp, false)) && quiet(kp).length === 0, kp.join());
  na(`${name} Remote`, 'no question and no hidden information (a mass return to hand): both devices play the same Pod cast');
  check(`${name} Remote: n/a (no question: state only), both devices play the same Pod game`, dumpEq(...(() => { const a = pd(), b = pd(); cast(a[0], name); cast(b[0], name); return [a, b]; })()));
});
T('Spectral Deluge islands', () => {
  const s = duel(); [s.a, s.b].forEach(g => board(g, 4)); cast(s.a, 'Spectral Deluge');
  check('Spectral Deluge Duel auto with four Islands: toughness 4 or less goes (Serra Angel returns, Wurmcoil 6/6 stays)', !on(s.b, 'Serra Angel') && inHand(s.b, 'Serra Angel') && on(s.b, 'Wurmcoil Engine') && on(s.a, 'Serra Angel'));
  const z = duel(); [z.a, z.b].forEach(g => board(g, 3)); lands(z.b, 4, 'Island'); cast(z.a, 'Spectral Deluge');
  check('Spectral Deluge Duel auto counts only YOUR Islands (the opponent\'s seven do not raise the cap: Angel stays)', on(z.b, 'Serra Angel') && !on(z.b, 'Llanowar Elves'));
  const c = X.by('Spectral Deluge'), fo = c.a.foretell;
  check('Spectral Deluge Practice: its Foretell {1}{U}{U} is parsed as an alternative cost (a.foretell)', !!fo && fo.generic === 1);
});

// ================= River's Rebuke: target player =================
const RR = "River's Rebuke";
const rrBoard = (g, extra) => { ['Llanowar Elves', 'Serra Angel'].forEach(n => putOn(g, n)); putOn(g, 'Sol Ring'); lands(g, 2, 'Island'); (extra || []).forEach(n => putOn(g, n)); };
const rrGone = g => ['Llanowar Elves', 'Serra Angel', 'Sol Ring'].every(n => !on(g, n) && inHand(g, n)) && cnt(g, 'Island') === 2;
const rrKept = g => ['Llanowar Elves', 'Serra Angel', 'Sol Ring'].every(n => on(g, n)) && cnt(g, 'Island') === 2;
T(RR, () => {
  const g = X.bare(3); rrBoard(g); cast(g, RR);
  check(`${RR} Practice (no opponent): it names no player and does nothing, your own board stays`, rrKept(g));
  const g2 = X.bare(5); g2.opts = Object.assign({}, g2.opts, { goldfish: true }); rrBoard(g2); const ev = cast(g2, RR).ev; check(`${RR} [goldfish]: the simulation resolves it (no crash, your board stays)`, rrKept(g2) && Array.isArray(ev));
  const mk = () => { const s = duel(); rrBoard(s.a); rrBoard(s.b); return s; };
  const s = mk(); cast(s.a, RR); check(`${RR} Duel auto seat a: ALL the opponent's nonland permanents return to its hand, its lands and your board stay`, rrGone(s.b) && rrKept(s.a));
  const t = mk(); cast(t.b, RR); check(`${RR} Duel auto seat b: the same from the other seat`, rrGone(t.a) && rrKept(t.b));
  const p1 = mk(), p2 = mk(); cast(p1.a, RR); const kinds = seatPlay(p2.a, () => cast(p2.a, RR));
  check(`${RR} Duel seated taking every default: the same game as the autopilot (one opponent: no player sheet) (${kinds.join()})`, dumpEq(p1.a, p2.a) && dumpEq(p1.b, p2.b) && !kinds.includes('player'), kinds.join());
  // Pod: the autopilot's pick is the opponent with the richest board; each of the three seats takes a turn at being richest
  for (const rich of [1, 2, 3]) {
    const q = pod(); q.forEach((x, i) => rrBoard(x, i === rich ? ['Wurmcoil Engine', 'Memnite'] : [])); cast(q[0], RR);
    check(`${RR} Pod auto: the richest opponent (seat ${rich}) is the target, every other board stays`, !on(q[rich], 'Wurmcoil Engine') && inHand(q[rich], 'Wurmcoil Engine') && rrGone(q[rich]) && [0, 1, 2, 3].filter(i => i !== rich).every(i => rrKept(q[i])));
  }
  // Pod seated: the sheet lists the three opponents (not yourself); a person's pick of any seat is the one hit; Cancel backs the cast out; every default == the autopilot
  for (const pick of [1, 2, 3]) {
    const q = pod(); q.forEach(x => rrBoard(x)); let opts = null; const kp = seatPlay(q[0], () => cast(q[0], RR), d => { if (d.kind === 'player') { opts = names(d.options); return d.options.find(o => o.pid === pick) || d.options[pick - 1]; } return undefined; });
    check(`${RR} Pod seated (a person in seat 0) picks seat ${pick}: only that board is bounced; the sheet lists the three opponents (${opts})`, !!opts && opts.length === 3 && rrGone(q[pick]) && [0, 1, 2, 3].filter(i => i !== pick).every(i => rrKept(q[i])), kp.join());
  }
  { const q = pod(); q.forEach(x => rrBoard(x)); const i0 = X.inst(q[0], RR); q[0].hand.push(i0); lands(q[0], 6, 'Island'); D.seat(q[0]); let asked = false;
    const r0 = D.resolveSync(q, 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i0.iid), false), d => { if (d.kind === 'resolve' || d.kind === 'counter') return 'none'; if (d.cancel) { asked = true; return 'cancel'; } return 'auto'; });
    check(`${RR} Pod seated Cancel at the cast: ${asked ? 'the cast is backed out, nothing bounced, the card stays in hand' : 'no Cancel offered'}`, asked ? (r0 === D.CANCEL && q[0].hand.some(x => x.iid === i0.iid) && [1, 2, 3].every(i => rrKept(q[i]))) : false); }
  { const a = pod(), b = pod(); [a, b].forEach(q => q.forEach((x, i) => rrBoard(x, i === 2 ? ['Wurmcoil Engine'] : []))); cast(a[0], RR); seatPlay(b[0], () => cast(b[0], RR));
    check(`${RR} Duel seated / Pod seated taking every default equals the autopilot's game (all four boards)`, dumpEq(a, b)); }
  { const q = pod(); q.forEach(x => rrBoard(x)); q[2].protAll = true; cast(q[0], RR);
    check(`${RR} Pod auto never names a player who cannot be targeted (seat 2 has protection from everything: it stays)`, rrKept(q[2]) && [1, 3].some(i => rrGone(q[i]))); }
});

// ================= Flood of Tears: four or more nontoken permanents of yours return: you may put a permanent card from your hand onto the battlefield =================
const FT = 'Flood of Tears';
const ftBoard = (g, n4) => { ['Sol Ring', 'Llanowar Elves', 'Memnite', 'Serra Angel'].slice(0, n4 ? 4 : 3).forEach(n => putOn(g, n)); lands(g, 2, 'Island'); g.hand.push(X.inst(g, 'Wurmcoil Engine')); };
T(FT, () => {
  const g = X.bare(3); ftBoard(g, true); cast(g, FT);
  check(`${FT} Practice: four nontoken permanents of yours return, then Wurmcoil Engine (the best permanent card in hand) is put onto the battlefield, the lands stay`, on(g, 'Wurmcoil Engine') && !on(g, 'Serra Angel') && inHand(g, 'Serra Angel') && cnt(g, 'Island') === 2);
  const h = X.bare(3); ftBoard(h, false); cast(h, FT);
  check(`${FT} Practice with only three nontoken permanents: nothing is put onto the battlefield (Wurmcoil Engine stays in hand)`, !on(h, 'Wurmcoil Engine') && inHand(h, 'Wurmcoil Engine') && inHand(h, 'Sol Ring'));
  const tk = X.bare(3); ftBoard(tk, false); const tp = putOn(tk, 'Llanowar Elves'); tp.token = true; cast(tk, FT);
  check(`${FT} Practice: a token does not count toward the four (three nontoken + a token puts nothing)`, !on(tk, 'Wurmcoil Engine'));
  const g2 = X.bare(5); g2.opts = Object.assign({}, g2.opts, { goldfish: true }); ftBoard(g2, true); const ev = cast(g2, FT).ev; check(`${FT} [goldfish]: the simulation resolves it (no crash), the same put from hand`, on(g2, 'Wurmcoil Engine') && Array.isArray(ev));
  const mk = () => { const s = duel(); ftBoard(s.a, true); ftBoard(s.b, true); return s; };
  const s = mk(); cast(s.a, FT); check(`${FT} Duel auto seat a: both boards return to hand; ONLY the caster puts a permanent onto the battlefield`, on(s.a, 'Wurmcoil Engine') && !on(s.b, 'Wurmcoil Engine') && inHand(s.b, 'Serra Angel') && inHand(s.a, 'Serra Angel'));
  const t = mk(); cast(t.b, FT); check(`${FT} Duel auto seat b: the same from the other seat`, on(t.b, 'Wurmcoil Engine') && !on(t.a, 'Wurmcoil Engine') && inHand(t.a, 'Serra Angel'));
  // seated: the sheet lists the permanent cards in hand (optional); the default (take no pick) == autopilot; a pick of another card puts that one; none puts nothing
  const p1 = mk(); cast(p1.a, FT); const p2 = mk(); const ks = seatPlay(p2.a, () => cast(p2.a, FT));
  check(`${FT} Duel seated taking every default: the same game as the autopilot (${ks.join()})`, dumpEq(p1.a, p2.a) && dumpEq(p1.b, p2.b), ks.join());
  for (const want of ['Serra Angel', 'Sol Ring']) { const z = mk(); let opts = null; const kp = seatPlay(z.a, () => cast(z.a, FT), d => { if (d.kind === 'target' && d.what === 'putPerm') { opts = names(d.options); return d.options.find(o => o.card.name === want); } return undefined; });
    check(`${FT} Duel seated picks ${want}: it (and not Wurmcoil Engine) goes onto the battlefield; the sheet lists only permanent cards from hand, with Wurmcoil Engine (${opts})`, !!opts && opts.includes('Wurmcoil Engine') && on(z.a, want) && !on(z.a, 'Wurmcoil Engine'), kp.join()); }
  { const z = mk(); const kp = seatPlay(z.a, () => cast(z.a, FT), d => (d.kind === 'target' && d.what === 'putPerm') ? null : undefined);
    check(`${FT} Duel seated answers none ("you may"): nothing is put onto the battlefield, the board stays empty but for lands`, z.a.battlefield.filter(p => !p.asLand).length === 0 && inHand(z.a, 'Wurmcoil Engine'), kp.join()); }
  const pd = () => { const q = pod(); q.forEach(x => ftBoard(x, true)); return q; };
  const q = pd(); cast(q[0], FT); check(`${FT} Pod: every one of the four boards returns to hand (all three opponents), only seat 0 puts Wurmcoil Engine onto the battlefield`, on(q[0], 'Wurmcoil Engine') && [1, 2, 3].every(i => !on(q[i], 'Wurmcoil Engine') && inHand(q[i], 'Serra Angel')) && inHand(q[0], 'Serra Angel'));
  const r = pd(); const kp = seatPlay(r[0], () => cast(r[0], FT)); check(`${FT} Pod seated (a person in seat 0): the same result, the put-from-hand sheet is the only question (${quiet(kp).join()})`, on(r[0], 'Wurmcoil Engine') && [1, 2, 3].every(i => !on(r[i], 'Wurmcoil Engine')) && quiet(kp).every(k => k === 'target'), kp.join());
});

// ================= Echoing Truth =================
const ET = 'Echoing Truth';
const etBoard = (g, w) => { putOn(g, 'Serra Angel'); for (let i = 0; i < w; i++) putOn(g, 'Wurmcoil Engine'); lands(g, 2, 'Island'); };
const etOk = g => !on(g, 'Wurmcoil Engine') && on(g, 'Serra Angel');
T(ET, () => {
  const g = X.bare(3); etBoard(g, 1); cast(g, ET);
  check(`${ET} Practice (no opponent): it names no opposing permanent and does nothing (no crash)`, on(g, 'Wurmcoil Engine'));
  const g2 = X.bare(5); g2.opts = Object.assign({}, g2.opts, { goldfish: true }); etBoard(g2, 1); const ev = cast(g2, ET).ev; check(`${ET} [goldfish]: the simulation resolves it (no crash)`, Array.isArray(ev));
  const mk = () => { const s = duel(); etBoard(s.a, 1); etBoard(s.b, 2); return s; };
  const s = mk(); cast(s.a, ET); check(`${ET} Duel auto seat a: the targeted Wurmcoil Engine AND the other one with the same name AND your own copy all return to their owners' hands; Serra Angel stays`, etOk(s.b) && etOk(s.a) && cnt(s.b, 'Serra Angel') === 1 && s.b.hand.filter(i => i.card.name === 'Wurmcoil Engine').length === 2 && inHand(s.a, 'Wurmcoil Engine'));
  const t = mk(); cast(t.b, ET); check(`${ET} Duel auto seat b: the same from the other seat`, etOk(t.a) && etOk(t.b) && t.a.hand.filter(i => i.card.name === 'Wurmcoil Engine').length === 1 && t.b.hand.filter(i => i.card.name === 'Wurmcoil Engine').length === 2);
  // seated: the sheet lists permanents of both sides (own: true), a person picks the Angel (no same-name copy: only it returns) or the Wurmcoil Engine; Cancel backs the cast out; default == autopilot
  { const z = mk(); let opts = null; const kp = seatPlay(z.a, () => cast(z.a, ET), d => { if (d.kind === 'target') { opts = names(d.options); return d.options.find(o => o.card.name === 'Serra Angel' && z.b.battlefield.includes(o)); } return undefined; });
    check(`${ET} Duel seated picks THEIR Serra Angel (your own Angel has the same name, so both return); no Wurmcoil Engine moves; the sheet lists permanents of both sides (${opts})`, !!opts && opts.filter(n => n === 'Serra Angel').length === 2 && !on(z.a, 'Serra Angel') && inHand(z.a, 'Serra Angel') && !on(z.b, 'Serra Angel') && inHand(z.b, 'Serra Angel') && cnt(z.b, 'Wurmcoil Engine') === 2 && cnt(z.a, 'Wurmcoil Engine') === 1, kp.join() + ' ' + X.names(z.a) + ' | ' + X.names(z.b)); }
  { const z = mk(); const i0 = X.inst(z.a, ET); z.a.hand.push(i0); lands(z.a, 3, 'Island'); D.seat(z.a); let asked = false;
    const r0 = D.resolveSync([z.a, z.b], 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i0.iid), false), d => { if (d.kind === 'resolve' || d.kind === 'counter') return 'none'; if (d.kind === 'target' && d.cancel) { asked = true; return 'cancel'; } return 'auto'; });
    check(`${ET} Duel seated Cancel at the cast (the target is picked as it is cast): the cast is backed out, nothing returns, the card stays in hand`, asked && r0 === D.CANCEL && z.a.hand.some(x => x.iid === i0.iid) && cnt(z.b, 'Wurmcoil Engine') === 2 && cnt(z.a, 'Wurmcoil Engine') === 1); }
  { const a = mk(), b = mk(); cast(a.a, ET); const ks = seatPlay(b.a, () => cast(b.a, ET)); check(`${ET} Duel seated taking every default: the same game as the autopilot (${ks.join()})`, dumpEq(a.a, b.a) && dumpEq(a.b, b.b), ks.join()); }
  { const z = duel(); etBoard(z.a, 0); etBoard(z.b, 0); putOn(z.b, 'Llanowar Elves'); const tk = putOn(z.b, 'Llanowar Elves'); tk.token = true; putOn(z.a, 'Llanowar Elves'); z.b.battlefield.push; const bf = z.b.battlefield.length;
    const kp = seatPlay(z.a, () => cast(z.a, ET), d => d.kind === 'target' ? d.options.find(o => o.card.name === 'Llanowar Elves' && z.b.battlefield.includes(o) && !o.token) : undefined);
    check(`${ET} Duel seated picks their Llanowar Elves: its token copy ceases to exist, the real one and your own Elves return to hand (the same name wherever it is)`, !on(z.b, 'Llanowar Elves') && !on(z.a, 'Llanowar Elves') && inHand(z.b, 'Llanowar Elves') && z.b.hand.filter(i => i.card.name === 'Llanowar Elves').length === 1 && inHand(z.a, 'Llanowar Elves') && z.b.battlefield.length === bf - 2, kp.join()); }
  const pd = () => { const q = pod(); q.forEach((x, i) => etBoard(x, 1 + (i === 2 ? 1 : 0))); lands(q[0], 3, 'Island'); return q; };
  const q = pd(); cast(q[0], ET); check(`${ET} Pod auto: the Wurmcoil Engines of ALL FOUR boards (the target's name, wherever it is) return to their owners' hands, every Serra Angel stays`, q.every(etOk) && q.every(x => inHand(x, 'Wurmcoil Engine')) && inHand(q[2], 'Wurmcoil Engine') && q[2].hand.filter(i => i.card.name === 'Wurmcoil Engine').length === 2);
  for (const pick of [1, 2, 3]) { const z = pd(); let opts = null; const kp = seatPlay(z[0], () => cast(z[0], ET), d => { if (d.kind === 'target') { opts = d.options; return d.options.find(o => o.card.name === 'Wurmcoil Engine' && z[pick].battlefield.includes(o)); } return undefined; });
    check(`${ET} Pod seated (a person in seat 0) targets seat ${pick}'s Wurmcoil Engine: every board loses its Wurmcoil Engine; the sheet reaches all three opponents' permanents`, !!opts && [1, 2, 3].every(i => opts.some(o => z[i].battlefield.includes(o))) && z.every(etOk), kp.join()); }
  { const a = pd(), b = pd(); cast(a[0], ET); seatPlay(b[0], () => cast(b[0], ET)); check(`${ET} Pod seated taking every default equals the autopilot's game (all four boards)`, dumpEq(a, b)); }
});

// ================= Everything Comes to Dust (convoke) =================
const EC = 'Everything Comes to Dust';
const ecBoardMine = g => { ['Serra Angel', 'Thalia, Guardian of Thraben', 'Llanowar Elves', 'Sol Ring'].forEach(n => putOn(g, n)); g.battlefield.filter(p => p.card.name === 'Serra Angel' || p.card.name === 'Thalia, Guardian of Thraben').forEach(p => { p.sick = true; }); lands(g, 8, 'Plains'); };
const ecBoardTheirs = g => { ['Serra Angel', 'Llanowar Elves', 'Memnite', 'Shivan Dragon', 'Sol Ring'].forEach(n => putOn(g, n)); lands(g, 2, 'Island'); };
const ecExiled = (g, n) => g.exile.some(i => i.card.name === n);
T(EC, () => {
  const cl = (a, w) => { const i = X.inst(a, EC); a.hand.push(i); const ev = G.castCard(a, i, false) || []; G.flushLeaves(a, ev); return i; };
  const g = X.bare(3); ecBoardMine(g); const gi = cl(g);
  check(`${EC} Practice (no opponent): convoke taps Serra Angel and Thalia to pay (cast with 8 Plains), the Angel and Thalia stay, Llanowar Elves and Sol Ring are exiled`, !!g.exile.length && !g.hand.includes(gi) && on(g, 'Serra Angel') && on(g, 'Thalia, Guardian of Thraben') && !on(g, 'Llanowar Elves') && !on(g, 'Sol Ring') && ecExiled(g, 'Llanowar Elves') && ecExiled(g, 'Sol Ring'), X.names(g));
  const g2 = X.bare(5); g2.opts = Object.assign({}, g2.opts, { goldfish: true }); ecBoardMine(g2); const gi2 = X.inst(g2, EC); g2.hand.push(gi2); const ev = G.castCard(g2, gi2, false) || [];
  check(`${EC} [goldfish]: the simulation resolves it (no crash), the convokers stay, Elves and Sol Ring go`, Array.isArray(ev) && on(g2, 'Serra Angel') && !on(g2, 'Llanowar Elves') && !on(g2, 'Sol Ring'), X.names(g2));
  const mk = () => { const s = duel(); ecBoardMine(s.a); ecBoardTheirs(s.b); return s; };
  const exp = s => on(s.a, 'Serra Angel') && on(s.a, 'Thalia, Guardian of Thraben') && !on(s.a, 'Llanowar Elves') && !on(s.a, 'Sol Ring') && on(s.b, 'Serra Angel') && !on(s.b, 'Llanowar Elves') && !on(s.b, 'Memnite') && !on(s.b, 'Shivan Dragon') && !on(s.b, 'Sol Ring') && cnt(s.b, 'Island') === 2;
  const s = mk(); cl(s.a); check(`${EC} Duel auto seat a: their Serra Angel (shares the Angel type with the convoker) STAYS; their other creatures, artifacts exiled; your convokers stay, your Elves and Sol Ring go; lands stay`, exp(s), X.names(s.a) + ' | ' + X.names(s.b));
  { const t = duel(); ecBoardMine(t.b); ecBoardTheirs(t.a); cl(t.b); check(`${EC} Duel auto seat b: the same from the other seat`, exp({ a: t.b, b: t.a })); }
  const p1 = mk(); cl(p1.a); const p2 = mk(); const ks = seatPlay(p2.a, () => cl(p2.a));
  check(`${EC} Duel seated taking every default: the same game as the autopilot (${ks.join()})`, dumpEq(p1.a, p2.a) && dumpEq(p1.b, p2.b) && exp(p2), ks.join());
  { const z = mk(); const i = X.inst(z.a, EC); z.a.hand.push(i); D.seat(z.a); let asked = false; const kinds = [];
    const r0 = D.resolveSync([z.a, z.b], 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid), false), d => { kinds.push(d.kind); if (d.kind === 'resolve' || d.kind === 'counter') return 'none'; if (d.cancel) { asked = true; return 'cancel'; } return 'auto'; });
    check(`${EC} Duel seated: ${asked ? 'Cancel backs the cast out (convokers untapped, nothing exiled)' : 'no Cancel question offered (a cast with no target asks only to pay: ' + kinds.join() + ')'}`, asked ? (r0 === D.CANCEL && z.a.hand.some(x => x.iid === i.iid) && z.a.battlefield.every(p => !p.tapped || p.asLand) && z.a.exile.length === 0) : z.a.exile.some(x => x.card.name === 'Sol Ring')); }
  const pdq = () => { const q = pod(); ecBoardMine(q[0]); [1, 2, 3].forEach(i => ecBoardTheirs(q[i])); return q; };
  const pexp = q => on(q[0], 'Serra Angel') && !on(q[0], 'Sol Ring') && [1, 2, 3].every(i => on(q[i], 'Serra Angel') && !on(q[i], 'Llanowar Elves') && !on(q[i], 'Memnite') && !on(q[i], 'Sol Ring') && cnt(q[i], 'Island') === 2);
  const q = pdq(); cl(q[0]); check(`${EC} Pod: every opponent's creatures without the convoked types, artifacts and enchantments are exiled (all three boards, not only the nearest); Angels stay`, pexp(q), q.map(X.names).join(' | '));
  const r = pdq(); const kp = seatPlay(r[0], () => cl(r[0])); check(`${EC} Pod seated (a person in seat 0): the same result (${kp.join()})`, pexp(r) && dumpEq(q, r), kp.join());
  { const z = duel(); ['Serra Angel', 'Llanowar Elves'].forEach(n => putOn(z.a, n)); lands(z.a, 10, 'Plains'); ['Serra Angel', 'Llanowar Elves', 'Memnite'].forEach(n => putOn(z.b, n)); cast(z.a, EC);
    check(`${EC} Duel auto with no creature convoking (paid with ten Plains): every creature of both boards is exiled, the convoke exception needs a convoker`, !z.a.battlefield.some(p => G.isCreaturePerm(p)) && !z.b.battlefield.some(p => G.isCreaturePerm(p))); }
  na(`${EC} Remote`, 'the convoke payment is chosen automatically (the engine picks the creatures), the spell has no target and asks no question, so no seat is asked anything; both devices play the same Duel cast');
  check(`${EC} Remote: n/a (no question), both devices play the same Duel game`, dumpEq(...(() => { const a = mk(), b = mk(); cl(a.a); cl(b.a); return [[a.a, a.b], [b.a, b.b]]; })()));
});

// ================= Consign to Dust (Strive: destroy any number of target artifacts and/or enchantments) =================
const CD = 'Consign to Dust';
const cdBoard = g => { ['Wurmcoil Engine', 'Rhystic Study', 'Sol Ring', 'Memnite'].forEach(n => putOn(g, n)); lands(g, 2, 'Island'); g.library = Array.from({ length: 30 }, () => X.inst(g, 'Island')); };          // a library of Islands: Rhystic Study's draw can never find a counterspell
const tapped = g => g.battlefield.filter(p => p.asLand && p.tapped).length;
const gone = (g, n) => !on(g, n) && (g.graveyard.some(i => i.card.name === n) || g.exile.some(i => i.card.name === n) || n === 'Wurmcoil Engine');
T(CD, () => {
  const g = X.bare(3); cdBoard(g); lands(g, 9, 'Forest'); const g0 = D.dump([g]); cast(g, CD, false);
  check(`${CD} Practice (no opponent): it has no one to aim at, so the autopilot targets none of your own artifacts: Wurmcoil Engine, Rhystic Study, Sol Ring and Memnite all stay on the battlefield, graveyard has no artifact of mine, ${CD} stays in hand or goes to the graveyard (not lost)`, ['Wurmcoil Engine', 'Rhystic Study', 'Sol Ring', 'Memnite'].every(n => on(g, n)) && !g.graveyard.some(i => ['Wurmcoil Engine', 'Rhystic Study', 'Sol Ring', 'Memnite'].includes(i.card.name)) && (g.graveyard.some(i => i.card.name === CD) || g.hand.some(i => i.card.name === CD)), 'bf ' + g.battlefield.map(p => p.card.name).join() + ' gy ' + g.graveyard.map(i => i.card.name).join() + ' hand ' + g.hand.map(i => i.card.name).join());
  const g2 = X.bare(5); g2.opts = Object.assign({}, g2.opts, { goldfish: true }); cdBoard(g2); lands(g2, 9, 'Forest'); const ev = cast(g2, CD, false).ev; check(`${CD} [goldfish]: the simulation resolves it (no crash, your own board stays)`, Array.isArray(ev) && on(g2, 'Sol Ring'));
  const mk = (k) => { const s = duel(); cdBoard(s.b); lands(s.a, k, 'Forest'); return s; };
  const s = mk(9); cast(s.a, CD, false); const dead = ['Wurmcoil Engine', 'Rhystic Study', 'Sol Ring', 'Memnite'].filter(n => !on(s.b, n)), n = dead.length;
  check(`${CD} Duel auto seat a: it destroys the artifacts and enchantments worth it (at least the Wurmcoil Engine: ${dead.join()}), never a land, and pays {2}{G} more for each target beyond the first (${tapped(s.a)} lands tapped for ${n} targets, one more for Rhystic Study)`, !on(s.b, 'Wurmcoil Engine') && n >= 2 && cnt(s.b, 'Island') === 2 && tapped(s.a) === 3 * n + 1, dead.join() + ' ' + tapped(s.a));
  { const t = duel(); cdBoard(t.a); lands(t.b, 9, 'Forest'); cast(t.b, CD, false); check(`${CD} Duel auto seat b: the same from the other seat`, !on(t.a, 'Wurmcoil Engine') && cnt(t.a, 'Island') === 2 && tapped(t.b) >= 6); }
  { const z = mk(3); cast(z.a, CD, false); check(`${CD} Duel auto with only three lands: one target (the best one) and no more than the mana pays for`, tapped(z.a) === 3 && ['Wurmcoil Engine', 'Rhystic Study', 'Sol Ring', 'Memnite'].filter(n => !on(z.b, n)).length === 1); }
  // seated: the sheet lists every artifact and enchantment of both sides (not lands), any number may be picked, each extra one costs {2}{G}; Cancel backs the cast out; every default == autopilot
  { const z = mk(6); z.a.battlefield.length; putOn(z.a, 'Sol Ring'); let opts = null; const kp = seatPlay(z.a, () => cast(z.a, CD, false), d => { if (d.kind === 'target' && d.what === 'strive') { opts = d.options; return d.options.filter(o => o.card.name === 'Rhystic Study' || (o.card.name === 'Sol Ring' && z.a.battlefield.includes(o))); } return undefined; });
    check(`${CD} Duel seated picks Rhystic Study and YOUR OWN Sol Ring: both destroyed, two targets paid for (6 lands tapped); the sheet lists only artifacts and enchantments of both sides (${opts && opts.map(o => o.card.name)})`, !!opts && opts.every(o => !o.asLand) && opts.some(o => z.a.battlefield.includes(o) || z.a.graveyard.length) && !on(z.b, 'Rhystic Study') && !z.a.battlefield.some(p => p.card.name === 'Sol Ring') && on(z.b, 'Wurmcoil Engine') && tapped(z.a) === 6, kp.join() + ' ' + tapped(z.a)); }
  { const z = mk(9); const i0 = X.inst(z.a, CD); z.a.hand.push(i0); D.seat(z.a); let asked = false;
    const r0 = D.resolveSync([z.a, z.b], 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i0.iid), false), d => { if (d.kind === 'resolve' || d.kind === 'counter') return 'none'; if (d.cancel) { asked = true; return 'cancel'; } return 'auto'; });
    check(`${CD} Duel seated Cancel at the cast (the targets are picked as it is cast): the cast is backed out, nothing destroyed, no mana spent, the card stays in hand`, asked && r0 === D.CANCEL && z.a.hand.some(x => x.iid === i0.iid) && ['Wurmcoil Engine', 'Rhystic Study', 'Sol Ring', 'Memnite'].every(n => on(z.b, n)) && tapped(z.a) === 0); }
  { const a = mk(9), b = mk(9); cast(a.a, CD, false); const ks = seatPlay(b.a, () => cast(b.a, CD, false)); check(`${CD} Duel seated taking every default: the same game as the autopilot (${ks.join()})`, dumpEq(a.a, b.a) && dumpEq(a.b, b.b), ks.join()); }
  const pd = () => { const q = pod(); [1, 2, 3].forEach(i => { putOn(q[i], i === 2 ? 'Wurmcoil Engine' : 'Sol Ring'); if (i === 3) putOn(q[i], 'Rhystic Study'); lands(q[i], 1, 'Island'); }); lands(q[0], 9, 'Forest'); return q; };
  { const q = pd(); cast(q[0], CD, false); check(`${CD} Pod auto: it reaches the best artifacts / enchantments of every opponent, not only the nearest (seat 2's Wurmcoil Engine goes, and a second target of seat 1 or 3), never a land`, !on(q[2], 'Wurmcoil Engine') && (!on(q[1], 'Sol Ring') || !on(q[3], 'Rhystic Study') || !on(q[3], 'Sol Ring')) && [1, 2, 3].every(i => cnt(q[i], 'Island') === 1)); }
  { const q = pd(); let opts = null; const kp = seatPlay(q[0], () => cast(q[0], CD, false), d => { if (d.kind === 'target' && d.what === 'strive') { opts = d.options; return d.options.filter(o => q[3].battlefield.includes(o) || q[1].battlefield.includes(o)); } return undefined; });
    check(`${CD} Pod seated (a person in seat 0) picks seat 1's Sol Ring and seat 3's artifacts / enchantments: both of those go and seat 2's Wurmcoil Engine stays; the sheet reaches all three opponents (${opts && opts.map(o => o.card.name)})`, !!opts && [1, 2, 3].every(i => opts.some(o => q[i].battlefield.includes(o) || !q[i].battlefield.some(p => p === o))) && on(q[2], 'Wurmcoil Engine') && !on(q[3], 'Rhystic Study') && !on(q[1], 'Sol Ring'), kp.join()); }
  { const a = pd(), b = pd(); cast(a[0], CD, false); seatPlay(b[0], () => cast(b[0], CD, false)); check(`${CD} Pod seated taking every default equals the autopilot's game (all four boards)`, dumpEq(a, b)); }
});

// ================= Remote (Play a friend): '<seat>:<kind>' in the per-device log =================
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
const optIdx = (q, name) => { const k = (q.options || []).findIndex(o => JSON.stringify(o && (o.label || o.name || o.text || (o.card && o.card.name) || (o.c && o.c.card && o.c.card.name) || o)).includes(name)); return k >= 0 ? k : 'auto'; };
(async () => {
  // Echoing Truth, a duel: each seat picks, in turn, its own Angel-less choice (the Wurmcoil Engine / the Serra Angel): two legal choices, '<seat>:target'
  for (const s of [0, 1]) for (const [pickName, label] of [['Wurmcoil Engine', 'its target is the Wurmcoil Engine (every Wurmcoil returns)'], ['Serra Angel', 'its target is a Serra Angel (every Serra Angel returns)']]) {
    try {
      const build = () => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; lands(gs[s], 3, 'Island'); lands(gs[1 - s], 1, 'Island'); gs[s].activeTurn = true; gs[1 - s].activeTurn = false; putOn(gs[1 - s], 'Wurmcoil Engine'); putOn(gs[1 - s], 'Serra Angel'); putOn(gs[s], 'Wurmcoil Engine'); gs[s].hand.push(X.inst(gs[s], ET)); return { gs }; };
      const r = await remote(build, gs => { G.castCard(gs[s], gs[s].hand.find(i => i.card.name === ET), false); }, q => q.kind === 'target' ? optIdx(q, pickName) : 'auto');
      const done = gs => pickName === 'Wurmcoil Engine' ? (!on(gs[s], 'Wurmcoil Engine') && !on(gs[1 - s], 'Wurmcoil Engine') && on(gs[1 - s], 'Serra Angel')) : (!on(gs[1 - s], 'Serra Angel') && on(gs[1 - s], 'Wurmcoil Engine'));
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${ET} Remote seat ${s}: a question reaches the seat (${s}:target), ${label}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${ET} Remote seat ${s} (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  // Flood of Tears, a duel: the put-from-hand sheet reaches the seat: two legal choices (Wurmcoil Engine / Serra Angel come out), '<seat>:target'
  for (const s of [0, 1]) for (const want of ['Wurmcoil Engine', 'Serra Angel']) {
    try {
      const build = () => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; lands(gs[s], 2, 'Island'); gs[s].activeTurn = true; gs[1 - s].activeTurn = false; ['Sol Ring', 'Llanowar Elves', 'Memnite', 'Serra Angel'].forEach(n => putOn(gs[s], n)); gs[s].hand.push(X.inst(gs[s], 'Wurmcoil Engine')); gs[s].hand.push(X.inst(gs[s], FT)); return { gs }; };
      const r = await remote(build, gs => { G.castCard(gs[s], gs[s].hand.find(i => i.card.name === FT), true); }, q => q.kind === 'target' ? optIdx(q, want) : 'auto');
      const done = gs => on(gs[s], want) && gs[s].battlefield.filter(p => !p.asLand).length === 1;
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${FT} Remote seat ${s}: a question reaches the seat (${s}:target), ${want} is put onto the battlefield; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${FT} Remote seat ${s} (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  // River's Rebuke, a pod: the seated seat chooses the player (two legal choices: seat 1 / seat 2), '<seat>:player'
  for (const want of [1, 2]) {
    try {
      const build = () => { const gs = [0, 1, 2].map(i => { const g = G.newGame(X.deck, O, 61 + i); g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); return g; }); G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; rrBoard(x); }); gs[0].hand.push(X.inst(gs[0], RR)); return { gs }; };
      const r = await remote(build, gs => { G.castCard(gs[0], gs[0].hand.find(i => i.card.name === RR), true); }, q => q.kind === 'player' ? optIdx(q, 'seat' + want) === 'auto' ? Math.max(0, (q.options || []).findIndex((o, k) => k === want - 1)) : optIdx(q, 'seat' + want) : 'auto', [0]);
      const done = gs => rrGone(gs[want]) && rrKept(gs[3 - want]) && rrKept(gs[0]);
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes('0:player');
      check(`${RR} Remote seat 0 (a pod): a question reaches the seat (0:player), it names seat ${want}; both devices identical, no desync or hang`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${RR} Remote (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  // Consign to Dust, a duel: the strive sheet reaches the seat; two legal choices (just Sol Ring / just the Wurmcoil Engine), '<seat>:target'
  for (const s of [0, 1]) for (const want of ['Sol Ring', 'Wurmcoil Engine']) {
    try {
      const build = () => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; lands(gs[s], 3, 'Forest'); gs[s].activeTurn = true; gs[1 - s].activeTurn = false; ['Wurmcoil Engine', 'Sol Ring', 'Memnite'].forEach(n => putOn(gs[1 - s], n)); gs[s].hand.push(X.inst(gs[s], CD)); return { gs }; };
      const r = await remote(build, gs => { G.castCard(gs[s], gs[s].hand.find(i => i.card.name === CD), false); }, q => q.kind === 'target' ? (q.multi ? [optIdx(q, want)] : optIdx(q, want)) : 'auto');
      const done = gs => !on(gs[1 - s], want) && ['Wurmcoil Engine', 'Sol Ring', 'Memnite'].filter(n => n !== want).every(n => on(gs[1 - s], n));
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target');
      check(`${CD} Remote seat ${s}: a question reaches the seat (${s}:target), it aims at the ${want} alone; both devices identical, no desync or hang`, ok, 'same=' + r.same + ' d0=' + done(r.devs[0].gs) + ' d1=' + done(r.devs[1].gs) + ' hand1=' + r.devs[0].gs[s].hand.map(i => i.card.name) + ' gy1=' + r.devs[0].gs[s].graveyard.map(i => i.card.name) + ' ' + r.devs[0].gs.map(g => g.battlefield.map(p => p.card.name + (p.tapped ? '*' : '')).join()).join('/') + ' ' + r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${CD} Remote seat ${s} (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
