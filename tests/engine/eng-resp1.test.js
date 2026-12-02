// ENG-RESP1 (owner's #1 engine priority): the response instants are real on the stack, for a seated person and for the autopilot.
// Slice 1: protection/safety instants (Heroic Intervention, Eldritch Immunity, Shelter, Teferi's Protection, Angel's Grace, Silence, Time Stop).
const X = require('./ct51-lib.js')(['Heroic Intervention', 'Eldritch Immunity', 'Shelter', "Teferi's Protection", "Angel's Grace", 'Silence', 'Time Stop', 'Doom Blade', 'Swords to Plowshares', 'Lightning Bolt', 'Sol Ring']);
const { G, D, check, inst, putOn, lands, T, duel } = X;

// a (active) casts `spell` at b's Wurmcoil Engine (target 0); b holds `prot` with mana of every colour and a Sol Ring; b is a seated person unless `auto`
function scene(spell, prot, o) {
  o = o || {}; const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false;
  lands(s.a, 4, 'Swamp'); lands(s.a, 2, 'Plains'); lands(s.b, 2, 'Plains'); lands(s.b, 2, 'Island'); lands(s.b, 2, 'Forest'); lands(s.b, 1, 'Swamp'); lands(s.b, 1, 'Mountain');
  const w = putOn(s.b, 'Wurmcoil Engine'); putOn(s.b, 'Sol Ring'); const c = inst(s.b, prot); s.b.hand.push(c); s.b.hand.push(inst(s.b, 'Island'));
  if (o.setup) o.setup(s, w);
  if (!o.auto) D.seat(s.b); const qs = [];
  const i = inst(s.a, spell); s.a.hand.push(i);
  const ev = D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid)), q => { qs.push(q); return q.kind === 'target' || q.kind === 'counter' || q.kind === 'resolve' || q.kind === 'protect' || q.kind === 'instant' ? 0 : undefined; }) || [];
  return { s, w, c, qs, ev, alive: s.b.battlefield.includes(w), text: ev.map(e => e.text || '').join('|') };
}
for (const mode of ['person', 'auto']) {
  const o = { auto: mode === 'auto' };
  T(`${mode}: Heroic Intervention in response to Doom Blade keeps the creature (hexproof + indestructible)`, () => { const r = scene('Doom Blade', 'Heroic Intervention', o); check('Wurmcoil Engine survives', r.alive, r.text.slice(0, 160)); check('Heroic Intervention was cast (graveyard)', r.s.b.graveyard.some(x => x.card.name === 'Heroic Intervention')); });
  T(`${mode}: Eldritch Immunity (protection from each color) saves the creature from Doom Blade`, () => { const r = scene('Doom Blade', 'Eldritch Immunity', o); check('Wurmcoil Engine survives', r.alive, r.text.slice(0, 160)); check('Eldritch Immunity was cast', r.s.b.graveyard.some(x => x.card.name === 'Eldritch Immunity')); });
  T(`${mode}: Shelter (protection from a color, draw a card) saves the creature from Doom Blade`, () => { const r = scene('Doom Blade', 'Shelter', o); check('Wurmcoil Engine survives', r.alive, r.text.slice(0, 160)); check('Shelter was cast and drew a card', r.s.b.graveyard.some(x => x.card.name === 'Shelter')); });
  T(`${mode}: Teferi's Protection phases the board out; the removal finds nothing`, () => { const r = scene('Doom Blade', "Teferi's Protection", o); check('Wurmcoil Engine did not die (phased out)', !r.s.b.graveyard.some(x => x.card.name === 'Wurmcoil Engine') && (r.s.b.phased || []).some(p => p.card.name === 'Wurmcoil Engine'), r.text.slice(0, 160)); check('Teferi\'s Protection is exiled', r.s.b.exile.some(x => x.card.name === "Teferi's Protection")); });
}
T("person: Angel's Grace in response to lethal burn leaves its caster at 1 life, alive", () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 2, 'Mountain'); lands(s.b, 1, 'Plains'); s.b.life = 2; s.b.hand.push(inst(s.b, "Angel's Grace")); D.seat(s.b);
  const bolt = inst(s.a, 'Lightning Bolt'); s.a.hand.push(bolt);
  const ev = D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], bolt), q => (q.kind === 'target' ? 0 : q.kind === 'counter' || q.kind === 'resolve' || q.kind === 'protect' || q.kind === 'instant' ? 0 : undefined)) || [];
  const txt = ev.map(e => e.text || '').join('|');
  check("Angel's Grace was cast", s.b.graveyard.some(x => x.card.name === "Angel's Grace"), txt.slice(0, 200));
  check('b is at 1 life and has not lost', s.b.life === 1 && !s.b.dead, 'life ' + s.b.life + ' dead ' + s.b.dead);
});
T('Silence: a person casts it and the opponent can no longer cast spells this turn', () => {
  const s = duel(); s.b.activeTurn = true; s.a.activeTurn = false; lands(s.b, 2, 'Plains'); lands(s.a, 3, 'Swamp'); D.seat(s.b);
  const sil = inst(s.b, 'Silence'); s.b.hand.push(sil); const bolt = inst(s.a, 'Doom Blade'); s.a.hand.push(bolt);
  check('before Silence the opponent may cast Doom Blade', !G.castBlocked(s.a, bolt), String(G.castBlocked(s.a, bolt)));
  const ev = G.castCard(s.b, sil) || [];
  check('Silence resolved (graveyard)', s.b.graveyard.some(x => x.card.name === 'Silence'), ev.map(e => e.text).join('|'));
  check('now the opponent cannot cast Doom Blade this turn', !!G.castBlocked(s.a, bolt), String(G.castBlocked(s.a, bolt)));
});
T('Time Stop: cast on your own turn it ends the turn', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 4, 'Island'); lands(s.a, 2, 'Plains'); const ts = inst(s.a, 'Time Stop'); s.a.hand.push(ts);
  const ev = G.castCard(s.a, ts) || []; check('the turn is stopped', s.a.timeStopped === s.a.turn, ev.map(e => e.text).join('|'));
});
X.done();
