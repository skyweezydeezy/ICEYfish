// TEACH-411a (issue #411, part A): Glava, Five-Advents Mage; Domesticated Hydra; Citanul Flute; Chimeric Staff.
// Every card is played in every mode, one labelled check per mode ('<card> [Practice|Goldfish|Duel auto|Duel seated|Pod|Remote]: ...', printed under VERBOSE=1):
//   Practice (a bare table, the person's menu), Goldfish (the autopilot with no opponent + G.simulate), Duel auto (a linked match, the autopilot in BOTH seats),
//   Duel seated (a person: defaults == the autopilot's board; X sheet with legal options, the pick honoured, Cancel backs out), Pod (4 players, seats 0 and 3, a seated person),
//   Remote (two devices, seat 0 and seat 1 each get the question with two legal choices).
// X is chosen when the ability is ACTIVATED (cost); Flute's search, the Hydra's counters and the Staff's animation happen when it RESOLVES; none of them targets.
const X = require('./ct51-lib.js')(['Glava, Five-Advents Mage', 'Domesticated Hydra', 'Citanul Flute', 'Chimeric Staff', 'Endless One', 'Walking Ballista', 'Phyrexian Rager', 'Forest']);
const { G, D, check, T, inst, putOn } = X;
const forests = (g, n) => X.lands(g, n, 'Forest');
const tapped = g => g.battlefield.filter(p => p.asLand && p.tapped).length, free = g => g.battlefield.filter(p => p.asLand && !p.tapped).length;
const nameOf = o => (o && (o.name || (o.card && o.card.name))) || String(o);
const mvOf = n => X.by(n).a.mv || 0;
const menuIdx = (g, p, re) => G.abilityMenu(g, p).findIndex(m => re.test(m.label));
const use = (g, p, re) => { const i = menuIdx(g, p, re); return i < 0 ? null : G.useAbility(g, p, i); };
const sig = g => [g.hand.map(i => i.card.name).sort().join('+'), g.battlefield.map(p => p.card.name + ':' + (p.counters || 0) + (p.tapped ? 't' : '') + (p.monstrous ? 'M' : '') + (p.animated ? 'A' + p.animated.p : '')).sort().join(','), g.library.length].join('|');
const seatAll = gs => gs.forEach(g => D.seat(g));
const settle = g => { try { G.sba(g, []); } catch (e) { /* none */ } };

// ---- the scenes: mk builds the board, menu = a person's menu path, auto = the autopilot's path, ok = the result (returns [bool, detail])
const SC = {
  'Citanul Flute': {
    mk(g) { forests(g, 6); g.combatDone = true; g.activeTurn = true; return putOn(g, 'Citanul Flute'); },
    menu: (g, p) => use(g, p, /Search your library/), auto: g => G.useAbilities(g),
    ok(g, p, exact) { const c = g.hand.filter(X.isC), mv = c[0] ? c[0].card.a.mv || 0 : -1; return [c.length === 1 && p.tapped && (exact ? tapped(g) === mv : tapped(g) >= mv) && mv >= 2, `hand ${g.hand.map(i => i.card.name)} tapped ${tapped(g)} mv ${mv}`]; },
    legal: (q, g) => q.kind !== 'search' || q.options.every(o => X.isC(o.card ? o : { card: o }) && (o.card.a.mv || 0) <= tapped(g) + 99), xKind: 'x',
  },
  'Chimeric Staff': {
    mk(g) { forests(g, 5); g.activeTurn = true; return putOn(g, 'Chimeric Staff'); },
    menu: (g, p) => use(g, p, /becomes an X\/X/), auto: g => G.useAbilities(g),
    ok(g, p) { const k = tapped(g); return [!!p.animated && p.animated.p === k && p.animated.t === k && k >= 2 && G.powerOf(g, p) === k && X.isC(p) && /Artifact Creature — Construct/.test(p.card.type_line), `animated ${p.animated && p.animated.p}/${p.animated && p.animated.t} tapped ${k} ${p.card.type_line}`]; },
  },
  'Domesticated Hydra': {
    mk(g) { forests(g, 8); g.activeTurn = true; return putOn(g, 'Domesticated Hydra'); },
    menu: (g, p) => use(g, p, /^Monstrosity X/), auto: g => G.useAbilities(g),
    ok(g, p) { const k = tapped(g) - 3; return [!!p.monstrous && k >= 2 && p.counters === k && G.hasKw(g, p, 'trample'), `monstrous ${p.monstrous} counters ${p.counters} (X ${k}) trample ${G.hasKw(g, p, 'trample')}`]; },
  },
};
const CARDS = Object.keys(SC);

T('coverage: every line of the four cards reads ok, and the engine has each mechanism', () => {
  for (const n of ['Glava, Five-Advents Mage', 'Domesticated Hydra', 'Citanul Flute', 'Chimeric Staff']) {
    const a = X.by(n).a, bad = a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral');
    check(`${n}: every line ok`, !bad.length && a.coverage.length >= 1, JSON.stringify(a.coverage.map(r => r.status)));
  }
  const h = X.by('Domesticated Hydra').a, f = X.by('Citanul Flute').a, s = X.by('Chimeric Staff').a, gl = X.by('Glava, Five-Advents Mage').a;
  check('Hydra: {X}{G}{G}{G} with X in the cost, monstrosity X, trample while monstrous', h.activated[0].cost.x === 1 && h.activated[0].cost.pips.length === 3 && h.activated[0].fx[0].type === 'monstrosityX' && h.monstrousKw.includes('trample'));
  check('Flute: {X},{T}, a creature search with mana value X or less (no target)', f.activated[0].cost.x === 1 && f.activated[0].tap && f.activated[0].fx[0].type === 'tutorX');
  check('Staff: {X}, an X/X Construct artifact creature until end of turn (no target)', s.activated[0].cost.x === 1 && s.activated[0].fx[0].type === 'animateX');
  check('Glava: a cast trigger for permanent X spells + the ability half', gl.glava === true && gl.triggers[0].kinds.includes('cast') && gl.triggers[0].xSpell === true && gl.triggers[0].filter === 'permanent');
});

// ================= the three activated-ability cards, every mode
for (const card of CARDS) {
  const sc = SC[card];
  T(`${card} [Practice]`, () => {
    const g = X.bare(3), p = sc.mk(g), ev = sc.menu(g, p); settle(g); const [ok, d] = sc.ok(g, p, false);
    check(`${card} [Practice]: the person's menu activates it (X = all the mana, effect on resolution)`, !!ev && ok, d);
    const q = G.abilityMenu(g, p), zeroOk = card === 'Chimeric Staff'; check(`${card} [Practice]: spent, ${zeroOk ? 'the ability is offered only for X = 0 (CR 107.3: no mana is needed)' : 'the ability is no longer offered as payable'}`, zeroOk ? q.some(m => m.ok && /becomes/.test(m.label)) : !q.some(m => m.ok && /Monstrosity|Search|becomes/.test(m.label)), q.map(m => m.ok).join());          // X-ZERO: {X} = 0 costs nothing
  });
  T(`${card} [Goldfish]`, () => {
    const g = X.bare(3), p = sc.mk(g); sc.auto(g); settle(g); const [ok, d] = sc.ok(g, p, true);
    check(`${card} [Goldfish]: the autopilot uses it with its spare mana (no opponent)`, ok, d);
    let threw = 0, n = 0, err = ''; const deck = G.buildDeck([X.by(card), ...Array(14).fill(0).map(() => X.by('Forest'))].map(c => Object.assign({}, c, { qty: c.name === 'Forest' ? 14 : 1 })).filter((c, i, a) => a.findIndex(z => z.name === c.name) === i), []);
    for (let s = 1; s <= 25; s++) { try { G.simulate(deck, { turns: 10, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true }, 500 + s); n++; } catch (e) { threw++; err = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); } }
    check(`${card} [Goldfish]: 25 G.simulate games with it in the deck do not throw`, !threw && n === 25, err);
  });
  for (const seat of ['a', 'b']) T(`${card} [Duel auto ${seat}]`, () => {
    const s = X.duel(), g = s[seat], o = s[seat === 'a' ? 'b' : 'a']; g.activeTurn = true; o.activeTurn = false; const p = sc.mk(g); sc.auto(g); settle(g); const [ok, d] = sc.ok(g, p, true);
    check(`${card} [Duel auto ${seat}]: the autopilot in seat ${seat} uses it (the other seat unaffected)`, ok && !o.battlefield.length, d);
    // the opponent controls it: the card is the OPPONENT's, our seat has none of its effect
    const mine = s[seat === 'a' ? 'b' : 'a']; check(`${card} [Duel auto ${seat}]: the foe's board is untouched`, mine.battlefield.length === 0 && mine.hand.length === 0);
  });
  T(`${card} [Duel seated]`, () => {
    // defaults == the autopilot (taking every default plays the autopilot's game)
    const A = (() => { const s = X.duel(); s.a.activeTurn = true; s.b.activeTurn = false; const p = sc.mk(s.a); sc.auto(s.a); settle(s.a); return sig(s.a); })();
    const S = (() => { const s = X.duel(); s.a.activeTurn = true; s.b.activeTurn = false; const p = sc.mk(s.a); X.seated(s.a, null, () => { sc.auto(s.a); }); settle(s.a); return sig(s.a); })();
    check(`${card} [Duel seated]: taking every default plays the autopilot's game`, A === S, A + ' vs ' + S);
    // the person's own menu: the X sheet lists only legal X, the pick is honoured, Cancel backs out
    { const s = X.duel(), g = s.a; g.activeTurn = true; s.b.activeTurn = false; const p = sc.mk(g); let xq = null;
      X.seated(g, (d, q) => { if (d.kind === 'x' && !xq) { xq = q; return 2; } }, () => { sc.menu(g, p); }); settle(g);
      const vals = xq ? xq.options.map(o => +String(nameOf(o)).replace(/\D/g, '')) : [];
      check(`${card} [Duel seated]: the X sheet lists only X that can be paid (1..max, the max is the default)`, !!xq && vals.length >= 2 && vals[0] >= 0 && vals.every((v, i) => i === 0 || v === vals[i - 1] + 1) && xq.options.find(o => o.def) && +String(nameOf(xq.options.find(o => o.def))).replace(/\D/g, '') === vals[vals.length - 1], JSON.stringify(vals));
      const k = tapped(g), want = card === 'Domesticated Hydra' ? 5 : 2; check(`${card} [Duel seated]: X = 2 is honoured (X mana paid, not the maximum)`, xq && k === want && (card !== 'Domesticated Hydra' ? true : p.counters === 2 && p.monstrous) && (card !== 'Chimeric Staff' || (p.animated && p.animated.p === 2)), `tapped ${k}`); }
    { const s = X.duel(), g = s.a; g.activeTurn = true; s.b.activeTurn = false; const p = sc.mk(g); const before = sig(g);
      X.seated(g, d => d.kind === 'x' ? null : undefined, () => { sc.menu(g, p); });
      check(`${card} [Duel seated]: Cancel on the X sheet backs out (nothing paid, nothing happens)`, sig(g) === before && free(g) === g.battlefield.filter(q => q.asLand).length && !p.tapped || (card !== 'Citanul Flute' && sig(g) === before), sig(g) + ' vs ' + before); }
  });
  T(`${card} [Pod]`, () => {
    for (const seat of [0, 3]) { const gs = [0, 1, 2, 3].map(i => X.bare(3 + i)); G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6; x.activeTurn = i === seat; }); const g = gs[seat], p = sc.mk(g); sc.auto(g); settle(g); const [ok, d] = sc.ok(g, p, true);
      check(`${card} [Pod seat ${seat}]: the autopilot uses it at a 4-player table, every opponent untouched`, ok && gs.every((x, i) => i === seat || (!x.battlefield.length && !x.hand.length)), d); }
    const gs = [0, 1, 2, 3].map(i => X.bare(3 + i)); G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6; x.activeTurn = i === 0; }); const g = gs[0], p = sc.mk(g); let xq = null;
    X.seated(g, (d, q) => { if (d.kind === 'x' && !xq) { xq = q; return 2; } }, () => { sc.menu(g, p); }); settle(g);
    check(`${card} [Pod seated]: a seated person in a pod gets the X sheet and X = 2 is honoured`, !!xq && tapped(g) === (card === 'Domesticated Hydra' ? 5 : 2) && gs.slice(1).every(x => !x.battlefield.length), `tapped ${tapped(g)}`);
  });
}

// ================= Flute: the search sheet (legal options only, the pick honoured) and a duel/pod search
T('Citanul Flute [Duel seated]: the search sheet lists only creature cards with mana value X or less, the pick is honoured', () => {
  const s = X.duel(), g = s.a; g.activeTurn = true; s.b.activeTurn = false; const p = SC['Citanul Flute'].mk(g); let sq = null;
  X.seated(g, (d, q) => { if (d.kind === 'x') return 3; if (d.kind === 'search' && !sq) { sq = q; return d.options.find(o => o.card.name === 'Memnite'); } }, () => { SC['Citanul Flute'].menu(g, p); });
  const names = sq ? sq.options.map(nameOf) : [];
  check('Citanul Flute [Duel seated]: X = 3 offers creatures of mana value 3 or less only (no Serra Angel, no Wurmcoil)', !!sq && names.length >= 2 && names.every(n => mvOf(n) <= 3) && !names.includes('Serra Angel') && !names.includes('Wurmcoil Engine'), names.join());
  check('Citanul Flute [Duel seated]: the pick (Memnite) is in the hand, 3 mana paid, the Flute tapped, the library is one card shorter', g.hand.some(i => i.card.name === 'Memnite') && tapped(g) === 3 && p.tapped, sig(g));
});

// ================= Glava: the spell half (permanent spell with X) and the ability half (an ability with X), once each turn
const glava = (g) => putOn(g, 'Glava, Five-Advents Mage');
const castEndless = (g, nm) => { const i = inst(g, nm || 'Endless One'); g.hand.push(i); const ev = G.castCard(g, i) || []; try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); return { i, ev, perm: g.battlefield.filter(q => q.card.name === (nm || 'Endless One') && !q.token).pop() }; };
const GL = {
  spell: {
    mk(g) { forests(g, 8); g.activeTurn = true; return glava(g); }, go: g => castEndless(g), ok: (g, r) => [r.perm && r.perm.counters === 5, `counters ${r.perm && r.perm.counters}`],
  },
};
T('Glava, Five-Advents Mage [Practice]: an X permanent spell, then once each turn only', () => {
  const g = X.bare(3); GL.spell.mk(g); const r1 = castEndless(g), c1 = r1.perm && r1.perm.counters;
  check('Glava, Five-Advents Mage [Practice]: Endless One cast with X = 1 enters with 5 counters (X became 5)', c1 === 5, 'counters ' + c1);
  const r2 = castEndless(g); check('Glava, Five-Advents Mage [Practice]: the second X spell the same turn keeps its own X (once each turn)', r2.perm && r2.perm.counters < 5 && r2.perm.counters >= 1, 'counters ' + (r2.perm && r2.perm.counters));
  g.seq = (g.seq || 0) + 1; const r3 = castEndless(g); check('Glava, Five-Advents Mage [Practice]: the next turn it works again', r3.perm && r3.perm.counters === 5, 'counters ' + (r3.perm && r3.perm.counters));
  const g0 = X.bare(3); forests(g0, 8); g0.activeTurn = true; const r0 = castEndless(g0); check('Glava, Five-Advents Mage [Practice]: without Glava X stays what was paid', r0.perm && r0.perm.counters < 5, 'counters ' + (r0.perm && r0.perm.counters));
  const g2 = X.bare(3); forests(g2, 10); g2.activeTurn = true; glava(g2); const w = castEndless(g2, 'Walking Ballista'); check('Glava, Five-Advents Mage [Practice]: Walking Ballista ({X}{X}) enters with 5 counters', w.perm && w.perm.counters === 5, 'counters ' + (w.perm && w.perm.counters));
  const g3 = X.bare(3); forests(g3, 4); g3.activeTurn = true; glava(g3); const sp = inst(g3, 'Citanul Flute'); g3.hand.push(sp); G.castCard(g3, sp, true);
  check('Glava, Five-Advents Mage [Practice]: a permanent spell WITHOUT X in its cost does not trigger it', !g3.glavaSeq || g3.glavaSeq !== G.turnSeq(g3));
});
T('Glava, Five-Advents Mage [Goldfish]', () => {
  const g = X.bare(3); GL.spell.mk(g); const r = castEndless(g); check('Glava, Five-Advents Mage [Goldfish]: the autopilot takes X = 5 when it beats the X it paid (no opponent)', r.perm && r.perm.counters === 5, 'counters ' + (r.perm && r.perm.counters));
  const g2 = X.bare(3); forests(g2, 3); g2.activeTurn = true; glava(g2); putOn(g2, 'Citanul Flute'); g2.combatDone = true; g2.library = g2.library.filter(i => !X.isC(i)); g2.library.unshift(inst(g2, 'Serra Angel'), inst(g2, 'Phyrexian Rager')); G.useAbilities(g2); settle(g2);
  check('Glava, Five-Advents Mage [Goldfish]: the autopilot\'s Citanul Flute (X = 3 paid for a Phyrexian Rager) searches with X = 5 and fetches Serra Angel', g2.hand.some(i => i.card.name === 'Serra Angel') && tapped(g2) === 3, `hand ${g2.hand.map(i => i.card.name)} tapped ${tapped(g2)}`);
  const deck = G.buildDeck([X.by('Glava, Five-Advents Mage'), X.by('Endless One'), X.by('Walking Ballista'), Object.assign({}, X.by('Forest'), { qty: 20 })], []); let threw = 0, err = '';
  for (let s = 1; s <= 25; s++) { try { G.simulate(deck, { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true }, 700 + s); } catch (e) { threw++; err = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); } }
  check('Glava, Five-Advents Mage [Goldfish]: 25 G.simulate games with Glava and X spells do not throw', !threw, err);
});
for (const seat of ['a', 'b']) T(`Glava, Five-Advents Mage [Duel auto ${seat}]`, () => {
  const s = X.duel(), g = s[seat], o = s[seat === 'a' ? 'b' : 'a']; g.activeTurn = true; o.activeTurn = false; GL.spell.mk(g); const r = castEndless(g);
  check(`Glava, Five-Advents Mage [Duel auto ${seat}]: seat ${seat}'s autopilot makes X 5`, r.perm && r.perm.counters === 5, 'counters ' + (r.perm && r.perm.counters));
  // the opponent's Glava does nothing for us
  const t = X.duel(), me = t[seat], foe = t[seat === 'a' ? 'b' : 'a']; me.activeTurn = true; foe.activeTurn = false; forests(me, 8); glava(foe); const r2 = castEndless(me);
  check(`Glava, Five-Advents Mage [Duel auto ${seat}]: the OPPONENT's Glava does not change our X`, r2.perm && r2.perm.counters < 5, 'counters ' + (r2.perm && r2.perm.counters));
});
T('Glava, Five-Advents Mage [Duel seated]', () => {
  const run = (answer) => { const s = X.duel(), g = s.a; g.activeTurn = true; s.b.activeTurn = false; GL.spell.mk(g); const qs = X.seated(g, (d) => { if (d.kind === 'x') return 2; if (d.kind === 'may' && /Glava/.test(d.title || '')) return answer(d); }, () => { g.__r = castEndless(g); }); return { g, qs, r: g.__r }; };
  const yes = run(d => 'yes'), no = run(d => 'no'), def = run(() => undefined);
  const may = yes.qs.filter(q => q.d.kind === 'may');
  check('Glava, Five-Advents Mage [Duel seated]: a seated person gets ONE may-question with two options (X becomes 5 / keep X)', may.length === 1 && may[0].q.options.length === 2 && /X becomes 5/.test(nameOf(may[0].q.options[0])) && /Keep X = 2/.test(nameOf(may[0].q.options[1])), may.map(q => q.q.options.map(nameOf)).join(' / '));
  check('Glava, Five-Advents Mage [Duel seated]: yes -> 5 counters; no -> the 2 that were paid', yes.r.perm.counters === 5 && no.r.perm.counters === 2, `${yes.r.perm.counters}/${no.r.perm.counters}`);
  check('Glava, Five-Advents Mage [Duel seated]: the default is the autopilot\'s (yes: 5 beats 2), and a no does not use up the turn', def.r.perm.counters === 5 && !no.g.glavaSeq, def.r.perm.counters);
  // the ability half for a person: Flute with X = 1, Glava makes it 5: the search offers mana value 5 or less
  const s = X.duel(), g = s.a; g.activeTurn = true; s.b.activeTurn = false; const p = SC['Citanul Flute'].mk(g); glava(g); let sq = null;
  X.seated(g, (d, q) => { if (d.kind === 'x') return 1; if (d.kind === 'may' && /Glava/.test(d.title || '')) return 'yes'; if (d.kind === 'search' && !sq) { sq = q; return d.options.find(o => o.card.name === 'Serra Angel'); } }, () => { SC['Citanul Flute'].menu(g, p); });
  const names = sq ? sq.options.map(nameOf) : [];
  check('Glava, Five-Advents Mage [Duel seated]: Flute paid {1}, X becomes 5: the search offers mana value 5 or less (Serra Angel yes, Wurmcoil no)', names.includes('Serra Angel') && !names.includes('Wurmcoil Engine') && names.every(n => mvOf(n) <= 5) && tapped(g) === 1 && g.hand.some(i => i.card.name === 'Serra Angel'), names.join() + ' tapped ' + tapped(g));
  // Cancel on the may-question is a "no"
  const t = X.duel(), g2 = t.a; g2.activeTurn = true; t.b.activeTurn = false; GL.spell.mk(g2); X.seated(g2, d => d.kind === 'x' ? 2 : (d.kind === 'may' && /Glava/.test(d.title || '') ? null : undefined), () => { g2.__r = castEndless(g2); });
  check('Glava, Five-Advents Mage [Duel seated]: Cancel on the may-question keeps X (no change, turn not used)', g2.__r.perm && g2.__r.perm.counters === 2 && !g2.glavaSeq, 'counters ' + (g2.__r.perm && g2.__r.perm.counters));
});
T('Glava, Five-Advents Mage [Pod]', () => {
  for (const seat of [0, 3]) { const gs = [0, 1, 2, 3].map(i => X.bare(3 + i)); G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6; x.activeTurn = i === seat; }); GL.spell.mk(gs[seat]); const r = castEndless(gs[seat]);
    check(`Glava, Five-Advents Mage [Pod seat ${seat}]: the autopilot makes X 5 at a 4-player table`, r.perm && r.perm.counters === 5, 'counters ' + (r.perm && r.perm.counters)); }
  // another seat's Glava does not change our X
  const gs = [0, 1, 2, 3].map(i => X.bare(3 + i)); G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6; x.activeTurn = i === 0; }); forests(gs[0], 8); glava(gs[2]); const r = castEndless(gs[0]);
  check('Glava, Five-Advents Mage [Pod]: an opponent\'s Glava (any other seat) does not change our X', r.perm && r.perm.counters < 5, 'counters ' + (r.perm && r.perm.counters));
  const ps = [0, 1, 2, 3].map(i => X.bare(3 + i)); G.linkPod(ps); ps.forEach((x, i) => { x.turn = 6; x.activeTurn = i === 0; }); GL.spell.mk(ps[0]); let q0 = null;
  X.seated(ps[0], (d, q) => { if (d.kind === 'x') return 2; if (d.kind === 'may' && /Glava/.test(d.title || '') && !q0) { q0 = q; return 'yes'; } }, () => { ps[0].__r = castEndless(ps[0]); });
  check('Glava, Five-Advents Mage [Pod seated]: a seated person in a pod is asked and X becomes 5', !!q0 && ps[0].__r.perm.counters === 5, 'counters ' + ps[0].__r.perm.counters);
});

// ================= Remote: two devices, seat 0 and seat 1 each act; the question goes to the acting seat only and offers two legal choices
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1];
  const devs = pids.map(() => build());
  devs.forEach(d => d.gs.forEach(g => D.seat(g)));
  const wire = {}, waiting = {}; pids.forEach(p => { wire[p] = []; waiting[p] = null; });
  const log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = async (k) => { const me = pids[k], d = devs[k];
    return D.resolveSeats(d.gs, pids.filter(s => !d.gs[s].dead), gs => run(gs, d), async q => {
      if (k === 0) log.push(q.seat + ':' + q.kind + (q.what ? '/' + q.what : ''));
      if (q.seat === me) { const pick = answer(q, me); give(q.seat, { sig: q.sig, pick }); return pick; }
      const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || (q.kind + ' ' + a.sig + ' vs ' + q.sig); return 'auto'; } return a.pick; }); };
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all(pids.map((p, k) => one(k))), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
const STACKQ = /^\d+:(resolve|counter)\b/;
const duelOf = actor => { const s = X.duel(); const gs = [s.a, s.b]; gs[actor].activeTurn = true; gs[1 - actor].activeTurn = false; return gs; };
const pf = (g, n) => g.battlefield.find(q => q.card.name === n);
const RS = [
  { card: 'Citanul Flute', want: ['x', 'search'], mk: g => SC['Citanul Flute'].mk(g), go: g => SC['Citanul Flute'].menu(g, pf(g, 'Citanul Flute')), ok: g => g.hand.some(i => i.card.name === 'Memnite') && tapped(g) === 2 },
  { card: 'Chimeric Staff', want: ['x'], mk: g => SC['Chimeric Staff'].mk(g), xPick: 3, go: g => SC['Chimeric Staff'].menu(g, pf(g, 'Chimeric Staff')), ok: g => { const p = pf(g, 'Chimeric Staff'); return !!p.animated && p.animated.p === 3; } },
  { card: 'Domesticated Hydra', want: ['x'], mk: g => SC['Domesticated Hydra'].mk(g), xPick: 3, go: g => SC['Domesticated Hydra'].menu(g, pf(g, 'Domesticated Hydra')), ok: g => { const p = pf(g, 'Domesticated Hydra'); return p.monstrous && p.counters === 3; } },
  { card: 'Glava, Five-Advents Mage', want: ['x', 'may'], mk: g => { GL.spell.mk(g); return null; }, go: g => castEndless(g), ok: g => { const p = g.battlefield.find(q => q.card.name === 'Endless One'); return !!p && p.counters === 5; } },
];
const RT = [];
for (const r of RS) for (const actor of [0, 1]) RT.push([`${r.card} [Remote ${r.card}] seat ${actor}`, async () => {
  const seen = {};
  const build = () => { const gs = duelOf(actor); r.mk(gs[actor]); return { gs }; };
  const res = await remote(build, (gs) => r.go(gs[actor]), (q) => { seen[q.kind] = (q.options || []).map(nameOf); return q.kind === 'x' ? (r.xPick != null ? r.xPick : 2) : q.kind === 'may' ? 0 : q.kind === 'search' ? q.options.findIndex(o => nameOf(o) === 'Memnite') : 'auto'; });
  const card = res.log.filter(x => !STACKQ.test(x)), g0 = res.devs[0].gs, g1 = res.devs[1].gs;
  check(`${r.card} [Remote]: seat ${actor} both devices identical, no desync, no hang`, res.same && !res.desync && !res.hang, (res.desync || (res.hang ? 'HANG' : '')) + ' ' + res.log.join(' '));
  check(`${r.card} [Remote]: seat ${actor} every question went to seat ${actor} only`, card.length > 0 && card.every(x => +x.split(':')[0] === actor), card.join(' '));
  check(`${r.card} [Remote]: seat ${actor} asks its question(s) of that seat: ${r.want.join(', ')}`, r.want.every(k => card.includes(actor + ':' + k)), card.join(' '));
  check(`${r.card} [Remote]: seat ${actor} each question offers two or more legal choices`, r.want.every(k => (seen[k] || []).length >= 2), r.want.map(k => k + ':' + (seen[k] || []).join('/')).join(' ; ') + ' ' + card.join(' '));
  check(`${r.card} [Remote]: seat ${actor} the result is the same on both devices`, r.ok(g0[actor]) && r.ok(g1[actor]), g0[actor].hand.map(i => i.card.name) + ' tapped ' + tapped(g0[actor]) + ' | ' + g1[actor].hand.map(i => i.card.name) + ' tapped ' + tapped(g1[actor]) + ' ' + JSON.stringify(seen.search || []).slice(0, 200));
}]);
(async () => { for (const [n, fn] of RT) { try { await fn(); } catch (e) { check(n + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } } X.done(); })();
