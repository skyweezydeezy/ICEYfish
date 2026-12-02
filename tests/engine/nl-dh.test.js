// NL-DH (TEACH task): the neutral-queue lines of cards named D, E, F, G, H are played in a linked 1v1 (and a Pod where it matters).
// Each test casts or activates the card and checks the real state change, not just that a rule matched. Method: docs/agents/ct53.md, oracle log: tools/engine/oracle-probe.js.
const NAMES = ['Deceiver Exarch', 'Fire // Ice', 'Dispatch', 'Decisive Denial', 'Eldritch Immunity', 'Entrancing Melody', 'Fiend Hunter', 'Firestorm', 'Fury', 'Hideous Taskmaster', 'Darksteel Mutation', 'Dire Fleet Daredevil', 'Fractured Identity', 'Flash Photography', 'Force of Vigor', 'Fracture', 'Doom Blade', 'Mind Stone', 'Dimensional Infiltrator', 'Dosan the Falling Leaf', 'Disrupting Shoal', 'Dawnbreak Reclaimer', 'Gix, Yawgmoth Praetor', "Herald's Horn", 'Eiganjo Castle', 'Eiganjo, Seat of the Empire', 'Ghyrson Starn, Kelermorph', 'Gisa, the Hellraiser', 'Gleaming Splendor', "God-Pharaoh's Statue", 'High-Speed Hoverbike', 'Hydroelectric Specimen // Hydroelectric Laboratory', 'Frodo, Adventurous Hobbit', 'Glóin, Dwarf Emissary', 'Treasure Map', 'Brainstorm', 'Mulldrifter', 'Lightning Bolt', 'Shock', 'Cancel', 'Mother of Runes', 'Giant Growth', 'Grave Titan', 'Rhystic Study'];
const X = require('./ct51-lib.js')(NAMES);
const { G, D, check, inst, putOn, lands, T, duel, seated, cast } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck], [O, O, O], 11, ['You', 'B', 'C'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); }); return p.games; };
const txt = ev => (ev || []).map(e => e.text || '').join('|');
const pick = n => (d) => (d.kind === 'target' || d.kind === 'player' || d.kind === 'mode' || d.kind === 'choose' ? (d.options.find(o => o && ((o.card && o.card.name === n) || o.name === n || o === n))) : undefined);

// ---- Deceiver Exarch
for (const who of ['person', 'auto']) {
  T(`${who}: Deceiver Exarch (mode 2): taps a permanent an opponent controls`, () => {
    const s = duel(); s.a.activeTurn = true; lands(s.a, 4, 'Island'); const e = putOn(s.b, 'Serra Angel'); e.tapped = false;
    if (who === 'person') seated(s.a, (d) => (d.kind === 'mode' ? d.options.find(o => /tap target permanent an opponent/i.test(o.text || o.label || o.name || String(o))) || undefined : undefined), () => cast(s.a, 'Deceiver Exarch', true)); else cast(s.a, 'Deceiver Exarch', true);
    check('the opponent\'s Serra Angel is tapped', e.tapped);
  });
}

// ---- Fire // Ice (a split card is cast as ONE half, with that half's cost)
const fireIce = (lc, ans) => { const s = duel(); s.a.activeTurn = true; lands(s.a, 2, 'Mountain'); if (lc.island) lands(s.a, 2, 'Island'); const e = putOn(s.b, 'Serra Angel'); e.tapped = false; const h0 = s.a.hand.length, mana0 = s.a.battlefield.filter(p => !p.tapped).length;
  const i = inst(s.a, 'Fire // Ice'); s.a.hand.push(i); let asked = null;
  if (ans) seated(s.a, (d, q) => { if (d.kind === 'mode' && d.spree) { asked = d.options.map(o => o.text); return d.options.find(o => o.text.startsWith(ans)); } return d.kind === 'target' ? d.options[0] : undefined; }, () => G.castCard(s.a, i)); else G.castCard(s.a, i);
  return { s, e, asked, drew: s.a.hand.length - h0, spent: mana0 - s.a.battlefield.filter(p => !p.tapped).length, inGy: s.a.graveyard.includes(i) }; };
T('Fire // Ice: a person who can pay both halves is asked which half; Ice taps and draws, deals no damage, costs {1}{U} only', () => {
  const r = fireIce({ island: true }, 'Ice'); check('asked for the half', r.asked && r.asked.length === 2 && /^Fire/.test(r.asked[0]) && /^Ice/.test(r.asked[1]), String(r.asked));
  check('the Angel is tapped, one card was drawn, no damage was dealt', r.e.tapped && r.drew === 1 && r.s.b.life === 40, 'tapped ' + r.e.tapped + ' drew ' + r.drew + ' life ' + r.s.b.life); check('only two mana were spent (one half), the card is in the graveyard', r.spent === 2 && r.inGy, 'spent ' + r.spent);
});
T('Fire // Ice: choosing Fire deals 2 damage and does not tap or draw', () => {
  const r = fireIce({ island: true }, 'Fire'); check('2 damage to the opponent (or the Angel), the Angel stays untapped, nothing drawn', !r.e.tapped && r.drew === 0 && (r.s.b.life === 38 || r.s.b.battlefield.includes(r.e) && r.e.damage === 2), 'life ' + r.s.b.life + ' drew ' + r.drew); check('two mana spent', r.spent === 2, String(r.spent));
});
T('Fire // Ice: with only red mana the blue half is not offered (no question) and Fire is cast', () => { const r = fireIce({ island: false }, 'Ice'); check('no half question, Fire resolved', r.asked === null && r.s.b.life === 38 && !r.e.tapped && r.drew === 0, 'asked ' + r.asked + ' life ' + r.s.b.life); });
T('Fire // Ice: the autopilot casts exactly one half (never both)', () => { const r = fireIce({ island: true }); check('not both: either damage or tap+draw', (r.s.b.life < 40) !== (r.e.tapped && r.drew === 1) || (r.s.b.life < 40 && !r.e.tapped), 'life ' + r.s.b.life + ' tapped ' + r.e.tapped + ' drew ' + r.drew); check('two mana spent', r.spent === 2, String(r.spent)); });

// ---- Dispatch (tap; metalcraft: exile instead)
T('Dispatch: without metalcraft the creature is only tapped; with three artifacts it is exiled', () => {
  { const s = duel(); s.a.activeTurn = true; lands(s.a, 1, 'Plains'); const e = putOn(s.b, 'Serra Angel'); e.tapped = false; cast(s.a, 'Dispatch'); check('tapped, still on the battlefield, not exiled', e.tapped && s.b.battlefield.includes(e) && !s.b.exile.length, X.names(s.b)); }
  { const s = duel(); s.a.activeTurn = true; lands(s.a, 1, 'Plains'); for (let k = 0; k < 3; k++) putOn(s.a, 'Sol Ring'); const e = putOn(s.b, 'Serra Angel'); e.tapped = false; const r = cast(s.a, 'Dispatch'); check('metalcraft: Serra Angel is exiled', !s.b.battlefield.includes(e) && X.inEx(s.b, 'Serra Angel'), txt(r.ev).slice(0, 200)); }
});
// ---- Decisive Denial
T('Decisive Denial: the fight mode makes my creature and theirs deal damage to each other', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 1, 'Forest'); lands(s.a, 1, 'Island'); const w = putOn(s.a, 'Wurmcoil Engine'), e = putOn(s.b, 'Llanowar Elves'); const r = cast(s.a, 'Decisive Denial'); check('their Elves died to the fight and my Wurmcoil Engine took 1 damage', !s.b.battlefield.includes(e) && s.a.battlefield.includes(w) && (w.dmg || 0) === 1, txt(r.ev).slice(0, 220) + ' dmg ' + w.dmg);
});
function denial(aLands, auto) {          // b holds Decisive Denial with {G}{U}; a casts Rhystic Study ({2}{U}, a noncreature spell worth countering)
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, aLands, 'Island'); lands(s.b, 1, 'Forest'); lands(s.b, 1, 'Island'); const c = inst(s.b, 'Decisive Denial'); s.b.hand.push(c);
  if (!auto) D.seat(s.b); const i = inst(s.a, 'Rhystic Study'); s.a.hand.push(i);
  const ev = D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid)), q => (q.kind === 'target' || q.kind === 'counter' || q.kind === 'resolve' || q.kind === 'protect' || q.kind === 'instant' || q.kind === 'mode' ? 0 : undefined)) || [];
  return { s, c, ev, text: txt(ev), resolved: s.a.battlefield.some(p => p.card.name === 'Rhystic Study') };
}
for (const mode of ['person', 'auto']) {
  T(`${mode}: Decisive Denial counters a noncreature spell unless its caster pays {3} (cannot pay: countered)`, () => { const r = denial(3, mode === 'auto'); check('Rhystic Study was countered (graveyard), Decisive Denial was cast', !r.resolved && r.s.a.graveyard.some(x => x.card.name === 'Rhystic Study') && r.s.b.graveyard.some(x => x.card.name === 'Decisive Denial'), r.text.slice(0, 240)); });
  T(`${mode}: Decisive Denial: a caster who can pay {3} pays it and the spell resolves`, () => { const r = denial(6, mode === 'auto'); check('Rhystic Study resolved after the payment', r.resolved && /pays 3/.test(r.text), r.text.slice(0, 240)); });
}
// ---- Eldritch Immunity (protection from each color; overload: all my creatures)
const eldritch = (over) => { const s = duel(); s.a.activeTurn = true; lands(s.a, 3, 'Plains'); putOn(s.a, 'Sol Ring'); const w = putOn(s.a, 'Wurmcoil Engine'), o = putOn(s.a, 'Llanowar Elves'); const i = inst(s.a, 'Eldritch Immunity'); s.a.hand.push(i); let asked = null;
  seated(s.a, (d, q) => { if (d.kind === 'mode' && d.what === 'altCost') { asked = d.options.map(x => x.text); return d.options.find(x => (x.mode === 'overload') === !!over) || d.options[0]; } return d.kind === 'target' ? (d.options.find(x => x === w || (x.card && x.card.name === 'Wurmcoil Engine')) || d.options[0]) : undefined; }, () => G.castCard(s.a, i));
  return { s, w, o, asked, prot: p => !!(p.protColors && p.protColors.size === 5) }; };
T('Eldritch Immunity: the target creature gets protection from every color, a person chooses it, one creature only', () => {
  const r = eldritch(false); check('Wurmcoil Engine (the target) is protected from all five colors, Llanowar Elves is not', r.prot(r.w) && !r.prot(r.o), [r.w, r.o].map(p => p.card.name + ':' + (p.protColors ? p.protColors.size : 0)).join());
  check('the spell is in the graveyard', r.s.a.graveyard.some(x => x.card.name === 'Eldritch Immunity'));
});
T('Eldritch Immunity overload ({4}{C}): a person can pick it and EVERY creature they control gets protection from each color', () => {
  const r = eldritch(true); check('the cast asked for the way (mana cost or overload)', r.asked && r.asked.some(t => /Overload/.test(t)), String(r.asked)); check('both my creatures are protected from all five colors', r.prot(r.w) && r.prot(r.o), [r.w, r.o].map(p => p.card.name + ':' + (p.protColors ? p.protColors.size : 0)).join());
});

// ---- Doom Blade / Fracture / Force of Vigor / Fractured Identity
T('Doom Blade: destroys a nonblack creature; a black creature is not a legal target', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 2, 'Swamp'); const e = putOn(s.b, 'Serra Angel'); const r = cast(s.a, 'Doom Blade'); check('Serra Angel destroyed', !s.b.battlefield.includes(e) && X.inGy(s.b, 'Serra Angel'), txt(r.ev).slice(0, 160));
  const s2 = duel(); s2.a.activeTurn = true; lands(s2.a, 2, 'Swamp'); const bl = putOn(s2.b, 'Grave Titan'); const o2 = X.offered(s2.a, 'Doom Blade'); check('with only a black creature there is no target to offer', !o2 || !o2.includes('Grave Titan'), String(o2)); check('the black creature is untouched', s2.b.battlefield.includes(bl));
});
T('Fracture: destroys an artifact, enchantment or planeswalker (not a creature)', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 1, 'Plains'); lands(s.a, 1, 'Swamp'); const e = putOn(s.b, 'Serra Angel'), sr = putOn(s.b, 'Rhystic Study'); const r = cast(s.a, 'Fracture'); check('Rhystic Study destroyed, the Angel stays', !s.b.battlefield.includes(sr) && s.b.battlefield.includes(e), txt(r.ev).slice(0, 160));
  const s2 = duel(); s2.a.activeTurn = true; lands(s2.a, 1, 'Plains'); lands(s2.a, 1, 'Swamp'); putOn(s2.b, 'Serra Angel'); const o = X.offered(s2.a, 'Fracture'); check('no legal target with only a creature: nothing offered', !o || o.length === 0, String(o));
});
T('Force of Vigor: destroys up to two artifacts/enchantments; exile a green card on the opponent\'s turn instead of paying', () => {
  { const s = duel(); s.a.activeTurn = true; lands(s.a, 4, 'Forest'); const a1 = putOn(s.b, 'Sol Ring'), a2 = putOn(s.b, 'Rhystic Study'); const r = cast(s.a, 'Force of Vigor'); check('both destroyed', !s.b.battlefield.includes(a1) && !s.b.battlefield.includes(a2), txt(r.ev).slice(0, 200)); }
  { const s = duel(); s.a.activeTurn = false; s.b.activeTurn = true; const g1 = inst(s.a, 'Giant Growth'); s.a.hand.push(g1); const fv = inst(s.a, 'Force of Vigor'); s.a.hand.push(fv); const a1 = putOn(s.b, 'Sol Ring'); const ways = G.altWays ? G.altWays(s.a, fv) : null; console.log('   Force of Vigor altWays', ways && ways.map(w => w.id + ':' + w.label).join('|'));
    check('on the opponent\'s turn the alternative cost is offered', !!ways && ways.some(w => /exile/i.test(w.label || '')), JSON.stringify(ways && ways.map(w => w.label))); }
});
T('Fractured Identity (pod): the exiled permanent is copied for EACH player other than its controller', () => {
  const [a, b, c] = pod(); lands(a, 5, 'Plains'); lands(a, 2, 'Island'); const e = putOn(b, 'Serra Angel'); const r = cast(a, 'Fractured Identity', true);
  check('exiled from b', !b.battlefield.includes(e) && X.inEx(b, 'Serra Angel')); check('a and c each have a token copy, b has none', a.battlefield.some(p => p.token && p.card.name === 'Serra Angel') && c.battlefield.some(p => p.token && p.card.name === 'Serra Angel') && !b.battlefield.some(p => p.card.name === 'Serra Angel'), [a, b, c].map(x => X.names(x)).join(' / ') + ' ' + txt(r.ev).slice(0, 100));
});
X.done();
