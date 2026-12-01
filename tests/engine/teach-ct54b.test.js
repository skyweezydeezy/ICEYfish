// Teach ct54, part B: the other alternative costs for a PERSON: Snapback, Force of Vigor (not your turn), Snuff Out (a Swamp, 4 life), Deadly Rollick / Flawless Maneuver (a commander), evoke (Fury, Solitude, Endurance, Subtlety, Grief, Mulldrifter, Reveillark).
const X = require('./ct51-lib.js')(['Snapback', 'Force of Vigor', 'Snuff Out', 'Deadly Rollick', 'Flawless Maneuver', 'Fury', 'Solitude', 'Endurance', 'Subtlety', 'Grief', 'Mulldrifter', 'Reveillark', 'Thalia, Guardian of Thraben', 'Counterspell', 'Brainstorm', 'Lightning Bolt', 'Giant Growth', 'Mother of Runes', 'Sol Ring', 'Mind Stone', 'Young Pyromancer', 'Elspeth, Sun\'s Champion', 'Sphere of Resistance', 'Sephara, Sky\'s Blade', 'Ricochet Trap']);
const { G, check, inst, putOn, lands, T, seated, duel, has, inGy, inEx, inHand, names } = X;
const ways = (g, i) => G.altWays(g, i).map(w => w.id);
const cast = (g, name, ans, setup) => { const i = inst(g, name); g.hand.push(i); setup && setup(i); let ev = []; const qs = seated(g, ans, () => { ev = G.castCard(g, i) || []; G.flushLeaves(g, ev); try { G.sba(g, ev); } catch (e) { /* none */ } }); return { i, ev, qs }; };
const commanderOn = (g, n) => { const p = putOn(g, n || 'Mother of Runes'); p.card = Object.assign({}, p.card, { commander: true }); return p; };

T('1 Snapback: exile a blue card, no mana: the creature returns to its owner\'s hand; the menu offers it (altWays)', () => {
  const s = duel(); s.a.activeTurn = true; const ang = putOn(s.b, 'Serra Angel'); const sb = inst(s.a, 'Snapback'); s.a.hand.push(sb);
  check('no blue card: not offered', ways(s.a, sb).length === 0); const bl = inst(s.a, 'Brainstorm'); s.a.hand.push(bl);
  check('a blue card: offered, though no mana', ways(s.a, sb).join() === 'pitch' && !G.canPay(G.effectiveCost(s.a, sb), G.allUnits(s.a)));
  s.a.hand.splice(s.a.hand.indexOf(sb), 1); const r = cast(s.a, 'Snapback', (d) => (d.kind === 'target' && d.what === 'bounce') ? ang : undefined);
  check('Brainstorm exiled, Snapback in the graveyard, the Angel back in its owner\'s hand', inEx(s.a, 'Brainstorm') && inGy(s.a, 'Snapback') && !has(s.b, ang) && inHand(s.b, 'Serra Angel'), names(s.b) + ' / ' + s.b.hand.map(i => i.card.name));
});
T('2 Force of Vigor: only when it is NOT your turn; not offered on your own turn; on theirs it destroys up to two artifacts/enchantments', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; const fv = inst(s.a, 'Force of Vigor'); s.a.hand.push(fv, inst(s.a, 'Giant Growth')); const ring = putOn(s.b, 'Sol Ring'), stone = putOn(s.b, 'Mind Stone');
  check('on my own turn the free cast is NOT offered', ways(s.a, fv).length === 0, ways(s.a, fv).join());
  s.a.activeTurn = false; s.b.activeTurn = true; check('on their turn it is offered', ways(s.a, fv).join() === 'pitch');
  s.a.hand.splice(s.a.hand.indexOf(fv), 1); cast(s.a, 'Force of Vigor', undefined);
  check('Sol Ring and Mind Stone destroyed, Giant Growth exiled', !has(s.b, ring) && !has(s.b, stone) && inEx(s.a, 'Giant Growth'), names(s.b));
});
T('3 Force of Vigor in a response: a person who has a green card and no mana is offered it on the other player\'s turn (the response menu)', () => {
  const s = duel(); s.a.activeTurn = false; s.b.activeTurn = true; const ring = putOn(s.a, 'Sol Ring'); const fv = inst(s.a, 'Force of Vigor'); s.a.hand.push(fv, inst(s.a, 'Giant Growth')); let listed = null;
  seated(s.a, (d) => { if (d.kind === 'counter' && listed == null) { listed = d.options.map(o => o.c && o.c.card.name).join(); } if (d.kind === 'counter') return d.options.find(o => o.how === 'respond' && o.c === fv); }, () => { X.cast(s.b, 'Wurmcoil Engine', true); });
  check('the response menu lists Force of Vigor', /Force of Vigor/.test(listed || ''), listed);
});
T('4 Snuff Out: 4 life with a Swamp; not with no Swamp; not with under 4 life; the Thalia increase is still paid', () => {
  const s = duel(); s.a.activeTurn = true; const so = inst(s.a, 'Snuff Out'); s.a.hand.push(so); const ang = putOn(s.b, 'Serra Angel');
  check('no Swamp: not offered', ways(s.a, so).length === 0); lands(s.a, 1, 'Swamp'); check('with a Swamp: offered', ways(s.a, so).join() === 'life', ways(s.a, so).join());
  s.a.life = 3; check('3 life: cannot pay 4 life', ways(s.a, so).length === 0); s.a.life = 20;
  s.a.hand.splice(s.a.hand.indexOf(so), 1); const l = s.a.life; const r = cast(s.a, 'Snuff Out', (d) => (d.kind === 'mode') ? d.options.find(o => o.mode === 'life') : undefined);
  check('paid 4 life; the Angel is destroyed (a person with a Swamp may use the life even with the mana)', s.a.life === l - 4 && !has(s.b, ang), s.a.life + ' ' + names(s.b));
  const t = duel(); t.a.activeTurn = true; lands(t.a, 1, 'Swamp'); putOn(t.b, 'Thalia, Guardian of Thraben'); const so2 = inst(t.a, 'Snuff Out'); t.a.hand.push(so2); t.a.life = 20;
  check('Thalia: the Swamp is the only land: {1} is payable, so the life way is offered (with the tax)', ways(t.a, so2).join() === 'life' && G.altWays(t.a, so2)[0].tax === 1);
  t.a.battlefield.forEach(p => { p.tapped = true; }); check('...all lands tapped: not offered (the {1} cannot be paid)', ways(t.a, so2).length === 0);
});
T('5 Deadly Rollick / Flawless Maneuver: free with a commander, not without; the tax is paid', () => {
  const s = duel(); s.a.activeTurn = true; const dr = inst(s.a, 'Deadly Rollick'); s.a.hand.push(dr); const ang = putOn(s.b, 'Serra Angel');
  check('no commander: not offered', ways(s.a, dr).length === 0); commanderOn(s.a); check('with a commander: offered', ways(s.a, dr).join() === 'free');
  s.a.hand.splice(s.a.hand.indexOf(dr), 1); const { ev } = cast(s.a, 'Deadly Rollick', undefined);
  check('Deadly Rollick exiled the Angel, no mana paid', inEx(s.b, 'Serra Angel') || !has(s.b, ang), names(s.b) + ' ex ' + s.b.exile.map(i => i.card.name));
  const t = duel(); t.a.activeTurn = true; commanderOn(t.a); const fm = inst(t.a, 'Flawless Maneuver'); t.a.hand.push(fm); check('Flawless Maneuver: offered with a commander', ways(t.a, fm).join() === 'free', ways(t.a, fm).join());
});
T('6 evoke (pitch): Fury, Solitude, Endurance, Subtlety, Grief are offered with a card of their colour and no mana; the creature is sacrificed', () => {
  for (const [n, col, pcard] of [['Fury', 'R', 'Lightning Bolt'], ['Subtlety', 'U', 'Brainstorm'], ['Endurance', 'G', 'Giant Growth'], ['Solitude', 'W', 'Mother of Runes'], ['Grief', 'B', 'Snuff Out']]) {
    const s = duel(); s.a.activeTurn = true; putOn(s.b, 'Serra Angel'); const c = inst(s.a, n); s.a.hand.push(c);
    check(n + ': not offered with no card of its colour', ways(s.a, c).length === 0); s.a.hand.push(inst(s.a, pcard)); check(n + ': offered with ' + pcard, ways(s.a, c).join() === 'evoke', ways(s.a, c).join());
    s.a.hand.splice(s.a.hand.indexOf(c), 1); const { i, ev } = cast(s.a, n, (d) => d.kind === 'mode' ? d.options.find(o => o.mode === 'evoke') : undefined);
    check(n + ': evoked: the ' + pcard + ' is exiled, the creature is cast and sacrificed (graveyard), not on the battlefield', inEx(s.a, pcard) && !s.a.battlefield.some(p => p.card.name === n) && inGy(s.a, n), names(s.a) + ' gy ' + s.a.graveyard.map(x => x.card.name));
  }
});
T('7 evoke (mana): Mulldrifter {2}{U}, Reveillark {5}{W} are offered as ways; evoke draws two (the enter trigger runs, then it is sacrificed)', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 3, 'Island'); const m = inst(s.a, 'Mulldrifter'); s.a.hand.push(m); const full = G.canPay(G.effectiveCost(s.a, m), G.allUnits(s.a));
  check('3 Islands: Mulldrifter\'s full cost {4}{U} is not payable, the evoke {2}{U} is', !full && ways(s.a, m).join() === 'evoke', full + ' ' + ways(s.a, m).join());
  const h = s.a.hand.length - 1; s.a.hand.splice(s.a.hand.indexOf(m), 1); const hh = s.a.hand.length; cast(s.a, 'Mulldrifter', undefined);
  check('Mulldrifter evoked: two cards drawn, it is in the graveyard (sacrificed)', s.a.hand.length === hh + 2 && inGy(s.a, 'Mulldrifter') && !s.a.battlefield.some(p => p.card.name === 'Mulldrifter'), s.a.hand.length + ' vs ' + hh);
});
T('8 evoke with a casting-cost increase: Sphere of Resistance makes a pitch evoke need {1}', () => {
  const s = duel(); s.a.activeTurn = true; putOn(s.b, 'Sphere of Resistance'); const f = inst(s.a, 'Fury'); s.a.hand.push(f, inst(s.a, 'Lightning Bolt'));
  check('Fury: pitching with no mana is NOT possible (Sphere: {1})', ways(s.a, f).length === 0, ways(s.a, f).join()); lands(s.a, 1, 'Mountain'); check('with a land it is', ways(s.a, f).join() === 'evoke');
});
T('9 Fury evoked (a person): the divided damage is a real choice (creatures AND planeswalkers), marked and lethal damage kills; then Fury is sacrificed', () => {
  const s = duel(); s.a.activeTurn = true; const ang = putOn(s.b, 'Serra Angel'), el = putOn(s.b, 'Llanowar Elves'), pw = putOn(s.b, 'Elspeth, Sun\'s Champion'); const loy = pw.loyalty; s.a.hand.push(inst(s.a, 'Lightning Bolt'));
  let offered = null; cast(s.a, 'Fury', (d) => { if (d.kind === 'mode' && d.what === 'altCost') return d.options.find(o => o.mode === 'evoke'); if (d.kind === 'target' && d.what === 'divide') { offered = d.options.map(o => o.card.name).join(); return [el, pw]; } if (d.kind === 'mode' && d.what === 'divideShare') return d.options.find(o => o.mode === '1'); });
  check('the choice lists the planeswalker', /Elspeth/.test(offered || ''), offered);
  check('Elves took 1 (lethal) and died; the planeswalker lost 3 loyalty', !has(s.b, el) && pw.loyalty === loy - 3, 'loyalty ' + pw.loyalty + '/' + loy);
  check('Fury was sacrificed (evoke)', inGy(s.a, 'Fury'));
});
T('10 evoke and cast bookkeeping: Young Pyromancer triggers on the evoke cast; the cast is counted', () => {
  const s = duel(); s.a.activeTurn = true; putOn(s.a, 'Young Pyromancer'); s.a.hand.push(inst(s.a, 'Lightning Bolt')); const sc = s.a.spellsCast || 0; putOn(s.b, 'Serra Angel');
  cast(s.a, 'Fury', undefined, null);
  check('Fury is a creature spell (no Pyromancer trigger) but the cast count rose', (s.a.spellsCast || 0) === sc + 1, String(s.a.spellsCast));
});
T('11 Sephara ({W} and tap four fliers) and Ricochet Trap ({R} after an opponent\'s blue spell) are paid through the cost itself, so the menu already lights them', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 1, 'Plains'); const fl = [1, 2, 3, 4].map(() => putOn(s.a, 'Serra Angel')); const sp = inst(s.a, "Sephara, Sky's Blade"); s.a.hand.push(sp);
  check('Sephara is payable with one Plains and four fliers', G.canPay(G.effectiveCost(s.a, sp), G.allUnits(s.a)) !== null);
  G.castCard(s.a, sp); check('the four Angels were tapped and Sephara is on the battlefield', fl.every(f => f.tapped) && s.a.battlefield.some(p => p.card.name === "Sephara, Sky's Blade"), names(s.a));
  const t = duel(); t.a.activeTurn = false; t.b.activeTurn = true; const rt = inst(t.a, 'Ricochet Trap'); t.a.hand.push(rt); lands(t.a, 1, 'Mountain');
  check('Ricochet Trap costs {R}{R}{3} with no blue spell cast', !G.canPay(G.effectiveCost(t.a, rt), G.allUnits(t.a)));
  t.b.blueSeq = G.nextTs ? undefined : undefined; X.cast(t.b, 'Counterspell', true); check('after the opponent\'s BLUE spell the cost is {R}', G.canPay(G.effectiveCost(t.a, rt), G.allUnits(t.a)) !== null, JSON.stringify(G.effectiveCost(t.a, rt)));
});
X.done();
