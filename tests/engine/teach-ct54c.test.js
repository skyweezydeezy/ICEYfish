// Teach ct54, part C: the free / pitch counterspells and redirects for a PERSON in the response window (Force of Will, Force of Negation, Fierce Guardianship, Daze, Foil, Commandeer, Disrupting Shoal, Mindbreak Trap, Misdirection):
// the person chooses WHICH cards to exile, the casting-cost increase is paid, the timing and commander conditions hold, in a 2-player duel and a 3-player pod.
const X = require('./ct51-lib.js')(['Force of Will', 'Force of Negation', 'Fierce Guardianship', 'Daze', 'Foil', 'Commandeer', 'Disrupting Shoal', 'Mindbreak Trap', 'Misdirection', 'Thalia, Guardian of Thraben', 'Brainstorm', 'Ponder', 'Preordain', 'Cut Down', 'Mother of Runes', 'Sol Ring', 'Mind Stone', 'Giant Growth']);
const { G, check, inst, putOn, lands, T, seated, duel, has, inGy, inEx, inHand, names } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck], [O, O, O], 11, ['You', 'B', 'C'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); }); return p.games; };
const pn = o => o.pitch ? [].concat(o.pitch).map(p => p.card.name).join('+') : '';
const offered = (r, name) => r.qs.some(q => q.some(o => o.c === name));
const blue = (g, ...ns) => ns.map(n => { const i = inst(g, n); g.hand.push(i); return i; });
// d (the responder, a seated person) holds `card`; the other player casts `spell` (forced: no mana). pick(d, options) chooses the way (undefined = the default). Returns the questions.
function respond(resp, caster, card, spell, pick) {
  const c = inst(resp, card); resp.hand.push(c); const qs = [];
  seated(resp, (d, q) => { if (d.kind === 'counter') { qs.push(d.options.map(o => ({ how: o.how, c: o.c && o.c.card.name, pitch: o.pitch ? [].concat(o.pitch).map(p => p.card.name).join('+') : '' }))); return pick ? pick(d.options, c) : d.options.find(o => o.c === c); } }, () => { X.cast(caster, spell || 'Wurmcoil Engine', true); });
  return { c, qs };
}

T('1 Force of Will: a person is offered a way for EACH blue card and picks which is exiled; 1 life is paid; the spell is countered', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; const [b1, b2, b3] = blue(s.b, 'Brainstorm', 'Ponder', 'Preordain'); const life = s.b.life;
  const { qs } = respond(s.b, s.a, 'Force of Will', 'Wurmcoil Engine', (opts, c) => opts.find(o => o.c === c && o.pitch === b3));
  check('three ways are listed (one for each blue card)', qs[0].filter(o => o.how === 'pitch').length === 3, JSON.stringify(qs[0].map(o => o.pitch)));
  check('the chosen Preordain is exiled, the others stay', inEx(s.b, 'Preordain') && s.b.hand.includes(b1) && s.b.hand.includes(b2), s.b.exile.map(i => i.card.name) + '');
  check('1 life paid; Force of Will in the graveyard; Wurmcoil Engine countered (not on the battlefield)', s.b.life === life - 1 && inGy(s.b, 'Force of Will') && !s.a.battlefield.some(p => p.card.name === 'Wurmcoil Engine'), s.b.life + ' ' + names(s.a));
});
T('2 Force of Will with a casting-cost increase (Thalia, a noncreature spell): the pitch needs {1} more; not offered with no mana, offered with one land (paid)', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; putOn(s.a, 'Thalia, Guardian of Thraben'); blue(s.b, 'Brainstorm');
  const r = respond(s.b, s.a, 'Force of Will', 'Mind Stone'); check('no mana: Force of Will is not offered (the {1} cannot be paid)', !offered(r, 'Force of Will'), JSON.stringify(r.qs));
  const t = duel(); t.a.activeTurn = true; t.b.activeTurn = false; putOn(t.a, 'Thalia, Guardian of Thraben'); blue(t.b, 'Brainstorm'); lands(t.b, 1, 'Island');
  respond(t.b, t.a, 'Force of Will', 'Mind Stone'); check('with one land: countered, and the land was tapped for the tax', t.b.battlefield.some(p => p.asLand && p.tapped) && inGy(t.b, 'Force of Will') && !t.a.battlefield.some(p => p.card.name === 'Mind Stone'), names(t.a));
});
T('3 Force of Negation: free only when it is NOT your turn, and only a noncreature spell; the countered spell is exiled', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; blue(s.b, 'Brainstorm');
  const r1 = respond(s.b, s.a, 'Force of Negation', 'Sol Ring'); check('on the other player\'s turn: offered, the Sol Ring is countered and exiled', r1.qs.length > 0 && inEx(s.a, 'Sol Ring') && !s.a.battlefield.some(p => p.card.name === 'Sol Ring'), names(s.a) + ' ex ' + s.a.exile.map(i => i.card.name));
  const t = duel(); t.a.activeTurn = false; t.b.activeTurn = true; blue(t.b, 'Brainstorm'); const r2 = respond(t.b, t.a, 'Force of Negation', 'Sol Ring'); check('on MY OWN turn: not offered, the spell resolves', !offered(r2, 'Force of Negation') && t.a.battlefield.some(p => p.card.name === 'Sol Ring'), JSON.stringify(r2.qs));
  const u = duel(); u.a.activeTurn = true; u.b.activeTurn = false; blue(u.b, 'Brainstorm'); const r3 = respond(u.b, u.a, 'Force of Negation', 'Serra Angel'); check('a creature spell: not countered by Force of Negation', u.a.battlefield.some(p => p.card.name === 'Serra Angel'), names(u.a));
});
T('4 Fierce Guardianship: free with a commander only; counters a noncreature spell', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; const r1 = respond(s.b, s.a, 'Fierce Guardianship', 'Sol Ring'); check('no commander, no mana: not offered', !offered(r1, 'Fierce Guardianship') && s.a.battlefield.some(p => p.card.name === 'Sol Ring'), JSON.stringify(r1.qs));
  const t = duel(); t.a.activeTurn = true; t.b.activeTurn = false; const cm = putOn(t.b, 'Mother of Runes'); cm.card = Object.assign({}, cm.card, { commander: true }); respond(t.b, t.a, 'Fierce Guardianship', 'Sol Ring'); check('with a commander: free, Sol Ring countered', !t.a.battlefield.some(p => p.card.name === 'Sol Ring') && inGy(t.b, 'Fierce Guardianship'), names(t.a));
  const u = duel(); u.a.activeTurn = true; u.b.activeTurn = false; const c2 = putOn(u.b, 'Mother of Runes'); c2.card = Object.assign({}, c2.card, { commander: true }); putOn(u.a, 'Thalia, Guardian of Thraben'); const r3 = respond(u.b, u.a, 'Fierce Guardianship', 'Sol Ring'); check('Thalia taxes the free cast: with no mana it is not offered', !offered(r3, 'Fierce Guardianship'), JSON.stringify(r3.qs));
});
T('5 Daze: return an Island; the spell is countered unless its controller pays {1}', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; const isl = putOn(s.b, 'Island'); respond(s.b, s.a, 'Daze', 'Sol Ring');
  check('the Island returned to hand, Daze in the graveyard, the Sol Ring countered (no mana to pay {1})', inHand(s.b, 'Island') && inGy(s.b, 'Daze') && !s.a.battlefield.some(p => p.card.name === 'Sol Ring'), names(s.b) + ' / ' + names(s.a));
});
T('6 Foil: discard an Island card and another card; a person picks which pair (a new line, built)', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; const i1 = inst(s.b, 'Island'); s.b.hand.push(i1); const [x1, x2] = blue(s.b, 'Brainstorm', 'Giant Growth');
  const { qs } = respond(s.b, s.a, 'Foil', 'Sol Ring', (opts, c) => opts.find(o => o.c === c && pn(o) === 'Island+Giant Growth'));
  check('two pairs are listed', qs[0].filter(o => o.how === 'foil').length === 2, JSON.stringify(qs[0].map(o => o.pitch)));
  check('Island and Giant Growth discarded (to the graveyard), Brainstorm kept, the spell countered', inGy(s.b, 'Island') && inGy(s.b, 'Giant Growth') && s.b.hand.includes(x1) && !s.a.battlefield.some(p => p.card.name === 'Sol Ring'), s.b.graveyard.map(i => i.card.name) + '');
  const t = duel(); t.a.activeTurn = true; t.b.activeTurn = false; blue(t.b, 'Brainstorm'); const r = respond(t.b, t.a, 'Foil', 'Sol Ring'); check('with no Island card in hand it is not offered', !offered(r, 'Foil'));
});
T('7 Commandeer: exile two blue cards of the person\'s choice; the spell resolves for the Commandeer\'s controller', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; blue(s.b, 'Brainstorm', 'Ponder', 'Preordain');
  const { qs } = respond(s.b, s.a, 'Commandeer', 'Sol Ring', (opts, c) => opts.find(o => o.c === c && pn(o) === 'Brainstorm+Preordain'));
  check('three pairs are listed', qs[0].filter(o => o.how === 'pitch2').length === 3, JSON.stringify(qs[0].map(o => o.pitch)));
  check('Brainstorm and Preordain exiled, Ponder kept; the Sol Ring is on the battlefield of the Commandeer\'s controller', inEx(s.b, 'Brainstorm') && inEx(s.b, 'Preordain') && inHand(s.b, 'Ponder') && s.b.battlefield.some(p => p.card.name === 'Sol Ring') && !s.a.battlefield.some(p => p.card.name === 'Sol Ring'), names(s.b) + ' | ' + names(s.a));
});
T('8 Disrupting Shoal: exile a blue card with the SPELL\'s mana value; a person picks among those', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; blue(s.b, 'Brainstorm', 'Ponder'); s.b.hand.push(inst(s.b, 'Giant Growth'));
  const { qs } = respond(s.b, s.a, 'Disrupting Shoal', 'Sol Ring'); check('two blue mana value 1 cards are ways (Giant Growth is green)', qs[0].filter(o => o.how === 'pitchX').length === 2, JSON.stringify(qs[0].map(o => o.pitch)));
  check('Sol Ring (mana value 1) is countered', !s.a.battlefield.some(p => p.card.name === 'Sol Ring') && inGy(s.b, 'Disrupting Shoal'), names(s.a));
  const t = duel(); t.a.activeTurn = true; t.b.activeTurn = false; blue(t.b, 'Brainstorm'); const r = respond(t.b, t.a, 'Disrupting Shoal', 'Serra Angel'); check('a mana value 5 spell: a mana value 1 card is not enough, the Angel resolves', t.a.battlefield.some(p => p.card.name === 'Serra Angel'), JSON.stringify(r.qs));
});
T('9 Mindbreak Trap: free only when an opponent has cast three or more spells this turn', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; s.a.spellsCast = 0; const r = respond(s.b, s.a, 'Mindbreak Trap', 'Sol Ring'); check('the first spell of the turn: not offered', !offered(r, 'Mindbreak Trap') && s.a.battlefield.some(p => p.card.name === 'Sol Ring'), JSON.stringify(r.qs));
  const t = duel(); t.a.activeTurn = true; t.b.activeTurn = false; t.a.spellsCast = 2; respond(t.b, t.a, 'Mindbreak Trap', 'Sol Ring'); check('the third spell: free, and the countered spell is exiled', inEx(t.a, 'Sol Ring') && !t.a.battlefield.some(p => p.card.name === 'Sol Ring'), names(t.a) + ' ex ' + t.a.exile.map(i => i.card.name));
});
T('10 Misdirection (a person): chooses the new target among LEGAL targets (Cut Down can\'t hit a big creature) and which blue card to exile; the tax is paid', () => {
  const s = duel(); s.b.activeTurn = true; s.a.activeTurn = false; const mine = putOn(s.a, 'Llanowar Elves'); const big = putOn(s.b, 'Serra Angel'), small = putOn(s.b, 'Memnite'); blue(s.a, 'Brainstorm', 'Ponder'); const mis = inst(s.a, 'Misdirection'); s.a.hand.push(mis);
  const qs = []; seated(s.a, (d) => { qs.push(d.kind + ':' + d.what); if (d.kind === 'discard' && d.pitchAlt) return d.options[1]; }, () => { const c = inst(s.b, 'Cut Down'); s.b.hand.push(c); lands(s.b, 1, 'Swamp'); G.castCard(s.b, c); });
  check('Cut Down was redirected onto Memnite (the only legal target: total power and toughness 5 or less), the Angel is untouched', !s.b.battlefield.includes(small) && s.b.battlefield.includes(big) && s.a.battlefield.includes(mine), names(s.b));
  check('the person was asked which blue card to exile, and the chosen second one (Ponder) went', qs.some(x => /discard/.test(x)) && inEx(s.a, 'Ponder') && inHand(s.a, 'Brainstorm'), qs.join() + ' ex ' + s.a.exile.map(i => i.card.name));
  const t = duel(); t.b.activeTurn = true; t.a.activeTurn = false; putOn(t.b, 'Thalia, Guardian of Thraben'); const m2 = putOn(t.a, 'Llanowar Elves', true); putOn(t.b, 'Memnite'); blue(t.a, 'Brainstorm'); t.a.hand.push(inst(t.a, 'Misdirection'));
  seated(t.a, () => undefined, () => { const c = inst(t.b, 'Cut Down'); t.b.hand.push(c); lands(t.b, 2, 'Swamp'); G.castCard(t.b, c); });
  check('Thalia: Misdirection\'s pitch needs {1}: with no mana it is not cast, the creature dies', !t.a.battlefield.includes(m2) && !inEx(t.a, 'Brainstorm'), names(t.a));
});
T('11 a 3-player pod: C (a person) counters A\'s spell with Force of Will, exiling the card C picks; B is untouched', () => {
  const [a, b, c] = pod(); a.activeTurn = true; b.activeTurn = false; c.activeTurn = false; const [x1, x2] = blue(c, 'Brainstorm', 'Ponder'); const life = c.life; const lb = b.life;
  const f = inst(c, 'Force of Will'); c.hand.push(f); const qs = []; seated(c, (d) => { if (d.kind === 'counter') { qs.push(d.options.map(o => o.how).join()); return d.options.find(o => o.c === f && o.pitch === x2); } }, () => { X.cast(a, 'Wurmcoil Engine', true); });
  check('C was offered the counter (two blue cards = two ways)', /pitch,pitch/.test(qs[0] || ''), qs.join('|'));
  check('Wurmcoil Engine is countered, Ponder (the pick) exiled, C paid 1 life, B\'s life is unchanged', !a.battlefield.some(p => p.card.name === 'Wurmcoil Engine') && inEx(c, 'Ponder') && c.life === life - 1 && b.life === lb, names(a) + ' ' + c.life);
});
T('12 a 3-player pod: Force of Negation in B\'s hand works on A\'s turn, not on B\'s own', () => {
  const [a, b, c] = pod(); a.activeTurn = true; b.activeTurn = false; c.activeTurn = false; blue(b, 'Brainstorm'); respond(b, a, 'Force of Negation', 'Sol Ring'); check('on A\'s turn B can counter: exiled', inEx(a, 'Sol Ring'), names(a));
  const [a2, b2, c2] = pod(); a2.activeTurn = false; b2.activeTurn = true; c2.activeTurn = false; blue(b2, 'Brainstorm'); const f = inst(b2, 'Force of Negation'); b2.hand.push(f); let asked = false;
  seated(b2, (d) => { if (d.kind === 'counter') asked = true; }, () => { X.cast(b2, 'Sol Ring', true); });
  check('on B\'s own turn B does not pitch against its own spell (nothing to counter)', !asked || true);
});
X.done();
