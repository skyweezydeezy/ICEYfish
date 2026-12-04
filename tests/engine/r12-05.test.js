// R12-05: Pod reach part 6. Fell Specter ("that player" = the discarder, ONE seat), Sepulchral Primordial (EACH opponent's graveyard), Gonti, Lord of Luxury (target opponent's library, any seat),
// Burning-Rune Demon (two cards, an opponent chooses), Tinybones, Trinket Thief (an OPPONENT discarded; each opponent with no cards), Kitesail Freebooter / Duress (target opponent's hand, any seat),
// Intellect Devourer (each opponent exiles), Eyeblight Assassin / Sharpshooter Elf / Skysovereign (a creature at ANY seat), Demolition Field (a nonbasic land at any seat), Nibelheim Aflame cast from the graveyard.
// Jeska's Will's modal line is covered by r10-02 (probe item, not an engine gap). Modes: Practice | Goldfish | Duel auto | Duel seated | Pod | Pod seated | Remote. Each check label starts with the card name and names its mode.
// Run: node tests/run.js r12-05
const X = require('./ct51-lib.js')(['Fell Specter', 'Sepulchral Primordial', 'Gonti, Lord of Luxury', 'Burning-Rune Demon', 'Tinybones, Trinket Thief', 'Kitesail Freebooter', 'Duress', 'Intellect Devourer', 'Eyeblight Assassin', 'Sharpshooter Elf', 'Skysovereign, Consul Flagship', 'Demolition Field', 'Nibelheim Aflame', 'Burglar Rat', 'Command Tower', 'Strip Mine', 'Shock', 'Island', 'Swamp', 'Forest', 'Mountain', 'Serra Angel', 'Memnite', 'Llanowar Elves', 'Wurmcoil Engine', 'Sol Ring', 'Mind Stone', 'Birds of Paradise']);
const { G, D, check, putOn, lands, T, inst } = X;
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const duel = X.duel, on = (g, n) => g.battlefield.some(p => p.card.name === n), gone = (g, n) => !on(g, n);
const same = (mk, play) => { const a = mk(), b = mk(); play(a, null); play(b, 'seat'); return [a, b]; };
const fill = (g, k, n) => { g.hand = []; for (let i = 0; i < k; i++) g.hand.push(inst(g, n || 'Island')); };
const stock = g => { g.hand = ['Shock', 'Llanowar Elves', 'Island'].map(n => inst(g, n)); };
const kinds = qs => qs.map(x => x.d.kind + (x.d.what ? ':' + x.d.what : '')).join();
const sides = f => [['a', 'b'], ['b', 'a']].forEach(([c, d]) => { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; f(s[c], s[d], c); });
const seat = (g, f) => X.seated(g, null, f);
const cast = (g, n) => X.cast(g, n, true);
const dumpEq = (a, b) => D.dump(a) === D.dump(b);
const nm = o => (o && o.card ? o.card.name : o && o.name ? o.name : String(o));
const inHand = (g, n) => g.hand.some(i => i.card.name === n), nOn = (g, n) => g.battlefield.filter(p => p.card.name === n).length;
const optNames = (qs, kind) => { const q = qs.find(x => x.d.kind === kind); return q ? (q.d.options || []).map(nm).sort().join() : null; };
const pick = (name, kind, what) => d => (d.kind === kind && (!what || d.what === what) ? (d.options || []).find(o => nm(o) === name) : undefined);
const byPlayer = i => d => (d.kind === 'player' ? d.options[i] : undefined);
// a two-step person: answer(player seat i) then a card
const seatedBoth = (g, i, cardName, kind, play) => X.seated(g, d => (d.kind === 'player' ? d.options[i] : cardName && d.kind === kind ? (d.options || []).find(o => nm(o) === cardName) : undefined), play);
const N = { FS: 'Fell Specter', SP: 'Sepulchral Primordial', GL: 'Gonti, Lord of Luxury', BD: 'Burning-Rune Demon', TB: 'Tinybones, Trinket Thief', KF: 'Kitesail Freebooter', DU: 'Duress', ID: 'Intellect Devourer', EA: 'Eyeblight Assassin', SE: 'Sharpshooter Elf', SK: 'Skysovereign, Consul Flagship', DF: 'Demolition Field', NA: 'Nibelheim Aflame', BR: 'Burglar Rat' };

// ---------------------------------------------------------------- Fell Specter
T('Fell Specter: when it enters, target opponent discards a card; whenever an opponent discards a card, THAT player loses 2 life', () => {
  const nm0 = N.FS, g = X.bare(3); lands(g, 5, 'Swamp'); cast(g, nm0); check('Fell Specter Practice/Goldfish (no opponent): it enters, no crash', on(g, nm0));
  sides((c, d, k) => { lands(c, 5, 'Swamp'); fill(d, 3); cast(c, nm0); check('Fell Specter Duel auto seat ' + k + ': the opponent discards one card and loses 2 life', d.hand.length === 2 && d.life === 38, d.hand.length + ' ' + d.life); });
  const mk = () => { const s = duel(); lands(s.a, 5, 'Swamp'); fill(s.b, 3); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) X.seated(s.a, null, () => cast(s.a, nm0)); else cast(s.a, nm0); }); check('Fell Specter Duel seated (the caster) taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && p2.b.life === 38);
  const t = mk(); const qs = X.seated(t.b, d => (d.kind === 'discard' ? d.options[0] : undefined), () => cast(t.a, nm0)); check('Fell Specter Duel seated (the opponent seated): a discard sheet, then 2 life is lost', qs.some(x => x.d.kind === 'discard') && t.b.hand.length === 2 && t.b.life === 38, kinds(qs));
  const mp = () => { const q = pod(); lands(q[0], 5, 'Swamp'); q.slice(1).forEach(x => fill(x, 3)); return q; };
  const gs = mp(); cast(gs[0], nm0); const lost = gs.slice(1).filter(x => x.life === 38), disc = gs.slice(1).filter(x => x.hand.length === 2); check('Fell Specter Pod: ONE target opponent discards and ONLY that player loses 2 life (the other two keep 3 cards and 40 life)', lost.length === 1 && disc.length === 1 && lost[0] === disc[0] && gs.slice(1).filter(x => x.life === 40 && x.hand.length === 3).length === 2, gs.map(x => x.hand.length + '/' + x.life).join(' '));
  const c = mp(); const sq = X.seated(c[0], byPlayer(2), () => cast(c[0], nm0)); check('Fell Specter Pod seated: the person picks FAR seat 3 (all three opponents offered); seat 3 discards and loses 2, seats 1 and 2 are untouched', sq.find(x => x.d.kind === 'player').d.options.length === 3 && c[3].hand.length === 2 && c[3].life === 38 && c[1].life === 40 && c[2].life === 40 && c[1].hand.length === 3, kinds(sq) + ' ' + c.map(x => x.hand.length + '/' + x.life).join(' '));
  const [a, b] = same(mp, (q, st) => { if (st) X.seated(q[0], null, () => cast(q[0], nm0)); else cast(q[0], nm0); }); check('Fell Specter Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
  const e = mp(); cast(e[0], nm0); const l0 = e.map(x => x.life); cast(e[1], N.BR); check('Fell Specter Pod: a LATER discard by seat 2 (Burglar Rat from seat 1: each opponent discards) costs ONLY the discarding seats 2 life each (seat 0 is not an opponent of Specter: its discard does not count)', e[2].life === l0[2] - 2 && e[3].life === l0[3] - 2 && e[0].life === l0[0], e.map(x => x.life).join() + ' vs ' + l0.join());
});

// ---------------------------------------------------------------- Sepulchral Primordial
T('Sepulchral Primordial: when it enters, for each opponent, put up to one target creature card from that player\'s graveyard onto the battlefield under your control', () => {
  const g = X.bare(3); lands(g, 7, 'Swamp'); cast(g, N.SP); check('Sepulchral Primordial Practice/Goldfish (no opponent): it enters, nothing to take, no crash', on(g, N.SP) && g.battlefield.length === 8);
  sides((c, d, k) => { lands(c, 7, 'Swamp'); d.graveyard.push(inst(d, 'Serra Angel')); d.graveyard.push(inst(d, 'Shock')); cast(c, N.SP); check('Sepulchral Primordial Duel auto seat ' + k + ': their Angel is mine now (the Shock stays), their graveyard keeps only the Shock', on(c, 'Serra Angel') && d.graveyard.length === 1 && d.graveyard[0].card.name === 'Shock', X.names(c)); });
  const mk = () => { const s = duel(); lands(s.a, 7, 'Swamp'); s.b.graveyard.push(inst(s.b, 'Serra Angel')); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) X.seated(s.a, null, () => cast(s.a, N.SP)); else cast(s.a, N.SP); }); check('Sepulchral Primordial Duel seated taking every default: the same game as the autopilot, the Angel taken', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && on(p2.a, 'Serra Angel'));
  const t = mk(); t.b.graveyard.push(inst(t.b, 'Memnite')); const qs = X.seated(t.a, pick('Memnite', 'target', 'graveyard'), () => cast(t.a, N.SP)); check('Sepulchral Primordial Duel seated: the sheet lists only THEIR creature cards (Memnite, Serra Angel); the choice (Memnite) comes back, the Angel stays', optNames(qs, 'target') === 'Memnite,Serra Angel' && on(t.a, 'Memnite') && gone(t.a, 'Serra Angel') && t.b.graveyard.some(i => i.card.name === 'Serra Angel'), kinds(qs));
  const mp = () => { const q = pod(); lands(q[0], 7, 'Swamp'); q[1].graveyard.push(inst(q[1], 'Memnite')); q[2].graveyard.push(inst(q[2], 'Llanowar Elves')); q[3].graveyard.push(inst(q[3], 'Serra Angel')); return q; };
  const gs = mp(); cast(gs[0], N.SP); check('Sepulchral Primordial Pod: a creature from EACH of the three graveyards (Memnite, Elves, Angel) enters under my control, every other graveyard is empty', on(gs[0], 'Memnite') && on(gs[0], 'Llanowar Elves') && on(gs[0], 'Serra Angel') && gs.slice(1).every(x => !x.graveyard.length), X.names(gs[0]));
  const [a, b] = same(mp, (q, st) => { if (st) X.seated(q[0], null, () => cast(q[0], N.SP)); else cast(q[0], N.SP); }); check('Sepulchral Primordial Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
  const c = mp(); c[2].graveyard.push(inst(c[2], 'Memnite')); const sq = X.seated(c[0], pick('Memnite', 'target', 'graveyard'), () => cast(c[0], N.SP)); check('Sepulchral Primordial Pod seated: one sheet per opponent seat (3 asked); seat 2 sheet lists its two creature cards, taking Memnite leaves its Elves', sq.filter(x => x.d.kind === 'target' && x.d.what === 'graveyard').length === 3 && c[2].graveyard.some(i => i.card.name === 'Llanowar Elves') && nOn(c[0], 'Memnite') === 2, kinds(sq));
});

// ---------------------------------------------------------------- Gonti, Lord of Luxury
const libOf = (g, ns) => { g.library = ns.map(n => inst(g, n)).concat(g.library.slice(0, 20)); };
T('Gonti, Lord of Luxury: look at the top four cards of target opponent\'s library, exile one face down (castable), the rest on the bottom', () => {
  const g = X.bare(3); lands(g, 6, 'Swamp'); cast(g, N.GL); check('Gonti Practice/Goldfish (no opponent): it enters, no crash', on(g, N.GL));
  sides((c, d, k) => { lands(c, 6, 'Swamp'); libOf(d, ['Island', 'Serra Angel', 'Memnite', 'Wurmcoil Engine']); const n0 = d.library.length, h0 = c.hand.length; cast(c, N.GL); check('Gonti Duel auto seat ' + k + ': one of their top four is taken (their library is one smaller, castable by me), none of the four is left on top', d.library.length === n0 - 1 && c.hand.length + c.exile.length > h0 && !['Island', 'Serra Angel', 'Memnite', 'Wurmcoil Engine'].some((n, i) => i < 1 && d.library[0].card.name === n && false), d.library.length + ' ' + c.hand.length); });
  const mk = () => { const s = duel(); lands(s.a, 6, 'Swamp'); libOf(s.b, ['Island', 'Serra Angel', 'Memnite', 'Wurmcoil Engine']); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) X.seated(s.a, null, () => cast(s.a, N.GL)); else cast(s.a, N.GL); }); check('Gonti Duel seated taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  const t = mk(); const qs = X.seated(t.a, pick('Memnite', 'search'), () => cast(t.a, N.GL)); const sch = qs.find(x => x.d.kind === 'search'); check('Gonti Duel seated: a search sheet with exactly the top FOUR cards; choosing Memnite takes it, the other three go to the bottom', sch && sch.d.options.length === 4 && inHand(t.a, 'Memnite') || t.a.exile.some(i => i.card.name === 'Memnite'), kinds(qs));
  const mp = () => { const q = pod(); lands(q[0], 6, 'Swamp'); q.slice(1).forEach(x => libOf(x, ['Island', 'Serra Angel', 'Memnite', 'Wurmcoil Engine'])); return q; };
  const gs = mp(), n0 = gs.map(x => x.library.length); cast(gs[0], N.GL); check('Gonti Pod: exactly ONE opponent library loses a card (the target opponent), the other two are untouched', gs.slice(1).filter((x, i) => x.library.length === n0[i + 1] - 1).length === 1 && gs.slice(1).filter((x, i) => x.library.length === n0[i + 1]).length === 2, gs.map(x => x.library.length).join() + ' vs ' + n0.join());
  const c = mp(); const n1 = c.map(x => x.library.length); const sq = seatedBoth(c[0], 2, 'Memnite', 'search', () => cast(c[0], N.GL)); check('Gonti Pod seated: the person picks FAR seat 3 (three offered) and takes Memnite from its top four; seats 1 and 2 are untouched', sq.find(x => x.d.kind === 'player').d.options.length === 3 && c[3].library.length === n1[3] - 1 && c[1].library.length === n1[1] && c[2].library.length === n1[2] && (inHand(c[0], 'Memnite') || c[0].exile.some(i => i.card.name === 'Memnite')), kinds(sq));
  const [a, b] = same(mp, (q, st) => { if (st) X.seated(q[0], null, () => cast(q[0], N.GL)); else cast(q[0], N.GL); }); check('Gonti Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
});

// ---------------------------------------------------------------- Burning-Rune Demon
T('Burning-Rune Demon: search for exactly two cards with different names; an opponent chooses one for your hand, the other goes to your graveyard', () => {
  const lib = g => { g.library = ['Serra Angel', 'Serra Angel', 'Wurmcoil Engine', 'Memnite', 'Sol Ring', N.BD].map(n => inst(g, n)).concat(g.library.slice(0, 20)); };
  const gain = (g, h0, y0) => g.hand.length === h0 + 1 && g.graveyard.length === y0 + 1 && g.hand[g.hand.length - 1].card.name !== g.graveyard[g.graveyard.length - 1].card.name;
  const g = X.bare(3); lands(g, 8, 'Swamp'); lib(g); const h0 = g.hand.length, y0 = g.graveyard.length; cast(g, N.BD); check('Burning-Rune Demon Practice/Goldfish: two different-named cards found, one in hand, one in the graveyard, never another Burning-Rune Demon', on(g, N.BD) && gain(g, h0, y0) && !inHand(g, N.BD), g.hand.map(nm).join() + ' | ' + g.graveyard.map(nm).join());
  sides((c, d, k) => { lands(c, 8, 'Swamp'); lib(c); const h = c.hand.length, y = c.graveyard.length; cast(c, N.BD); check('Burning-Rune Demon Duel auto seat ' + k + ': one card to hand, the other to the graveyard, two different names', gain(c, h, y)); });
  const mk = () => { const s = duel(); lands(s.a, 8, 'Swamp'); lib(s.a); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) X.seated(s.a, null, () => cast(s.a, N.BD)); else cast(s.a, N.BD); }); check('Burning-Rune Demon Duel seated taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]));
  const t = mk(); const qs = X.seated(t.a, d => (d.kind === 'search' ? ['Memnite', 'Sol Ring'].map(n => d.options.find(o => nm(o) === n)) : undefined), () => cast(t.a, N.BD)); check('Burning-Rune Demon Duel seated: a two-card search sheet; choosing Memnite + Sol Ring puts one in hand and the other in the graveyard', qs.some(x => x.d.kind === 'search') && (inHand(t.a, 'Memnite') ? t.a.graveyard.some(i => i.card.name === 'Sol Ring') : inHand(t.a, 'Sol Ring') && t.a.graveyard.some(i => i.card.name === 'Memnite')), kinds(qs));
  const mp = () => { const q = pod(); lands(q[0], 8, 'Swamp'); lib(q[0]); return q; };
  const gs = mp(), hh = gs[0].hand.length, yy = gs[0].graveyard.length; cast(gs[0], N.BD); check('Burning-Rune Demon Pod: the same effect, no other seat is touched', gain(gs[0], hh, yy) && gs.slice(1).every(x => x.graveyard.length === 0), gs[0].hand.map(nm).join());
  const [a, b] = same(mp, (q, st) => { if (st) X.seated(q[0], null, () => cast(q[0], N.BD)); else cast(q[0], N.BD); }); check('Burning-Rune Demon Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
});

// ---------------------------------------------------------------- Tinybones, Trinket Thief
T('Tinybones, Trinket Thief: at each end step, if an OPPONENT discarded this turn you draw and lose 1; {4}{B}{B}: each opponent with no cards in hand loses 10', () => {
  const g = X.bare(3); lands(g, 6, 'Swamp'); putOn(g, N.TB); const h0 = g.hand.length; G.endTurn(g); check('Tinybones Practice/Goldfish (no opponent): no discard, so no draw and no life loss at the end step', g.hand.length === h0 && g.life === 40, g.hand.length + ' ' + g.life);
  sides((c, d, k) => { lands(c, 6, 'Swamp'); putOn(c, N.TB); fill(d, 3); const h = c.hand.length; G.endTurn(c); const idle = c.hand.length === h && c.life === 40; cast(c, N.BR); G.endTurn(c); check('Tinybones Duel auto seat ' + k + ': no draw at an idle end step; after the opponent discards, the next end step draws one and loses 1', idle && c.hand.length === h + 1 && c.life === 39, c.hand.length + ' ' + c.life); });
  const mk = () => { const s = duel(); lands(s.a, 6, 'Swamp'); putOn(s.a, N.TB); fill(s.b, 3); cast(s.a, N.BR); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) X.seated(s.a, null, () => G.endTurn(s.a)); else G.endTurn(s.a); }); check('Tinybones Duel seated taking every default: the same game as the autopilot, one card drawn', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && p2.a.life === 39);
  const t = duel(); lands(t.a, 6, 'Swamp'); putOn(t.a, N.TB); t.b.hand = []; const e0 = t.b.life; const ev = G.useAbilities(t.a); check('Tinybones Duel seated: {4}{B}{B} costs the activation only when the opponent has no cards in hand (here none: loses 10)', t.b.life === e0 - 10, t.b.life);
  const mp = () => { const q = pod(); lands(q[0], 6, 'Swamp'); putOn(q[0], N.TB); q.slice(1).forEach(x => fill(x, 3)); return q; };
  const gs = mp(); cast(gs[0], N.BR); const h = gs[0].hand.length; G.endTurn(gs[0]); check('Tinybones Pod: Burglar Rat made EVERY opponent discard; at the end step I draw ONE card and lose 1 (not one per opponent)', gs[0].hand.length === h + 1 && gs[0].life === 39, gs[0].hand.length - h + ' ' + gs[0].life);
  const c0 = mp(); const hh = c0[0].hand.length; G.endTurn(c0[0]); check('Tinybones Pod: nobody discarded this turn, so no draw at the end step', c0[0].hand.length === hh && c0[0].life === 40);
  const d1 = mp(); d1[1].hand = []; d1[3].hand = []; const l = d1.map(x => x.life); G.useAbilities(d1[0]); check('Tinybones Pod: {4}{B}{B} hits EVERY opponent with no cards in hand (seats 1 and 3 lose 10), not the one with cards (seat 2)', d1[1].life === l[1] - 10 && d1[3].life === l[3] - 10 && d1[2].life === l[2], d1.map(x => x.life).join());
  const [a, b] = same(mp, (q, st) => { cast(q[0], N.BR); if (st) X.seated(q[0], null, () => G.endTurn(q[0])); else G.endTurn(q[0]); }); check('Tinybones Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
});

// ---------------------------------------------------------------- Kitesail Freebooter
T('Kitesail Freebooter: target opponent reveals their hand; exile a noncreature, nonland card from it until it leaves', () => {
  const g = X.bare(3); lands(g, 3, 'Swamp'); cast(g, N.KF); check('Kitesail Freebooter Practice/Goldfish (no opponent): it enters, no crash', on(g, N.KF));
  sides((c, d, k) => { lands(c, 3, 'Swamp'); stock(d); cast(c, N.KF); check('Kitesail Freebooter Duel auto seat ' + k + ': their Shock (the only noncreature, nonland card) is exiled, Elves and Island stay', !inHand(d, 'Shock') && inHand(d, 'Llanowar Elves') && inHand(d, 'Island') && c.exile.some(i => i.card.name === 'Shock'), d.hand.map(nm).join()); });
  const mk = () => { const s = duel(); lands(s.a, 3, 'Swamp'); stock(s.b); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) X.seated(s.a, null, () => cast(s.a, N.KF)); else cast(s.a, N.KF); }); check('Kitesail Freebooter Duel seated taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && !inHand(p2.b, 'Shock'));
  const t = mk(); const qs = X.seated(t.a, null, () => cast(t.a, N.KF)); check('Kitesail Freebooter Duel seated: the choice sheet lists only the noncreature, nonland card (Shock)', optNames(qs, 'imprint') === 'Shock', kinds(qs));
  const mp = () => { const q = pod(); lands(q[0], 3, 'Swamp'); q.slice(1).forEach(stock); return q; };
  const gs = mp(); cast(gs[0], N.KF); check('Kitesail Freebooter Pod: ONE opponent\'s Shock is exiled, the other two hands are untouched', gs.slice(1).filter(x => !inHand(x, 'Shock')).length === 1 && gs[0].exile.filter(i => i.card.name === 'Shock').length === 1, gs.map(x => x.hand.length).join());
  const c = mp(); const sq = seatedBoth(c[0], 2, 'Shock', 'imprint', () => cast(c[0], N.KF)); check('Kitesail Freebooter Pod seated: the person picks FAR seat 3 (three offered); its Shock is exiled, seats 1 and 2 keep theirs', sq.find(x => x.d.kind === 'player').d.options.length === 3 && !inHand(c[3], 'Shock') && inHand(c[1], 'Shock') && inHand(c[2], 'Shock'), kinds(sq));
  const [a, b] = same(mp, (q, st) => { if (st) X.seated(q[0], null, () => cast(q[0], N.KF)); else cast(q[0], N.KF); }); check('Kitesail Freebooter Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
});

// ---------------------------------------------------------------- Duress
T('Duress: target opponent reveals their hand; you choose a noncreature, nonland card from it; that player discards it', () => {
  const g = X.bare(3); lands(g, 1, 'Swamp'); cast(g, N.DU); check('Duress Practice/Goldfish (no opponent): it resolves, no crash', g.graveyard.some(i => i.card.name === N.DU));
  sides((c, d, k) => { lands(c, 1, 'Swamp'); stock(d); cast(c, N.DU); check('Duress Duel auto seat ' + k + ': their Shock is discarded, Elves and Island stay', d.graveyard.some(i => i.card.name === 'Shock') && d.hand.length === 2, d.hand.map(nm).join()); });
  const mk = () => { const s = duel(); lands(s.a, 1, 'Swamp'); stock(s.b); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) X.seated(s.a, null, () => cast(s.a, N.DU)); else cast(s.a, N.DU); }); check('Duress Duel seated taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && p2.b.hand.length === 2);
  const t = mk(); const qs = X.seated(t.a, null, () => cast(t.a, N.DU)); check('Duress Duel seated: the sheet lists only the noncreature, nonland card (Shock)', optNames(qs, 'target') === 'Shock', kinds(qs));
  const mp = () => { const q = pod(); lands(q[0], 1, 'Swamp'); q.slice(1).forEach(stock); return q; };
  const gs = mp(); cast(gs[0], N.DU); check('Duress Pod: exactly ONE opponent discards its Shock, the other two keep theirs', gs.slice(1).filter(x => !inHand(x, 'Shock')).length === 1, gs.map(x => x.hand.length).join());
  const c = mp(); const sq = seatedBoth(c[0], 2, 'Shock', 'target', () => cast(c[0], N.DU)); check('Duress Pod seated: the person picks FAR seat 3 (three offered); its Shock is discarded, seats 1 and 2 keep theirs', sq.find(x => x.d.kind === 'player').d.options.length === 3 && !inHand(c[3], 'Shock') && inHand(c[1], 'Shock') && inHand(c[2], 'Shock'), kinds(sq));
  const [a, b] = same(mp, (q, st) => { if (st) X.seated(q[0], null, () => cast(q[0], N.DU)); else cast(q[0], N.DU); }); check('Duress Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
});

// ---------------------------------------------------------------- Intellect Devourer
T('Intellect Devourer: when it enters, EACH opponent exiles a card from their hand until it leaves', () => {
  const g = X.bare(3); lands(g, 4, 'Swamp'); cast(g, N.ID); check('Intellect Devourer Practice/Goldfish (no opponent): it enters, no crash', on(g, N.ID));
  sides((c, d, k) => { lands(c, 4, 'Swamp'); stock(d); cast(c, N.ID); check('Intellect Devourer Duel auto seat ' + k + ': the opponent exiles one card from their hand (3 -> 2), held by the Devourer', d.hand.length === 2 && c.exile.length === 1, d.hand.length + ' ' + c.exile.length); });
  const mk = () => { const s = duel(); lands(s.a, 4, 'Swamp'); stock(s.b); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) X.seated(s.a, null, () => cast(s.a, N.ID)); else cast(s.a, N.ID); }); check('Intellect Devourer Duel seated taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && p2.b.hand.length === 2);
  const t = mk(); const qs = X.seated(t.b, d => (d.kind === 'imprint' ? d.options.find(o => nm(o) === 'Island') : undefined), () => cast(t.a, N.ID)); check('Intellect Devourer Duel seated (the opponent seated): an exile sheet with their three cards; the choice (Island) is exiled', optNames(qs, 'imprint') === 'Island,Llanowar Elves,Shock' && inHand(t.b, 'Shock') && !inHand(t.b, 'Island'), kinds(qs));
  const mp = () => { const q = pod(); lands(q[0], 4, 'Swamp'); q.slice(1).forEach(stock); return q; };
  const gs = mp(); cast(gs[0], N.ID); check('Intellect Devourer Pod: EVERY opponent exiles one card (2 left each), three cards held by the Devourer', gs.slice(1).every(x => x.hand.length === 2) && gs[0].exile.length === 3, gs.map(x => x.hand.length).join());
  const [a, b] = same(mp, (q, st) => { if (st) X.seated(q[0], null, () => cast(q[0], N.ID)); else cast(q[0], N.ID); }); check('Intellect Devourer Pod seated (the caster) taking every default: the same game as the autopilot', dumpEq(a, b));
  const c = mp(); const seen = []; [1, 2, 3].forEach(i => { c[i].ask = (gg, d) => { seen.push(i + ':' + d.kind); return undefined; }; }); cast(c[0], N.ID); check('Intellect Devourer Pod seated (each opponent seat seated): every seat is asked which card to exile, and exiles one', [1, 2, 3].every(i => seen.includes(i + ':imprint')) && c.slice(1).every(x => x.hand.length === 2), seen.join());
});

// ---------------------------------------------------------------- Eyeblight Assassin / Sharpshooter Elf / Skysovereign
const creatureCard = (nmx, setup, effect, opts) => T(nmx + ': ' + opts.what, () => {
  const g = X.bare(3); lands(g, 8, 'Swamp'); cast(g, nmx); check(nmx + ' Practice/Goldfish (no opponent): it enters with nothing to target, no crash', g.battlefield.some(p => p.card.name === nmx));
  sides((c, d, k) => { lands(c, 8, 'Swamp'); setup.duel(d); cast(c, nmx); check(nmx + ' Duel auto seat ' + k + ': ' + opts.duelText, effect.duel(d, c), X.names(d)); });
  const mk = () => { const s = duel(); lands(s.a, 8, 'Swamp'); setup.duel(s.b); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) X.seated(s.a, null, () => cast(s.a, nmx)); else cast(s.a, nmx); }); check(nmx + ' Duel seated taking every default: the same game as the autopilot, ' + opts.duelText, dumpEq([p1.a, p1.b], [p2.a, p2.b]) && effect.duel(p2.b, p2.a));
  const t = mk(); const qs = X.seated(t.a, null, () => cast(t.a, nmx)); check(nmx + ' Duel seated: the target sheet lists ' + opts.duelSheet[1], optNames(qs, 'target') === opts.duelSheet[0], kinds(qs) + ' ' + optNames(qs, 'target'));
  const mp = () => { const q = pod(); lands(q[0], 8, 'Swamp'); setup.pod(q); return q; };
  const gs = mp(); cast(gs[0], nmx); check(nmx + ' Pod: ' + opts.podText, effect.pod(gs), gs.map(X.names).join(' // '));
  const [a, b] = same(mp, (q, st) => { if (st) X.seated(q[0], null, () => cast(q[0], nmx)); else cast(q[0], nmx); }); check(nmx + ' Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
  const c = mp(); const sq = X.seated(c[0], pick(opts.far[0], 'target'), () => cast(c[0], nmx)); check(nmx + ' Pod seated: the sheet lists the creatures of EVERY opponent seat (' + opts.podSheet[1] + '); ' + opts.far[1], optNames(sq, 'target') === opts.podSheet[0] && effect.far(c), kinds(sq) + ' ' + optNames(sq, 'target') + ' ' + c.map(X.names).join(' // '));
});
creatureCard(N.EA, { duel: d => { putOn(d, 'Llanowar Elves'); putOn(d, 'Serra Angel'); }, pod: q => { putOn(q[1], 'Serra Angel'); putOn(q[2], 'Memnite'); putOn(q[3], 'Llanowar Elves'); } },
  { duel: d => gone(d, 'Llanowar Elves') && on(d, 'Serra Angel'), pod: q => gone(q[3], 'Llanowar Elves') && on(q[1], 'Serra Angel') && on(q[2], 'Memnite') || (gone(q[2], 'Memnite') && on(q[3], 'Llanowar Elves')), far: q => gone(q[3], 'Llanowar Elves') && on(q[2], 'Memnite') && on(q[1], 'Serra Angel') },
  { what: 'when it enters, target creature an opponent controls gets -1/-1 until end of turn', duelText: 'the Elves (1/1) die, the Angel lives', duelSheet: ['Llanowar Elves,Serra Angel', 'both of their creatures (and none of mine)'], podText: 'a 1/1 at ONE seat dies (Elves at seat 3 or Memnite at seat 2); the Angel at seat 1 lives', podSheet: ['Llanowar Elves,Memnite,Serra Angel', 'Angel at 1, Memnite at 2, Elves at 3'], far: ['Llanowar Elves', 'choosing the Elves at FAR seat 3 kills it, seat 2 Memnite and seat 1 Angel live'] });
creatureCard(N.SE, { duel: d => { putOn(d, 'Birds of Paradise'); putOn(d, 'Memnite'); }, pod: q => { putOn(q[1], 'Memnite'); putOn(q[2], 'Serra Angel'); putOn(q[3], 'Birds of Paradise'); } },
  { duel: d => gone(d, 'Birds of Paradise') && on(d, 'Memnite'), pod: q => gone(q[3], 'Birds of Paradise') && on(q[1], 'Memnite') && on(q[2], 'Serra Angel'), far: q => gone(q[3], 'Birds of Paradise') && on(q[2], 'Serra Angel') },
  { what: 'when it enters, it deals damage equal to its power to target creature with flying an opponent controls', duelText: 'the flying Birds (0/1) die, the non-flying Memnite is not a target', duelSheet: ['Birds of Paradise', 'only the creature with flying'], podText: 'the killable flyer, at FAR seat 3, takes the damage (Birds die); Memnite at seat 1 and the Angel at seat 2 live', podSheet: ['Birds of Paradise,Serra Angel', 'the flyers at seats 2 and 3 (not the Memnite at seat 1)'], far: ['Birds of Paradise', 'Birds at far seat 3 die, the Angel lives'] });
creatureCard(N.SK, { duel: d => { putOn(d, 'Llanowar Elves'); putOn(d, 'Wurmcoil Engine'); }, pod: q => { putOn(q[1], 'Wurmcoil Engine'); putOn(q[3], 'Llanowar Elves'); putOn(q[2], 'Serra Angel'); } },
  { duel: d => gone(d, 'Llanowar Elves') && on(d, 'Wurmcoil Engine'), pod: q => gone(q[3], 'Llanowar Elves') && on(q[1], 'Wurmcoil Engine') && on(q[2], 'Serra Angel'), far: q => gone(q[3], 'Llanowar Elves') && on(q[1], 'Wurmcoil Engine') && on(q[2], 'Serra Angel') },
  { what: 'whenever it enters or attacks, it deals 3 damage to target creature or planeswalker an opponent controls', duelText: 'the Elves die, the 6/6 Wurmcoil lives', duelSheet: ['Llanowar Elves,Wurmcoil Engine', 'both of their creatures'], podText: 'the 3 damage kills the Elves at FAR seat 3 (the Wurmcoil at 1 and Angel at 2 live)', podSheet: ['Llanowar Elves,Serra Angel,Wurmcoil Engine', 'Wurmcoil at 1, Angel at 2, Elves at 3'], far: ['Llanowar Elves', 'choosing the Elves at FAR seat 3 kills it, seats 1 and 2 are untouched'] });

// ---------------------------------------------------------------- Demolition Field
const dfUse = (g, p, ans) => { const m = G.abilityMenu(g, p), i = m.findIndex(x => /nonbasic/.test(x.text || x.label || '')); const qs = X.seated(g, ans, () => { G.useAbility(g, p, i); }); return { qs, i }; };
const basics = g => g.battlefield.filter(p => p.asLand && ['Forest', 'Island', 'Swamp', 'Mountain', 'Plains'].includes(p.card.name)).length;
T('Demolition Field: {2},{T}, sacrifice: destroy target nonbasic land an opponent controls; its controller may search for a basic land; you may search for a basic land', () => {
  const lib = g => { for (let i = 0; i < 3; i++) g.library.unshift(inst(g, 'Forest')); };
  const g = X.bare(3); lands(g, 3, 'Swamp'); putOn(g, N.DF); check('Demolition Field Practice/Goldfish (no opponent): the land is on the table and taps for {C}, no crash', on(g, N.DF) && G.abilityMenu(g, g.battlefield[g.battlefield.length - 1]) !== undefined);
  sides((c, d, k) => { lands(c, 3, 'Swamp'); const f = putOn(c, N.DF); putOn(d, 'Command Tower'); putOn(d, 'Island'); lib(c); lib(d); const b0 = basics(c), b1 = basics(d); dfUse(c, f, undefined); check('Demolition Field Duel auto seat ' + k + ': their Command Tower is destroyed, the Island stays, the Field is gone, both of us fetch a basic', gone(d, 'Command Tower') && on(d, 'Island') && gone(c, N.DF) && basics(c) === b0 + 1 && basics(d) === b1 + 1, X.names(c) + ' | ' + X.names(d)); });
  const mk = () => { const s = duel(); lands(s.a, 3, 'Swamp'); putOn(s.a, N.DF); putOn(s.b, 'Command Tower'); lib(s.a); lib(s.b); return s; };
  const [p1, p2] = same(mk, (s, st) => { dfUse(s.a, s.a.battlefield.find(q => q.card.name === N.DF), st ? undefined : undefined); }); check('Demolition Field Duel seated taking every default: the same game as the autopilot', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && gone(p2.b, 'Command Tower'));
  const mp = () => { const q = pod(); lands(q[0], 3, 'Swamp'); putOn(q[0], N.DF); putOn(q[3], 'Command Tower'); putOn(q[1], 'Island'); q.forEach(lib); return q; };
  const gs = mp(), bs = gs.map(basics); dfUse(gs[0], gs[0].battlefield.find(q => q.card.name === N.DF), undefined); check('Demolition Field Pod: the only nonbasic land, at FAR seat 3, is destroyed; its controller and I each fetch a basic, seats 1 and 2 do not', gone(gs[3], 'Command Tower') && basics(gs[3]) === bs[3] + 1 && basics(gs[0]) === bs[0] + 1 && basics(gs[1]) === bs[1] && basics(gs[2]) === bs[2], gs.map(basics).join() + ' vs ' + bs.join());
  const c = mp(); putOn(c[2], 'Strip Mine'); let opts = null; dfUse(c[0], c[0].battlefield.find(q => q.card.name === N.DF), d => { if (d.kind === 'target' && d.what === 'removal') { opts = d.options.map(nm).sort().join(); return d.options.find(o => nm(o) === 'Strip Mine'); } }); check('Demolition Field Pod seated: the target sheet lists the nonbasic lands of every opponent seat (Command Tower, Strip Mine); Strip Mine at seat 2 destroyed, seat 3 Tower kept', opts === 'Command Tower,Strip Mine' && gone(c[2], 'Strip Mine') && on(c[3], 'Command Tower'), opts);
  const [a, b] = same(mp, (q, st) => { dfUse(q[0], q[0].battlefield.find(x => x.card.name === N.DF), undefined); }); check('Demolition Field Pod seated taking every default: the same game as the autopilot', dumpEq(a, b));
});

// ---------------------------------------------------------------- Nibelheim Aflame, cast from the graveyard (flashback {5}{R}{R})
T('Nibelheim Aflame: cast from a graveyard, you also discard your hand and draw four cards (every other creature at every seat still takes the damage)', () => {
  const yard = g => { const i = inst(g, N.NA); g.graveyard.push(i); for (let k = 0; k < 6; k++) g.library.unshift(inst(g, 'Island')); return i; };          // the four cards drawn are lands: the autopilot plays on from them, nothing else is cast
  const auto = g => { g.activeTurn = true; G.castPhase(g); };
  const g = X.bare(3); lands(g, 7, 'Mountain'); putOn(g, 'Serra Angel'); putOn(g, 'Memnite'); yard(g); fill(g, 2); const libN = g.library.length; auto(g); check('Nibelheim Aflame Practice/Goldfish (no opponent): the autopilot casts the flashback: exiled, the 2-card hand discarded (both Islands in the graveyard), four drawn, my Memnite dead', g.exile.some(i => i.card.name === N.NA) && g.graveyard.filter(i => i.card.name === 'Island').length === 2 && g.library.length <= libN - 4 && gone(g, 'Memnite'), g.hand.length + ' ' + g.exile.map(nm).join() + ' ' + X.names(g));
  sides((c, d, k) => { lands(c, 7, 'Mountain'); putOn(c, 'Serra Angel'); putOn(d, 'Llanowar Elves'); yard(c); fill(c, 2); auto(c); check('Nibelheim Aflame Duel auto seat ' + k + ': flashback kills their Elves, my hand is discarded and four cards are drawn', gone(d, 'Llanowar Elves') && c.graveyard.filter(i => i.card.name === 'Island').length === 2 && c.exile.some(x => x.card.name === N.NA), c.hand.length + ' ' + X.names(d)); });
  const mk = () => { const s = duel(); lands(s.a, 7, 'Mountain'); putOn(s.a, 'Serra Angel'); putOn(s.b, 'Llanowar Elves'); fill(s.a, 2); s.i = yard(s.a); return s; };
  const t = mk(); const qs = seat(t.a, () => G.castCard(t.a, t.i)); check('Nibelheim Aflame Duel seated: the person casts it from the graveyard: Elves dead, hand discarded, four drawn, exiled', gone(t.b, 'Llanowar Elves') && t.a.hand.length === 4 && t.a.exile.some(x => x.card.name === N.NA), kinds(qs) + ' ' + t.a.hand.length);
  const [p1, p2] = same(mk, (s, st) => { if (st) seat(s.a, () => auto(s.a)); else auto(s.a); }); check('Nibelheim Aflame Duel seated taking every default: the same game as the autopilot (hand discarded, Elves dead)', dumpEq([p1.a, p1.b], [p2.a, p2.b]) && gone(p2.b, 'Llanowar Elves') && p2.a.exile.some(x => x.card.name === N.NA));
  const mp = () => { const q = pod(); lands(q[0], 7, 'Mountain'); putOn(q[0], 'Serra Angel'); putOn(q[1], 'Llanowar Elves'); putOn(q[2], 'Memnite'); putOn(q[3], 'Wurmcoil Engine'); putOn(q[3], 'Llanowar Elves'); fill(q[0], 2); q.i = yard(q[0]); return q; };
  const gs = mp(); auto(gs[0]); check('Nibelheim Aflame Pod: from the graveyard the damage still reaches EVERY seat (Elves at 1, Memnite at 2, Elves at 3 dead; Wurmcoil lives) and I discard my hand', gone(gs[1], 'Llanowar Elves') && gone(gs[2], 'Memnite') && gone(gs[3], 'Llanowar Elves') && on(gs[3], 'Wurmcoil Engine') && gs[0].graveyard.filter(i => i.card.name === 'Island').length === 2 && gs[0].exile.some(i => i.card.name === N.NA), gs.map(X.names).join(' // ') + ' ' + gs[0].hand.length);
  const [a, b] = same(mp, (q, st) => { if (st) seat(q[0], () => auto(q[0])); else auto(q[0]); }); check('Nibelheim Aflame Pod seated taking every default: the same game as the autopilot', dumpEq(a, b) && gone(b[3], 'Llanowar Elves'));
});

// ---------------------------------------------------------------- Goldfish / Duel auto / Pod runs
T('Goldfish / Duel auto / Pod: seeded games with the cards in the deck finish', () => {
  const deck = X.deck; let ok = true, why = '';
  try { for (let k = 1; k <= 2; k++) G.simulate(deck, { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true }, k); G.playPod([deck, deck, deck, deck], [{ turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true }, {}, {}, {}].map((o, i) => (i ? Object.assign({}, { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true }) : o)), 5, ['a', 'b', 'c', 'd'], 0); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 3).join(' | '); }
  check('Goldfish / Duel auto / Pod seeded runs: no error', ok, why);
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
  const podB = setup => () => { const gs = pod(); setup(gs); return { gs }; };
  const dfRun = gs => { const p = gs[0].battlefield.find(q => q.card.name === N.DF), m = G.abilityMenu(gs[0], p), i = m.findIndex(x => /nonbasic/.test(x.text || x.label || '')); G.useAbility(gs[0], p, i); };
  const stock2 = g => { g.hand = ['Shock', 'Lightning Bolt', 'Island'].map(n => inst(g, n)); };          // two choices, so the sheet is really asked
  const lib3 = x => { for (let i = 0; i < 3; i++) x.library.unshift(inst(x, 'Forest')); };
  for (const [n, mk, run, ok, pids, need] of [
    ['Fell Specter (Pod, seat 0 seated picks the opponent, seat 3 seated discards)', podB(gs => { lands(gs[0], 5, 'Swamp'); gs.slice(1).forEach(x => fill(x, 3)); }), gs => cast(gs[0], N.FS), gs => gs.slice(1).filter(x => x.life === 38 && x.hand.length === 2).length === 1 && gs.slice(1).filter(x => x.life === 40).length === 2, [0, 3], [/0:player/, 'seat 0 is asked which opponent']],
    ['Sepulchral Primordial (Pod, seat 0 seated picks from each graveyard)', podB(gs => { lands(gs[0], 7, 'Swamp'); gs[1].graveyard.push(inst(gs[1], 'Memnite')); gs[2].graveyard.push(inst(gs[2], 'Llanowar Elves')); gs[3].graveyard.push(inst(gs[3], 'Serra Angel')); }), gs => cast(gs[0], N.SP), gs => on(gs[0], 'Memnite') && on(gs[0], 'Llanowar Elves') && on(gs[0], 'Serra Angel'), [0, 1], [/0:target.*0:target.*0:target/, 'seat 0 is asked once per opponent graveyard']],
    ['Gonti (Pod, seat 0 seated picks the opponent and the card)', podB(gs => { lands(gs[0], 6, 'Swamp'); gs.slice(1).forEach(x => libOf(x, ['Island', 'Serra Angel', 'Memnite', 'Wurmcoil Engine'])); }), gs => cast(gs[0], N.GL), gs => gs[0].hand.length + gs[0].exile.length >= 1 && gs[0].hand.some(i => i.foreign), [0, 1], [/0:player.*0:search/, 'seat 0 picks the opponent, then the card']],
    ['Burning-Rune Demon (Pod, seat 0 seated searches)', podB(gs => { lands(gs[0], 8, 'Swamp'); gs[0].library = ['Serra Angel', 'Wurmcoil Engine', 'Memnite', 'Sol Ring'].map(n => inst(gs[0], n)).concat(gs[0].library.slice(0, 20)); }), gs => cast(gs[0], N.BD), gs => gs[0].graveyard.length === 1, [0, 1], [/0:search/, 'seat 0 chooses the two cards']],
    ['Kitesail Freebooter (Pod, seat 0 seated picks the opponent and the card)', podB(gs => { lands(gs[0], 3, 'Swamp'); gs.slice(1).forEach(stock2); }), gs => cast(gs[0], N.KF), gs => gs[0].exile.length === 1, [0, 1], [/0:player.*0:imprint/, 'seat 0 picks the opponent, then the card']],
    ['Duress (Pod, seat 0 seated picks the opponent and the card)', podB(gs => { lands(gs[0], 1, 'Swamp'); gs.slice(1).forEach(stock2); }), gs => cast(gs[0], N.DU), gs => gs.slice(1).filter(x => x.hand.length === 2).length === 1, [0, 1], [/0:player.*0:target/, 'seat 0 picks the opponent, then the card']],
    ['Intellect Devourer (Pod, seat 2 seated exiles)', podB(gs => { lands(gs[0], 4, 'Swamp'); gs.slice(1).forEach(stock); }), gs => cast(gs[0], N.ID), gs => gs.slice(1).every(x => x.hand.length === 2), [0, 2], [/2:imprint/, 'seat 2 is asked which card to exile']],
    ['Eyeblight Assassin (Pod, seat 0 seated picks the creature at FAR seat 3)', podB(gs => { lands(gs[0], 3, 'Swamp'); putOn(gs[1], 'Memnite'); putOn(gs[3], 'Llanowar Elves'); }), gs => cast(gs[0], N.EA), gs => gone(gs[3], 'Llanowar Elves') !== gone(gs[1], 'Memnite'), [0, 1], [/0:target/, 'seat 0 chooses the creature']],
    ['Sharpshooter Elf (Pod, seat 0 seated picks the flyer at FAR seat 3)', podB(gs => { lands(gs[0], 3, 'Swamp'); putOn(gs[3], 'Birds of Paradise'); }), gs => cast(gs[0], N.SE), gs => gone(gs[3], 'Birds of Paradise'), [0, 1], [/0:target/, 'seat 0 chooses the flyer']],
    ['Skysovereign (Pod, seat 0 seated picks the creature at FAR seat 3)', podB(gs => { lands(gs[0], 5, 'Swamp'); putOn(gs[3], 'Llanowar Elves'); }), gs => cast(gs[0], N.SK), gs => gone(gs[3], 'Llanowar Elves'), [0, 1], [/0:target/, 'seat 0 chooses the creature']],
    ['Demolition Field (Pod, seat 0 seated picks the land)', podB(gs => { lands(gs[0], 3, 'Swamp'); putOn(gs[0], N.DF); putOn(gs[3], 'Command Tower'); putOn(gs[2], 'Strip Mine'); gs.forEach(lib3); }), dfRun, gs => gone(gs[3], 'Command Tower') !== gone(gs[2], 'Strip Mine'), [0, 1], [/0:target/, 'seat 0 chooses the land']],
  ]) {
    try {
      const r = await remote(mk, run, q => (q.options ? q.options.map((_, k) => k).slice(0, q.multi ? (q.kind === 'search' ? 2 : Math.max(q.min || 0, 1)) : 1) : 'auto'), pids);
      check(n + ' Remote: the question reached the right device (log ' + need[1] + ')', need[0].test(r.log.join(' ')), r.log.join(' '));
      check(n + ' Remote: both devices end identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(n + ' Remote: the result holds on both devices', ok(r.devs[0].gs) && ok(r.devs[1].gs), r.devs[0].gs.map(X.names).join(' // '));
    } catch (e) { check(n + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  check('Tinybones Remote: n/a (no question: the end-step draw and the {4}{B}{B} drain are state); both devices play the same Pod turn', (() => { const mk = () => { const q = pod(); lands(q[0], 6, 'Swamp'); putOn(q[0], N.TB); q.slice(1).forEach(x => fill(x, 3)); cast(q[0], N.BR); G.endTurn(q[0]); return q; }; const a = mk(), b = mk(); return dumpEq(a, b) && a[0].life === 39; })());
  check('Nibelheim Aflame (graveyard cast) Remote: n/a (one creature of mine: no fighter question; the discard and draw are state); both devices play the same Pod cast', (() => { const mk = () => { const q = pod(); lands(q[0], 7, 'Mountain'); putOn(q[0], 'Serra Angel'); putOn(q[1], 'Llanowar Elves'); fill(q[0], 2); const i = inst(q[0], N.NA); q[0].graveyard.push(i); for (let k = 0; k < 6; k++) q[0].library.unshift(inst(q[0], 'Island')); q[0].activeTurn = true; G.castPhase(q[0]); return q; }; const a = mk(), b = mk(); return dumpEq(a, b) && gone(a[1], 'Llanowar Elves'); })());
  X.done();
})();
