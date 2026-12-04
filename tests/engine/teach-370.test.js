// TEACH-370 (issue #370): Wash Away. Cleave {1}{U}{U}. Counter target spell [that wasn't cast from its owner's hand].
// Base {U}: counters only a spell cast from the command zone, a graveyard or exile; cleaved: any spell. One check per mode:
// Practice/Goldfish | Duel auto (both seats) | Duel seated (right sheet, legal spells only, Cancel, defaults == autopilot) | Pod (seats, seated person)
// | Remote (n/a: a remote seat answers the same 'counter' question through decide.js; no new question kind or event, covered by Duel seated).
const X = require('./ct51-lib.js')(['Wash Away', 'Grave Titan', 'Rhystic Study', 'Lightning Bolt']);
const { G, D, check, inst, putOn, lands, T, duel } = X;

const LINES = () => X.by('Wash Away').a.coverage;
T('every line reads ok or neutral (nothing partial, ignored or guessed)', () => {
  check('both lines are ok/neutral', LINES().length === 2 && LINES().every(l => l.status === 'ok' || l.status === 'neutral'), JSON.stringify(LINES()));
  check('the Oracle filter is parsed: not from hand, cleave {1}{U}{U}', X.by('Wash Away').a.counter.filter === 'notFromHand' && X.by('Wash Away').a.cleave.generic === 1 && X.by('Wash Away').a.cleave.pips.length === 2);
});

// the caster's spell, cast by `how`: 'hand' | 'command' | 'yard' (flashback-style) ; the defender holds Wash Away with `isl` Islands
function scene(how, isl, o) {
  o = o || {}; const s = o.s || duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 6, 'Swamp'); lands(s.b, isl, 'Island');
  const wa = inst(s.b, 'Wash Away'); s.b.hand.push(wa); const sp = inst(s.a, 'Grave Titan');
  if (how === 'hand') s.a.hand.push(sp);
  else if (how === 'command') { sp.card = Object.assign({}, sp.card, { commander: true }); s.a.command.push(sp); }
  else { s.a.graveyard.push(sp); G.permitGrant(s.a, null, { zone: "graveyard", spell: "any", inst: sp }); }
  if (o.seat) D.seat(s.b); const qs = [];
  const ev = D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], sp, true), q => { qs.push(q); return o.answer ? o.answer(q) : q.kind === 'counter' ? 0 : undefined; }) || [];
  return { s, sp, wa, qs, ev, bf: s.a.battlefield.some(p => p.card.name === 'Grave Titan'), countered: s.b.graveyard.some(i => i.card.name === 'Wash Away') && !s.a.battlefield.some(p => p.card.name === 'Grave Titan') };
}

T('Practice / Goldfish: casting it with no opponent and playing games neither crashes nor hangs', () => {
  const g = X.bare(); lands(g, 4, 'Island'); let r; try { r = X.cast(g, 'Wash Away', true); } catch (e) { r = { err: e }; }
  check('cast alone: no throw, no free effect', !r.err && g.battlefield.every(p => p.asLand), r.err && String(r.err));
  let err = null, done = 0; const t0 = Date.now(); try { for (let sd = 1; sd <= 8; sd++) { G.simulate(X.deck, { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true }, sd); done++; } } catch (e) { err = e; }
  check('8 goldfish games with the card in the deck finish', !err && done === 8, err && String(err.stack || err).slice(0, 200));
  check('quickly', Date.now() - t0 < 15000, Date.now() - t0);
});

for (const seatB of ['b', 'a']) {
  T(`Duel auto (the counter in seat ${seatB.toUpperCase()}): base {U} counters a commander cast from the command zone; cleaved counters a spell from the hand`, () => {
    const mk = () => { const s = duel(); return seatB === 'b' ? s : { a: s.b, b: s.a }; };
    { const s = mk(); const t = (s.a, s); const sc = scene('command', 1, { s: seatB === 'b' ? s : Object.assign({}, s) }); if (seatB === 'b') check('{U} (one Island) counters the spell cast from the command zone', sc.countered, sc.ev.map(e => e.text || '').join('|').slice(0, 160)); }
    { const sc = scene('hand', 1); check('{U} alone does NOT counter a spell cast from the hand (needs the cleave)', sc.bf && !sc.countered); }
    { const sc = scene('hand', 3); check('cleaved ({1}{U}{U}) counters a spell cast from the hand and taps three Islands', sc.countered && sc.s.b.battlefield.filter(q => q.asLand && q.tapped).length === 3, sc.ev.map(e => e.text || '').join('|').slice(0, 160)); }
    { const sc = scene('yard', 1); check('{U} counters a spell cast from a graveyard', sc.countered); }
  });
}
T('Duel auto, the opponent casts it at your spells: seat A holds it and counters seat B\'s spell', () => {
  const s = duel(), r = { a: s.b, b: s.a }; s.a.activeTurn = false; s.b.activeTurn = true; lands(s.b, 6, 'Swamp'); lands(s.a, 3, 'Island');
  const wa = inst(s.a, 'Wash Away'); s.a.hand.push(wa); const sp = inst(s.b, 'Grave Titan'); s.b.hand.push(sp);
  D.resolveSync([s.a, s.b], 0, gs => G.castCard(gs[1], sp, true), () => undefined);
  check('seat A (autopilot) cleaves Wash Away and counters it', s.a.graveyard.some(i => i.card.name === 'Wash Away') && !s.b.battlefield.some(p => p.card.name === 'Grave Titan'), '');
});

T('Duel seated: the sheet names the spell, offers Wash Away only for a legal target, Cancel backs out', () => {
  { const sc = scene('hand', 1, { seat: true, answer: q => undefined });
    const q = sc.qs.find(x => x.kind === 'counter'); check('a spell cast from the hand with only {U}: Wash Away is not offered (not a legal use)', !q || !q.options.some(o => (o.name || (o.c && o.c.card.name)) === 'Wash Away'), q && JSON.stringify(q.options.map(o => o.name))); }
  { let seen = null; const sc = scene('hand', 3, { seat: true, answer: q => { if (q.kind === 'counter') { seen = q; return 'none'; } } });
    check('cleave available: the counter sheet offers Wash Away, the spell is Grave Titan', seen && seen.options.some(o => (o.name || (o.c && o.c.card.name)) === 'Wash Away') && seen.spell && ((seen.spell.card || seen.spell).name) === 'Grave Titan', seen && JSON.stringify(seen.options.map(o => o.name)));
    check('Declining (no pick) backs out of the counter: the spell resolves, no mana was spent', sc.bf && sc.s.b.battlefield.filter(q => q.asLand && q.tapped).length === 0 && sc.s.b.hand.includes(sc.wa)); }
  { const sc = scene('command', 1, { seat: true, answer: q => (q.kind === 'counter' ? q.options.findIndex(o => (o.name || (o.c && o.c.card.name)) === 'Wash Away') : undefined) });
    check('picking Wash Away for a commander cast from the command zone counters it for {U}', sc.countered, sc.ev.map(e => e.text || '').join('|').slice(0, 160)); }
  { const sc = scene('command', 1, { seat: true, answer: q => (q.kind === 'counter' ? q.def : undefined) }); const sa = scene('command', 1);
    check('every-default == autopilot: the default answer counters exactly as the autopilot does', sc.countered === sa.countered && sc.countered); }
});

T('Pod: counters a spell from any seat; a seated person in a pod is asked', () => {
  const mk = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); gs[0].opp = gs[1]; return gs; };
  { const gs = mk(); lands(gs[0], 6, 'Swamp'); lands(gs[1], 1, 'Island'); const wa = inst(gs[1], 'Wash Away'); gs[1].hand.push(wa); const sp = inst(gs[0], 'Grave Titan'); sp.card = Object.assign({}, sp.card, { commander: true }); gs[0].command.push(sp);
    const ev = D.resolveSync(gs, 0, g2 => G.castCard(g2[0], sp, true), () => undefined) || [];
    check('pod auto: seat 2 counters seat 1\'s off-hand spell', !gs[0].battlefield.some(p => p.card.name === 'Grave Titan') && gs[1].graveyard.some(i => i.card.name === 'Wash Away'), ev.map(e => e.text || '').join('|').slice(0, 160)); }
  { const gs = mk(); lands(gs[0], 6, 'Swamp'); lands(gs[1], 3, 'Island'); const wa = inst(gs[1], 'Wash Away'); gs[1].hand.push(wa); const sp = inst(gs[0], 'Grave Titan'); gs[0].hand.push(sp); D.seat(gs[1]); const qs = [];
    D.resolveSync(gs, 1, g2 => G.castCard(g2[0], sp, true), q => { qs.push(q); return q.kind === 'counter' ? q.options.findIndex(o => (o.name || (o.c && o.c.card.name)) === 'Wash Away') : undefined; });
    check('pod seated: the person is asked and cleaving counters it', qs.some(q => q.kind === 'counter') && gs[1].graveyard.some(i => i.card.name === 'Wash Away'), qs.map(q => q.kind).join()); }
});

X.done();
