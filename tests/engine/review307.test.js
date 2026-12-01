// Review of PR #307 (v302): declined Misdirection / Deflecting Swat must not be cast; Soulless Jailer must also stop cards played from exile that sit in hand with permission metadata
const X = require('./ct51-lib.js')(['Deflecting Swat', 'Misdirection', 'Murder', 'Soulless Jailer', 'Light Up the Stage', 'Serra Angel', 'Memnite', 'Wurmcoil Engine', 'Lightning Bolt', 'Counterspell', 'Island', 'Swamp', 'Mountain']);
const { G, D, check, putOn, lands, T, duel, inst, names, inHand } = X;
function resp(spell, o) {
  o = o || {}; const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 3, 'Swamp'); if (o.setup) o.setup(s);
  const i = inst(s.a, spell); s.a.hand.push(i); const qs = []; D.seat(s.b);
  const ev = D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid)), q => { qs.push(q); return o.pick ? o.pick(q) : 'none'; }); G.flushLeaves(s.a, ev || []); return { s, qs, ev };
}
const declineAll = () => 'none';
T('declining a free Deflecting Swat (two replacement targets): Swat stays in hand, the Angel dies', () => {
  const r = resp('Murder', { setup: s => { const c = putOn(s.b, 'Serra Angel'); c.card = Object.assign({}, c.card, { commander: true }); putOn(s.a, 'Memnite'); putOn(s.a, 'Wurmcoil Engine'); s.b.hand.push(inst(s.b, 'Deflecting Swat')); }, pick: declineAll });
  check('Swat still in hand, Angel dead, both of their creatures alive', inHand(r.s.b, 'Deflecting Swat') && !r.s.b.battlefield.some(p => p.card.name === 'Serra Angel') && r.s.a.battlefield.length >= 5, 'hand ' + r.s.b.hand.map(i => i.card.name) + ' | b ' + names(r.s.b) + ' | a ' + names(r.s.a));
});
T('declining Misdirection (pitch a blue card): nothing pitched, Misdirection in hand, Angel dies', () => {
  const r = resp('Murder', { setup: s => { putOn(s.b, 'Serra Angel'); putOn(s.a, 'Memnite'); putOn(s.a, 'Wurmcoil Engine'); s.b.hand.push(inst(s.b, 'Misdirection'), inst(s.b, 'Counterspell')); }, pick: declineAll });
  check('Misdirection and Counterspell both still in hand, Angel dead', inHand(r.s.b, 'Misdirection') && inHand(r.s.b, 'Counterspell') && !r.s.b.battlefield.some(p => p.card.name === 'Serra Angel'), 'hand ' + r.s.b.hand.map(i => i.card.name) + ' | b ' + names(r.s.b));
});
T('accepting still works with two targets (regression)', () => {
  const r = resp('Murder', { setup: s => { putOn(s.b, 'Serra Angel'); putOn(s.a, 'Memnite'); putOn(s.a, 'Wurmcoil Engine'); s.b.hand.push(inst(s.b, 'Misdirection'), inst(s.b, 'Counterspell')); }, pick: q => q.kind === 'protect' ? 0 : q.kind === 'target' && q.what === 'redirect' ? q.options.findIndex(o => /Memnite/.test(o.name)) : 'none' });
  check('Angel lives, Memnite died, Misdirection spent', r.s.b.battlefield.some(p => p.card.name === 'Serra Angel') && !r.s.a.battlefield.some(p => p.card.name === 'Memnite') && !inHand(r.s.b, 'Misdirection'), names(r.s.a));
});
// Soulless Jailer vs. cards played from exile
const exilePlay = (g, name, from) => { const i = inst(g, name); i.temp = g.turn; i.permUntil = 'turn'; if (from) i.permFrom = from; g.hand.push(i); return i; };
T('Soulless Jailer: Light Up the Stage exile-play Bolt cannot be cast (hand-held with permission metadata); a creature can', () => {
  const g = X.bare(); lands(g, 3, 'Mountain'); const bolt = exilePlay(g, 'Lightning Bolt', 'exile'), mem = exilePlay(g, 'Memnite', 'exile');
  check('before the Jailer, Bolt is castable', !G.castBlocked(g, bolt));
  putOn(g, 'Soulless Jailer');
  check('with the Jailer, Bolt (exile permission) is blocked', G.castBlocked(g, bolt) === true);
  check('with the Jailer, a creature played from exile is still allowed', !G.castBlocked(g, mem));
  const b2 = exilePlay(g, 'Lightning Bolt'); check('permission without permFrom (impulse default) is blocked', G.castBlocked(g, b2) === true);
  const b3 = exilePlay(g, 'Lightning Bolt', 'graveyard'); check('graveyard permission is blocked', G.castBlocked(g, b3) === true);
  const real = inst(g, 'Lightning Bolt'); g.hand.push(real); check('a Bolt really in hand is still allowed', !G.castBlocked(g, real));
});
T('Soulless Jailer: real Light Up the Stage then Bolt does not damage; hand menu does not offer it', () => {
  const s = duel(); const g = s.a; g.activeTurn = true; lands(g, 3, 'Mountain'); putOn(s.b, 'Soulless Jailer'); const bolt = inst(g, 'Lightning Bolt'); g.library.unshift(bolt, inst(g, 'Memnite'));
  const l = inst(g, 'Light Up the Stage'); g.hand.push(l); G.castCard(g, l, true);
  const got = g.hand.find(i => i.card.name === 'Lightning Bolt'); const life = s.b.life;
  check('Bolt is in hand under exile permission', !!got && got.temp != null, got && got.permFrom);
  if (got) { const ev = G.castCard(g, got, true) || []; check('casting it did nothing: still in hand, no damage', g.hand.includes(got) && s.b.life === life, 'life ' + life + '->' + s.b.life); }
});
X.done();
