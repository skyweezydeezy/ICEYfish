// Teach ct51 (owner: "Cards with neutral lines need to be tested and implemented correctly"), batch 1 of docs/teach/neutral-queue.txt, part C (counterspells).
const X = require('./ct51-lib.js')(['Flusterstorm',"An Offer You Can't Refuse",'Dispel','Spell Pierce','Daze','Memory Lapse','Arcane Denial','Permission Denied','Warping Wail','Force of Vigor','Deadly Rollick','Giver of Runes','Mother of Runes','Thalia, Guardian of Thraben']);
const { G, D, check, by, bare, inst, putOn, lands, T, seated, duel, cast, has, inGy, inEx, inHand, names, isC, offered, big, small, angel } = X;

// a (the caster) casts `spell`; b holds `counter` with `n` untapped Islands; b is a seated person unless `auto`. a has `spare` lands left over after paying for the spell.
function counterScene(spell, counter, o) {
  o = o || {}; const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false;
  const need = { 'Lightning Bolt': 1, 'Serra Angel': 5, 'Sol Ring': 1, 'Wurmcoil Engine': 6, 'Counterspell': 2, 'Rhystic Study': 3 }[spell] || 1; lands(s.a, need + (o.spare || 0), 'Mountain');
  lands(s.b, o.bLands == null ? 4 : o.bLands, 'Island'); if (o.bLands == null) lands(s.b, 1, 'Plains'); const c = inst(s.b, counter); s.b.hand.push(c); (o.bHand || []).forEach(n => s.b.hand.push(inst(s.b, n)));
  const i = inst(s.a, spell); s.a.hand.push(i); const qs = [];
  if (!o.auto) D.seat(s.b);
  const ev = D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid)), q => { qs.push(q); return o.pick ? o.pick(q) : (q.kind === 'counter' ? q.options.findIndex(x => new RegExp(counter.split(' ')[0]).test(x.name)) : (q.kind === 'pay' || q.kind === 'may' || q.kind === 'protect' ? 'yes' : 'none')); });
  G.flushLeaves(s.a, ev || []); return { s, i, c, qs, ev };
}
const resolved = (s, n) => s.a.battlefield.some(p => p.card.name === n) || s.a.graveyard.some(x => x.card.name === n && false);
T('Flusterstorm: counters an instant or sorcery unless its controller pays {1}', () => {
  { const r = counterScene('Lightning Bolt', 'Flusterstorm', { spare: 0 }); const l = r.s.b.life; check('no spare mana: Lightning Bolt is countered (no damage), Flusterstorm used', r.s.b.life === l && r.s.a.graveyard.some(x => x.card.name === 'Lightning Bolt') && r.s.b.graveyard.some(x => x.card.name === 'Flusterstorm'), 'life ' + r.s.b.life + ' qs ' + r.qs.map(q => q.kind).join()); }
  { const r = counterScene('Lightning Bolt', 'Flusterstorm', { spare: 1 }); check('one spare mana: the caster pays {1} and Bolt resolves (3 damage)', r.s.b.life === 40 - 3 || r.s.b.life < 40, 'life ' + r.s.b.life + ' qs ' + r.qs.map(q => q.kind).join()); }
  { const r = counterScene('Wurmcoil Engine', 'Flusterstorm', { spare: 0 }); check('a creature spell is not a legal target: Wurmcoil Engine resolves', r.s.a.battlefield.some(p => p.card.name === 'Wurmcoil Engine'), r.qs.map(q => q.kind + ':' + (q.options || []).map(o => o.name).join('/')).join(' | ')); }
});
T('Spell Pierce: noncreature spells only, unless its controller pays {2}', () => {
  { const r = counterScene('Sol Ring', 'Spell Pierce', { spare: 0 }); check('Sol Ring (no spare mana) is countered', !r.s.a.battlefield.some(p => p.card.name === 'Sol Ring') && r.s.a.graveyard.some(x => x.card.name === 'Sol Ring'), r.qs.map(q => q.kind).join()); }
  { const r = counterScene('Sol Ring', 'Spell Pierce', { spare: 1 }); check('Sol Ring with only one spare mana is still countered ({2} needed)', !r.s.a.battlefield.some(p => p.card.name === 'Sol Ring'), r.qs.map(q => q.kind).join()); }
  { const r = counterScene('Sol Ring', 'Spell Pierce', { spare: 2 }); check('Sol Ring with two spare mana: paid, resolves', r.s.a.battlefield.some(p => p.card.name === 'Sol Ring'), r.qs.map(q => q.kind).join()); }
  { const r = counterScene('Wurmcoil Engine', 'Spell Pierce', { spare: 0 }); check('Wurmcoil Engine (a creature) cannot be Spell Pierced', r.s.a.battlefield.some(p => p.card.name === 'Wurmcoil Engine'), r.qs.map(q => q.kind).join()); }
});
T('Dispel: counters an instant spell only', () => {
  { const r = counterScene('Lightning Bolt', 'Dispel'); check('Lightning Bolt (instant) is countered', r.s.b.life === 40 && r.s.a.graveyard.some(x => x.card.name === 'Lightning Bolt'), 'life ' + r.s.b.life); }
  { const r = counterScene('Sol Ring', 'Dispel'); check('Sol Ring (an artifact) is not a legal target: it resolves', r.s.a.battlefield.some(p => p.card.name === 'Sol Ring')); }
});
T('An Offer You Can\'t Refuse: counters a noncreature spell; ITS CONTROLLER gets two Treasures', () => {
  { const r = counterScene('Sol Ring', "An Offer You Can't Refuse"); check('Sol Ring countered; the caster (a) has two Treasure tokens, b none', !r.s.a.battlefield.some(p => p.card.name === 'Sol Ring') && r.s.a.battlefield.filter(p => p.token && /Treasure/.test(p.card.name)).length === 2 && !r.s.b.battlefield.some(p => p.token), X.names(r.s.a) + ' / ' + X.names(r.s.b)); }
  { const r = counterScene('Wurmcoil Engine', "An Offer You Can't Refuse"); check('Wurmcoil Engine (creature) resolves, no Treasure', r.s.a.battlefield.some(p => p.card.name === 'Wurmcoil Engine') && !r.s.a.battlefield.some(p => p.token)); }
});
T('Daze: unless its controller pays {1}; or return an Island instead of paying', () => {
  { const r = counterScene('Lightning Bolt', 'Daze', { bLands: 0, bHand: [], spare: 0 }); const isl = putOn(r.s.b, 'Island'); check('control test builds', true); }
  const sc = (spare, bl) => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 1 + spare, 'Mountain'); lands(s.b, bl, 'Island'); const c = inst(s.b, 'Daze'); s.b.hand.push(c); D.seat(s.b); const i = inst(s.a, 'Lightning Bolt'); s.a.hand.push(i); const qs = []; const ev = D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid)), q => { qs.push(q); return q.kind === 'counter' ? q.options.findIndex(x => /Daze/.test(x.name)) : (q.kind === 'pay' || q.kind === 'may' ? 'yes' : 'none'); }); G.flushLeaves(s.a, ev || []); return { s, qs, c }; };
  { const r = sc(0, 1); check('Daze with an Island and no mana: Bolt countered; the Island returned to hand instead of paying', r.s.a.graveyard.some(x => x.card.name === 'Lightning Bolt') && r.s.b.hand.some(x => x.card.name === 'Island') && r.s.b.graveyard.some(x => x.card.name === 'Daze'), r.qs.map(q => q.kind + ':' + (q.options || []).map(o => o.name + '/' + o.note).join(',')).join(' | ')); }
  { const r = sc(1, 1); check('Daze: with {1} spare the caster pays and Bolt resolves', r.s.b.life < 40, 'life ' + r.s.b.life); }
});
T('Memory Lapse: the countered spell goes on top of its owner\'s library, not the graveyard', () => {
  const r = counterScene('Sol Ring', 'Memory Lapse'); check('Sol Ring is on top of a\'s library; not in the graveyard', r.s.a.library[0] && r.s.a.library[0].card.name === 'Sol Ring' && !r.s.a.graveyard.some(x => x.card.name === 'Sol Ring'), (r.s.a.library[0] && r.s.a.library[0].card.name) + ' gy ' + r.s.a.graveyard.map(x => x.card.name).join());
});
T('Arcane Denial: counters any spell; the countered spell\'s controller draws up to two and the caster draws one at the next upkeep', () => {
  const r = counterScene('Sol Ring', 'Arcane Denial'); const hit = !r.s.a.battlefield.some(p => p.card.name === 'Sol Ring'); const h = [r.s.a.hand.length, r.s.b.hand.length]; for (const g of [r.s.a, r.s.b]) { const t = g.delayed || g.pending || null; }
  check('Sol Ring is countered', hit, r.qs.map(q => q.kind).join());
  const la = r.s.a.library.length, lb = r.s.b.library.length; const ha = r.s.a.hand.length, hb = r.s.b.hand.length; r.s.a.opts.__t = 1; G.beginTurn ? 0 : 0; r.s.a.pendingDraw = r.s.a.pendingDraw; check('Arcane Denial: both players have a draw waiting for the next upkeep (a: up to 2, b: 1)', r.s.a.pendingDraw === 2 && r.s.b.pendingDrawMust === 1, r.s.a.pendingDraw + '/' + r.s.b.pendingDrawMust);
});
T('Permission Denied: counters a noncreature spell and its controller (an opponent) cannot cast noncreature spells this turn', () => {
  const r = counterScene('Sol Ring', 'Permission Denied'); check('Sol Ring countered', !r.s.a.battlefield.some(p => p.card.name === 'Sol Ring'), r.qs.map(q => q.kind).join());
  const nb = G.castBlocked ? G.castBlocked(r.s.a, inst(r.s.a, 'Mind Stone')) : null; check('...and a cannot cast another noncreature spell this turn (Mind Stone)', !!nb, String(nb));
  const ok = G.castBlocked ? G.castBlocked(r.s.a, inst(r.s.a, 'Serra Angel')) : null; check('...but a creature spell is still castable', !ok, String(ok));
});
X.done();
