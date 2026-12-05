// TEACH-423 (issue #423): Esika, God of the Tree // The Prismatic Bridge (a modal double-faced card).
// Lines: front "Vigilance"; "{T}: Add one mana of any color."; "Other legendary creatures you control have vigilance and '{T}: Add one mana of any color.'";
//        back "At the beginning of your upkeep, reveal cards from the top of your library until you reveal a creature or planeswalker card. Put that card onto the
//        battlefield and the rest on the bottom of your library in a random order."; and the choice of WHICH FACE to cast (chosen as the card is cast: CR 712.12).
// Every line is played in every mode, one labelled check per mode ('Esika, God of the Tree [Practice|Goldfish|Duel auto|Duel seated|Pod|Remote]: ...', printed under VERBOSE=1).
// The face is chosen as the card is cast, not at resolution; the Bridge's trigger resolves in its controller's upkeep only and has no target.
const ESIKA = 'Esika, God of the Tree // The Prismatic Bridge', CARD = 'Esika, God of the Tree';
const X = require('./ct51-lib.js')([ESIKA, 'Kenrith, the Returned King', 'Jace, the Mind Sculptor', 'Serra Angel', 'Memnite', 'Lightning Bolt', 'Command Tower', 'Plains', 'Island', 'Swamp', 'Mountain', 'Forest']);
const { G, D, check, T, inst, putOn } = X;
const lands = (g, ns) => ns.forEach(n => putOn(g, n));
const WUBRG = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Forest'], GGG = ['Forest', 'Forest', 'Plains'];
const nm = o => (o && (o.name || (o.card && o.card.name))) || String(o);
const names = g => g.battlefield.map(p => p.card.name);
const onBf = (g, n) => g.battlefield.find(p => p.card.name === n);
const esikaIn = g => { const i = inst(g, ESIKA); g.hand.push(i); return i; };
const fresh = pid => X.bare(3 + (pid || 0));
const duelOf = actor => { const s = X.duel(); const gs = [s.a, s.b]; gs[actor].activeTurn = true; gs[1 - actor].activeTurn = false; return gs; };
const podOf = seat => { const gs = [0, 1, 2, 3].map(i => X.bare(3 + i)); G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6; x.activeTurn = i === seat; }); return gs; };
const castFront = (g, i) => { const ev = G.castCard(g, i) || []; try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); return ev; };
const castBack = (g, i) => { const ev = G.castBackFace(g, i) || []; try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); return ev; };
const sig = g => [g.hand.map(i => i.card.name).sort().join('+'), g.battlefield.map(p => p.card.name + (p.tapped ? 't' : '')).sort().join(','), g.graveyard.length, g.library.length].join('|');
const noCreature = g => g.library.filter(i => !i.card.a.isCreature && !i.card.a.isPlaneswalker);
const topLib = (g, ns) => { g.library = ns.map(n => inst(g, n)).concat(noCreature(g).slice(0, 12)); };
const bridgeOf = g => { const p = G.enter(g, { iid: g.nextIid++, card: X.by(ESIKA).a.backCard }, {}); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const cancelCast = (gs, seat, fn) => { gs.forEach(x => D.seat(x)); const before = D.dump(gs), seen = []; const r = D.resolveSync(gs, seat, g2 => fn(g2[seat]), q => { seen.push(q); if (q.kind === 'resolve' || q.kind === 'counter') return 'none'; return q.cancel ? 'cancel' : 'auto'; }); return { r, seen, same: D.dump(gs) === before, asked: seen.some(q => q.cancel) }; };
const lastN = (g, n) => g.library.slice(-n).map(c => c.card.name).sort().join();

// V: vigilance (own, and given to OTHER legendary creatures only)
const sceneVigil = g => { g.activeTurn = true; const e = putOn(g, ESIKA), k = putOn(g, 'Kenrith, the Returned King'), m = putOn(g, 'Memnite'); g.combatDone = false; const ev = G.combat(g); return { e, k, m, atk: ev.filter(x => x.type === 'attack').length }; };
// M: Esika taps for any one color: a {R} spell is cast off Esika alone
const sceneMana = g => { const e = putOn(g, ESIKA); const i = inst(g, 'Lightning Bolt'); g.hand.push(i); G.castCard(g, i); return { e, cast: g.graveyard.some(c => c.card.name === 'Lightning Bolt') }; };
// L: another legendary creature (Kenrith) taps for any color; a non-legend does not
const sceneLegend = g => { putOn(g, ESIKA); const k = putOn(g, 'Kenrith, the Returned King'); putOn(g, 'Memnite'); const units = G.allUnits(g); return { units, k, srcs: units.map(u => u.src && u.src.card && u.src.card.name) }; };
// B: the Bridge's upkeep trigger, run by the controller's beginTurn
const sceneBridge = (g, lib) => { g.activeTurn = true; const bridge = bridgeOf(g); topLib(g, lib); const before = g.library.length; G.beginTurn(g); return { bridge, before }; };

// ---- the lines (coverage) and the engine's pieces
T('coverage', () => {
  const c = X.by(ESIKA), bad = c.a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral');
  check(`${CARD} [coverage]: all four lines read ok (front 3, back 1), none partial`, !bad.length && c.a.coverage.length === 4, JSON.stringify(c.a.coverage.map(r => r.status)));
  const bk = c.a.backCard;
  check(`${CARD} [coverage]: the back face is a legendary enchantment with the upkeep trigger revealToBf (creature or planeswalker)`, !!bk && bk.a.isLegendary && bk.a.isEnchantment && bk.a.triggers.some(t => t.kinds.includes('upkeep') && t.fx.some(f => f.type === 'revealToBf' && f.types.includes('creature') && f.types.includes('planeswalker'))));
  check(`${CARD} [coverage]: the front is a 1/4 legendary creature with the any-color tap ability and the legend lord (vigilance + mana)`, c.a.isCreature && c.a.isLegendary && c.a.power === 1 && c.a.toughness === 4 && c.a.statics.legendManaT === true && c.a.statics.anthems.some(a => a.other && a.filter === 'legendary' && a.keywords.includes('vigilance')));
});

// ---- Practice
T(`${CARD} [Practice]`, () => {
  const g = fresh(), r = sceneVigil(g);
  check(`${CARD} [Practice]: vigilance - Esika and the legendary Kenrith attack and stay untapped, a Memnite taps`, r.atk >= 1 && !r.e.tapped && !r.k.tapped && r.m.tapped, `${r.e.tapped} ${r.k.tapped} ${r.m.tapped} attackEvents ${r.atk}`);
  check(`${CARD} [Practice]: the keyword is Esika's own and Kenrith's (static grant), Memnite has none`, G.hasKw(g, r.e, 'vigilance') && G.hasKw(g, r.k, 'vigilance') && !G.hasKw(g, r.m, 'vigilance'));
  const g2 = fresh(), m = sceneMana(g2);
  check(`${CARD} [Practice]: {T}: add one mana of any color - Esika alone pays for {R} Lightning Bolt (mana is automatic, no ability menu entry)`, m.cast && m.e.tapped && !G.abilityMenu(g2, m.e).length, `cast ${m.cast} tapped ${m.e.tapped}`);
  const sick = fresh(), es = G.enterWithTriggers(sick, inst(sick, ESIKA), {}, []); es.sick = true; es.tapped = false; const bolt = inst(sick, 'Lightning Bolt'); sick.hand.push(bolt); G.castCard(sick, bolt);
  check(`${CARD} [Practice]: a summoning-sick Esika cannot tap for mana (its {T} ability does not ignore summoning sickness)`, !sick.graveyard.some(c => c.card.name === 'Lightning Bolt') && !es.tapped, 'bolt cast: ' + sick.graveyard.some(c => c.card.name === 'Lightning Bolt'));
  const l = sceneLegend(fresh());
  check(`${CARD} [Practice]: other legendary creatures tap for any color - Kenrith is a source (all five colors), Memnite is not, Esika appears once`, l.srcs.filter(n => n === 'Kenrith, the Returned King').length === 1 && !l.srcs.includes('Memnite') && l.srcs.filter(n => /^Esika/.test(n)).length === 1 && l.units.length === 2 && [...l.units.find(u => u.src === l.k).colors].length === 5, l.srcs.join());
  const g4 = fresh(); putOn(g4, ESIKA); const sk = G.enterWithTriggers(g4, inst(g4, 'Kenrith, the Returned King'), {}, []); sk.sick = true; sk.tapped = false;
  check(`${CARD} [Practice]: a summoning-sick legend cannot tap for the granted mana (only Esika counts)`, G.allUnits(g4).length === 1, G.allUnits(g4).map(u => u.src && u.src.card.name).join());
  const g5 = fresh(); putOn(g5, 'Kenrith, the Returned King');
  check(`${CARD} [Practice]: without Esika Kenrith gives no any-color mana and has no vigilance`, G.allUnits(g5).length === 0 && !G.hasKw(g5, g5.battlefield[0], 'vigilance'));
  const g6 = fresh(); lands(g6, WUBRG); const i6 = esikaIn(g6), q = D.faceQuestion(g6, i6);
  check(`${CARD} [Practice]: the face question lists both faces when both can be paid for, front first as the starting pick`, !!q && !q.only && q.options.length === 2 && q.options[0].face === 0 && q.options[1].face === 1 && q.options[q.def[0]].face === 0 && /which face do you cast/.test(q.title), q && q.options.map(o => o.name).join(' | '));
  const g7 = fresh(); lands(g7, GGG); const q7 = D.faceQuestion(g7, esikaIn(g7));
  check(`${CARD} [Practice]: with only {1}{G}{G} payable only the front is offered (no illegal back face)`, !!q7 && q7.only && q7.options.length === 1 && q7.options[0].face === 0);
  const g8 = fresh(); lands(g8, WUBRG); castBack(g8, esikaIn(g8));
  check(`${CARD} [Practice]: casting the back face puts The Prismatic Bridge (not Esika) onto the battlefield for {W}{U}{B}{R}{G}`, !!onBf(g8, 'The Prismatic Bridge') && !names(g8).includes(ESIKA) && g8.battlefield.filter(p => p.asLand && p.tapped).length === 5 && !g8.hand.length, names(g8).join());
  const g9 = fresh(); lands(g9, WUBRG); castFront(g9, esikaIn(g9));
  check(`${CARD} [Practice]: casting the front face puts the 1/4 legendary creature onto the battlefield for {1}{G}{G}`, names(g9).includes(ESIKA) && g9.battlefield.filter(p => p.asLand && p.tapped).length === 3, names(g9).join());
  { const cmd = n => { const g = fresh(); lands(g, ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Forest', 'Forest'].slice(0, n)); const c = Object.assign({}, X.by(ESIKA), { commander: true }), i = { iid: g.nextIid++, card: c }; g.command.push(i); g.cmdrCasts[i.iid] = 1; return D.faceQuestion(g, i); }, q6 = cmd(6), q7 = cmd(7);
    check(`${CARD} [Practice]: as a commander cast a second time the back face costs {2} more: not offered with 6 lands, offered with 7 (the front {1}{G}{G}+{2} stays offered)`, q6 && q6.options.map(o => o.face).join() === '0' && q7 && q7.options.map(o => o.face).join() === '0,1', (q6 && q6.options.map(o => o.name).join('|')) + ' / ' + (q7 && q7.options.map(o => o.name).join('|'))); }
  const gb = fresh(), b = sceneBridge(gb, ['Island', 'Forest', 'Serra Angel', 'Plains']);
  check(`${CARD} [Practice]: The Prismatic Bridge's upkeep trigger reveals to the first creature (Serra Angel), puts it onto the battlefield and the two lands revealed with it go to the bottom`, !!onBf(gb, 'Serra Angel') && lastN(gb, 2) === 'Forest,Island', names(gb).join() + ' | bottom ' + lastN(gb, 3));
  const gp = fresh(); sceneBridge(gp, ['Island', 'Jace, the Mind Sculptor', 'Serra Angel']);
  check(`${CARD} [Practice]: a planeswalker also stops the reveal - Jace (not the later creature) enters, Island to the bottom`, !!onBf(gp, 'Jace, the Mind Sculptor') && !onBf(gp, 'Serra Angel') && lastN(gp, 1) === 'Island', names(gp).join());
  const gn = fresh(); gn.library = noCreature(gn).slice(0, 15); const nl = gn.library.length; gn.activeTurn = true; bridgeOf(gn); const hand0 = gn.hand.length; G.beginTurn(gn);
  check(`${CARD} [Practice]: a library with no creature or planeswalker reveals all of it, nothing enters, no card is lost (all go to the bottom; the draw takes one)`, gn.battlefield.length === 1 && gn.library.length + (gn.hand.length - hand0) === nl, `library ${gn.library.length} hand +${gn.hand.length - hand0} of ${nl}`);
});

// ---- Goldfish (the autopilot with no opponent, and G.simulate)
T(`${CARD} [Goldfish]`, () => {
  const g = fresh(); lands(g, GGG); esikaIn(g); g.activeTurn = true; G.playTurn(g);
  check(`${CARD} [Goldfish]: the autopilot casts the front for {1}{G}{G} when only that is payable`, names(g).includes(ESIKA), names(g).join());
  const g2 = fresh(); lands(g2, WUBRG); esikaIn(g2); g2.activeTurn = true; g2.opts.policy = Object.assign({}, g2.opts.policy, { faces: { [ESIKA]: 'back' } }); G.playTurn(g2);
  check(`${CARD} [Goldfish]: with the deck set to the back face and WUBRG payable the autopilot casts The Prismatic Bridge`, !!onBf(g2, 'The Prismatic Bridge') && !names(g2).includes(ESIKA), names(g2).join());
  const g3 = fresh(); sceneBridge(g3, ['Island', 'Memnite', 'Forest']);
  check(`${CARD} [Goldfish]: the Bridge's upkeep trigger runs in the goldfish (a Memnite is put onto the battlefield, no crash)`, !!onBf(g3, 'Memnite'), names(g3).join());
  let threw = 0, n = 0, err = ''; const d2 = G.buildDeck([X.by(ESIKA), X.by('Kenrith, the Returned King'), Object.assign({}, X.by('Forest'), { qty: 12 }), Object.assign({}, X.by('Plains'), { qty: 6 }), Object.assign({}, X.by('Island'), { qty: 6 }), Object.assign({}, X.by('Swamp'), { qty: 6 }), Object.assign({}, X.by('Mountain'), { qty: 6 }), X.by('Serra Angel'), X.by('Memnite')], []);
  for (const f of ['auto', 'front', 'back']) for (let s = 1; s <= 12; s++) { try { G.simulate(d2, { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true, policy: f === 'auto' ? {} : { faces: { [ESIKA]: f } } }, 300 + s); n++; } catch (e) { threw++; err = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); } }
  check(`${CARD} [Goldfish]: 36 G.simulate games with Esika in the deck (face auto/front/back) do not throw`, !threw && n === 36, err);
});

// ---- Duel auto (the autopilot in BOTH seats; the OPPONENT's Esika / Bridge does nothing for us)
for (const seat of [0, 1]) T(`${CARD} [Duel auto ${seat}]`, () => {
  const gs = duelOf(seat), g = gs[seat], o = gs[1 - seat], r = sceneVigil(g);
  check(`${CARD} [Duel auto ${seat}]: seat ${seat}'s legends keep vigilance in combat, the other seat's board is untouched`, !r.e.tapped && !r.k.tapped && r.m.tapped && !o.battlefield.length, `${r.e.tapped} ${r.k.tapped} ${r.m.tapped}`);
  const hs = duelOf(seat), me = hs[seat], foe = hs[1 - seat]; putOn(foe, ESIKA); putOn(foe, 'Kenrith, the Returned King'); const mine = putOn(me, 'Kenrith, the Returned King');
  check(`${CARD} [Duel auto ${seat}]: the OPPONENT's Esika gives our Kenrith no vigilance and no mana ('you control')`, !G.hasKw(me, mine, 'vigilance') && G.allUnits(me).length === 0 && G.allUnits(foe).length === 2, 'my units ' + G.allUnits(me).length);
  const cs = duelOf(seat); lands(cs[seat], GGG); esikaIn(cs[seat]); G.playTurn(cs[seat]);
  check(`${CARD} [Duel auto ${seat}]: seat ${seat}'s autopilot casts Esika in a linked match, the foe has nothing`, names(cs[seat]).includes(ESIKA) && !cs[1 - seat].battlefield.length, names(cs[seat]).join());
  const bs = duelOf(seat), bme = bs[seat], bfoe = bs[1 - seat]; bridgeOf(bfoe); const foeLib = bfoe.library.map(c => c.card.name).join(); topLib(bme, ['Plains', 'Serra Angel']); bme.activeTurn = true; G.beginTurn(bme);
  check(`${CARD} [Duel auto ${seat}]: the OPPONENT's Prismatic Bridge does not trigger in OUR upkeep (we get no creature, its library is untouched)`, !onBf(bme, 'Serra Angel') && !bfoe.battlefield.some(p => p.card.name === 'Serra Angel') && bfoe.library.map(c => c.card.name).join() === foeLib, names(bme).join() + ' | ' + names(bfoe).join());
  const own = duelOf(seat), og = own[seat], fl = own[1 - seat].library.map(c => c.card.name).join(); sceneBridge(og, ['Island', 'Serra Angel', 'Forest']);
  check(`${CARD} [Duel auto ${seat}]: seat ${seat}'s own Bridge puts the first creature onto ITS battlefield (the foe's library untouched)`, !!onBf(og, 'Serra Angel') && own[1 - seat].library.map(c => c.card.name).join() === fl && !own[1 - seat].battlefield.length, names(og).join());
});

// ---- Duel seated (a person: legal choices only, Cancel works incl. the face choice; every default == the autopilot's game)
T(`${CARD} [Duel seated]`, () => {
  const mk = () => { const gs = duelOf(0); lands(gs[0], WUBRG); const i = esikaIn(gs[0]); return { gs, g: gs[0], i }; };
  { const { g, i } = mk(), q = D.faceQuestion(g, i);
    check(`${CARD} [Duel seated]: the face sheet offers exactly the two payable faces (Esika front, The Prismatic Bridge back), the starting pick is the front`, q.options.map(o => o.name).join('|') === 'Esika, God of the Tree|The Prismatic Bridge' && q.options[q.def[0]].face === 0, q.options.map(o => o.name).join('|')); }
  { const { g, i } = mk(); g.battlefield.find(p => p.asLand && p.card.name === 'Plains').tapped = true; const q = D.faceQuestion(g, i);
    check(`${CARD} [Duel seated]: with the Plains tapped the Bridge is not offered (only the legal face, no question)`, !!q && q.only && q.options.length === 1 && q.options[0].face === 0, q && q.options.map(o => o.name).join('|')); }
  { const { g, i } = mk(); X.seated(g, d => (d.kind === 'pay' ? 'auto' : undefined), () => { castBack(g, i); });
    check(`${CARD} [Duel seated]: the person picks the back face - the Bridge enters, Esika does not, five lands are paid`, !!onBf(g, 'The Prismatic Bridge') && !names(g).includes(ESIKA) && g.battlefield.filter(p => p.asLand && p.tapped).length === 5, names(g).join()); }
  { const { gs, g, i } = mk(); putOn(g, 'Command Tower'); const c = cancelCast(gs, 0, g => G.castBackFace(g, g.hand.find(x => x.iid === i.iid)));
    check(`${CARD} [Duel seated]: Cancel on the payment sheet of the back face (a Command Tower makes the payment a real choice) backs out: nothing spent, Esika still in hand`, c.asked && c.r === D.CANCEL && c.same, c.seen.map(q => q.kind + (q.cancel ? '+cancel' : '')).join()); }
  { const { g, i } = mk(), before = sig(g), q = D.faceQuestion(g, i);
    check(`${CARD} [Duel seated]: Cancel on the face sheet is offered ('${q.cancel}') and casts nothing - the sheet only asks, the cast comes after the pick`, !!q.cancel && sig(g) === before && g.hand.includes(i), 'cancel: ' + q.cancel); }
  { const { gs, i } = mk(), c = cancelCast(gs, 0, g => G.castCard(g, g.hand.find(x => x.iid === i.iid)));
    check(`${CARD} [Duel seated]: Cancel on the front face's payment sheet backs out`, c.asked && c.r === D.CANCEL && c.same, c.seen.map(q => q.kind + (q.cancel ? '+cancel' : '')).join()); }
  { const play = seated => { const gs = duelOf(0); lands(gs[0], GGG); esikaIn(gs[0]); if (seated) X.seated(gs[0], null, () => { G.playTurn(gs[0]); }); else G.playTurn(gs[0]); return sig(gs[0]); }; const A = play(false), S = play(true);
    check(`${CARD} [Duel seated]: a person taking every default plays exactly the autopilot's game`, A === S, A + ' vs ' + S); }
  { const gs = duelOf(0), g = gs[0]; let L; const qs = X.seated(g, null, () => { L = sceneLegend(g); });
    check(`${CARD} [Duel seated]: the legend lord's mana reaches a person as ordinary any-color sources (Kenrith, Esika), no question to answer`, L.units.length === 2 && qs.length === 0, qs.map(x => x.d.kind).join()); }
  { const gs = duelOf(0), g = gs[0], k = putOn(g, 'Kenrith, the Returned King'); putOn(g, ESIKA); const bolt = inst(g, 'Lightning Bolt'); g.hand.push(bolt); X.seated(g, null, () => { G.castCard(g, bolt); });
    check(`${CARD} [Duel seated]: a person casts {R} Lightning Bolt with the granted mana (Kenrith or Esika taps)`, g.graveyard.some(c => c.card.name === 'Lightning Bolt') && (k.tapped || g.battlefield.some(p => /^Esika/.test(p.card.name) && p.tapped)), 'k tapped ' + k.tapped); }
  { const a = duelOf(0)[0], b = duelOf(0)[0]; sceneBridge(a, ['Island', 'Serra Angel', 'Forest']); X.seated(b, null, () => sceneBridge(b, ['Island', 'Serra Angel', 'Forest']));
    check(`${CARD} [Duel seated]: the Bridge's upkeep trigger needs no choice - a seated person gets the autopilot's board`, !!onBf(b, 'Serra Angel') && sig(a) === sig(b), sig(a) + ' vs ' + sig(b)); }
});

// ---- Pod (4 players: seats 0 and 3, every opponent untouched; a seated person in a pod)
T(`${CARD} [Pod]`, () => {
  for (const seat of [0, 3]) {
    const gs = podOf(seat), g = gs[seat], r = sceneVigil(g);
    check(`${CARD} [Pod seat ${seat}]: vigilance at a 4-player table (Esika and Kenrith stay untapped, Memnite taps), no opponent's board touched`, !r.e.tapped && !r.k.tapped && r.m.tapped && gs.every((x, i) => i === seat || !x.battlefield.length), `${r.e.tapped} ${r.k.tapped} ${r.m.tapped}`);
    const ps = podOf(seat), mine = putOn(ps[seat], 'Kenrith, the Returned King'); ps.forEach((x, i) => { if (i !== seat) { putOn(x, ESIKA); putOn(x, 'Kenrith, the Returned King'); } });
    check(`${CARD} [Pod seat ${seat}]: the three OTHER seats' Esikas give our Kenrith nothing`, !G.hasKw(ps[seat], mine, 'vigilance') && G.allUnits(ps[seat]).length === 0 && ps.every((x, i) => i === seat || G.allUnits(x).length === 2), 'units ' + G.allUnits(ps[seat]).length);
    const bs = podOf(seat), bg = bs[seat], libs = bs.map(x => x.library.length); sceneBridge(bg, ['Island', 'Serra Angel', 'Forest']);
    check(`${CARD} [Pod seat ${seat}]: the Bridge's trigger fires in its controller's upkeep (Serra Angel enters), the three other libraries and boards are untouched`, !!onBf(bg, 'Serra Angel') && bs.every((x, i) => i === seat || (x.library.length === libs[i] && !x.battlefield.length)), names(bg).join());
    const cs = podOf(seat); lands(cs[seat], GGG); esikaIn(cs[seat]); G.playTurn(cs[seat]);
    check(`${CARD} [Pod seat ${seat}]: the autopilot casts Esika at the table; the other seats have nothing`, names(cs[seat]).includes(ESIKA) && cs.every((x, i) => i === seat || !x.battlefield.length), names(cs[seat]).join());
  }
  const ps = podOf(0), g = ps[0]; lands(g, WUBRG); const i = esikaIn(g), q = D.faceQuestion(g, i);
  X.seated(g, d => (d.kind === 'pay' ? 'auto' : undefined), () => { castBack(g, i); });
  check(`${CARD} [Pod seated]: a seated person in a pod is offered both faces, picks the back, and the Bridge enters (the three opponents unchanged)`, q.options.length === 2 && !!onBf(g, 'The Prismatic Bridge') && ps.slice(1).every(x => !x.battlefield.length), names(g).join());
  const qs = podOf(0), g2 = qs[0]; lands(g2, WUBRG); putOn(g2, 'Command Tower'); const i2 = esikaIn(g2), c2 = cancelCast(qs, 0, g => G.castBackFace(g, g.hand.find(x => x.iid === i2.iid)));
  check(`${CARD} [Pod seated]: Cancel on the back face's payment sheet at a pod backs out`, c2.asked && c2.r === D.CANCEL && c2.same, c2.seen.map(q => q.kind + (q.cancel ? '+cancel' : '')).join());
});

// ================= Remote: two devices; the face question is asked of the casting seat only, with its two legal faces, and both devices end identical
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1];
  const devs = pids.map(() => build());
  devs.forEach(d => d.gs.forEach(g => D.seat(g)));
  const wire = {}, waiting = {}; pids.forEach(p => { wire[p] = []; waiting[p] = null; });
  const log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = async (k) => { const me = pids[k], d = devs[k];
    const ask = async q => {
      if (k === 0) log.push(q.seat + ':' + q.kind + (q.what ? '/' + q.what : ''));
      if (q.seat === me) { const pick = answer(q, me); give(q.seat, { sig: q.sig, pick }); return pick; }
      const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || (q.kind + ' ' + a.sig + ' vs ' + q.sig); return 'auto'; } return a.pick; };
    return D.resolveSeats(d.gs, pids.filter(s => !d.gs[s].dead), gs => run(gs, d, ask), ask); };
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all(pids.map((p, k) => one(k))), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
const STACKQ = /^\d+:(resolve|counter|pay)\b/;
const RT = [];
for (const actor of [0, 1]) for (const face of [0, 1]) RT.push([`${CARD} [Remote] seat ${actor} face ${face}`, async () => {
  const seen = {};
  const build = () => { const gs = duelOf(actor); lands(gs[actor], WUBRG); esikaIn(gs[actor]); return { gs }; };
  const res = await remote(build, async (gs, d, ask) => {
    const g = gs[actor], i = g.hand[0], fq = D.faceQuestion(g, i), pick = await ask(fq), f = (pick === 'auto' || pick == null ? fq.options[fq.def[0]] : fq.options[pick]).face;
    return f === 1 ? G.castBackFace(g, i) : G.castCard(g, i); },
    (q) => { if (q.kind === 'face') { seen.face = q.options.map(nm); return q.options.findIndex(o => o.face === face); } return 'auto'; });
  const card = res.log.filter(x => !STACKQ.test(x)), g0 = res.devs[0].gs[actor], g1 = res.devs[1].gs[actor], want = face === 1 ? 'The Prismatic Bridge' : ESIKA;
  check(`${CARD} [Remote]: seat ${actor} (face ${face}) both devices identical, no desync, no hang`, res.same && !res.desync && !res.hang, (res.desync || (res.hang ? 'HANG' : '')) + ' ' + res.log.join(' '));
  check(`${CARD} [Remote]: seat ${actor} (face ${face}) the face question went to seat ${actor} only`, card.length > 0 && card.every(x => +x.split(':')[0] === actor), card.join(' '));
  check(`${CARD} [Remote]: seat ${actor} (face ${face}) asks the face question of that seat`, card.includes(actor + ':face'), card.join(' '));
  check(`${CARD} [Remote]: seat ${actor} (face ${face}) the question offers two legal choices (both faces payable)`, (seen.face || []).length === 2, (seen.face || []).join(' / ') + ' ' + card.join(' '));
  check(`${CARD} [Remote]: seat ${actor} (face ${face}) the chosen face is on the battlefield on BOTH devices (${want})`, !!onBf(g0, want) && !!onBf(g1, want) && names(g0).filter(n => /^Esika|Prismatic/.test(n)).length === 1, names(g0).join() + ' | ' + names(g1).join());
}]);
(async () => { for (const [n, fn] of RT) { try { await fn(); } catch (e) { check(n + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } } X.done(); })();
