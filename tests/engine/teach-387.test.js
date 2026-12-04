// TEACH-387 (issue #387): Song of the Dryads ({2}{G} Aura, Enchant permanent: "Enchanted permanent is a colorless Forest land.").
// Layer rules: the enchanted permanent is a Forest land only (loses its other types, subtypes and abilities, colorless), taps for {G}, is no longer a creature
// (leaves combat, its creature-only Auras fall off, Equipment unattaches), is still destroyable as a land; when Song leaves it is itself again.
// One check per mode: [Practice] [Goldfish] [Duel auto] [Duel seated] [Pod] [Remote]. Labels print under VERBOSE=1.
const SONG = 'Song of the Dryads', ARCH = 'Rancor', SW = 'Bonesplitter';
const X = require('./ct51-lib.js')([SONG, ARCH, SW, 'Grave Titan', 'Murder']);
const { G, D, check, putOn, lands, T, duel, cast, by, names } = X;
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O], 11, ['You', 'B', 'C', 'D'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); }); return p.games; };
const isForest = q => q.asLand && /^Land — Forest$/.test(q.card.type_line) && q.card.colors.length === 0 && !G.isCreaturePerm(q);
const song = g => g.battlefield.find(p => p.card.name === SONG);

T('Song of the Dryads [coverage]: every line reads ok', () => {
  const rows = by(SONG).a.coverage, bad = rows.filter(r => r.status !== 'ok' && r.status !== 'neutral');
  check('Song of the Dryads [coverage]: every line ok or neutral (Mirror: needs an opponent, like Imprisoned in the Moon) ' + JSON.stringify(rows.map(r => r.status)), bad.length === 0 && rows.some(r => /colorless Forest land/i.test(r.text) && r.status === 'neutral' && r.tag === 'opp'), bad.map(r => r.text).join(' | '));
});
T('Song of the Dryads [Practice]: Grave Titan becomes a colorless Forest land: no creature, no abilities, taps for {G}; leaves combat; Rancor falls off, Bonesplitter unattaches; leaving restores it', () => {
  const { a, b } = duel(); const t = putOn(b, 'Grave Titan'); const ra = putOn(b, ARCH); ra.attachedTo = t.iid; const eq = putOn(b, SW); eq.attachedTo = t.iid; t.attacking = true;
  cast(a, SONG, true); const s = song(a);
  check('Song of the Dryads [Practice]: Grave Titan is a Forest land only, colorless, not a creature, out of combat', isForest(t) && !t.attacking && !G.canAttack(b, t), t.card.name + ' / ' + t.card.type_line);
  check('Song of the Dryads [Practice]: it taps for {G} (only G) and has no other abilities', (() => { const u = G.allUnits(b).filter(x => x.src === t); return u.length === 1 && u[0].colors.size === 1 && u[0].colors.has('G'); })() && !(t.card.a.triggers || []).length);
  check('Song of the Dryads [Practice]: Rancor (needs a creature) went to the graveyard, Bonesplitter stays but unattached', !b.battlefield.includes(ra) && b.graveyard.some(i => i.card.name === ARCH) && b.battlefield.includes(eq) && eq.attachedTo == null, names(b));
  check('Song of the Dryads [Practice]: Song is attached and stays on its controller\'s side; it is a land that can still be destroyed (leaves like any land)', a.battlefield.includes(s) && s.attachedTo === t.iid);
  G.leavePerm(a, s, []); G.flushLeaves(a, []);
  check('Song of the Dryads [Practice]: Song gone: Grave Titan is a 6/6 creature again, not a land', t.card.name === 'Grave Titan' && !t.asLand && G.isCreaturePerm(t) && G.powerOf(b, t) === 6, t.card.name);
});
T('Song of the Dryads [Practice]: if the enchanted land is destroyed, Song goes too (no stale state)', () => {
  const { a, b } = duel(); const t = putOn(b, 'Grave Titan'); cast(a, SONG, true); const s = song(a);
  G.leavePerm(b, t, []); G.flushLeaves(b, []); G.flushLeaves(a, []);
  check('Song of the Dryads [Practice]: the Forest-land Titan destroyed: Song is in its controller\'s graveyard', !a.battlefield.includes(s) && a.graveyard.some(i => i.card.name === SONG) && b.graveyard.some(i => i.card.name === 'Grave Titan'));
});
T('Song of the Dryads [Goldfish]: no opponent: the autopilot does not cast it with no target; games with it in the deck run clean', () => {
  const g = X.bare(); lands(g, 4, 'Forest'); const i = X.inst(g, SONG); g.hand.push(i); g.activeTurn = true; G.castPhase(g);
  check('Song of the Dryads [Goldfish]: bare goldfish table (no opponent): Song stays in hand', g.hand.includes(i) && !song(g));
  const deck = G.buildDeck([Object.assign({}, X.L.db().byName.get(SONG), { qty: 20 }), Object.assign({}, X.L.db().byName.get('Forest'), { qty: 40 })], []);
  let err = null; try { for (let s = 1; s <= 12; s++) G.simulate(deck, O, s); } catch (e) { err = e; }
  check('Song of the Dryads [Goldfish]: 12 seeded goldfish games with 20 copies run clean', !err, err && String(err.stack).slice(0, 200));
});
T('Song of the Dryads [Duel auto]: both seats; the autopilot puts it on the opponent\'s biggest threat (commander included); the opponent casts it on MY permanent', () => {
  const { a, b } = duel(); lands(a, 3, 'Forest'); putOn(b, 'Llanowar Elves'); const big = putOn(b, 'Grave Titan'); const i = X.inst(a, SONG); a.hand.push(i); a.activeTurn = true; G.castPhase(a);
  check('Song of the Dryads [Duel auto]: seat A cast it by itself on B\'s Grave Titan (not the Elves)', isForest(big) && !!song(a), names(b));
  const { a: c, b: d } = duel(); lands(d, 3, 'Forest'); const mine = putOn(c, 'Grave Titan'); d.activeTurn = true; c.activeTurn = false; const j = X.inst(d, SONG); d.hand.push(j); G.castPhase(d);
  check('Song of the Dryads [Duel auto]: seat B (the opponent) cast it on MY Grave Titan: a Forest land on my side, Song on theirs', isForest(mine) && !!song(d) && !song(c), names(c));
  const { a: e, b: f } = duel(); const cmd = putOn(f, 'Grave Titan'); cmd.card = Object.assign({}, cmd.card, { commander: true }); cast(e, SONG, true);
  check('Song of the Dryads [Duel auto]: a commander enchanted stays on the battlefield as a land', f.battlefield.includes(cmd) && cmd.asLand && !f.graveyard.length);
});
T('Song of the Dryads [Duel seated]: the sheet lists every legal permanent of the opponent (lands and non-creatures too), Cancel backs the cast out, the default is the autopilot\'s pick', () => {
  const { a, b } = duel(); lands(a, 3, 'Forest'); const el = putOn(b, 'Llanowar Elves'), big = putOn(b, 'Grave Titan'), sr = putOn(b, 'Sol Ring'), fo = putOn(b, 'Forest'); putOn(a, 'Memnite'); const i = X.inst(a, SONG); a.hand.push(i);
  let q = null, def = null; X.seated(a, (d) => { if (d.kind === 'target' && !q) { q = d; def = d.def; } }, () => { G.castCard(a, i, true); });
  check('Song of the Dryads [Duel seated]: the sheet lists the four opponent permanents (creatures, artifact, land) and not my own', !!q && [el, big, sr, fo].every(x => q.options.includes(x)) && q.options.every(x => b.battlefield.includes(x)), q && q.options.map(o => o.card.name));
  check('Song of the Dryads [Duel seated]: the default (taking it) is the autopilot\'s pick, Grave Titan, and it became the Forest land', def === big && isForest(big));
  const { a: c, b: d } = duel(); lands(c, 3, 'Forest'); const t2 = putOn(d, 'Grave Titan'); putOn(d, 'Llanowar Elves'); const k = X.inst(c, SONG); c.hand.push(k); let cancelQ = null; D.seat(c);
  const r = D.resolveSync([c, d], 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.card.name === SONG)), (qq) => { if (qq.kind === 'target' && qq.cancel) { cancelQ = qq; return 'cancel'; } return 'auto'; });
  check('Song of the Dryads [Duel seated]: the target sheet offers Cancel; Cancel leaves Song in hand and the Titan a creature', r === D.CANCEL && !!cancelQ && c.hand.includes(k) && !song(c) && G.isCreaturePerm(t2) && !t2.asLand);
  const { a: e, b: f } = duel(); putOn(f, 'Grave Titan'); const el2 = putOn(f, 'Llanowar Elves'); X.seated(e, (d2) => (d2.kind === 'target' ? el2 : undefined), () => { cast(e, SONG, true); });
  check('Song of the Dryads [Duel seated]: choosing the Elves instead: only the Elves are the Forest; the Titan is untouched', isForest(el2) && G.isCreaturePerm(f.battlefield.find(p => p.card.name === 'Grave Titan')));
});
T('Song of the Dryads [Pod]: any opponent\'s permanent (not only the nearest); a seated person chooses among all three tables', () => {
  const gs = pod(); gs.forEach(g => lands(g, 3, 'Forest')); const x1 = putOn(gs[1], 'Llanowar Elves'), x2 = putOn(gs[2], 'Memnite'), x3 = putOn(gs[3], 'Grave Titan');
  let q = null; X.seated(gs[0], (d) => { if (d.kind === 'target' && !q) { q = d; return x2; } }, () => { cast(gs[0], SONG, true); });
  check('Song of the Dryads [Pod]: the sheet lists permanents of all three opponents', !!q && [x1, x2, x3].every(x => q.options.includes(x)), q && q.options.length);
  check('Song of the Dryads [Pod]: the person chose seat 2\'s Memnite: only it is a Forest land; Song sits with seat 0', isForest(x2) && G.isCreaturePerm(x3) && !!song(gs[0]) && !song(gs[2]));
  const hs = pod(); hs.forEach(g => lands(g, 3, 'Forest')); putOn(hs[1], 'Llanowar Elves'); const big = putOn(hs[3], 'Grave Titan'); cast(hs[0], SONG, true);
  check('Song of the Dryads [Pod]: the autopilot picks the biggest threat among all opponents (seat 3\'s Titan)', isForest(big));
});
const remoteDev = (setup) => { const P = G.newPod([X.deck, X.deck], [O, O], 21, ['Alex', 'Sam'], 0, [0, 1]); P.games.forEach(g => { G.keepOpening(g, []); D.seat(g); }); D.turn.begin(P.games[0]);
  P.games.forEach(g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.command = []; g.library = g.library.slice(0, 40); g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); });
  const g = P.games[0], o = P.games[1]; setup(g, o); return { P, g, o }; };
const remoteRun = (setup, run) => { const A = remoteDev(setup), B = remoteDev(setup), sent = [], asked = [];
  D.resolveSync(A.P.games, 0, gs => run(gs[0], A.P.games[1]), q => { asked.push(q.seat + ':' + q.kind); sent.push('auto'); return 'auto'; });
  D.resolveSync(B.P.games, 0, gs => run(gs[0], B.P.games[1]), () => sent.shift());
  return { same: D.dump(A.P.games) === D.dump(B.P.games), seat0: asked.every(a => /^0:/.test(a)), asked, A, B, moved: D.dump(A.P.games) !== D.dump(remoteDev(setup).P.games) }; };
T('Song of the Dryads [Remote]: the target question goes to the acting seat (0:target) and both devices end identical', () => {
  const r = remoteRun((g, o) => { lands(g, 4, 'Forest'); putOn(o, 'Grave Titan'); putOn(o, 'Llanowar Elves'); g.hand.push(X.inst(g, SONG)); }, (g) => { const ev = G.castCard(g, g.hand.find(i => i.card.name === SONG)) || []; G.flushLeaves(g, ev); });
  const ot = r.B.P.games[1].battlefield.find(p => p.origCard || p.card.name === 'Forest' && p.hostileAura);
  check('Song of the Dryads [Remote]: both devices identical, every question to seat 0 as 0:target (log ' + r.asked.join(' ') + '), the Titan is a Forest on both', r.same && r.moved && r.seat0 && r.asked.includes('0:target') && !!ot && isForest(ot), r.asked.join(' '));
});
X.done();
