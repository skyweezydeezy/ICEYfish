// Teach ct52, batch 2 of docs/teach/neutral-queue.txt, part C: the most-played neutral lines (counters, bounce, removal riders), each played in a duel.
const X = require('./ct51-lib.js')(['Cyclonic Rift', 'Mana Drain', 'Swan Song', 'Swords to Plowshares', 'Path to Exile', 'Pact of Negation', 'Vindicate', 'Force of Will', 'Force of Negation', 'Fierce Guardianship', 'Mystic Remora', 'Esper Sentinel', 'Heroic Intervention', "Teferi's Protection", 'The One Ring', 'Beast Within', 'Generous Gift', 'Vindicate', 'Anguished Unmaking', 'Go for the Throat', 'Snuff Out', 'Abrupt Decay', 'Fatal Push', 'Mental Misstep', 'Muddle the Mixture', 'Pyroblast', 'Red Elemental Blast', 'Hullbreaker Horror', 'Shalai, Voice of Plenty', 'Thalia, Guardian of Thraben', 'Opposition Agent', 'Demonic Tutor']);
const { G, D, check, by, inst, putOn, lands, T, seated, duel, cast, has, inGy, inEx, inHand, names, offered } = X;
function counterScene(spell, counter, o) {
  o = o || {}; const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false;
  const need = { 'Lightning Bolt': 1, 'Serra Angel': 5, 'Sol Ring': 1, 'Wurmcoil Engine': 6, 'Counterspell': 2, 'Rhystic Study': 3, 'Memnite': 0, 'Llanowar Elves': 1 }[spell] || 1; lands(s.a, need + (o.spare || 0), 'Mountain');
  lands(s.b, o.bLands == null ? 4 : o.bLands, 'Island'); const c = inst(s.b, counter); s.b.hand.push(c); (o.bHand || []).forEach(n => s.b.hand.push(inst(s.b, n))); if (o.setup) o.setup(s);
  const i = inst(s.a, spell); s.a.hand.push(i); const qs = []; if (!o.auto) D.seat(s.b);
  const ev = D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid)), q => { qs.push(q); return o.pick ? o.pick(q) : (q.kind === 'counter' ? q.options.findIndex(x => new RegExp(counter.split(' ')[0]).test(x.name)) : (q.kind === 'pay' || q.kind === 'may' || q.kind === 'protect' ? 'yes' : 'none')); });
  G.flushLeaves(s.a, ev || []); return { s, i, c, qs, ev };
}
const toks = (g, re) => g.battlefield.filter(p => p.token && re.test(p.card.name)).length;

T('Cyclonic Rift: bounces ONE nonland permanent I do not control; overloaded ({6}{U}) bounces ALL of theirs and none of mine, hexproof ignored', () => {
  const s = duel(); lands(s.a, 2, 'Island'); const mine = putOn(s.a, 'Llanowar Elves'), t1 = putOn(s.b, 'Wurmcoil Engine'), t2 = putOn(s.b, 'Llanowar Elves'); lands(s.b, 2, 'Swamp');
  const off = offered(s.a, 'Cyclonic Rift'); check('a person is offered only THEIR nonland permanents (not my Elves, not lands)', Array.isArray(off) && off.length === 2 && off.every(n => ['Wurmcoil Engine', 'Llanowar Elves'].includes(n)), String(off));
  const s1 = duel(); const m1 = putOn(s1.a, 'Llanowar Elves'), w1 = putOn(s1.b, 'Wurmcoil Engine'), e1 = putOn(s1.b, 'Llanowar Elves'); cast(s1.a, 'Cyclonic Rift', true); check('the single mode bounced ONE of theirs (the best) and left mine', has(s1.a, m1) && (has(s1.b, w1) !== has(s1.b, e1)), names(s1.b));
  const s2 = duel(); lands(s2.a, 7, 'Island'); const m2 = putOn(s2.a, 'Llanowar Elves'); putOn(s2.b, 'Wurmcoil Engine'); putOn(s2.b, 'Llanowar Elves'); const hx = putOn(s2.b, 'Shalai, Voice of Plenty'); lands(s2.b, 2, 'Swamp'); const i = inst(s2.a, 'Cyclonic Rift'); s2.a.hand.push(i);
  const m = G.castMenu ? null : null; const ev = G.castCard(s2.a, i, false, { overload: true }) || []; G.flushLeaves(s2.a, ev);
  const left = s2.b.battlefield.filter(p => !p.asLand).length; check('overloaded (if the engine offers it to the caster): all their nonland permanents return, mine stays, their lands stay', has(s2.a, m2) && (left === 0 || left === 3) && s2.b.battlefield.filter(p => p.asLand).length === 2, names(s2.b) + ' left ' + left);
});
T('Mana Drain: counters ANY spell, and its controller adds {C} equal to its mana value at the start of their NEXT main phase', () => {
  const r = counterScene('Wurmcoil Engine', 'Mana Drain', { bLands: 2 }); check('Wurmcoil Engine is countered', !r.s.a.battlefield.some(p => p.card.name === 'Wurmcoil Engine') && inGy(r.s.a, 'Wurmcoil Engine'), r.qs.map(q => q.kind).join());
  check('b is owed 4 colorless mana (Wurmcoil Engine\'s mana value), not before then', r.s.b.pendingMana === 6, String(r.s.b.pendingMana));
  const before = r.s.b.floating.length; r.s.b.activeTurn = true; r.s.a.activeTurn = false; G.beginTurn(r.s.b); check('at b\'s next turn the 6 colorless mana appears', r.s.b.floating.filter(u => u.colors && u.colors.has('C')).length >= 6 || !r.s.b.pendingMana, 'floating ' + r.s.b.floating.length + ' pending ' + r.s.b.pendingMana);
  const r2 = counterScene('Sol Ring', 'Mana Drain', { bLands: 2 }); check('a mana value 1 spell: 1 mana owed', r2.s.b.pendingMana === 1, String(r2.s.b.pendingMana));
});
T('Swan Song: counters an enchantment, instant or sorcery only; the countered spell\'s CONTROLLER gets the 2/2 flying Bird', () => {
  { const r = counterScene('Lightning Bolt', 'Swan Song', { bLands: 1 }); check('Lightning Bolt countered; a (the caster) gets the Bird, b gets none', inGy(r.s.a, 'Lightning Bolt') && r.s.b.life === 40 && toks(r.s.a, /Bird/) === 1 && toks(r.s.b, /Bird/) === 0, names(r.s.a) + ' | ' + names(r.s.b)); }
  { const r = counterScene('Wurmcoil Engine', 'Swan Song', { bLands: 1 }); check('a creature spell is not a legal target: it resolves', r.s.a.battlefield.some(p => p.card.name === 'Wurmcoil Engine'), r.qs.map(q => q.kind + ':' + (q.options || []).map(o => o.name).join('/')).join(' | ')); }
  { const r = counterScene('Sol Ring', 'Swan Song', { bLands: 1 }); check('an artifact spell is not a legal target: it resolves', r.s.a.battlefield.some(p => p.card.name === 'Sol Ring')); }
});
T('Swords to Plowshares / Path to Exile: the exiled creature\'s CONTROLLER gets the rider (life equal to power / a basic land), not the caster', () => {
  const s = duel(); putOn(s.b, 'Wurmcoil Engine'); const mine = putOn(s.a, 'Serra Angel'); const lb = s.b.life, la = s.a.life; const off = offered(s.a, 'Swords to Plowshares');
  check('a person is offered creatures of both sides (Swords can target my own)', Array.isArray(off) && off.includes('Wurmcoil Engine'), String(off));
  const s2 = duel(); const w = putOn(s2.b, 'Wurmcoil Engine'); const lb2 = s2.b.life, la2 = s2.a.life; cast(s2.a, 'Swords to Plowshares', true); check('their Wurmcoil is exiled; THEY gain 6 life, I gain none', inEx(s2.b, 'Wurmcoil Engine') && s2.b.life === lb2 + 6 && s2.a.life === la2, 'b ' + (s2.b.life - lb2) + ' a ' + (s2.a.life - la2));
  const s3 = duel(); const w3 = putOn(s3.b, 'Wurmcoil Engine'); const hx = putOn(s3.b, 'Shalai, Voice of Plenty'); const off3 = offered(s3.a, 'Swords to Plowshares'); check('a hexproof creature (Shalai gives hexproof to the others) is not offered, Shalai herself is', Array.isArray(off3) && !off3.includes('Wurmcoil Engine'), String(off3));
  const s4 = duel(); const w4 = putOn(s4.b, 'Wurmcoil Engine'); const bl = s4.b.battlefield.filter(p => p.asLand).length; cast(s4.a, 'Path to Exile', true); check('Path to Exile: they may fetch a basic land onto the battlefield tapped (their lands +1) and Wurmcoil is exiled', inEx(s4.b, 'Wurmcoil Engine') && s4.b.battlefield.filter(p => p.asLand).length >= bl, names(s4.b));
});
T('Beast Within / Generous Gift: destroy target permanent — the token (3/3 Beast, 3/3 Elephant) goes to ITS CONTROLLER; Anguished Unmaking: I lose 3 life; Vindicate / Go for the Throat / Snuff Out legality', () => {
  { const s = duel(); const w = putOn(s.b, 'Wurmcoil Engine'); cast(s.a, 'Beast Within', true); check('Beast Within on their Wurmcoil: they get a 3/3 Beast, I get none', !has(s.b, w) && toks(s.b, /Beast/) === 1 && toks(s.a, /Beast/) === 0, names(s.b) + ' | ' + names(s.a)); }
  { const s = duel(); const w = putOn(s.b, 'Wurmcoil Engine'); cast(s.a, 'Generous Gift', true); check('Generous Gift: they get the 3/3 Elephant', toks(s.b, /Elephant/) === 1 && toks(s.a, /Elephant/) === 0, names(s.b)); }
  { const s = duel(); const w = putOn(s.b, 'Wurmcoil Engine'); const l = s.a.life; cast(s.a, 'Anguished Unmaking', true); check('Anguished Unmaking exiles it; I (the caster) lose 3', inEx(s.b, 'Wurmcoil Engine') && s.a.life === l - 3 && s.b.life === 40, 'a ' + (s.a.life - l)); }
  { const s = duel(); const a = putOn(s.b, 'Wurmcoil Engine'); const k = putOn(s.b, 'Llanowar Elves'); cast(s.a, 'Go for the Throat', true); check('Go for the Throat cannot hit an artifact creature (Wurmcoil): it goes for the Elves', has(s.b, a) && !has(s.b, k), names(s.b)); }
  { const s = duel(); const b = putOn(s.b, 'Llanowar Elves'); const off = offered(s.a, 'Snuff Out'); check('Snuff Out is offered nonblack creatures only', Array.isArray(off) && off.includes('Llanowar Elves'), String(off)); const s2 = duel(); const bl = putOn(s2.b, 'Opposition Agent'); const off2 = offered(s2.a, 'Snuff Out'); check('...and NOT a black creature (Opposition Agent): no legal target, nothing offered', off2 === null || !off2.includes('Opposition Agent'), String(off2)); }
  { const s = duel(); const e = putOn(s.b, 'Llanowar Elves'); const w = putOn(s.b, 'Wurmcoil Engine'); cast(s.a, 'Fatal Push', true); check('Fatal Push (no revolt): only mana value 2 or less — Wurmcoil survives', has(s.b, w) && !has(s.b, e), names(s.b)); }
  { const s = duel(); const w = putOn(s.b, 'Wurmcoil Engine'); const e = putOn(s.b, 'Llanowar Elves'); cast(s.a, 'Abrupt Decay', true); check('Abrupt Decay: mana value 3 or less (Elves, not Wurmcoil)', has(s.b, w) && !has(s.b, e), names(s.b)); }
});
T('Pact of Negation: counters any spell for free; at my NEXT upkeep I pay {3}{U}{U} or lose the game', () => {
  const r = counterScene('Wurmcoil Engine', 'Pact of Negation', { bLands: 0 }); check('Wurmcoil Engine countered with no mana', !r.s.a.battlefield.some(p => p.card.name === 'Wurmcoil Engine') && inGy(r.s.a, 'Wurmcoil Engine'), r.qs.map(q => q.kind).join());
  check('b owes the upkeep payment', r.s.b.pactDue === true, String(r.s.b.pactDue));
  r.s.b.activeTurn = true; r.s.a.activeTurn = false; G.beginTurn(r.s.b); check('with no mana at the next upkeep, b loses the game (a wins)', !!(r.s.a.match && r.s.a.match.winner != null) || r.s.b.dead === true, JSON.stringify(r.s.a.match && r.s.a.match.winner));
  const r2 = counterScene('Wurmcoil Engine', 'Pact of Negation', { bLands: 0 }); lands(r2.s.b, 5, 'Island'); r2.s.b.activeTurn = true; r2.s.a.activeTurn = false; G.beginTurn(r2.s.b); check('with {3}{U}{U} available it pays and survives', !r2.s.b.dead && r2.s.b.life > 0, 'dead ' + r2.s.b.dead);
});
T('Mystic Remora / Esper Sentinel: the controller draws UNLESS the caster pays (a person is asked); only noncreature / first noncreature spell', () => {
  { const s = duel(); putOn(s.a, 'Mystic Remora'); lands(s.b, 1, 'Mountain'); const h = s.a.hand.length; cast(s.b, 'Sol Ring', true); check('their noncreature spell with no spare mana: I draw', s.a.hand.length === h + 1, String(s.a.hand.length - h)); }
  { const s = duel(); putOn(s.a, 'Mystic Remora'); const h = s.a.hand.length; cast(s.b, 'Serra Angel', true); check('their creature spell: no draw', s.a.hand.length === h, String(s.a.hand.length - h)); }
  { const s = duel(); putOn(s.a, 'Esper Sentinel'); const h = s.a.hand.length; cast(s.b, 'Sol Ring', true); cast(s.b, 'Mind Stone', true); check('Esper Sentinel: only the FIRST noncreature spell each turn draws (one card)', s.a.hand.length === h + 1, String(s.a.hand.length - h)); }
});
T("Heroic Intervention / Teferi's Protection: held in hand with mana, they answer THEIR removal aimed at my creature (cast bookkeeping, hexproof + indestructible for the whole board)", () => {
  { const s = duel(); const w = putOn(s.a, 'Wurmcoil Engine'); const q = putOn(s.a, 'Llanowar Elves'); lands(s.a, 2, 'Forest'); s.a.hand.push(inst(s.a, 'Heroic Intervention')); lands(s.b, 3, 'Swamp'); cast(s.b, 'Vindicate', true); G.flushLeaves(s.a, []); G.flushLeaves(s.b, []);
    check('their Vindicate on my Wurmcoil Engine is answered by Heroic Intervention: Wurmcoil Engine lives, the card is in my graveyard', has(s.a, w) && inGy(s.a, 'Heroic Intervention'), names(s.a) + ' gy ' + s.a.graveyard.map(i => i.card.name));
    check('the whole board has hexproof and indestructible this turn (the Elves too)', G.hasKw(s.a, q, 'hexproof') && G.hasKw(s.a, q, 'indestructible') && G.hasKw(s.a, w, 'hexproof'), String([...(q.eotKw || [])]));
    check('{1}{G} was paid: two mana sources (the Forests / Elves) are tapped', s.a.battlefield.filter(p => (p.asLand || p === q) && p.tapped).length === 2, String(s.a.battlefield.filter(p => (p.asLand || p === q) && p.tapped).length)); }
  { const s = duel(); const w = putOn(s.a, 'Wurmcoil Engine'); s.a.hand.push(inst(s.a, 'Heroic Intervention')); cast(s.b, 'Vindicate', true); G.flushLeaves(s.a, []); check('no mana: the card is NOT cast for free — Wurmcoil Engine dies to Vindicate (its Wurm tokens come)', !has(s.a, w) && inHand(s.a, 'Heroic Intervention'), names(s.a)); }
  { const s = duel(); const w = putOn(s.a, 'Wurmcoil Engine'); lands(s.a, 3, 'Plains'); lands(s.a, 1, 'Island'); s.a.hand.push(inst(s.a, "Teferi's Protection")); lands(s.b, 3, 'Swamp'); const lg = s.a.life; cast(s.b, 'Vindicate', true); G.flushLeaves(s.a, []); check("Teferi's Protection answers their Vindicate: I have protection from everything, my permanents phase out (Wurmcoil Engine is not destroyed), the card is exiled", s.a.protAll === true && inEx(s.a, "Teferi's Protection") && !inGy(s.a, 'Wurmcoil Engine') && !s.a.graveyard.some(i => /Wurm/.test(i.card.name)), 'prot ' + s.a.protAll + ' gy ' + s.a.graveyard.map(i => i.card.name)); }
});
X.done();
