// R14-09: counters part 5. Lightform, Cloudform (manifest + attach: the enchantment becomes an Aura), Grey Host Reinforcements (exile a graveyard, counters for its creature cards),
// Oversimplify (exile every creature, a Fractal per player), Spectacular Showdown (double strike counter + goad; overload), Clever Concealment (phase out your nonland permanents),
// Lux Cannon (remove three charge counters: destroy target permanent).
// Modes: Practice | Goldfish | Duel auto | Duel seated | Pod | Pod seated | Remote. Every label starts with the card name and names its mode.
// Run: node tests/run.js r14-09
const X = require('./ct51-lib.js')(['Lightform', 'Cloudform', 'Grey Host Reinforcements', 'Oversimplify', 'Spectacular Showdown', 'Clever Concealment', 'Lux Cannon', 'Island', 'Plains', 'Forest', 'Mountain', 'Swamp', 'Serra Angel', 'Memnite', 'Llanowar Elves', 'Wurmcoil Engine', 'Sol Ring', 'Mind Stone', 'Lightning Bolt', 'Mother of Runes']);
const { G, D, check, putOn, lands, T, inst } = X;
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const duel = X.duel, cast = (g, n) => X.cast(g, n, true), dumpEq = (a, b) => D.dump(a) === D.dump(b);
const same = (mk, play) => { const a = mk(), b = mk(); play(a, null); play(b, 'seat'); return [a, b]; };
const sides = f => [['a', 'b'], ['b', 'a']].forEach(([c, d, k]) => { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; f(s[c], s[d], c); });
const nm = o => (o && o.card ? o.card.name : o && o.name ? o.name : String(o));
const perm = (g, n) => g.battlefield.find(p => p.card.name === n);
const pt = (g, n) => { const p = perm(g, n); return p ? G.powerOf(g, p) + '/' + G.toughnessOf(g, p) : 'gone'; };
const has = (g, n, k) => { const p = perm(g, n); return !!p && G.hasKw(g, p, k); };
const sig = g => g.battlefield.map(p => (p.faceDown ? 'FD' : p.card.name) + (p.token ? '(t)' : '') + (/Creature/.test(p.card.type_line || '') || p.faceDown || p.token ? ' ' + G.powerOf(g, p) + '/' + G.toughnessOf(g, p) : '') + (p.phased ? ' PHASED' : '') + (p.attachedTo != null ? ' @' + p.attachedTo : '')).join();
const kinds = qs => qs.map(x => x.d.kind + (x.d.what ? ':' + x.d.what : '')).join();
const asks = qs => qs.some(x => !/^(pay|resolve)$/.test(x.d.kind));
const seat = (g, answer, f) => X.seated(g, answer, f);
const fill = (g, ns) => { for (const n of ns) putOn(g, n); };
const fd = g => g.battlefield.find(p => p.faceDown);
const real = p => p && p.origCard && p.origCard.name;
const top = (g, n) => { g.library.unshift(inst(g, n)); };
const asc = (g, n) => g.battlefield.find(p => p.card.name === n);
const pickOpt = (n, kind) => d => (d.kind === kind ? (d.options || []).find(o => nm(o) === n) : undefined);
const cancelOn = kind => d => (d.kind === kind ? null : undefined);

// ---------------------------------------------------------------- Lightform / Cloudform
for (const [C, land, kw] of [['Lightform', 'Plains', ['flying', 'lifelink']], ['Cloudform', 'Island', ['flying', 'hexproof']]]) T(C + ': becomes an Aura, manifests the top card and attaches to it', () => {
  const mine = g => { lands(g, 3, land); top(g, 'Wurmcoil Engine'); }, hasKws = (g, p) => kw.every(k => G.hasKw(g, p, k));
  const fine = g => { const f = fd(g), a = asc(g, C); return !!f && real(f) === 'Wurmcoil Engine' && !!a && a.attachedTo === f.iid && G.powerOf(g, f) === 2 && G.toughnessOf(g, f) === 2 && hasKws(g, f); };
  let g = X.bare(3); mine(g); const n0 = g.library.length; seat(g, null, () => cast(g, C)); check(C + ' Practice (a person, no opponent): the top card is manifested (face-down 2/2) and ' + C + ' is attached, giving ' + kw.join(' + '), fine(g) && g.library.length === n0 - 1, sig(g));
  g = X.bare(3); mine(g); cast(g, C); check(C + ' [goldfish]: the autopilot manifests the top card and attaches: the face-down 2/2 has ' + kw.join(' + '), fine(g), sig(g));
  const f0 = fd(g); f0.dmg = 5; G.sba(g, []); G.flushLeaves(g, []); check(C + ' [goldfish] host dies: ' + C + ' (an Aura now) goes to the graveyard with it', !fd(g) && !asc(g, C) && g.graveyard.some(i => i.card.name === C), sig(g) + ' gy ' + g.graveyard.map(i => i.card.name));
  g = X.bare(3); lands(g, 3, land); g.library = []; cast(g, C); check(C + ' [goldfish] empty library: nothing to manifest, it cannot attach and goes to the graveyard', !asc(g, C) && g.graveyard.some(i => i.card.name === C) && !fd(g), sig(g));
  sides((c, d, k) => { mine(c); putOn(d, 'Serra Angel'); const dg = X.names(d); cast(c, C); check(C + ' Duel auto seat ' + k + ': my manifest carries it; their board is untouched', fine(c) && X.names(d) === dg && !d.battlefield.some(p => p.attachedTo != null), sig(c) + ' | ' + sig(d)); });
  const mk = () => { const s = duel(); mine(s.a); putOn(s.b, 'Serra Angel'); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) seat(s.a, null, () => cast(s.a, C)); else cast(s.a, C); }); check(C + ' Duel seated taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && fine(p2.a));
  const t = mk(); const qs = seat(t.a, null, () => cast(t.a, C)); check(C + ' Duel seated: the enter trigger asks nothing (no target, no choice), so there is nothing to cancel', !asks(qs) && fine(t.a), kinds(qs));
  const mp = () => { const q = pod(); mine(q[0]); q.slice(1).forEach(x => putOn(x, 'Serra Angel')); return q; };
  const gs = mp(); cast(gs[0], C); check(C + ' Pod: my manifest carries it; the Serra Angel at all three opponent seats is untouched', fine(gs[0]) && gs.slice(1).every(x => x.battlefield.length === 1 && x.battlefield[0].attachedTo == null), gs.map(sig).join(' // '));
  const [a, b] = same(mp, (q, st) => { if (st) seat(q[0], null, () => cast(q[0], C)); else cast(q[0], C); }); check(C + ' Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
  const r1 = mp(), r2 = mp(); cast(r1[0], C); cast(r2[0], C); check(C + ' Remote: n/a (the trigger asks nothing); both devices play the same Pod cast to the same state', dumpEq(r1, r2) && r1.every((x, i) => sig(x) === sig(r2[i])));
});

// ---------------------------------------------------------------- Grey Host Reinforcements
T('Grey Host Reinforcements: exile target player\'s graveyard; a +1/+1 counter for each creature card exiled', () => {
  const C = 'Grey Host Reinforcements', yard = (g, ns) => { for (const n of ns) g.graveyard.push(inst(g, n)); }, mine = g => { lands(g, 4, 'Plains'); yard(g, ['Wurmcoil Engine']); };
  const ex = g => g.exile.map(i => i.card.name).join();
  let g = X.bare(3); mine(g); seat(g, null, () => cast(g, C)); check(C + ' Practice (a person, no opponent): the only player is you: your graveyard is exiled (1 creature card): a 2/2', pt(g, C) === '2/2' && g.graveyard.length === 0 && ex(g) === 'Wurmcoil Engine', pt(g, C) + ' ' + ex(g));
  g = X.bare(3); mine(g); cast(g, C); check(C + ' [goldfish]: the autopilot (no opponent) exiles your own graveyard: 1 creature card, a 2/2', pt(g, C) === '2/2' && g.graveyard.length === 0, pt(g, C));
  const foeYard = o => yard(o, ['Serra Angel', 'Memnite', 'Lightning Bolt']);
  sides((c, d, k) => { mine(c); foeYard(d); cast(c, C); check(C + ' Duel auto seat ' + k + ': their graveyard (3 cards, 2 creatures) is exiled: a 3/3; my own graveyard is untouched', pt(c, C) === '3/3' && d.graveyard.length === 0 && d.exile.length === 3 && c.graveyard.length === 1 && c.exile.length === 0, pt(c, C) + ' ' + d.exile.length + ' ' + c.graveyard.length); });
  const mk = () => { const s = duel(); mine(s.a); foeYard(s.b); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) seat(s.a, null, () => cast(s.a, C)); else cast(s.a, C); }); check(C + ' Duel seated taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && pt(p2.a, C) === '3/3');
  let t = mk(); let qs = seat(t.a, d => (d.kind === 'player' ? d.options.find(o => o === t.a) : undefined), () => cast(t.a, C)); check(C + ' Duel seated: a player sheet offers both players; choosing myself exiles my own graveyard (1 creature card): a 2/2, theirs stays', qs.some(x => x.d.kind === 'player' && x.d.options.length === 2) && pt(t.a, C) === '2/2' && t.b.graveyard.length === 3, kinds(qs) + ' ' + pt(t.a, C));
  t = mk(); qs = seat(t.a, cancelOn('player'), () => cast(t.a, C)); check(C + ' Duel seated: Cancel on the player sheet (an enter trigger: the player is chosen as it resolves) leaves the autopilot\'s choice (their graveyard): a 3/3, no crash', pt(t.a, C) === '3/3' && t.b.graveyard.length === 0, kinds(qs) + ' ' + pt(t.a, C));
  const mp = () => { const q = pod(); mine(q[0]); yard(q[1], ['Memnite']); yard(q[2], ['Serra Angel', 'Wurmcoil Engine']); yard(q[3], ['Serra Angel']); return q; };
  let gs = mp(); cast(gs[0], C); check(C + ' Pod: the autopilot picks the opponent with the most creature cards (seat 2: 2): a 3/3; the other two graveyards are untouched', pt(gs[0], C) === '3/3' && gs[2].graveyard.length === 0 && gs[1].graveyard.length === 1 && gs[3].graveyard.length === 1, gs.map(x => x.graveyard.length).join());
  const [a, b] = same(mp, (q, st) => { if (st) seat(q[0], null, () => cast(q[0], C)); else cast(q[0], C); }); check(C + ' Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
  gs = mp(); qs = seat(gs[0], d => (d.kind === 'player' ? d.options.find(o => o === gs[3]) : undefined), () => cast(gs[0], C)); check(C + ' Pod seated: a player sheet lists all four players; the person picks seat 3 (1 creature card): a 2/2, seats 1 and 2 untouched', qs.some(x => x.d.kind === 'player' && x.d.options.length === 4) && pt(gs[0], C) === '2/2' && gs[3].graveyard.length === 0 && gs[1].graveyard.length === 1 && gs[2].graveyard.length === 2, kinds(qs) + ' ' + pt(gs[0], C));
});

// ---------------------------------------------------------------- Oversimplify
T('Oversimplify: exile all creatures; each player creates a 0/0 Fractal with counters equal to the total power of the creatures they lost', () => {
  const C = 'Oversimplify', mine = g => { lands(g, 3, 'Island'); lands(g, 3, 'Forest'); fill(g, ['Serra Angel', 'Memnite']); };
  const frac = g => g.battlefield.filter(p => p.token && /Fractal/.test(p.card.name)).map(p => G.powerOf(g, p) + '/' + G.toughnessOf(g, p)).join();
  const crea = g => g.battlefield.filter(p => /Creature/.test(p.card.type_line || '') && !p.token).length;
  let g = X.bare(3); mine(g); seat(g, null, () => cast(g, C)); check(C + ' Practice (a person, no opponent): my Angel and Memnite are exiled; I get one Fractal 5/5', frac(g) === '5/5' && crea(g) === 0 && g.exile.length === 2, frac(g) + ' ' + sig(g));
  g = X.bare(3); mine(g); cast(g, C); check(C + ' [goldfish]: the same: both creatures exiled, one 5/5 Fractal', frac(g) === '5/5' && crea(g) === 0, frac(g));
  sides((c, d, k) => { mine(c); putOn(d, 'Wurmcoil Engine'); cast(c, C); check(C + ' Duel auto seat ' + k + ': every creature is exiled; my Fractal is 5/5 and theirs 6/6 (each its own total)', frac(c) === '5/5' && frac(d) === '6/6' && crea(c) === 0 && crea(d) === 0 && d.exile.some(i => i.card.name === 'Wurmcoil Engine'), frac(c) + ' | ' + frac(d)); });
  sides((c, d, k) => { mine(c); cast(c, C); check(C + ' Duel auto seat ' + k + ': an opponent with no creatures makes a 0/0 Fractal that dies at once; mine is 5/5', frac(c) === '5/5' && frac(d) === '' && d.graveyard.length === 0, frac(c) + ' | ' + frac(d)); });
  const mk = () => { const s = duel(); mine(s.a); putOn(s.b, 'Wurmcoil Engine'); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) seat(s.a, null, () => cast(s.a, C)); else cast(s.a, C); }); check(C + ' Duel seated taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && frac(p2.a) === '5/5' && frac(p2.b) === '6/6');
  const t = mk(); const qs = seat(t.a, null, () => cast(t.a, C)); check(C + ' Duel seated: the spell asks nothing (no target, no choice), so there is nothing to cancel', !asks(qs) && frac(t.a) === '5/5', kinds(qs));
  const mp = () => { const q = pod(); mine(q[0]); q[1].turn = 5; putOn(q[1], 'Wurmcoil Engine'); putOn(q[2], 'Serra Angel'); return q; };
  const gs = mp(); cast(gs[0], C); check(C + ' Pod: every opponent loses its creatures and gets a Fractal with its own total (6/6, 4/4, none for the empty seat 3); mine 5/5', frac(gs[0]) === '5/5' && frac(gs[1]) === '6/6' && frac(gs[2]) === '4/4' && frac(gs[3]) === '' && gs.every(x => crea(x) === 0), gs.map(frac).join(' // '));
  const [a, b] = same(mp, (q, st) => { if (st) seat(q[0], null, () => cast(q[0], C)); else cast(q[0], C); }); check(C + ' Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
  const r1 = mp(), r2 = mp(); cast(r1[0], C); cast(r2[0], C); check(C + ' Remote: n/a (the spell asks nothing); both devices play the same Pod cast to the same state', dumpEq(r1, r2) && r1.every((x, i) => sig(x) === sig(r2[i])));
});

// ---------------------------------------------------------------- Spectacular Showdown
T('Spectacular Showdown: a double strike counter on target creature, then goad it (overload: each creature)', () => {
  const C = 'Spectacular Showdown', mine = g => { lands(g, 2, 'Mountain'); fill(g, ['Serra Angel', 'Memnite']); }, ds = (g, n) => has(g, n, 'double strike'), gd = (g, n) => { const p = perm(g, n); return !!p && p.goaded != null; };
  let g = X.bare(3); mine(g); seat(g, null, () => cast(g, C)); check(C + ' Practice (a person, no opponent): the Angel (the only sensible pick) gets a double strike counter and is goaded; the Memnite does not', ds(g, 'Serra Angel') && gd(g, 'Serra Angel') && !ds(g, 'Memnite') && !gd(g, 'Memnite'), sig(g));
  g = X.bare(3); mine(g); cast(g, C); check(C + ' [goldfish]: the autopilot puts it on its best attacker (the Angel): double strike counter, goaded', ds(g, 'Serra Angel') && gd(g, 'Serra Angel') && !ds(g, 'Memnite'), sig(g));
  sides((c, d, k) => { mine(c); putOn(d, 'Wurmcoil Engine'); cast(c, C); check(C + ' Duel auto seat ' + k + ': my Angel gets the counter and is goaded; their Wurmcoil is untouched', ds(c, 'Serra Angel') && gd(c, 'Serra Angel') && !ds(d, 'Wurmcoil Engine') && !gd(d, 'Wurmcoil Engine'), sig(c) + ' | ' + sig(d)); });
  const mk = () => { const s = duel(); mine(s.a); putOn(s.b, 'Wurmcoil Engine'); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) seat(s.a, null, () => cast(s.a, C)); else cast(s.a, C); }); check(C + ' Duel seated taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && ds(p2.a, 'Serra Angel'));
  let t = mk(); let qs = seat(t.a, pickOpt('Wurmcoil Engine', 'target'), () => cast(t.a, C)); const sh = qs.find(x => x.d.kind === 'target');
  check(C + ' Duel seated: a target sheet lists every creature (mine and theirs, 3); choosing their Wurmcoil gives it the counter and goads it (goaded by me)', sh && sh.d.options.length === 3 && sh.d.options.every(o => /Creature/.test(o.card.type_line || '')) && ds(t.b, 'Wurmcoil Engine') && gd(t.b, 'Wurmcoil Engine') && perm(t.b, 'Wurmcoil Engine').goadedBy === t.a.pid && !ds(t.a, 'Serra Angel'), kinds(qs) + ' ' + sig(t.b));
  t = mk(); qs = seat(t.a, pickOpt('Memnite', 'target'), () => cast(t.a, C)); check(C + ' Duel seated: choosing my Memnite puts the counter on it (1/1 double strike, goaded); the Angel stays plain', ds(t.a, 'Memnite') && gd(t.a, 'Memnite') && !ds(t.a, 'Serra Angel'), kinds(qs));
  t = mk(); qs = seat(t.a, cancelOn('target'), () => cast(t.a, C)); check(C + ' Duel seated: Cancel on the target sheet (chosen as it resolves) leaves the spell without a target: no counter, no goad, no crash', !ds(t.a, 'Serra Angel') && !ds(t.a, 'Memnite') && !ds(t.b, 'Wurmcoil Engine') && !gd(t.a, 'Serra Angel'), kinds(qs));
  const ov = (g, st) => { const i = inst(g, C); g.hand.push(i); lands(g, 5, 'Mountain'); const ans = st ? d => (d.kind === 'mode' && d.what === 'altCost' ? d.options.find(x => x.mode === 'overload') : undefined) : null; if (st) seat(g, ans, () => G.castCard(g, i, false)); else G.castCard(g, i, false); return i; };
  t = mk(); const oi = ov(t.a, 'seat'); check(C + ' Duel seated: cast with overload ({4}{R}{R}{R}): EVERY creature gets a counter and is goaded (mine and theirs)', oi.overloaded === true && ds(t.a, 'Serra Angel') && ds(t.a, 'Memnite') && ds(t.b, 'Wurmcoil Engine') && gd(t.b, 'Wurmcoil Engine') && gd(t.a, 'Memnite'), sig(t.a) + ' | ' + sig(t.b));
  t = mk(); lands(t.a, 5, 'Mountain'); const ai = inst(t.a, C); t.a.hand.push(ai); G.castCard(t.a, ai, false); check(C + ' Duel auto: the autopilot does not overload when it would hand their bigger board double strike (single target: the Angel only)', !ai.overloaded && ds(t.a, 'Serra Angel') && !ds(t.b, 'Wurmcoil Engine'), 'overloaded ' + ai.overloaded);
  const mp = () => { const q = pod(); mine(q[0]); q.slice(1).forEach(x => putOn(x, 'Wurmcoil Engine')); return q; };
  let gs = mp(); cast(gs[0], C); check(C + ' Pod: my Angel gets the counter; the Wurmcoil at all three opponent seats is untouched', ds(gs[0], 'Serra Angel') && gs.slice(1).every(x => !ds(x, 'Wurmcoil Engine') && !gd(x, 'Wurmcoil Engine')), gs.map(sig).join(' // '));
  const [a, b] = same(mp, (q, st) => { if (st) seat(q[0], null, () => cast(q[0], C)); else cast(q[0], C); }); check(C + ' Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
  gs = mp(); qs = seat(gs[0], d => (d.kind === 'target' ? d.options.find(o => o === asc(gs[2], 'Wurmcoil Engine')) : undefined), () => cast(gs[0], C)); const sh2 = qs.find(x => x.d.kind === 'target'); check(C + ' Pod seated: the person picks the Wurmcoil of seat 2 (a sheet of 5 creatures: mine 2, one per opponent 3); only that one gets the counter and is goaded', sh2 && sh2.d.options.length === 5 && ds(gs[2], 'Wurmcoil Engine') && gd(gs[2], 'Wurmcoil Engine') && !ds(gs[1], 'Wurmcoil Engine') && !ds(gs[3], 'Wurmcoil Engine') && !ds(gs[0], 'Serra Angel'), kinds(qs));
});

// ---------------------------------------------------------------- Clever Concealment
T('Clever Concealment: any number of target nonland permanents you control phase out', () => {
  const C = 'Clever Concealment', mine = g => { lands(g, 4, 'Plains'); fill(g, ['Serra Angel', 'Memnite', 'Sol Ring']); }, ph = (g, n) => (g.phased || []).some(p => p.card.name === n);
  const none = g => ['Serra Angel', 'Memnite', 'Sol Ring'].every(n => !ph(g, n));
  let g = X.bare(3); mine(g); seat(g, d => (d.kind === 'target' ? (d.options || []).filter(o => nm(o) !== 'Memnite') : undefined), () => cast(g, C)); check(C + ' Practice (a person, no opponent): choosing the Angel and Sol Ring phases exactly those out; the Memnite and the lands stay', ph(g, 'Serra Angel') && ph(g, 'Sol Ring') && !ph(g, 'Memnite') && !(g.phased || []).some(p => p.asLand), sig(g));
  g = X.bare(3); mine(g); cast(g, C); check(C + ' [goldfish]: the autopilot phases out nothing that is not threatened (it would only lose its board)', none(g), sig(g));
  g = X.bare(3); mine(g); asc(g, 'Serra Angel').goaded = 99; cast(g, C); check(C + ' [goldfish] a goaded creature: the autopilot phases it out (it is not forced to attack); the rest stay', ph(g, 'Serra Angel') && !ph(g, 'Memnite') && !ph(g, 'Sol Ring'), sig(g));
  sides((c, d, k) => { mine(c); putOn(d, 'Wurmcoil Engine'); asc(c, 'Serra Angel').counters = -1; cast(c, C); check(C + ' Duel auto seat ' + k + ': it phases out my creature carrying a -1/-1 counter (the Angel); their Wurmcoil and my other permanents are untouched', ph(c, 'Serra Angel') && !ph(c, 'Memnite') && !ph(d, 'Wurmcoil Engine'), sig(c) + ' | ' + sig(d)); });
  const mk = () => { const s = duel(); mine(s.a); putOn(s.b, 'Wurmcoil Engine'); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) seat(s.a, null, () => cast(s.a, C)); else cast(s.a, C); }); check(C + ' Duel seated taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && none(p2.a));
  let t = mk(); let qs = seat(t.a, d => (d.kind === 'target' ? (d.options || []).filter(o => ['Serra Angel', 'Memnite'].includes(nm(o))) : undefined), () => cast(t.a, C)); const sh = qs.find(x => x.d.kind === 'target' && x.d.what === 'phaseMany');
  check(C + ' Duel seated: a multi sheet lists only my nonland permanents (Angel, Memnite, Sol Ring); choosing two phases those two out, never their Wurmcoil or a land', sh && sh.d.options.length === 3 && sh.d.options.every(o => !o.asLand && o.card.name !== 'Wurmcoil Engine') && ph(t.a, 'Serra Angel') && ph(t.a, 'Memnite') && !ph(t.a, 'Sol Ring') && !ph(t.b, 'Wurmcoil Engine'), kinds(qs) + ' ' + sig(t.a));
  t = mk(); qs = seat(t.a, d => (d.kind === 'target' ? [] : undefined), () => cast(t.a, C)); check(C + ' Duel seated: choosing none (any number includes zero) phases nothing out', none(t.a), kinds(qs));
  t = mk(); qs = seat(t.a, cancelOn('target'), () => cast(t.a, C)); check(C + ' Duel seated: Cancel on the sheet (chosen as it resolves) = no target: nothing phases out, no crash', none(t.a), kinds(qs));
  const mp = () => { const q = pod(); mine(q[0]); q.slice(1).forEach(x => putOn(x, 'Wurmcoil Engine')); return q; };
  let gs = mp(); cast(gs[0], C); check(C + ' Pod: the autopilot phases nothing; no opponent seat is touched', none(gs[0]) && gs.slice(1).every(x => !ph(x, 'Wurmcoil Engine')), gs.map(sig).join(' // '));
  const [a, b] = same(mp, (q, st) => { if (st) seat(q[0], null, () => cast(q[0], C)); else cast(q[0], C); }); check(C + ' Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
  gs = mp(); qs = seat(gs[0], d => (d.kind === 'target' ? (d.options || []).filter(o => nm(o) === 'Serra Angel') : undefined), () => cast(gs[0], C)); check(C + ' Pod seated: the person phases out the Angel; no opponent\'s permanent is on the sheet or touched', ph(gs[0], 'Serra Angel') && gs.slice(1).every(x => !ph(x, 'Wurmcoil Engine')) && qs.every(x => !x.d.options || x.d.kind !== 'target' || x.d.options.every(o => o.card.name !== 'Wurmcoil Engine')), kinds(qs));
});

// ---------------------------------------------------------------- Lux Cannon
T('Lux Cannon: {T}: a charge counter; {T}, remove three charge counters: destroy target permanent', () => {
  const C = 'Lux Cannon', cannon = (g, ch) => { const p = putOn(g, C); p.other = Object.assign({}, p.other, ch ? { charge: ch } : {}); return p; }, chg = g => (asc(g, C).other || {}).charge || 0;
  const menu = (g, re) => { const m = G.abilityMenu(g, asc(g, C)), i = m.findIndex(x => re.test(x.label)); return i < 0 ? null : Object.assign({ i }, m[i]); };
  const DEST = /Destroy target permanent/i, ADD = /Put a charge counter/i, use = (g, e) => G.useAbility(g, asc(g, C), e.i);
  let g = X.bare(3); cannon(g, 0); let e = menu(g, ADD); check(C + ' Practice (a person, no opponent): the destroy ability is not offered (ok: false) with no charge counters; the charge ability works', !!e && e.ok && !(menu(g, DEST) || { ok: false }).ok, JSON.stringify(menu(g, DEST)));
  seat(g, null, () => use(g, e)); check(C + ' Practice: {T}: a charge counter goes on it (1)', chg(g) === 1 && asc(g, C).tapped, 'charge ' + chg(g));
  g = X.bare(3); cannon(g, 3); putOn(g, 'Memnite'); e = menu(g, DEST); check(C + ' Practice: n/a for the destroy (it needs an opponent\'s table, the engine\'s removal has none solo): with three counters the menu entry is greyed out with a reason, the counters are kept', !!e && e.ok === false && /opponent/.test(e.why || '') && chg(g) === 3, JSON.stringify(e));
  g = X.bare(3); cannon(g, 0); putOn(g, 'Memnite'); let s = 0; for (let k = 0; k < 3; k++) { G.useAbilities(g); asc(g, C).tapped = false; asc(g, C).actUsed = null; s = chg(g); } check(C + ' [goldfish]: the autopilot adds a charge counter each turn (three after three turns) and, with no opponent, never destroys its own permanent', s === 3 && !!perm(g, 'Memnite'), 'charge ' + s);
  sides((c, d, k) => { cannon(c, 3); putOn(d, 'Wurmcoil Engine'); G.useAbilities(c); check(C + ' Duel auto seat ' + k + ': with three counters the autopilot destroys their Wurmcoil (the threat), the counters are spent and the Cannon is tapped', !perm(d, 'Wurmcoil Engine') && chg(c) === 0 && asc(c, C).tapped && d.graveyard.some(i => i.card.name === 'Wurmcoil Engine'), 'charge ' + chg(c) + ' ' + sig(d)); });
  sides((c, d, k) => { cannon(c, 2); putOn(d, 'Wurmcoil Engine'); G.useAbilities(c); check(C + ' Duel auto seat ' + k + ': with two counters it cannot pay yet: it adds a third and the Wurmcoil lives', !!perm(d, 'Wurmcoil Engine') && chg(c) === 3, 'charge ' + chg(c)); });
  const mk = () => { const s2 = duel(); cannon(s2.a, 3); putOn(s2.a, 'Memnite'); putOn(s2.b, 'Wurmcoil Engine'); putOn(s2.b, 'Llanowar Elves'); return s2; };
  const [p1, p2] = same(mk, (s2, st) => { const ee = menu(s2.a, DEST); if (st) seat(s2.a, null, () => use(s2.a, ee)); else use(s2.a, ee); }); check(C + ' Duel seated taking every default: the same game as the autopilot\'s ability use', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && !!asc(p2.a, C) && chg(p2.a) === 0);
  let t = mk(); e = menu(t.a, DEST); let qs = seat(t.a, pickOpt('Llanowar Elves', 'target'), () => use(t.a, e)); const sh = qs.find(x => x.d.kind === 'target'); check(C + ' Duel seated: a target sheet lists their permanents (the engine aims removal at the opponent\'s table); choosing their Llanowar Elves destroys it (the Wurmcoil lives), the counters are spent', sh && sh.d.options.some(o => nm(o) === 'Wurmcoil Engine') && sh.d.options.every(o => o.card.name !== 'Memnite') && !perm(t.b, 'Llanowar Elves') && !!perm(t.b, 'Wurmcoil Engine') && chg(t.a) === 0, kinds(qs) + ' ' + sig(t.b));
  t = mk(); D.seat(t.a); e = menu(t.a, DEST); let cq = null; const cr = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.useAbility(gs[0], asc(gs[0], C), e.i), q => { if (q.kind === 'target' && q.cancel) { cq = q; return 'cancel'; } return 'auto'; }); check(C + ' Duel seated: Cancel on the target sheet (chosen as the ability is activated) backs the activation out: still three counters, untapped, nothing destroyed', cr === D.CANCEL && !!cq && chg(t.a) === 3 && !asc(t.a, C).tapped && !!perm(t.b, 'Wurmcoil Engine'), 'cancel ' + (cr === D.CANCEL) + ' asked ' + !!cq + ' charge ' + chg(t.a) + ' tapped ' + asc(t.a, C).tapped);
  const mp = () => { const q = pod(); cannon(q[0], 3); putOn(q[1], 'Memnite'); putOn(q[2], 'Memnite'); putOn(q[3], 'Wurmcoil Engine'); return q; };
  let gs = mp(); G.useAbilities(gs[0]); check(C + ' Pod: the autopilot picks the best permanent across EVERY opponent (seat 3\'s Wurmcoil); the Memnites at seats 1 and 2 live', !perm(gs[3], 'Wurmcoil Engine') && !!perm(gs[1], 'Memnite') && !!perm(gs[2], 'Memnite') && chg(gs[0]) === 0, gs.map(sig).join(' // '));
  const [a, b] = same(mp, (q, st) => { const ee = menu(q[0], DEST); if (st) seat(q[0], null, () => use(q[0], ee)); else use(q[0], ee); }); check(C + ' Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
  gs = mp(); e = menu(gs[0], DEST); qs = seat(gs[0], d => (d.kind === 'target' ? d.options.find(o => o === perm(gs[2], 'Memnite')) : undefined), () => use(gs[0], e)); check(C + ' Pod seated: the person picks the Memnite at seat 2: only that one dies; seat 1\'s Memnite and the Wurmcoil live', !perm(gs[2], 'Memnite') && !!perm(gs[1], 'Memnite') && !!perm(gs[3], 'Wurmcoil Engine'), kinds(qs));
});

// ---------------------------------------------------------------- Remote: two devices, seats seated, the question reaches the right device
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = {}, waiting = {}, log = [], out = { desync: null, hang: false };
  const own = k => (k === 0 ? [pids[0]] : pids.slice(1)); const give = (st, a) => { wire[st] = wire[st] || []; if (waiting[st]) { const w = waiting[st]; waiting[st] = null; w(a); } else wire[st].push(a); };
  const take = st => (wire[st] = wire[st] || []).length ? Promise.resolve(wire[st].shift()) : new Promise(r => { waiting[st] = r; });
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
  const idx = (kind, i) => q => (q.options ? (q.kind === kind ? i : 0) : 'auto');
  const DEST = /Destroy target permanent/i, cannonUse = gs => { const p = asc(gs[0], 'Lux Cannon'), m = G.abilityMenu(gs[0], p), i = m.findIndex(x => DEST.test(x.label)); G.useAbility(gs[0], p, i); };
  const ghMp = () => { const gs = pod(); lands(gs[0], 4, 'Plains'); gs[1].graveyard.push(inst(gs[1], 'Memnite')); gs[2].graveyard.push(inst(gs[2], 'Serra Angel'), inst(gs[2], 'Wurmcoil Engine')); gs[3].graveyard.push(inst(gs[3], 'Serra Angel')); return gs; };
  for (const [n, mk, run, ok, pids, ans, need] of [
    ['Grey Host Reinforcements', () => ({ gs: ghMp() }), gs => cast(gs[0], 'Grey Host Reinforcements'), gs => pt(gs[0], 'Grey Host Reinforcements') === '2/2' && gs[3].graveyard.length === 0 && gs[1].graveyard.length === 1 && gs[2].graveyard.length === 2, [0, 1], idx('player', 3), [/0:player/, 'seat 0 is asked which player (four legal choices)']],
    ['Spectacular Showdown', podB(gs => { lands(gs[0], 2, 'Mountain'); fill(gs[0], ['Serra Angel', 'Memnite']); gs.slice(1).forEach(x => putOn(x, 'Wurmcoil Engine')); }), gs => cast(gs[0], 'Spectacular Showdown'), gs => has(gs[0], 'Memnite', 'double strike') && !has(gs[0], 'Serra Angel', 'double strike') && gs.slice(1).every(x => !has(x, 'Wurmcoil Engine', 'double strike')), [0, 1], q => (q.options ? (q.kind === 'target' ? Math.max(0, q.options.findIndex(o => nm(o) === 'Memnite')) : 0) : 'auto'), [/0:target/, 'seat 0 is asked which creature (five legal choices)']],
    ['Clever Concealment', podB(gs => { lands(gs[0], 4, 'Plains'); fill(gs[0], ['Serra Angel', 'Memnite', 'Sol Ring']); }), gs => cast(gs[0], 'Clever Concealment'), gs => (gs[0].phased || []).some(p => p.card.name === 'Memnite') && (gs[0].phased || []).length === 1, [0, 1], q => (q.options && q.kind === 'target' ? [q.options.findIndex(o => nm(o) === 'Memnite')] : 'auto'), [/0:target/, 'seat 0 is asked which permanents (three legal choices)']],
    ['Lux Cannon', podB(gs => { const c = putOn(gs[0], 'Lux Cannon'); c.other = { charge: 3 }; putOn(gs[1], 'Llanowar Elves'); putOn(gs[2], 'Memnite'); putOn(gs[3], 'Wurmcoil Engine'); }), cannonUse, gs => !perm(gs[2], 'Memnite') && !!perm(gs[1], 'Llanowar Elves') && !!perm(gs[3], 'Wurmcoil Engine') && (asc(gs[0], 'Lux Cannon').other.charge || 0) === 0, [0, 1], q => (q.options ? (q.kind === 'target' ? Math.max(0, q.options.findIndex(o => nm(o) === 'Memnite')) : 0) : 'auto'), [/0:target/, 'seat 0 is asked which permanent (every permanent on the table)']],
    // R17-04: seat 1 owns the Cannon and picks a different permanent than seat 0's row (Wurmcoil Engine at seat 3)
    ['Lux Cannon (seat 1)', podB(gs => { gs[0].activeTurn = false; gs[1].activeTurn = true; const c = putOn(gs[1], 'Lux Cannon'); c.other = { charge: 3 }; putOn(gs[0], 'Llanowar Elves'); putOn(gs[2], 'Memnite'); putOn(gs[3], 'Wurmcoil Engine'); }), gs => { const p = asc(gs[1], 'Lux Cannon'), m = G.abilityMenu(gs[1], p), i = m.findIndex(x => DEST.test(x.label)); G.useAbility(gs[1], p, i); }, gs => !perm(gs[3], 'Wurmcoil Engine') && !!perm(gs[0], 'Llanowar Elves') && !!perm(gs[2], 'Memnite') && (asc(gs[1], 'Lux Cannon').other.charge || 0) === 0, [0, 1], q => (q.options ? (q.kind === 'target' ? Math.max(0, q.options.findIndex(o => nm(o) === 'Wurmcoil Engine')) : 0) : 'auto'), [/1:target/, 'seat 1 is asked which permanent (every permanent on the table)']],
  ]) {
    try {
      const r = await remote(mk, run, ans, pids);
      check(n + ' Remote: the question reached the right device (log ' + need[1] + ')', need[0].test(r.log.join(' ')), r.log.join(' '));
      check(n + ' Remote: both devices end identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(n + ' Remote: the result holds on both devices', ok(r.devs[0].gs) && ok(r.devs[1].gs), r.devs[0].gs.map(sig).join(' // '));
    } catch (e) { check(n + ' Remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
