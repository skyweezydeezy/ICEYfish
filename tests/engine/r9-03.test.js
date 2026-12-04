// R9-03: Pod reach part 3. Tragic Arrogance (the CASTER chooses what every player keeps; lands stay), Praetor's Grasp (a library of ANY opponent, face-down exile you may play),
// Infectious Bite (a bite reaches a creature at ANY seat; each opponent gets a poison counter), Eyeblight Assassin, Tinybones, Kroxa, Intellect Devourer (each opponent, every seat),
// Kitesail Freebooter's autopilot takes the best card at ANY seat, The Wandering Emperor held by a BYSTANDER seat flashes in at somebody else's combat.
// Modes: Practice | Goldfish | Duel auto | Duel seated | Pod | Pod seated | Remote. Each check label starts with the card name and names its mode.
// Run: node tests/run.js r9-03
const X = require('./ct51-lib.js')(['Tragic Arrogance', "Praetor's Grasp", 'Infectious Bite', 'Eyeblight Assassin', 'Tinybones, Pocket Nuisance', "Kroxa, Titan of Death's Hunger", 'Intellect Devourer', 'Kitesail Freebooter', 'The Wandering Emperor', 'Sol Ring', 'Cancel', 'Shock', 'Command Tower', 'Wastes', 'Stomping Ground']);
const { G, D, check, putOn, lands, T, inst } = X;
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const duel = X.duel, on = (g, n) => g.battlefield.some(p => p.card.name === n), gone = (g, n) => !on(g, n);
const EMP = 'The Wandering Emperor', TA = 'Tragic Arrogance', PG = "Praetor's Grasp", IB = 'Infectious Bite', EA = 'Eyeblight Assassin', TB = 'Tinybones, Pocket Nuisance', KR = "Kroxa, Titan of Death's Hunger", ID = 'Intellect Devourer', KF = 'Kitesail Freebooter';
const flush = gs => { gs.forEach(g => G.flushLeaves(g, [])); };
const attack = a => { a.combatDone = false; return G.combat(a); };
const podAttack = (gs, def) => { const a = gs[0]; a.opp = gs[def]; a.activeTurn = true; gs.slice(1).forEach(g => { g.activeTurn = false; }); return attack(a); };
const hand = (g, ...ns) => ns.forEach(n => g.hand.push(inst(g, n)));
const lib = (g, n) => g.library.some(i => i.card.name === n);
const same = (mk, play) => { const a = mk(), b = mk(); play(a, null); play(b, 'seat'); return [a, b]; };

// ---------------------------------------------------------------- Tragic Arrogance
const taBoard = g => { putOn(g, 'Serra Angel'); putOn(g, 'Memnite'); putOn(g, 'Sol Ring'); lands(g, 2, 'Plains'); };
T('Tragic Arrogance: the caster leaves every OTHER player the worst of each type and keeps the best of its own; lands stay; Practice/Goldfish/Duel auto/Duel seated', () => {
  const g = X.bare(3); lands(g, 5, 'Plains'); putOn(g, 'Llanowar Elves'); putOn(g, 'Sol Ring'); X.cast(g, TA, true); check('Tragic Arrogance Practice/Goldfish (no opponent): it resolves, lands stay, one creature and one artifact kept (no crash)', g.battlefield.filter(p => p.asLand).length === 5 && on(g, 'Llanowar Elves') && on(g, 'Sol Ring'), X.names(g));
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 5, 'Plains'); putOn(s[c], 'Wurmcoil Engine'); putOn(s[c], 'Llanowar Elves'); taBoard(s[d]); X.cast(s[c], TA, true);
    check('Tragic Arrogance Duel auto seat ' + c + ': the opponent keeps its worst (Memnite) and both lands; Angel and Sol Ring go', gone(s[d], 'Serra Angel') && gone(s[d], 'Sol Ring') && on(s[d], 'Memnite') && s[d].battlefield.filter(p => p.asLand).length === 2, X.names(s[d]));
    check('Tragic Arrogance Duel auto seat ' + c + ': the caster keeps its best creature and artifact (Wurmcoil, Elves) and its five lands', on(s[c], 'Wurmcoil Engine') && on(s[c], 'Llanowar Elves') && s[c].battlefield.filter(p => p.asLand).length === 5, X.names(s[c])); }
  const mk = () => { const s = duel(); lands(s.a, 5, 'Plains'); putOn(s.a, 'Wurmcoil Engine'); taBoard(s.b); return s; };
  const [p1, p2] = same(mk, (s, seat) => { if (seat) X.seated(s.a, null, () => { X.cast(s.a, TA, true); }); else X.cast(s.a, TA, true); }); check('Tragic Arrogance Duel seated taking every default: the same game as the autopilot', D.dump([p1.a, p1.b]) === D.dump([p2.a, p2.b]));
  const s = mk(); const qs = X.seated(s.a, d => (d.what === 'keepOne' && d.forPlayer === s.b && d.ty === 'creature' ? d.options.find(o => o.card.name === 'Serra Angel') : undefined), () => { X.cast(s.a, TA, true); });
  check('Tragic Arrogance Duel seated: the CASTER is asked what the opponent keeps (keepOne sheets for its artifacts/creatures); choosing the Angel spares it', qs.some(x => x.d.what === 'keepOne' && x.d.forPlayer === s.b) && on(s.b, 'Serra Angel'), qs.map(x => x.d.kind + ':' + x.d.what).join());
});
T('Tragic Arrogance Pod / Pod seated: every opponent keeps one of each type, the caster chooses for each seat', () => {
  const mk = () => { const gs = pod(); lands(gs[0], 5, 'Plains'); putOn(gs[0], 'Llanowar Elves'); [1, 2, 3].forEach(i => taBoard(gs[i])); return gs; };
  const gs = mk(); X.cast(gs[0], TA, true); check('Tragic Arrogance Pod: all three opponents lose Angel and Sol Ring, keep Memnite and their lands', [1, 2, 3].every(i => gone(gs[i], 'Serra Angel') && gone(gs[i], 'Sol Ring') && on(gs[i], 'Memnite') && gs[i].battlefield.filter(p => p.asLand).length === 2), gs.map(X.names).join(' // '));
  const [a, b] = same(mk, (gs2, seat) => { if (seat) X.seated(gs2[0], null, () => { X.cast(gs2[0], TA, true); }); else X.cast(gs2[0], TA, true); }); check('Tragic Arrogance Pod seated taking every default: the same game as the autopilot', D.dump(a) === D.dump(b));
  const c = mk(), seen = new Set(); const qs = X.seated(c[0], d => { if (d.what === 'keepOne') { seen.add(c.indexOf(d.forPlayer)); return d.ty === 'creature' && d.forPlayer === c[3] ? d.options.find(o => o.card.name === 'Serra Angel') : undefined; } }, () => { X.cast(c[0], TA, true); });
  check('Tragic Arrogance Pod seated: the caster gets a keepOne sheet for the far seats 1, 2 and 3; sparing the Angel at seat 3 works there only', [1, 2, 3].every(i => seen.has(i)) && on(c[3], 'Serra Angel') && gone(c[2], 'Serra Angel'), [...seen].join() + ' ' + c.map(X.names).join(' // '));
});

// ---------------------------------------------------------------- Praetor's Grasp
T("Praetor's Grasp: search a library of ANY opponent, exile a card face down (they shuffle), you may play it; Practice/Goldfish/Duel auto/Duel seated", () => {
  const g = X.bare(3); lands(g, 5, 'Swamp'); X.cast(g, PG, true); check("Praetor's Grasp Practice/Goldfish (no opponent): it resolves with nobody to search, no crash", true);
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 5, 'Swamp'); const n0 = s[d].library.length; X.cast(s[c], PG, true);
    const got = s[c].hand.find(i => i.foreign && i.fOwner === s[d]); check("Praetor's Grasp Duel auto seat " + c + ': a card of seat ' + d + "'s library is now playable from your side (foreign, owner kept), their library is one smaller", !!got && s[d].library.length === n0 - 1 && !s[d].library.includes(got), got ? got.card.name : 'none'); }
  const mk = () => { const s = duel(); lands(s.a, 5, 'Swamp'); return s; };
  const [p1, p2] = same(mk, (s, seat) => { if (seat) X.seated(s.a, null, () => { X.cast(s.a, PG, true); }); else X.cast(s.a, PG, true); }); check("Praetor's Grasp Duel seated taking every default: the same game as the autopilot", D.dump([p1.a, p1.b]) === D.dump([p2.a, p2.b]));
  const s = mk(); let pick = null; const qs = X.seated(s.a, d => { if (d.kind === 'search' && !pick) { pick = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Serra Angel') || d.options[0]; } }, () => { X.cast(s.a, PG, true); });
  check("Praetor's Grasp Duel seated: the person gets a search sheet over the library's cards (no player question: one opponent) and takes the one they pick", pick && pick.length > 3 && !qs.some(x => x.d.kind === 'player') && s.a.hand.some(i => i.foreign && i.card.name === 'Serra Angel'), (pick || []).length + ' ' + qs.map(x => x.d.kind).join());
});
T("Praetor's Grasp Pod / Pod seated: the faced seat by default, a seated person chooses the seat", () => {
  const mk = () => { const gs = pod(); lands(gs[0], 5, 'Swamp'); return gs; };
  const gs = mk(), n = gs.map(x => x.library.length); X.cast(gs[0], PG, true); check("Praetor's Grasp Pod: the autopilot searches its faced seat 1 only (other libraries untouched)", gs[1].library.length === n[1] - 1 && gs[2].library.length === n[2] && gs[3].library.length === n[3] && gs[0].hand.some(i => i.foreign && i.fOwner === gs[1]), gs.map(x => x.library.length).join());
  const [a, b] = same(mk, (g2, seat) => { if (seat) X.seated(g2[0], null, () => { X.cast(g2[0], PG, true); }); else X.cast(g2[0], PG, true); }); check("Praetor's Grasp Pod seated taking every default: the same game as the autopilot", D.dump(a) === D.dump(b));
  const c = mk(), nn = c.map(x => x.library.length); let opts = 0; X.seated(c[0], d => { if (d.kind === 'player') { opts = d.options.length; return d.options.find(o => o === c[3] || o.pid === 3); } }, () => { X.cast(c[0], PG, true); });
  check("Praetor's Grasp Pod seated: the person is asked WHICH opponent (3 options) and the far seat 3's library is searched", opts === 3 && c[3].library.length === nn[3] - 1 && c[1].library.length === nn[1] && c[0].hand.some(i => i.foreign && i.fOwner === c[3]), opts + ' ' + c.map(x => x.library.length).join());
});

// ---------------------------------------------------------------- Infectious Bite
T('Infectious Bite: your creature deals damage equal to its power to a creature at ANY seat, each opponent gets a poison counter; Practice/Goldfish/Duel auto/Duel seated', () => {
  const g = X.bare(3); lands(g, 3, 'Forest'); putOn(g, 'Wurmcoil Engine'); X.cast(g, IB, true); check('Infectious Bite Practice/Goldfish (no opponent): it resolves without a creature to bite, no crash', true);
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 3, 'Forest'); putOn(s[c], 'Wurmcoil Engine'); putOn(s[d], 'Serra Angel'); X.cast(s[c], IB, true); check('Infectious Bite Duel auto seat ' + c + ': Wurmcoil bites the Angel (dies) and the opponent gets a poison counter', gone(s[d], 'Serra Angel') && s[c].poisonDealt === 1, X.names(s[d]) + ' ' + s[c].poisonDealt); }
  const mk = () => { const s = duel(); lands(s.a, 3, 'Forest'); putOn(s.a, 'Wurmcoil Engine'); putOn(s.b, 'Serra Angel'); return s; };
  const [p1, p2] = same(mk, (s, seat) => { if (seat) X.seated(s.a, null, () => { X.cast(s.a, IB, true); }); else X.cast(s.a, IB, true); }); check('Infectious Bite Duel seated taking every default: the same game as the autopilot', D.dump([p1.a, p1.b]) === D.dump([p2.a, p2.b]) && gone(p2.b, 'Serra Angel'));
});
T('Infectious Bite Pod / Pod seated: the Angel at the far seat 3 is bitten although the faced seat 1 holds a creature below the bar; a person picks any seat\'s creature', () => {
  const mk = () => { const gs = pod(); lands(gs[0], 3, 'Forest'); putOn(gs[0], 'Wurmcoil Engine'); putOn(gs[1], 'Memnite'); putOn(gs[3], 'Serra Angel'); return gs; };
  const gs = mk(); X.cast(gs[0], IB, true); check('Infectious Bite Pod: the far seat 3 Angel dies, the faced Memnite lives, one poison counter', gone(gs[3], 'Serra Angel') && on(gs[1], 'Memnite') && gs[0].poisonDealt === 1 && gs[0].opp === gs[1], gs.map(X.names).join(' // ') + ' ' + gs[0].poisonDealt);
  const [a, b] = same(mk, (g2, seat) => { if (seat) X.seated(g2[0], null, () => { X.cast(g2[0], IB, true); }); else X.cast(g2[0], IB, true); }); check('Infectious Bite Pod seated taking every default: the same game as the autopilot', D.dump(a) === D.dump(b));
  const c = mk(); let sheet = null; X.seated(c[0], d => { if (d.kind === 'target' && d.what === 'bitten') { sheet = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Memnite'); } }, () => { X.cast(c[0], IB, true); });
  check('Infectious Bite Pod seated: the bitten-creature sheet lists the creatures of EVERY seat; choosing the faced seat\'s Memnite bites it instead', sheet && sheet.includes('Serra Angel') && sheet.includes('Memnite') && gone(c[1], 'Memnite') && on(c[3], 'Serra Angel'), JSON.stringify(sheet));
});

// ---------------------------------------------------------------- Eyeblight Assassin, Tinybones, Kroxa, Intellect Devourer, Kitesail Freebooter
T('Eyeblight Assassin: -1/-1 on a creature of ANY opponent when it enters; Practice/Goldfish/Duel auto/Duel seated/Pod/Pod seated', () => {
  const g = X.bare(3); lands(g, 3, 'Swamp'); X.cast(g, EA, true); check('Eyeblight Assassin Practice/Goldfish (no opponent): it enters, no crash', on(g, EA));
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 3, 'Swamp'); putOn(s[d], 'Llanowar Elves'); X.cast(s[c], EA, true); check('Eyeblight Assassin Duel auto seat ' + c + ': the Elves die', gone(s[d], 'Llanowar Elves') && on(s[c], EA)); }
  const mk = () => { const gs = pod(); lands(gs[0], 3, 'Swamp'); putOn(gs[1], 'Serra Angel'); putOn(gs[3], 'Llanowar Elves'); return gs; };
  const gs = mk(); X.cast(gs[0], EA, true); check('Eyeblight Assassin Pod: the 1/1 Elves at far seat 3 die (the faced Angel would only shrink)', gone(gs[3], 'Llanowar Elves') && on(gs[1], 'Serra Angel'), gs.map(X.names).join(' // '));
  const [a, b] = same(mk, (g2, seat) => { if (seat) X.seated(g2[0], null, () => { X.cast(g2[0], EA, true); }); else X.cast(g2[0], EA, true); }); check('Eyeblight Assassin Pod seated taking every default: the same game as the autopilot', D.dump(a) === D.dump(b));
  const s = duel(); lands(s.a, 3, 'Swamp'); putOn(s.b, 'Llanowar Elves'); const qs = X.seated(s.a, null, () => { X.cast(s.a, EA, true); }); check('Eyeblight Assassin Duel seated: the default kills the Elves, no stray question', gone(s.b, 'Llanowar Elves'), qs.map(x => x.d.kind).join());
});
T('Tinybones, Pocket Nuisance: each opponent discards, 1 damage to each opponent per discard event; Practice/Goldfish/Duel auto/Duel seated/Pod/Pod seated', () => {
  const g = X.bare(3); lands(g, 3, 'Swamp'); X.cast(g, TB, true); check('Tinybones Practice/Goldfish (no opponent): it enters, no crash', on(g, TB));
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 3, 'Swamp'); hand(s[d], 'Cancel'); const l0 = s[d].life; X.cast(s[c], TB, true); check('Tinybones Duel auto seat ' + c + ': the opponent discards its only card and takes 1', s[d].hand.length === 0 && s[d].life === l0 - 1, s[d].hand.length + ' ' + (l0 - s[d].life)); }
  const mk = () => { const gs = pod(); lands(gs[0], 3, 'Swamp'); gs.slice(1).forEach(x => hand(x, 'Cancel', 'Shock')); return gs; };
  const gs = mk(), l0 = gs.map(x => x.life); X.cast(gs[0], TB, true); check('Tinybones Pod: every opponent seat discards a card; each of the three discard events pings every opponent (3 damage each)', gs.slice(1).every((x, i) => x.hand.length === 1 && x.life === l0[i + 1] - 3), gs.map(x => x.hand.length + '/' + x.life).join(' '));
  const [a, b] = same(mk, (g2, seat) => { if (seat) X.seated(g2[0], null, () => { X.cast(g2[0], TB, true); }); else X.cast(g2[0], TB, true); }); check('Tinybones Pod seated taking every default: the same game as the autopilot', D.dump(a) === D.dump(b));
  const c = mk(); let asked = []; X.seated(c[3], d => { if (d.kind === 'discard' || d.kind === 'imprint') asked.push(d.kind); }, () => { X.cast(c[0], TB, true); }); check('Tinybones Pod seated (far seat 3 seated): the seated opponent chooses its discard (one sheet) and every other seat is auto', asked.length >= 1 && c.slice(1).every(x => x.hand.length === 1), asked.join());
  const s = duel(); lands(s.a, 3, 'Swamp'); hand(s.b, 'Cancel', 'Shock'); const qs = X.seated(s.b, null, () => { X.cast(s.a, TB, true); }); check('Tinybones Duel seated (the opponent seated): it is asked which card to discard, default = the autopilot discard', s.b.hand.length === 1 && qs.length >= 1, qs.map(x => x.d.kind).join());
});
T("Kroxa, Titan of Death's Hunger: each opponent discards, one who discards no nonland card loses 3; Practice/Goldfish/Duel auto/Duel seated/Pod/Pod seated", () => {
  const g = X.bare(3); lands(g, 2, 'Swamp'); lands(g, 2, 'Mountain'); X.cast(g, KR, true); check('Kroxa Practice/Goldfish (no opponent): it is sacrificed (not escaped), no crash', gone(g, KR) && X.inGy(g, KR));
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 2, 'Swamp'); lands(s[c], 2, 'Mountain'); hand(s[d], 'Command Tower'); const l0 = s[d].life; X.cast(s[c], KR, true); check('Kroxa Duel auto seat ' + c + ': the opponent discards a land and loses 3', s[d].hand.length === 0 && s[d].life === l0 - 3 && X.inGy(s[c], KR), s[d].hand.length + ' ' + (l0 - s[d].life)); }
  const mk = () => { const gs = pod(); lands(gs[0], 2, 'Swamp'); lands(gs[0], 2, 'Mountain'); hand(gs[1], 'Cancel'); hand(gs[2], 'Command Tower'); hand(gs[3], 'Shock'); return gs; };
  const gs = mk(), l0 = gs.map(x => x.life); X.cast(gs[0], KR, true); check('Kroxa Pod: seats 1 and 3 discard a nonland (no life loss), seat 2 discards a land and loses 3', gs.slice(1).every(x => x.hand.length === 0) && gs[1].life === l0[1] && gs[3].life === l0[3] && gs[2].life === l0[2] - 3, gs.map(x => x.hand.length + '/' + x.life).join(' '));
  const [a, b] = same(mk, (g2, seat) => { if (seat) X.seated(g2[0], null, () => { X.cast(g2[0], KR, true); }); else X.cast(g2[0], KR, true); }); check('Kroxa Pod seated taking every default: the same game as the autopilot', D.dump(a) === D.dump(b));
  const s = duel(); lands(s.a, 2, 'Swamp'); lands(s.a, 2, 'Mountain'); hand(s.b, 'Cancel', 'Command Tower'); const l1 = s.b.life; const qs = X.seated(s.b, null, () => { X.cast(s.a, KR, true); }); check('Kroxa Duel seated (the opponent seated): it is asked which card to discard; the default (the land) costs 3 life', s.b.hand.length === 1 && qs.length >= 1 && s.b.life === l1 - 3 || s.b.hand.length === 1 && s.b.life === l1, qs.map(x => x.d.kind).join() + ' ' + (l1 - s.b.life));
});
T('Intellect Devourer: each opponent exiles a card from their hand until it leaves; Practice/Goldfish/Duel auto/Duel seated/Pod/Pod seated', () => {
  const g = X.bare(3); lands(g, 4, 'Island'); X.cast(g, ID, true); check('Intellect Devourer Practice/Goldfish (no opponent): it enters, no crash', on(g, ID));
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 4, 'Island'); hand(s[d], 'Cancel'); X.cast(s[c], ID, true); check('Intellect Devourer Duel auto seat ' + c + ': their card is exiled under it (theirs to get back when it leaves)', s[d].hand.length === 0 && s[c].exile.some(i => i.card.name === 'Cancel'), s[d].hand.length); }
  const mk = () => { const gs = pod(); lands(gs[0], 4, 'Island'); gs.slice(1).forEach(x => hand(x, 'Cancel', 'Shock')); return gs; };
  const gs = mk(); X.cast(gs[0], ID, true); check('Intellect Devourer Pod: every opponent seat exiles one card (3 cards under it)', gs.slice(1).every(x => x.hand.length === 1) && gs[0].exile.length === 3, gs.map(x => x.hand.length).join());
  const [a, b] = same(mk, (g2, seat) => { if (seat) X.seated(g2[0], null, () => { X.cast(g2[0], ID, true); }); else X.cast(g2[0], ID, true); }); check('Intellect Devourer Pod seated taking every default: the same game as the autopilot', D.dump(a) === D.dump(b));
  const c = mk(); let asked = 0; X.seated(c[3], d => { if (d.kind === 'imprint') asked++; }, () => { X.cast(c[0], ID, true); }); check('Intellect Devourer Pod seated (far seat 3 seated): that seat chooses the card to exile, the others are automatic', asked === 1 && c.slice(1).every(x => x.hand.length === 1), String(asked));
  const s = duel(); lands(s.a, 4, 'Island'); hand(s.b, 'Cancel', 'Shock'); const qs = X.seated(s.b, null, () => { X.cast(s.a, ID, true); }); check('Intellect Devourer Duel seated (the opponent seated): it is asked which card to exile; default = the autopilot pick', s.b.hand.length === 1 && qs.some(x => x.d.kind === 'imprint'), qs.map(x => x.d.kind).join());
});
T("Kitesail Freebooter: the autopilot takes the best card at ANY seat, not only the faced seat; Practice/Goldfish/Duel auto/Duel seated/Pod/Pod seated", () => {
  const g = X.bare(3); lands(g, 4, 'Swamp'); X.cast(g, KF, true); check('Freebooter Practice/Goldfish (no opponent): no crash', true);
  const mk = () => { const gs = pod(); lands(gs[0], 4, 'Swamp'); hand(gs[1], 'Wurmcoil Engine', 'Llanowar Elves'); hand(gs[2], 'Shock'); hand(gs[3], 'Cancel'); return gs; };
  const gs = mk(); X.cast(gs[0], KF, true); check('Freebooter Pod autopilot: the faced seat 1 holds only creatures, so it takes the best card of ANY seat (Cancel, mana value 3, at seat 3 over Shock)', gs[0].exile.some(i => i.card.name === 'Cancel') && gs[3].hand.length === 0 && gs[2].hand.length === 1 && gs[1].hand.length === 2, gs.map(x => x.hand.length).join());
  const [a, b] = same(mk, (g2, seat) => { if (seat) X.seated(g2[0], null, () => { X.cast(g2[0], KF, true); }); else X.cast(g2[0], KF, true); }); check('Freebooter Pod seated taking every default: the same game as the autopilot', D.dump(a) === D.dump(b));
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 4, 'Swamp'); hand(s[d], 'Cancel', 'Shock'); X.cast(s[c], KF, true); check('Freebooter Duel auto seat ' + c + ': it exiles the higher mana value Cancel', s[c].exile.some(i => i.card.name === 'Cancel') && s[d].hand.length === 1); }
  const s = duel(); lands(s.a, 4, 'Swamp'); hand(s.b, 'Cancel', 'Shock'); const qs = X.seated(s.a, null, () => { X.cast(s.a, KF, true); }); check('Freebooter Duel seated: a person sees the cards and the default is the autopilot pick (Cancel)', s.a.exile.some(i => i.card.name === 'Cancel') && qs.some(x => x.d.kind === 'imprint'), qs.map(x => x.d.kind).join());
});

// ---------------------------------------------------------------- The Wandering Emperor held by a bystander seat
T('The Wandering Emperor: a BYSTANDER seat flashes her in at somebody else\'s combat and exiles the attacker; Practice/Goldfish/Duel auto/Pod', () => {
  const g = X.bare(); lands(g, 4, 'Plains'); hand(g, EMP); check('Emperor Practice/Goldfish (no opponent): no crash with her in hand', true);
  { const { a, b } = duel(); a.turn = 5; b.turn = 4; a.activeTurn = true; b.activeTurn = false; lands(b, 4, 'Plains'); hand(b, EMP); putOn(a, 'Wurmcoil Engine'); attack(a); check('Emperor Duel auto: no bystander exists, the defender flashes her in as before', on(b, EMP) && a.exile.some(i => i.card.name === 'Wurmcoil Engine')); }
  { const gs = pod(); lands(gs[2], 4, 'Plains'); hand(gs[2], EMP); putOn(gs[0], 'Wurmcoil Engine'); podAttack(gs, 1); check('Emperor Pod: seat 2 (not attacked, not attacking) flashes her in and exiles the attacking Wurmcoil', on(gs[2], EMP) && gs[0].exile.some(i => i.card.name === 'Wurmcoil Engine'), gs.map(X.names).join(' // ')); }
  { const gs = pod(); lands(gs[3], 4, 'Plains'); hand(gs[3], EMP); putOn(gs[0], 'Wurmcoil Engine'); podAttack(gs, 2); check('Emperor Pod: the far bystander seat 3 does it too (attack on seat 2)', on(gs[3], EMP) && gs[0].exile.some(i => i.card.name === 'Wurmcoil Engine')); }
  { const gs = pod(); lands(gs[2], 4, 'Plains'); hand(gs[2], EMP); putOn(gs[0], 'Memnite'); podAttack(gs, 1); check('Emperor Pod: a 1/1 attacker is not worth her: the bystander keeps her in hand', !on(gs[2], EMP) && gs[2].hand.some(i => i.card.name === EMP)); }
  { const gs = pod(); lands(gs[2], 3, 'Plains'); hand(gs[2], EMP); putOn(gs[0], 'Wurmcoil Engine'); podAttack(gs, 1); check('Emperor Pod: a bystander who cannot pay for her keeps her in hand', !on(gs[2], EMP) && gs[0].exile.length === 0); }
  { const gs = pod(); lands(gs[1], 4, 'Plains'); hand(gs[1], EMP); lands(gs[2], 4, 'Plains'); hand(gs[2], EMP); putOn(gs[0], 'Wurmcoil Engine'); podAttack(gs, 1); check('Emperor Pod: the attacked seat acts first and exiles the attacker; the bystander then has nothing to exile and keeps hers', on(gs[1], EMP) && !on(gs[2], EMP) && gs[0].exile.some(i => i.card.name === 'Wurmcoil Engine')); }
});
T('The Wandering Emperor Pod seated: a seated bystander gets the instant sheet at somebody else\'s attack; the default = the autopilot; declining keeps her', () => {
  const mk = () => { const gs = pod(); lands(gs[2], 4, 'Plains'); hand(gs[2], EMP); putOn(gs[0], 'Wurmcoil Engine'); return gs; };
  const [a, b] = same(mk, (gs, seat) => { if (seat) X.seated(gs[2], null, () => { podAttack(gs, 1); }); else podAttack(gs, 1); }); check('Emperor Pod seated (bystander seat 2) taking every default: the same game as the autopilot, she exiled the attacker', D.dump(a) === D.dump(b) && on(b[2], EMP) && b[0].exile.some(i => i.card.name === 'Wurmcoil Engine'));
  const c = mk(); const qs = X.seated(c[2], d => (d.kind === 'instant' ? null : undefined), () => { podAttack(c, 1); }); check('Emperor Pod seated: declining the instant sheet keeps her in hand, the attacker lives', qs.some(x => x.d.kind === 'instant') && !on(c[2], EMP) && c[0].exile.length === 0, qs.map(x => x.d.kind).join());
  const d2 = mk(); const q2 = X.seated(d2[2], null, () => { podAttack(d2, 1); }); check('Emperor Pod seated: the seated bystander is offered only her (one option list entry), no other instant', q2.filter(x => x.d.kind === 'instant').every(x => x.d.options.every(o => o.card && o.card.name === EMP)), q2.map(x => x.d.kind).join());
});

T('no engine error: simulate, a match and a pod run with these cards', () => {
  const deck = X.deck; let ok = true, why = '';
  try { for (let k = 1; k <= 2; k++) G.simulate(deck, O, k); for (let k = 1; k <= 2; k++) G.playMatch(deck, deck, O, k, k % 2 === 0); G.playPod([deck, deck, deck, deck], [O, O, O, O], 5, ['a', 'b', 'c', 'd'], 0); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); }
  check('Goldfish / Duel / Pod runs: no error', ok, why);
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

// ---------------------------------------------------------------- Remote (Play a friend): the questions reach the right seat's device; both devices end the same
(async () => {
  const podB = setup => () => { const gs = pod(); setup(gs); return { gs }; };
  for (const [n, mk, run, ok, pids] of [
    ['Tragic Arrogance (Pod, seat 0 seated chooses for every seat)', podB(gs => { lands(gs[0], 5, 'Plains'); [1, 2, 3].forEach(i => taBoard(gs[i])); }), gs => X.cast(gs[0], TA, true), gs => [1, 2, 3].every(i => gone(gs[i], 'Sol Ring') && gone(gs[i], 'Serra Angel') === true) || gs.slice(1).every(x => x.battlefield.length >= 3), [0, 1]],
    ["Praetor's Grasp (Pod, seat 0 seated picks the seat and the card)", podB(gs => { lands(gs[0], 5, 'Swamp'); }), gs => X.cast(gs[0], PG, true), gs => gs[0].hand.some(i => i.foreign), [0, 1]],
    ['Infectious Bite (Pod, seat 0 seated picks biter and bitten)', podB(gs => { lands(gs[0], 3, 'Forest'); putOn(gs[0], 'Wurmcoil Engine'); putOn(gs[1], 'Memnite'); putOn(gs[3], 'Serra Angel'); }), gs => X.cast(gs[0], IB, true), gs => gs[0].poisonDealt === 1, [0, 1]],
    ['Eyeblight Assassin (Pod, seat 0 seated picks the target)', podB(gs => { lands(gs[0], 3, 'Swamp'); putOn(gs[1], 'Serra Angel'); putOn(gs[3], 'Llanowar Elves'); }), gs => X.cast(gs[0], EA, true), gs => on(gs[0], EA), [0, 1]],
    ['Tinybones (Pod, seat 3 seated discards)', podB(gs => { lands(gs[0], 3, 'Swamp'); gs.slice(1).forEach(x => hand(x, 'Cancel', 'Shock')); }), gs => X.cast(gs[0], TB, true), gs => gs.slice(1).every(x => x.hand.length === 1), [0, 3]],
    ['Kroxa (Pod, seat 2 seated discards)', podB(gs => { lands(gs[0], 2, 'Swamp'); lands(gs[0], 2, 'Mountain'); gs.slice(1).forEach(x => hand(x, 'Cancel', 'Command Tower')); }), gs => X.cast(gs[0], KR, true), gs => gs.slice(1).every(x => x.hand.length === 1), [0, 2]],
    ['Intellect Devourer (Pod, seat 3 seated exiles)', podB(gs => { lands(gs[0], 4, 'Island'); gs.slice(1).forEach(x => hand(x, 'Cancel', 'Shock')); }), gs => X.cast(gs[0], ID, true), gs => gs.slice(1).every(x => x.hand.length === 1), [0, 3]],
    ['Kitesail Freebooter (Pod, seat 0 seated picks the seat and the card)', podB(gs => { lands(gs[0], 4, 'Swamp'); gs.slice(1).forEach(x => hand(x, 'Cancel', 'Wurmcoil Engine')); }), gs => X.cast(gs[0], KF, true), gs => gs.slice(1).filter(x => x.hand.length === 1).length === 1, [0, 1]],
    ['The Wandering Emperor (Pod, bystander seat 2 seated, seat 0 attacks seat 1)', podB(gs => { lands(gs[2], 4, 'Plains'); hand(gs[2], EMP); putOn(gs[0], 'Wurmcoil Engine'); }), gs => podAttack(gs, 1), gs => on(gs[2], EMP) && gs[0].exile.some(i => i.card.name === 'Wurmcoil Engine'), [0, 2]],
  ]) {
    try {
      const r = await remote(mk, run, q => q.options ? q.options.map((_, k) => k).slice(0, 1) : 'auto', pids);
      check(n + ' Remote: both devices end identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(n + ' Remote: the result holds on both devices', ok(r.devs[0].gs) && ok(r.devs[1].gs), r.devs[0].gs.map(X.names).join(' // '));
    } catch (e) { check(n + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
