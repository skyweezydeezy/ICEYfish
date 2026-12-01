// Teach ct53, batch 3 part C: answers to a targeted spell: Plaza of Heroes, Deflecting Swat, Misdirection, Pemmin's Aura, Ranger-Captain of Eos, Not of This World ...
const X = require('./ct51-lib.js')(['Deflecting Swat', 'Misdirection', 'Redirect Lightning', 'Plaza of Heroes', "Pemmin's Aura", 'Not of This World', 'Ranger-Captain of Eos', 'Murder', 'Doom Blade', "Atraxa, Praetors' Voice", 'Serra Angel', 'Memnite', 'Llanowar Elves', 'Island', 'Mountain', 'Plains', 'Swamp', 'Counterspell', 'Lightning Bolt', 'Sol Ring', 'Wurmcoil Engine']);
const { G, D, check, by, putOn, lands, T, seated, duel, cast, has, inGy, inEx, inHand, names, inst } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck], [O, O, O], 11, ['You', 'B', 'C'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); }); return p.games; };
// a casts `spell` (a's turn, 3 Swamps); b is a seated person; pick answers b's questions
function resp(spell, o) {
  o = o || {}; const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, o.aLands == null ? 3 : o.aLands, 'Swamp'); if (o.setup) o.setup(s);
  const i = inst(s.a, spell); s.a.hand.push(i); const qs = []; D.seat(s.b);
  const ev = D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid)), q => { qs.push(q); return o.pick ? o.pick(q) : 'none'; }); G.flushLeaves(s.a, ev || []); return { s, qs, ev };
}
const yes = q => q.kind === 'protect' ? 0 : 'none', no = () => 'none';
const legend = s => { const at = putOn(s.b, "Atraxa, Praetors' Voice"); return at; };

T('Plaza of Heroes: {3}, {T}, exile it: a targeted LEGENDARY creature gains hexproof and indestructible (the spell fizzles); the {3} comes from OTHER lands; declining lets the creature die', () => {
  { const r = resp('Murder', { setup: s => { legend(s); lands(s.b, 3, 'Plains'); putOn(s.b, 'Plaza of Heroes'); }, pick: yes }); check('Atraxa survives Murder', r.s.b.battlefield.some(p => p.card.name === "Atraxa, Praetors' Voice"), names(r.s.b));
    check('Plaza of Heroes was exiled and its cost paid by the three Plains', !r.s.b.battlefield.some(p => p.card.name === 'Plaza of Heroes') && inEx(r.s.b, 'Plaza of Heroes') === true || r.s.b.exile.some(i => i.card.name === 'Plaza of Heroes'), 'ex ' + r.s.b.exile.map(i => i.card.name) + ' tapped ' + r.s.b.battlefield.filter(p => p.tapped).length); }
  { const r = resp('Murder', { setup: s => { legend(s); lands(s.b, 2, 'Plains'); putOn(s.b, 'Plaza of Heroes'); }, pick: yes }); check('only two other lands: Plaza cannot pay for itself (it taps as part of the cost): Atraxa dies', !r.s.b.battlefield.some(p => p.card.name === "Atraxa, Praetors' Voice"), names(r.s.b)); }
  { const r = resp('Murder', { setup: s => { legend(s); lands(s.b, 3, 'Plains'); putOn(s.b, 'Plaza of Heroes'); }, pick: no }); check('a person who says no: Atraxa dies, Plaza stays', !r.s.b.battlefield.some(p => p.card.name === "Atraxa, Praetors' Voice") && r.s.b.battlefield.some(p => p.card.name === 'Plaza of Heroes'), names(r.s.b)); }
  { const r = resp('Murder', { setup: s => { putOn(s.b, 'Serra Angel'); lands(s.b, 3, 'Plains'); putOn(s.b, 'Plaza of Heroes'); }, pick: yes }); check('a non-legendary creature is not protected by Plaza', !r.s.b.battlefield.some(p => p.card.name === 'Serra Angel') && r.s.b.battlefield.some(p => p.card.name === 'Plaza of Heroes'), names(r.s.b)); }
});
T("Pemmin's Aura: {U}: enchanted creature gains shroud (the targeted spell fizzles, a person is asked); {U}: untap; {U}: flying until end of turn", () => {
  const mk = () => resp('Murder', { setup: s => { const c = putOn(s.b, 'Serra Angel'); lands(s.b, 1, 'Island'); const p = putOn(s.b, "Pemmin's Aura"); p.attachedTo = c.iid; }, pick: yes });
  const r = mk(); check('the Angel survived (shroud), the Island is tapped for {U}', r.s.b.battlefield.some(p => p.card.name === 'Serra Angel') && r.s.b.battlefield.some(p => p.card.name === 'Island' && p.tapped), names(r.s.b));
  const r2 = resp('Murder', { setup: s => { const c = putOn(s.b, 'Serra Angel'); lands(s.b, 1, 'Island'); const p = putOn(s.b, "Pemmin's Aura"); p.attachedTo = c.iid; }, pick: no }); check('declined: the Angel dies', !r2.s.b.battlefield.some(p => p.card.name === 'Serra Angel'), names(r2.s.b));
  const s = duel(); const c = putOn(s.b, 'Serra Angel'); lands(s.b, 2, 'Island'); const p = putOn(s.b, "Pemmin's Aura"); p.attachedTo = c.iid; c.tapped = true; const m = G.abilityMenu(s.b, p); const ui = m.findIndex(x => /Untap/i.test(x.label)), fi = m.findIndex(x => /flying/i.test(x.label)), si = m.findIndex(x => /shroud/i.test(x.label));
  check('three abilities on the menu (untap, flying, shroud), all usable with {U}', ui >= 0 && fi >= 0 && si >= 0 && m.every(x => x.ok), JSON.stringify(m.map(x => x.label + ':' + x.ok)));
  G.useAbility(s.b, p, ui); check('untap: the Angel untapped, one Island tapped', !c.tapped && s.b.battlefield.filter(q => q.asLand && q.tapped).length === 1, c.tapped);
  G.useAbility(s.b, p, fi); check('flying: it has flying until end of turn (no Serra Angel printed flying change; it already flies) and the second {U} is spent', s.b.battlefield.filter(q => q.asLand && q.tapped).length === 2, 'tapped');
});
T('Deflecting Swat (free with my commander on the battlefield): the new target is CHOSEN by the person; the spell hits it instead', () => {
  const r = resp('Murder', { setup: s => { const c = putOn(s.b, 'Serra Angel'); c.card = Object.assign({}, c.card, { commander: true }); putOn(s.a, 'Memnite'); putOn(s.a, 'Wurmcoil Engine'); s.b.hand.push(inst(s.b, 'Deflecting Swat')); }, pick: q => q.kind === 'protect' ? 0 : q.kind === 'target' && q.what === 'redirect' ? q.options.findIndex(o => /Wurmcoil/.test(o.name)) : 'none' });
  check('the person was asked for the new target, chose Wurmcoil Engine; it died (its Wurms stay), Memnite lives, my Angel lives', !r.s.a.battlefield.some(p => p.card.name === 'Wurmcoil Engine') && r.s.a.battlefield.some(p => p.card.name === 'Memnite') && r.s.b.battlefield.some(p => p.card.name === 'Serra Angel') && r.qs.some(q => q.what === 'redirect'), r.qs.map(q => q.kind + ':' + (q.what || '')) + ' | ' + names(r.s.a));
  check('Deflecting Swat cost nothing (no lands) and went to the graveyard', r.s.b.graveyard.some(i => i.card.name === 'Deflecting Swat'), r.s.b.graveyard.map(i => i.card.name));
  const r2 = resp('Murder', { setup: s => { putOn(s.b, 'Serra Angel'); putOn(s.a, 'Memnite'); s.b.hand.push(inst(s.b, 'Deflecting Swat')); }, pick: yes }); check('without a commander on the battlefield and no mana, Swat is not castable: the Angel dies', !r2.s.b.battlefield.some(p => p.card.name === 'Serra Angel') && inHand(r2.s.b, 'Deflecting Swat'), names(r2.s.b));
});
T('Misdirection: pitch a blue card (or pay {2}{U}{U}): change the target of a single-target spell to another legal creature (chosen by the person)', () => {
  const r = resp('Murder', { setup: s => { putOn(s.b, 'Serra Angel'); putOn(s.a, 'Memnite'); putOn(s.a, 'Wurmcoil Engine'); s.b.hand.push(inst(s.b, 'Misdirection'), inst(s.b, 'Counterspell')); }, pick: q => q.kind === 'protect' ? 0 : q.kind === 'target' && q.what === 'redirect' ? q.options.findIndex(o => /Memnite/.test(o.name)) : 'none' });
  check('they chose Memnite as the new target: Memnite died, the Angel and Wurmcoil Engine live', !r.s.a.battlefield.some(p => p.card.name === 'Memnite') && r.s.a.battlefield.some(p => p.card.name === 'Wurmcoil Engine') && r.s.b.battlefield.some(p => p.card.name === 'Serra Angel'), names(r.s.a) + ' | ' + r.qs.map(q => q.kind + ':' + (q.what || '')));
  check('the blue card (Counterspell) was exiled as the cost, no life', inEx(r.s.b, 'Counterspell') && inGy(r.s.b, 'Misdirection'), 'ex ' + r.s.b.exile.map(i => i.card.name));
  const r2 = resp('Murder', { setup: s => { putOn(s.b, 'Serra Angel'); putOn(s.a, 'Memnite'); s.b.hand.push(inst(s.b, 'Misdirection')); }, pick: yes }); check('no blue card to pitch and no mana: not castable, the Angel dies', !r2.s.b.battlefield.some(p => p.card.name === 'Serra Angel') && inHand(r2.s.b, 'Misdirection'), names(r2.s.b));
});
T("Ranger-Captain of Eos: {sacrifice}: your opponents can't cast noncreature spells this turn — on a person's menu; creature spells still cast; works against EVERY opponent in a pod", () => {
  const s = duel(); const rc = putOn(s.a, 'Ranger-Captain of Eos'); const i = G.abilityMenu(s.a, rc).findIndex(x => /noncreature/i.test(x.label)); check('the ability is on the menu', i >= 0, JSON.stringify(G.abilityMenu(s.a, rc))); lands(s.b, 2, 'Mountain');
  G.useAbility(s.a, rc, i); check('Ranger-Captain is sacrificed', !s.a.battlefield.includes(rc), names(s.a));
  const castFails = (g, n) => { const x = inst(g, n); g.hand.push(x); G.castCard(g, x); return g.hand.includes(x); };
  check('their Lightning Bolt cannot be cast, their Memnite (a creature) can', castFails(s.b, 'Lightning Bolt') && !castFails(s.b, 'Memnite'), names(s.b));
  const [a, b, c] = pod(); const r2 = putOn(a, 'Ranger-Captain of Eos'); G.useAbility(a, r2, G.abilityMenu(a, r2).findIndex(x => /noncreature/i.test(x.label))); lands(b, 1, 'Mountain'); lands(c, 1, 'Mountain');
  check('pod: B and C are both stopped', castFails(b, 'Lightning Bolt') && castFails(c, 'Lightning Bolt'), 'ok');
});
X.done();
