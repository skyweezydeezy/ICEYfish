// PRE-W2E (precon wave 2, arm-for-battle + token-triumph): probe scenes for the lines the generic board cannot show (a trigger that waits for damage, a combat hit, a graveyard event; an ability whose cost empties the hand).
// Same shape as deck-watch-entries.js: each returns ok('proof') or a reason.
const { add, ok } = require('./deck-watch.js');
const E = () => require('./lib.js').engine();
add('Blazing Sunsteel', /Whenever equipped creature is dealt damage/, ['Memnite', 'Serra Angel'], S => {
  const G = E(); S.put(S.g, 'Memnite'); S.cast(); const sw = S.perm(); const m = G.abilityMenu(S.g, sw), k = m.findIndex(x => /equip/i.test(x.label)); if (k < 0 || !m[k].ok) return 'no usable Equip: ' + (m[k] && m[k].why);
  G.useAbility(S.g, sw, k); const h = S.g.battlefield.find(p => p.iid === sw.attachedTo); if (!h) return 'not attached'; const l0 = S.b.life, n0 = S.b.battlefield.length, ev = [];
  G.hurtCreature(S.g, h, 2, S.b, S.bf(S.b, 'Serra Angel'), ev); S.ev.push(...ev);
  return S.noteHas(/Blazing Sunsteel: .* was dealt 2 damage/) && (S.b.life === l0 - 2 || S.b.battlefield.length < n0) ? ok('the equipped Memnite was dealt 2: it dealt 2 damage to the opponent side (' + (S.b.life < l0 ? 'their life' : 'a creature it kills') + ')') : 'life ' + l0 + '->' + S.b.life; });
add('Relic Seeker', /When ~ becomes renowned/, ['Bonesplitter'], S => {
  const G = E(); S.top(S.g, 'Bonesplitter'); S.cast(); const r = S.perm(); r.sick = false; S.b.battlefield.forEach(p => { p.tapped = true; }); S.g.activeTurn = true; S.g.combatDone = false; S.ev.push(...(G.combat(S.g) || []));
  return r.renowned && G.powerOf(S.g, r) === 3 && S.g.hand.some(i => i.card.name === 'Bonesplitter') ? ok('it dealt combat damage: renowned (3/3) and Bonesplitter came to the hand') : 'renowned ' + r.renowned + ' hand ' + S.g.hand.map(i => i.card.name).join(); });
add('Slate of Ancestry', /Discard your hand: Draw a card for each creature/, ['Memnite'], S => {
  const G = E(); S.put(S.g, 'Memnite'); S.put(S.g, 'Memnite'); S.put(S.g, 'Memnite'); S.cast(); S.g.hand.push(S.hand(S.g, 'Memnite'), S.hand(S.g, 'Memnite')); S.g.hand.splice(-2); const h0 = S.g.hand.length; S.hand(S.g, 'Memnite'); S.hand(S.g, 'Memnite'); const n = S.g.battlefield.filter(p => /Creature/.test(p.card.type_line || '')).length; const gy0 = S.g.graveyard.length;
  const bad = S.abOk(0); if (bad) return bad; S.ab(0);
  return S.g.hand.length === n && S.g.graveyard.length >= gy0 + 2 ? ok(`the two cards in hand were discarded and ${n} cards drawn (one for each creature)`) : 'hand ' + S.g.hand.length + ' creatures ' + n; });
add("Tiana, Ship's Caretaker", /Whenever an Aura or Equipment you control is put into a graveyard/, ['Bonesplitter'], S => {
  const G = E(); S.cast(); const eq = S.put(S.g, 'Bonesplitter'); const ev = []; G.leavePerm(S.g, eq, ev); G.flushLeaves(S.g, ev); S.ev.push(...ev); const inGy = S.g.graveyard.some(i => i.card.name === 'Bonesplitter'); S.ev.push(...(G.endTurn(S.g) || []));
  return inGy && S.g.hand.some(i => i.card.name === 'Bonesplitter') && !S.g.graveyard.some(i => i.card.name === 'Bonesplitter') ? ok('Bonesplitter went to the graveyard and came back to the hand at the end step') : 'hand ' + S.g.hand.map(i => i.card.name).join(); });
