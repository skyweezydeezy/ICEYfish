// PRE-W1C (precon wave 1, part C): probe scenes for the lines the generic board cannot show (a conditional cast trigger, a graveyard ability, an attack-step window). Same shape as deck-watch-entries.js: each returns ok('proof') or a reason.
const { add, ok } = require('./deck-watch.js');
const NAMES = ['Llanowar Elves', 'Serra Angel', 'Sol Ring', 'Mind Stone', 'Memnite', 'Island', 'Plains', 'Wurmcoil Engine'];
add('Bygone Marvels', /Descend 8/, NAMES, S => { for (const n of NAMES) S.yard(S.g, n); const h = S.g.hand.length; S.cast(); return S.noteHas(/Descend 8.*two copies/i) && S.g.hand.length - h >= 3 ? ok(`eight permanent cards in the graveyard: two copies, ${S.g.hand.length - h} cards returned`) : `hand ${h}->${S.g.hand.length}`; });
add('Soul of New Phyrexia', /Exile ~ from your graveyard: Permanents you control gain indestructible/, ['Island', 'Llanowar Elves'], S => { for (let k = 0; k < 6; k++) S.put(S.g, 'Island'); const e = S.put(S.g, 'Llanowar Elves'); const i = { iid: S.g.nextIid++, card: S.mine }; S.g.graveyard.push(i);
  const m = require('./lib.js').engine().abilityMenu(S.g, i), k = m.findIndex(x => /graveyard/i.test(x.cost || '')); if (k < 0 || !m[k].ok) return 'no usable graveyard ability: ' + (m[k] && m[k].why); S.ev.push(...(require('./lib.js').engine().useAbility(S.g, i, k) || []));
  return S.kw(S.g, e, 'indestructible') && S.g.exile.includes(i) ? ok('the Soul is exiled from the graveyard and Llanowar Elves is indestructible') : 'no indestructible / not exiled'; });
add('Desecrate Reality', /For each opponent, exile up to one target permanent/, ['Wurmcoil Engine'], S => { S.put(S.b, 'Wurmcoil Engine'); S.cast(); return S.b.exile.some(x => x.card.name === 'Wurmcoil Engine') ? ok('the opponent\'s Wurmcoil Engine (mana value 6, even) exiled') : 'nothing exiled'; });
add('Misleading Signpost', /reselect which player or permanent target attacking creature is attacking/, ['Jace Beleren', 'Serra Angel'], S => {
  const G = require('./lib.js').engine(); S.put(S.g, 'Jace Beleren'); S.put(S.b, 'Serra Angel'); for (let k = 0; k < 3; k++) S.put(S.g, 'Island'); S.g.hand.push({ iid: S.g.nextIid++, card: S.mine });
  S.g.activeTurn = false; S.b.activeTurn = true; S.b.battlefield.forEach(q => { q.sick = false; q.tapped = false; });
  S.g.ask = (gg, d) => { if (d.kind === 'instant') return d.options.find(o => o.card && o.card === S.mine); if (d.what === 'signpostAtk' || d.what === 'signpostPw') return d.options[0]; };
  try { S.ev.push(...(G.combat(S.b, []) || [])); } finally { S.g.ask = null; }
  return S.noteHas(/Misleading Signpost: .* now attacks Jace Beleren/) ? ok('cast at the declare attackers step, the Angel was sent at Jace Beleren') : 'no reselect note'; });
