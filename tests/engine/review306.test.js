// Review 306 (Codex P2 findings on the v301 bundle): each repro first failed, then passed after the fix.
const TG = "Tergrid, God of Fright // Tergrid's Lantern", SS = 'Shatterskull Smashing // Shatterskull, the Hammer Pass', SW = 'Sword of Hearth and Home';
const X = require('./ct51-lib.js')([TG, SS, SW, 'Altar of Dementia', 'Syr Konrad, the Grim', 'Winota, Joiner of Forces', 'Mother of Runes', 'Thalia, Guardian of Thraben', 'Mulldrifter', 'Inalla, Archmage Ritualist']);
const { G, check, by, putOn, lands, T, seated, duel, cast, has, names, inst } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const lib = (g, ...n) => { g.library = n.map(x => inst(g, x)).concat(g.library); };
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck], [O, O, O], 11, ['You', 'B', 'C'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); }); return p.games; };

T('1 Syr Konrad: each graveyard change triggers ONCE for the table, not once per player who acts afterwards', () => {
  const s = duel(); const k = putOn(s.a, 'Syr Konrad, the Grim'); lands(s.a, 2, 'Swamp'); cast(s.b, 'Memnite', true);          // the opponent has acted (their settle took a snapshot)
  lib(s.a, 'Serra Angel'); lib(s.b, 'Wurmcoil Engine'); const i = G.abilityMenu(s.a, k).findIndex(x => /mills a card/i.test(x.label)), lb = s.b.life;
  G.useAbility(s.a, k, i); check('the mill dealt 2 (a creature from each library)', s.b.life === lb - 2, s.b.life - lb);
  cast(s.b, 'Memnite', true); check('the opponent\'s next unrelated cast deals nothing more', s.b.life === lb - 2, s.b.life - lb);
});
T('2 Winota: the Human put in keeps its summoning sickness (no haste), and is tapped and attacking', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; putOn(s.a, 'Winota, Joiner of Forces'); const m = putOn(s.a, 'Mulldrifter'); s.a.library = [inst(s.a, 'Mother of Runes')].concat(s.a.library); s.a.forceAttackers = [m.iid]; G.combat(s.a);
  const mr = s.a.battlefield.find(p => p.card.name === 'Mother of Runes');
  check('Mother of Runes entered', !!mr, names(s.a)); check('and is still summoning sick (it cannot use {T} abilities)', !!mr && mr.sick === true, mr && mr.sick);
});
T('3 Shatterskull Smashing: the division is fixed at cast; when one target is gone the survivor takes only ITS share', () => {
  const s = duel(); const el = putOn(s.b, 'Llanowar Elves'), big = putOn(s.b, 'Wurmcoil Engine'); lands(s.a, 8, 'Mountain'); const i = inst(s.a, SS); i.extraX = 3; s.a.hand.push(i);          // X = 4: Elves 1, Wurmcoil 3
  lands(s.b, 2, 'Mountain'); s.b.hand.push(inst(s.b, 'Lightning Bolt'));          // a castable spell, so the opponent is offered priority
  let gone = false; seated(s.b, d => { if ((d.kind === 'counter' || d.kind === 'priority') && !gone) { gone = true; s.b.battlefield.splice(s.b.battlefield.indexOf(el), 1); } }, () => { seated(s.a, d => d.kind === 'target' && d.what === 'divideX' ? [el, big] : undefined, () => { const ev = G.castCard(s.a, i) || []; G.flushLeaves(s.a, ev); G.flushLeaves(s.b, ev); }); });
  check('the Elves left in response', gone && !has(s.b, el), String(gone)); check('Wurmcoil Engine took its recorded 3, not all 4', has(s.b, big) && big.dmg === 3, 'dmg ' + big.dmg);
});
T('4 Altar of Dementia: in a pod ONE chosen player mills, not every opponent', () => {
  const [a, b, c] = pod(); const al = putOn(a, 'Altar of Dementia'); putOn(a, 'Wurmcoil Engine'); const i = G.abilityMenu(a, al).findIndex(x => /mill/i.test(x.label)), lb = b.library.length, lc = c.library.length;
  const qs = seated(a, (d) => d.kind === 'mode' && d.what === 'millWho' ? d.options.find(o => o.pl === c) : undefined, () => { G.useAbility(a, al, i); });
  check('the person was offered each opponent', qs.some(x => x.d.what === 'millWho' && x.d.options.filter(o => o.pl).length === 2), qs.map(x => x.d.what));
  check('only the chosen player (C) milled 6', c.library.length === lc - 6 && b.library.length === lb, b.library.length + '/' + c.library.length);
});
const lantern = g => { lands(g, 4, 'Swamp'); const i = inst(g, TG); g.hand.push(i); const ev = G.castBackFace(g, i) || []; G.flushLeaves(g, ev); return g.battlefield.find(p => p.card.name === "Tergrid's Lantern"); };
T("5 Tergrid's Lantern: in a pod only the targeted player loses 3", () => {
  const [a, b, c] = pod(); const l = lantern(a); const i = G.abilityMenu(a, l).findIndex(x => /loses 3 life unless/i.test(x.label)); const lb = b.life, lc = c.life;
  seated(a, d => d.kind === 'player' ? c : undefined, () => { G.useAbility(a, l, i); });
  check('C lost 3, B lost nothing', c.life === lc - 3 && b.life === lb, 'B ' + (b.life - lb) + ' C ' + (c.life - lc));
});
T('6 Sword of Hearth and Home: a person is offered the equipped creature too, even with no enter trigger on the table', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; const e = putOn(s.a, 'Llanowar Elves'); const sw = putOn(s.a, SW); sw.attachedTo = e.iid; s.a.library.unshift(inst(s.a, 'Forest')); s.a.forceAttackers = [e.iid];
  const qs = seated(s.a, d => d.kind === 'target' && d.what === 'flicker' ? e : undefined, () => { G.combat(s.a); });
  check('a flicker choice was offered', qs.some(x => x.d.what === 'flicker'), qs.map(x => x.d.kind + ':' + (x.d.what || '')));
  const back = s.a.battlefield.find(p => p.card.name === 'Llanowar Elves'); check('the Elves were blinked (a new permanent, untapped)', !!back && back !== e && !back.tapped, back && (back === e) + ' ' + back.tapped);
  const s2 = duel(); s2.a.activeTurn = true; s2.b.activeTurn = false; const e2 = putOn(s2.a, 'Llanowar Elves'); const sw2 = putOn(s2.a, SW); sw2.attachedTo = e2.iid; s2.a.forceAttackers = [e2.iid]; G.combat(s2.a);
  check('the autopilot still skips a pointless blink (its default preference)', s2.a.battlefield.some(p => p === e2), names(s2.a));
});
X.done();
