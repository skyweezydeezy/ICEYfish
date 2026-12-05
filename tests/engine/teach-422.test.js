// TEACH-422b (issue #422): Familiar's Ruse, Release to the Wind, The Kami War // O-Kagachi Made Manifest.
//   Familiar's Ruse: "As an additional cost to cast ~, return a creature you control to its owner's hand." + counter target spell. The bounce is a COST (no creature = it can't be cast); in a duel/pod it is paid as the counterspell is cast
//     (one answer per creature on the 'counter' sheet, Cancel/no = nothing paid); cast straight from the hand (no spell to answer) the creature is chosen on a 'target:ruseBounce' sheet AT CAST and Cancel backs out before anything is paid.
//   Release to the Wind: exile target nonland permanent; its owner may cast it free for as long as it stays exiled. Target picked AT CAST when there is an opponent (locked on the stack), AT RESOLUTION with no opponent (Practice / goldfish).
//   The Kami War: chapter I (opponent's nonland permanent), II (bounce up to one other nonland permanent, each opponent discards), III (transform); O-Kagachi: all colors (card data), attack trigger: the DEFENDING player chooses a nonland card
//     in the attacker's graveyard AT RESOLUTION (a seated defender gets the sheet; the autopilot defender takes the lowest mana value); it returns to hand and O-Kagachi gets +X/+0.
// Modes: Practice | Goldfish | Duel auto seat 1/2 | Duel seated | Pod (auto, a seated person) | Remote (seat 0 and seat 1, two legal choices, '<seat>:<kind>').
// Run: node tests/run.js teach-422
const R = "Familiar's Ruse", W = 'Release to the Wind', K = 'The Kami War // O-Kagachi Made Manifest', KB = 'O-Kagachi Made Manifest';
const X = require('./ct51-lib.js')([R, W, K, 'Mulldrifter', 'Wall of Omens', 'Murder', 'Ornithopter', 'Eternal Witness']);
const { G, D, check, putOn, lands, T, inst } = X;
// the library holds only basic lands: a Mulldrifter / Eternal Witness drawing real cards (a Counterspell!) would change what answers the spell
const basics = g => { g.library = g.library.filter(i => /^(Island|Plains|Swamp|Forest|Mountain)$/.test(i.card.name)); while (g.library.length < 40) g.library.push(X.inst(g, 'Island')); return g; };
const bare = seed => basics(X.bare(seed));
const duel = () => { const a = bare(3), b = bare(4); G.linkMatch(a, b); [a, b].forEach(x => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); return { a, b }; };
const dumpEq = (a, b) => D.dump(a) === D.dump(b);
const same = (mk, play) => { const a = mk(), b = mk(); play(a, null); play(b, 'seat'); return [a, b]; };
const seat = (g, answer, f) => X.seated(g, answer, f);
const kinds = qs => qs.map(x => x.d.kind + (x.d.what ? ':' + x.d.what : '')).join();
const nm = o => (o && o.card ? o.card.name : String(o));
const perm = (g, n) => g.battlefield.find(p => p.card.name === n);
const pod = () => { const gs = [bare(3), bare(4), bare(5), bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const sides = f => [['a', 'b'], ['b', 'a']].forEach(([c, d]) => { const s = duel(); s[c].activeTurn = false; s[d].activeTurn = true; f(s[c], s[d], c === 'a' ? 1 : 2); });
const pick = (name, kind) => d => (d.kind === kind ? (d.options || []).find(o => nm(o) === name || o === name) : undefined);
const cancelOn = kind => d => (d.kind === kind ? null : undefined);
const hand = (g, n) => { const i = inst(g, n); g.hand.push(i); return i; };
const inHand = (g, n) => g.hand.some(i => i.card.name === n);
const untappedLands = g => g.battlefield.filter(p => p.asLand && !p.tapped).length;
const token = g => { const ev = []; G.createTokens(g, { type: 'token', n: 1, creature: true, p: 1, t: 1, colors: ['W'], subtypes: ['Soldier'], keywords: [], artifact: false, name: 'Soldier' }, 1, ev, null); return g.battlefield.find(p => p.token); };
const free = (g, i) => { const e = G.effectiveCost(g, i); return e.generic + e.pips.length === 0; };
// cancel-cast (the real call path): the person's own cast answered "cancel" on the sheet that carries q.cancel drops the whole cast: D.CANCEL, the state is exactly as it was
const snap = g => JSON.stringify({ hand: g.hand.map(i => i.iid), bf: g.battlefield.map(q => q.iid + (q.tapped ? 't' : '')), gy: g.graveyard.map(i => i.iid), ex: g.exile.map(i => i.iid), fl: g.floating.length, sc: g.spellsCast || 0, lib: g.library.length });
const cancelRun = (games, who, call) => { D.seat(games[who]); const qs = []; let r; try { r = D.resolveSync(games, who, call, q => { qs.push(q); return q.cancel ? 'cancel' : (q.kind === 'resolve' || q.kind === 'counter') ? 'none' : 'auto'; }); } finally { games[who].ask = null; } return { r, qs }; };
const flush = g => { const ev = []; try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); return ev; };

// ============================================================== Familiar's Ruse
// a holder: UU, Mulldrifter (enters trigger) and Llanowar Elves; the other player casts Serra Angel (castMv 5, worth a counterspell)
const ruseBoard = (g, creatures) => { lands(g, 3, 'Island'); const o = {}; if (creatures !== 0) { o.m = putOn(g, 'Mulldrifter'); o.e = putOn(g, 'Llanowar Elves'); } o.r = hand(g, R); return o; };
const castAngel = d => { lands(d, 5, 'Plains'); d.activeTurn = true; return X.cast(d, 'Serra Angel'); };
T('Familiar\'s Ruse: coverage', () => {
  const c = X.by(R), bad = c.a.coverage.filter(v => v.status !== 'ok' && v.status !== 'neutral');
  check(R + ' [coverage]: the additional-cost line reads ok, the counter line neutral (needs a spell to answer): nothing is ignored or partial', !bad.length && c.a.coverage[0].status === 'ok' && !!c.a.ruseBounce, JSON.stringify(c.a.coverage.map(v => v.status)));
});
T('Familiar\'s Ruse: Practice and goldfish', () => {
  // Practice: a person casts it straight from the hand (no spell to answer): the cost is still real; the creature is picked AT CAST
  let g = bare(3), s = ruseBoard(g); let qs = seat(g, pick('Llanowar Elves', 'target'), () => G.castCard(g, s.r));
  check(R + ' Practice: the cast asks target:ruseBounce listing only my creatures (Mulldrifter, Llanowar Elves), the chosen Llanowar Elves returns to hand as the cost, {U}{U} is paid, the Ruse resolves to the graveyard', kinds(qs) === 'target:ruseBounce' && qs[0].d.options.length === 2 && qs[0].d.options.every(o => X.isC(o)) && !X.has(g, s.e) && inHand(g, 'Llanowar Elves') && X.has(g, s.m) && X.inGy(g, R) && untappedLands(g) === 1, kinds(qs));
  g = bare(3); s = ruseBoard(g); const sn0 = snap(g); const cr = cancelRun([g], 0, gs => G.castCard(gs[0], s.r)); const cq = cr.qs.find(x => x.kind === 'target');
  check(R + ' Practice: the creature sheet carries Cancel; answering it backs out before anything is paid (D.CANCEL, the whole state as it was: Ruse in hand, both creatures here, all lands untapped)', cr.r === D.CANCEL && !!cq && cq.cancel === R && snap(g) === sn0 && g.hand.includes(s.r) && untappedLands(g) === 3, cr.qs.map(x => x.kind + ':' + x.cancel).join());
  g = bare(3); s = ruseBoard(g, 0); let r = seat(g, null, () => G.castCard(g, s.r));
  check(R + ' Practice: no creature to return = it cannot be cast (no sheet, Ruse stays in hand, nothing paid)', g.hand.includes(s.r) && untappedLands(g) === 3 && !X.inGy(g, R) && !r.length);
  g = bare(3); s = ruseBoard(g, 0); const tk = token(g); qs = seat(g, pick('Soldier', 'target'), () => G.castCard(g, s.r));
  check(R + ' Practice: a person may return a creature TOKEN (it ceases to exist, the Ruse is paid for)', !!tk && !g.battlefield.includes(tk) && X.inGy(g, R) && !g.hand.some(i => i.card.name === 'Soldier'), kinds(qs));
  // Goldfish: no opponent, nothing to answer: the autopilot never casts it and never bounces a creature for it (no crash)
  g = bare(3); s = ruseBoard(g); G.castPhase(g);
  check(R + ' [goldfish]: with nothing to counter the autopilot keeps the Ruse and its creatures (no bounce, no mana spent)', g.hand.includes(s.r) && X.has(g, s.m) && X.has(g, s.e) && !g.battlefield.some(p => p.asLand && p.tapped));
  let ok = true, why = ''; for (let sd = 1; sd <= 5; sd++) { try { if (!G.simulate(X.deck, { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 }, sd)) { ok = false; why = 'no result'; } } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); } }
  check(R + ' [goldfish]: five goldfish simulations with the card in the deck finish without an error', ok, why);
});
T('Familiar\'s Ruse: duel auto', () => {
  sides((c, d, k) => { const s = ruseBoard(c); const r = castAngel(d);
    check(R + ' Duel auto seat ' + k + ': the foe\'s Serra Angel is countered (graveyard, not on its board); the autopilot returns Mulldrifter (an enters-trigger creature, the one worth replaying) and keeps Llanowar Elves; {U}{U} paid', X.inGy(d, 'Serra Angel') && !perm(d, 'Serra Angel') && X.inGy(c, R) && inHand(c, 'Mulldrifter') && X.has(c, s.e) && !X.has(c, s.m) && untappedLands(c) === 1, [X.inGy(d, 'Serra Angel'), !perm(d, 'Serra Angel'), X.inGy(c, R), inHand(c, 'Mulldrifter'), X.has(c, s.e), !X.has(c, s.m), untappedLands(c)].join() + ' ' + X.names(c) + ' / ' + X.names(d)); });
  sides((c, d, k) => { const s = ruseBoard(c, 0); castAngel(d);
    check(R + ' Duel auto seat ' + k + ': no creature to return = the Ruse cannot be cast: the foe\'s Serra Angel resolves, the Ruse stays in hand', !!perm(d, 'Serra Angel') && c.hand.includes(s.r) && untappedLands(c) === 3, X.names(d)); });
  sides((c, d, k) => { const s = ruseBoard(c, 0); const tk = token(c); castAngel(d);
    check(R + ' Duel auto seat ' + k + ': only a token to return: the autopilot does not throw a token away for it (the Angel resolves, the token stays)', !!perm(d, 'Serra Angel') && c.battlefield.includes(tk) && c.hand.includes(s.r)); });
});
T('Familiar\'s Ruse: duel seated', () => {
  const mk = () => { const q = duel(); ruseBoard(q.a); q.b.activeTurn = true; q.a.activeTurn = false; lands(q.b, 5, 'Plains'); return q; };
  let q = mk(); let offered = null; let qs = seat(q.a, d => { if (d.kind === 'counter') { offered = d.options.filter(o => o.bounce).map(o => ({ n: o.bounce.card.name, c: X.isC(o.bounce), here: q.a.battlefield.includes(o.bounce) })); return d.options.find(o => o.bounce && o.bounce.card.name === 'Llanowar Elves'); } }, () => X.cast(q.b, 'Serra Angel'));
  const cq = qs.find(x => x.d.kind === 'counter');
  check(R + ' Duel seated: the counter sheet offers one answer per creature of mine (Mulldrifter, Llanowar Elves; no land, none of theirs); the non-default Llanowar Elves is returned, the Angel is countered', !!cq && !!offered && offered.length === 2 && offered.every(o => o.c && o.here) && inHand(q.a, 'Llanowar Elves') && !!perm(q.a, 'Mulldrifter') && X.inGy(q.b, 'Serra Angel'), kinds(qs));
  check(R + ' Duel seated: the sheet names the cost on each answer ("return Llanowar Elves to its owner\'s hand")', !!cq && cq.q.options.some(o => /return Llanowar Elves to its owner/.test(JSON.stringify(o))) && cq.q.options.some(o => /return Mulldrifter to its owner/.test(JSON.stringify(o))), cq && JSON.stringify(cq.q.options).slice(0, 200));
  q = mk(); const pre = q.a.battlefield.length; qs = seat(q.a, d => (d.kind === 'counter' ? null : undefined), () => X.cast(q.b, 'Serra Angel'));
  check(R + ' Duel seated: declining ("do not counter") pays nothing: both creatures stay, lands untapped, the Angel resolves', !!perm(q.b, 'Serra Angel') && q.a.battlefield.length === pre && untappedLands(q.a) === 3 && q.a.hand.some(i => i.card.name === R), kinds(qs));
  q = mk(); q.a.battlefield = q.a.battlefield.filter(p => p.asLand); qs = seat(q.a, null, () => X.cast(q.b, 'Serra Angel'));
  const cq2 = qs.find(x => x.d.kind === 'counter');
  check(R + ' Duel seated: no creature = no Ruse answer is offered (the bounce cost cannot be paid); the Angel resolves', !(cq2 && cq2.d.options.some(o => o.bounce)) && !!perm(q.b, 'Serra Angel'), kinds(qs));
  const [p1, p2] = same(mk, (qq, st) => { if (st) seat(qq.a, null, () => X.cast(qq.b, 'Serra Angel')); else X.cast(qq.b, 'Serra Angel'); });
  check(R + ' Duel seated taking every default: the same game as the autopilot (the default answer is the autopilot\'s: Mulldrifter back, Angel countered)', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && X.inGy(p2.b, 'Serra Angel'));
  // the seated person casts it (Practice-style, straight from hand) in a match: Cancel backs out
  q = duel(); const s3 = ruseBoard(q.a); const sn3 = snap(q.a); const cr3 = cancelRun([q.a, q.b], 0, gs => G.castCard(gs[0], s3.r));
  check(R + ' Duel seated: cast straight from my hand, Cancel on the creature sheet backs out (D.CANCEL, nothing paid, state as it was)', cr3.r === D.CANCEL && snap(q.a) === sn3 && q.a.hand.includes(s3.r) && untappedLands(q.a) === 3 && !!perm(q.a, 'Mulldrifter'), cr3.qs.map(x => x.kind + ':' + x.cancel).join());
});
T('Familiar\'s Ruse: pod', () => {
  // the holder is the FARTHEST seat (seat 2): an autopilot seat past the next one answers (R7-02), a seated person is asked
  let gs = pod(); const s = ruseBoard(gs[2]); lands(gs[0], 5, 'Plains'); X.cast(gs[0], 'Serra Angel');
  check(R + ' Pod: the autopilot at seat 2 (not the faced seat) counters seat 0\'s Serra Angel and returns Mulldrifter', X.inGy(gs[0], 'Serra Angel') && X.inGy(gs[2], R) && inHand(gs[2], 'Mulldrifter') && !!perm(gs[2], 'Llanowar Elves'), X.names(gs[2]));
  gs = pod(); const sp = ruseBoard(gs[2]); lands(gs[0], 5, 'Plains');
  const qs = seat(gs[2], d => { if (d.kind === 'counter') return d.options.find(o => o.bounce && o.bounce.card.name === 'Llanowar Elves'); }, () => X.cast(gs[0], 'Serra Angel'));
  const cq = qs.find(x => x.d.kind === 'counter');
  check(R + ' Pod seated (seat 2, not the nearest foe): the sheet lists my two creatures only; returning the non-default Llanowar Elves counters seat 0\'s Serra Angel', !!cq && cq.d.options.filter(o => o.bounce).length === 2 && X.inGy(gs[0], 'Serra Angel') && inHand(gs[2], 'Llanowar Elves') && !!perm(gs[2], 'Mulldrifter'), kinds(qs));
  const [a, b] = same(() => { const g4 = pod(); ruseBoard(g4[2]); lands(g4[0], 5, 'Plains'); return g4; }, (g4, st) => { if (st) seat(g4[2], null, () => X.cast(g4[0], 'Serra Angel')); else X.cast(g4[0], 'Serra Angel'); });
  check(R + ' Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
  gs = pod(); ruseBoard(gs[2], 0); lands(gs[0], 5, 'Plains'); X.cast(gs[0], 'Serra Angel');
  check(R + ' Pod: seat 2 with no creature cannot cast it: the Angel resolves', !!perm(gs[0], 'Serra Angel'));
});

// ============================================================== Release to the Wind
const relBoard = (g) => { lands(g, 3, 'Island'); const o = { m: putOn(g, 'Mulldrifter'), w: putOn(g, 'Ornithopter') }; o.r = hand(g, W); return o; };
T('Release to the Wind: coverage', () => {
  const c = X.by(W), bad = c.a.coverage.filter(v => v.status !== 'ok' && v.status !== 'neutral');
  check(W + ' [coverage]: the line reads ok/neutral (Mirror matches only, like Soul Partition) and is a real effect: exile + the owner\'s free cast', !bad.length && c.a.spellFx.some(f => f.type === 'removal' && f.ownerFree), JSON.stringify(c.a.coverage.map(v => v.status + ':' + v.tag)));
});
T('Release to the Wind: Practice and goldfish', () => {
  // Practice (no opponent): the target is picked AT RESOLUTION, only nonland permanents (mine); the owner (me) may cast it free
  let g = bare(3), s = relBoard(g); let qs = seat(g, pick('Mulldrifter', 'target'), () => G.castCard(g, s.r));
  const mi = g.hand.find(i => i.card.name === 'Mulldrifter');
  check(W + ' Practice: the target sheet (at resolution) lists my nonland permanents only (Mulldrifter, Ornithopter; no lands); the chosen Mulldrifter is exiled and waits for its owner with a free-cast permission', kinds(qs) === 'target:removal' && qs[0].d.options.length === 2 && qs[0].d.options.every(o => !o.asLand) && !!mi && mi.freeCast === true && mi.permFrom === 'exile' && free(g, mi), kinds(qs) + ' ' + g.hand.map(i => i.card.name));
  const h0 = g.hand.length, tapped0 = untappedLands(g); G.castCard(g, mi);
  check(W + ' Practice: I recast Mulldrifter free (no mana, its enters trigger draws two again)', X.has(g, perm(g, 'Mulldrifter')) && untappedLands(g) === tapped0 && g.hand.length === h0 - 1 + 2, 'hand ' + h0 + ' -> ' + g.hand.length);
  g = bare(3); s = relBoard(g); const tk = token(g); qs = seat(g, pick('Soldier', 'target'), () => G.castCard(g, s.r));
  check(W + ' Practice: an exiled TOKEN ceases to exist: no card, no free cast', !g.battlefield.includes(tk) && !g.hand.some(i => i.card.name === 'Soldier') && !g.exile.some(i => i.card.name === 'Soldier'));
  // Goldfish: the autopilot flickers its own enters-trigger permanent and recasts it free; with none it keeps the Release
  g = bare(3); s = relBoard(g); const l1 = g.library.length; G.castPhase(g);
  check(W + ' [goldfish]: the autopilot exiles its own Mulldrifter (not the Ornithopter: no enters trigger worth it) and recasts it free in the same phase: Mulldrifter is back, two cards drawn, Release in the graveyard', !!perm(g, 'Mulldrifter') && X.inGy(g, W) && g.library.length <= l1 - 2 && !g.hand.some(i => i.freeCast) && g.exile.length === 0, g.library.length + '/' + l1 + ' ' + X.names(g));
  g = bare(3); lands(g, 3, 'Island'); putOn(g, 'Ornithopter'); const lone = hand(g, W); G.castPhase(g);
  check(W + ' [goldfish]: with no enters-trigger permanent to flicker the autopilot keeps the Release (never exiles an Ornithopter for nothing)', g.hand.includes(lone) && !!perm(g, 'Ornithopter'));
  let ok = true, why = ''; for (let sd = 1; sd <= 5; sd++) { try { if (!G.simulate(X.deck, { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 }, sd)) { ok = false; why = 'no result'; } } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); } }
  check(W + ' [goldfish]: five goldfish simulations with the card in the deck finish without an error', ok, why);
});
T('Release to the Wind: duel auto', () => {
  sides((c, d, k) => { c.activeTurn = true; d.activeTurn = false; const s = relBoard(c); const foe = putOn(d, 'Serra Angel'); const l0 = c.library.length; G.castPhase(c);
    check(W + ' Duel auto seat ' + k + ': the autopilot flickers MY Mulldrifter (recast free, two cards drawn) and never hands the opponent a free recast of their real Serra Angel', !!perm(c, 'Mulldrifter') && X.has(d, foe) && !d.hand.some(i => i.freeCast) && X.inGy(c, W) && c.library.length <= l0 - 2, X.names(c) + ' / ' + X.names(d)); });
  sides((c, d, k) => { c.activeTurn = true; d.activeTurn = false; lands(c, 3, 'Island'); const r = hand(c, W); const tk = token(d); G.castPhase(c);
    check(W + ' Duel auto seat ' + k + ': with nothing of mine to flicker the autopilot exiles an opposing TOKEN (it ceases to exist: the opponent gets no recast)', !d.battlefield.includes(tk) && !d.hand.some(i => i.card.name === 'Soldier') && X.inGy(c, W)); });
  // the opponent controls/targets it: a seated opponent aims it at MY Serra Angel: I am its owner and get the free cast
  sides((c, d, k) => { const ang = putOn(c, 'Serra Angel'); lands(d, 3, 'Island'); const r = hand(d, W); d.activeTurn = true;
    const qs = seat(d, pick('Serra Angel', 'target'), () => G.castCard(d, r));
    const ci = c.hand.find(i => i.card.name === 'Serra Angel');
    check(W + ' Duel auto seat ' + k + ' (the OPPONENT casts it on my Serra Angel): I, its owner, hold it in hand with the free-cast permission (not them)', !X.has(c, ang) && !!ci && ci.freeCast === true && !d.hand.some(i => i.card.name === 'Serra Angel'), kinds(qs)); });
});
T('Release to the Wind: duel seated', () => {
  const mk = () => { const q = duel(); relBoard(q.a); putOn(q.b, 'Serra Angel'); q.a.activeTurn = true; q.b.activeTurn = false; return q; };
  let q = mk(); const r = q.a.hand.find(i => i.card.name === W); let qs = seat(q.a, pick('Serra Angel', 'target'), () => G.castCard(q.a, r));
  const tq = qs.find(x => x.d.kind === 'target');
  const ang = q.b.hand.find(i => i.card.name === 'Serra Angel');
  check(W + ' Duel seated: the target is picked AT CAST (locked); the sheet lists nonland permanents of both sides only (mine: Mulldrifter, Ornithopter; theirs: Serra Angel; no lands); I exile THEIR Serra Angel: it is in THEIR hand with the free-cast permission', !!tq && tq.d.options.length === 3 && tq.d.options.every(o => !o.asLand) && !!ang && ang.freeCast === true && !perm(q.b, 'Serra Angel') && X.inGy(q.a, W), kinds(qs));
  q = mk(); const r2 = q.a.hand.find(i => i.card.name === W); const sn2 = snap(q.a); const cr2 = cancelRun([q.a, q.b], 0, gs => G.castCard(gs[0], r2));
  check(W + ' Duel seated: the target sheet (at cast) carries Cancel; answering it backs out of the cast (D.CANCEL: Release in hand, nothing exiled, no mana spent, state as it was)', cr2.r === D.CANCEL && snap(q.a) === sn2 && q.a.hand.includes(r2) && !!perm(q.a, 'Mulldrifter') && !!perm(q.b, 'Serra Angel') && untappedLands(q.a) === 3, cr2.qs.map(x => x.kind + ':' + x.cancel).join());
  q = mk(); const r3 = q.a.hand.find(i => i.card.name === W); qs = seat(q.a, pick('Mulldrifter', 'target'), () => G.castCard(q.a, r3));
  const mi = q.a.hand.find(i => i.card.name === 'Mulldrifter'); const before = q.a.library.length, ul0 = untappedLands(q.a); if (mi) seat(q.a, null, () => G.castCard(q.a, mi));
  check(W + ' Duel seated: I flicker my own Mulldrifter (picked at cast) and recast it free from the cast permission (no mana, two cards drawn)', !!perm(q.a, 'Mulldrifter') && q.a.library.length === before - 2 && untappedLands(q.a) === ul0 && !!perm(q.b, 'Serra Angel'), kinds(qs));
  const [p1, p2] = same(mk, (qq, st) => { if (st) seat(qq.a, null, () => G.castPhase(qq.a)); else G.castPhase(qq.a); });
  check(W + ' Duel seated taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]));
});
T('Release to the Wind: pod', () => {
  let gs = pod(); const s = relBoard(gs[0]); const far = putOn(gs[3], 'Serra Angel'); putOn(gs[1], 'Memnite'); putOn(gs[2], 'Ornithopter');
  let qs = seat(gs[0], pick('Serra Angel', 'target'), () => G.castCard(gs[0], s.r));
  const tq = qs.find(x => x.d.kind === 'target'), fi = gs[3].hand.find(i => i.card.name === 'Serra Angel');
  check(W + ' Pod seated: the sheet spans every seat\'s nonland permanents (mine 2 + Memnite + Ornithopter + the far seat\'s Serra Angel = 5; no lands); I exile seat 3\'s Serra Angel: seat 3, its owner, gets the free cast', !!tq && tq.d.options.length === 5 && !!fi && fi.freeCast === true && !X.has(gs[3], far), kinds(qs) + ' ' + (tq && tq.d.options.length));
  gs = pod(); const s2 = relBoard(gs[0]); putOn(gs[3], 'Serra Angel'); const l0 = gs[0].library.length; G.castPhase(gs[0]);
  check(W + ' Pod: the autopilot flickers its own Mulldrifter and leaves all three opponents\' permanents alone', !!perm(gs[0], 'Mulldrifter') && !!perm(gs[3], 'Serra Angel') && X.inGy(gs[0], W) && gs[0].library.length <= l0 - 2);
  const [a, b] = same(() => { const g4 = pod(); relBoard(g4[0]); putOn(g4[3], 'Serra Angel'); return g4; }, (g4, st) => { if (st) seat(g4[0], null, () => G.castPhase(g4[0])); else G.castPhase(g4[0]); });
  check(W + ' Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
});

// ============================================================== The Kami War // O-Kagachi Made Manifest
const kamiBack = (g, gyNames) => { const ev = []; const sg = putOn(g, K, false, ev); G.sagaAdvance(g, sg, []); G.sagaAdvance(g, sg, []); const kp = g.battlefield.find(p => p.card.name === KB); if (kp) { kp.sick = false; kp.tapped = false; } (gyNames || []).forEach(n => g.graveyard.push(inst(g, n))); return kp; };
const nameKinds = qs => qs.filter(x => x.d.what === 'kamiWar');
T('The Kami War: coverage', () => {
  const c = X.by(K), bad = c.a.coverage.filter(v => v.status !== 'ok' && v.status !== 'neutral');
  check(K + ' [coverage]: all six lines read ok or neutral (chapter I needs an opponent: Mirror matches only); II, III, all colors, flying/trample and the attack trigger read ok', !bad.length && c.a.coverage.filter(v => v.status === 'ok').length === 5, JSON.stringify(c.a.coverage.map(v => v.status)));
});
T('The Kami War: Practice and goldfish', () => {
  // Practice (a person alone): chapter III transforms it; it is all five colors; with no opponent the goldfish defender takes the lowest mana value
  const g = bare(3); lands(g, 2, 'Island'); const kp = kamiBack(g, ['Serra Angel', 'Memnite', 'Mulldrifter']); const cols = G.colorsOf(g, kp.card);
  check(K + ' Practice: the saga transforms on chapter III into a 6/6 flying trampling Dragon Spirit that is all five colors (colorsOf = W U B R G)', !!kp && G.powerOf(g, kp) === 6 && ['W', 'U', 'B', 'R', 'G'].every(c => cols.includes(c)) && G.hasKw(g, kp, 'flying') && G.hasKw(g, kp, 'trample'), JSON.stringify(cols));
  G.combat(g);
  check(K + ' Practice (no opponent, the goldfish defender chooses at resolution): it picks the LOWEST mana value (Memnite, 0): Memnite returns to my hand, no bonus; Serra Angel and Mulldrifter stay in the graveyard', inHand(g, 'Memnite') && X.inGy(g, 'Serra Angel') && X.inGy(g, 'Mulldrifter') && !kp.eotP);
  const g2 = bare(3); const k2 = kamiBack(g2, []); G.combat(g2);
  check(K + ' [goldfish]: attacking with an empty graveyard: nothing to choose, nothing returns, no crash', g2.hand.length === 0 && !k2.eotP);
  const g3 = bare(3); const k3 = kamiBack(g3, ['Island', 'Ornithopter']); G.combat(g3);
  check(K + ' [goldfish]: a land in the graveyard is never chosen (nonland only): Ornithopter returns, the Island stays', inHand(g3, 'Ornithopter') && X.inGy(g3, 'Island') && !inHand(g3, 'Island'));
  let ok = true, why = ''; for (let sd = 1; sd <= 5; sd++) { try { if (!G.simulate(X.deck, { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 }, sd)) { ok = false; why = 'no result'; } } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); } }
  check(K + ' [goldfish]: five goldfish simulations with the card in the deck finish without an error', ok, why);
});
T('The Kami War: saga chapters (duel)', () => {
  sides((c, d, k) => { c.activeTurn = true; d.activeTurn = false; lands(c, 3, 'Island'); const ang = putOn(d, 'Serra Angel'); putOn(d, 'Memnite'); d.hand.push(inst(d, 'Murder'), inst(d, 'Island'));
    const ev = []; const sg = putOn(c, K, false, ev); const exiledAfter1 = !X.has(d, ang) && d.exile.some(i => i.card.name === 'Serra Angel');
    const hd = d.hand.length; G.sagaAdvance(c, sg, []); const discarded = d.hand.length === hd - 1;
    G.sagaAdvance(c, sg, []);
    check(K + ' Duel auto seat ' + k + ': chapter I exiles their best nonland permanent (Serra Angel), chapter II makes the opponent discard a card, chapter III transforms it into O-Kagachi under my control (all colors)', exiledAfter1 && discarded && !!perm(c, KB) && G.colorsOf(c, perm(c, KB).card).length === 5, X.names(c)); });
  sides((c, d, k) => { c.activeTurn = true; d.activeTurn = false; const kp = kamiBack(c, ['Serra Angel', 'Memnite', 'Mulldrifter']); putOn(d, 'Ornithopter'); G.combat(c);
    check(K + ' Duel auto seat ' + k + ' (the OPPONENT is the defender): the autopilot defender chooses the lowest mana value: Memnite returns to my hand, O-Kagachi gets +0/+0; Serra Angel and Mulldrifter stay', inHand(c, 'Memnite') && X.inGy(c, 'Serra Angel') && X.inGy(c, 'Mulldrifter') && !kp.eotP, c.hand.map(i => i.card.name) + ''); });
  sides((c, d, k) => { c.activeTurn = true; d.activeTurn = false; const kp = kamiBack(c, ['Serra Angel', 'Mulldrifter', 'Wall of Omens']); G.combat(c);
    check(K + ' Duel auto seat ' + k + ': with no free choice the lowest mana value (Wall of Omens, 2) is chosen: it returns, O-Kagachi gets +2/+0 until end of turn', inHand(c, 'Wall of Omens') && kp.eotP === 2 && G.powerOf(c, kp) === 8, 'eotP ' + kp.eotP + ' power ' + G.powerOf(c, kp)); });
});
T('The Kami War: duel seated defender', () => {
  const mk = () => { const q = duel(); q.a.activeTurn = true; q.b.activeTurn = false; const kp = kamiBack(q.a, ['Serra Angel', 'Mulldrifter', 'Wall of Omens']); return { q, kp }; };
  let { q, kp } = mk(); let qs = seat(q.b, pick('Serra Angel', 'target'), () => G.combat(q.a));
  const kq = nameKinds(qs);
  check(K + ' Duel seated: the DEFENDER (seated opponent) gets the sheet at resolution, legal options only (the three nonland cards of MY graveyard: Serra Angel, Mulldrifter, Wall of Omens), the autopilot default is the lowest mana value; choosing Serra Angel returns it and pumps O-Kagachi +5/+0 (11 power)', kq.length === 1 && kq[0].d.options.length === 3 && kq[0].d.options.every(o => !o.card.a.isLand) && nm(kq[0].d.def) === 'Wall of Omens' && inHand(q.a, 'Serra Angel') && kp.eotP === 5 && G.powerOf(q.a, kp) === 11, kinds(qs));
  ({ q, kp } = mk()); qs = seat(q.b, d => (d.kind === 'target' ? null : undefined), () => G.combat(q.a));
  check(K + ' Duel seated: the defender cannot refuse (a null answer falls back to the default: the lowest mana value Wall of Omens returns, +2/+0)', inHand(q.a, 'Wall of Omens') && kp.eotP === 2, kinds(qs));
  const mk2 = () => { const q2 = duel(); q2.a.activeTurn = true; q2.b.activeTurn = false; kamiBack(q2.a, ['Serra Angel', 'Mulldrifter', 'Wall of Omens']); return q2; };
  const [p1, p2] = same(mk2, (qq, st) => { if (st) seat(qq.b, null, () => G.combat(qq.a)); else G.combat(qq.a); });
  check(K + ' Duel seated taking every default (defender seated): the same game as the autopilot defender', dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  // the attacker seated: they do NOT choose (the defender does): no sheet for the attacker
  ({ q, kp } = mk()); qs = seat(q.a, null, () => G.combat(q.a));
  check(K + ' Duel seated (the ATTACKER is the person): they get no choice sheet for it: the defender (autopilot) chooses', nameKinds(qs).length === 0 && inHand(q.a, 'Wall of Omens'), kinds(qs));
});
T('The Kami War: pod', () => {
  const gs = pod(); const kp = kamiBack(gs[0], ['Serra Angel', 'Mulldrifter', 'Wall of Omens']); gs[0].opp = gs[2]; gs.forEach(x => putOn(x, 'Ornithopter'));
  const qs = seat(gs[2], pick('Mulldrifter', 'target'), () => G.combat(gs[0])); const kq = nameKinds(qs);
  check(K + ' Pod seated (the defender is seat 2, not the nearest foe): the sheet goes to seat 2 with the three nonland cards of seat 0\'s graveyard; choosing Mulldrifter returns it and pumps +5/+0... mana value 5 (Mulldrifter is {4}{U}: +5)', kq.length === 1 && kq[0].d.options.length === 3 && inHand(gs[0], 'Mulldrifter') && kp.eotP === 5, kinds(qs) + ' eotP ' + kp.eotP);
  const g4 = pod(); const k4 = kamiBack(g4[0], ['Serra Angel', 'Mulldrifter', 'Wall of Omens']); g4[0].opp = g4[3]; G.combat(g4[0]);
  check(K + ' Pod: with an autopilot defender at seat 3 the lowest mana value (Wall of Omens) returns, +2/+0', inHand(g4[0], 'Wall of Omens') && k4.eotP === 2);
  const [a, b] = same(() => { const g5 = pod(); kamiBack(g5[0], ['Serra Angel', 'Mulldrifter', 'Wall of Omens']); g5[0].opp = g5[2]; return g5; }, (g5, st) => { if (st) seat(g5[2], null, () => G.combat(g5[0])); else G.combat(g5[0]); });
  check(K + ' Pod seated taking every default: the same game as the autopilot defender', dumpEq(a, b));
});

// ============================================================== Remote (Play a friend): '<seat>:<kind>' in the per-device log, two legal choices for each seat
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
const idx = (q, re) => { const k = (q.options || []).findIndex(o => re.test(JSON.stringify(o, (kk, v) => (kk === 'inst' || kk === 'perm' ? undefined : v)))); return k >= 0 ? k : 'auto'; };
const O2 = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
const mkDevice = (prep) => () => { const a = G.newGame(X.deck, O2, 61), b = G.newGame(X.deck, O2, 62); [a, b].forEach(g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); basics(g); g.turn = 6; }); G.linkMatch(a, b); const gs = [a, b]; prep(gs); return { gs }; };
(async () => {
  // Familiar's Ruse: seat s holds it, the OTHER seat casts Serra Angel; two legal answers: return Mulldrifter / return Llanowar Elves
  for (const s of [0, 1]) for (const [ret, keep] of [['Mulldrifter', 'Llanowar Elves'], ['Llanowar Elves', 'Mulldrifter']]) {
    try {
      const r = await remote(mkDevice(gs => { ruseBoard(gs[s]); gs[s].activeTurn = false; gs[1 - s].activeTurn = true; lands(gs[1 - s], 5, 'Plains'); }),
        gs => { X.cast(gs[1 - s], 'Serra Angel'); }, q => (q.kind === 'counter' ? idx(q, new RegExp('return ' + ret)) : 'auto'));
      const done = gs => X.inGy(gs[1 - s], 'Serra Angel') && inHand(gs[s], ret) && !!perm(gs[s], keep) && X.inGy(gs[s], R);
      check(`${R} Remote seat ${s}: the counter sheet reaches the seat (${s}:counter) with two legal answers; returning ${ret} counters the Angel and keeps ${keep}; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':counter'), r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${R} Remote seat ${s} (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  // Release to the Wind: seat s casts it; two legal targets: its own Mulldrifter / the other seat's Serra Angel (picked at cast: a locked target)
  for (const s of [0, 1]) for (const [tgt, mine] of [['Mulldrifter', true], ['Serra Angel', false]]) {
    try {
      const r = await remote(mkDevice(gs => { relBoard(gs[s]); putOn(gs[1 - s], 'Serra Angel'); gs[s].activeTurn = true; gs[1 - s].activeTurn = false; }),
        gs => { const rr = gs[s].hand.find(i => i.card.name === W); G.castCard(gs[s], rr); }, q => (q.kind === 'target' ? idx(q, new RegExp(tgt)) : 'auto'));
      const done = gs => { const owner = gs[mine ? s : 1 - s]; const ci = owner.hand.find(i => i.card.name === tgt); return !!ci && ci.freeCast === true && !perm(owner, tgt); };
      check(`${W} Remote seat ${s}: the target sheet reaches the seat (${s}:target) with legal choices; exiling ${mine ? 'my own' : 'the other seat\'s'} ${tgt} gives its owner the free cast; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':target'), r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${W} Remote seat ${s} (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  // The Kami War: the DEFENDER is seat 1-s and chooses in the attacker's (seat s) graveyard; two legal choices: Serra Angel (+5) / Wall of Omens (+2): the question goes to the DEFENDER's device
  for (const s of [0, 1]) for (const [pk, n] of [['Serra Angel', 5], ['Wall of Omens', 2]]) {
    try {
      const r = await remote(mkDevice(gs => { kamiBack(gs[s], ['Serra Angel', 'Wall of Omens']); gs[s].activeTurn = true; gs[1 - s].activeTurn = false; }),
        gs => { G.combat(gs[s]); }, q => (q.kind === 'target' ? idx(q, new RegExp(pk)) : 'auto'));
      const done = gs => { const kp = perm(gs[s], KB); return inHand(gs[s], pk) && !!kp && kp.eotP === n; };
      check(`${K} Remote seat ${s} attacks: the sheet reaches the DEFENDER's seat (${1 - s}:target), not the attacker's, with the two nonland cards; choosing ${pk} returns it and pumps +${n}/+0; both devices identical, no desync or hang`, r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes((1 - s) + ':target') && !r.log.includes(s + ':target'), r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(`${K} Remote seat ${s} (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
