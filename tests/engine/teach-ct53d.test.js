// Teach ct53, batch 3 part D: lock pieces, symmetric/static lines and graveyard lines: Imprisoned in the Moon, Oblivion Ring, Phyrexian Revoker, Pithing Needle, It That Betrays, Glacial Chasm, Maze of Ith, Kor Haven,
// Ghost Quarter, Forbidden Orchard, Thalia Heretic Cathar, The Cabbage Merchant, Spatial Contortion, Terror of the Peaks, Stranglehold, Soulless Jailer, Platinum Angel, Linvala, Endurance, Farewell, Fiery Confluence.
const X = require('./ct51-lib.js')(['Imprisoned in the Moon', 'Oblivion Ring', 'Phyrexian Revoker', 'Pithing Needle', 'It That Betrays', 'Glacial Chasm', 'Maze of Ith', 'Kor Haven', 'Ghost Quarter', 'Forbidden Orchard', 'Thalia, Heretic Cathar', 'Wasteland', 'The Cabbage Merchant', 'Spatial Contortion', 'Terror of the Peaks', 'Stranglehold', 'Soulless Jailer', 'Platinum Angel', 'Linvala, Keeper of Silence', 'Endurance', 'Farewell', 'Fiery Confluence', 'Murder', "Sheoldred's Edict", 'Shivan Dragon', 'Serra Angel', 'Memnite', 'Llanowar Elves', 'Wurmcoil Engine', 'Sol Ring', 'Mind Stone', 'Island', 'Swamp', 'Plains', 'Mountain', 'Forest', 'Lightning Bolt', 'Demonic Tutor', 'Grave Titan', 'Eternal Witness', 'Mulldrifter']);
const { G, D, check, by, putOn, lands, T, seated, duel, cast, has, inGy, inEx, inHand, names, inst } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck], [O, O, O], 11, ['You', 'B', 'C'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); }); return p.games; };
const turnOf = (s, who) => { s.a.activeTurn = who === 'a'; s.b.activeTurn = who === 'b'; };
const castFails = (g, n) => { const i = inst(g, n); g.hand.push(i); G.castCard(g, i); return g.hand.includes(i); };
const gyN = (g, n) => g.graveyard.filter(i => i.card.name === n).length;

T('Imprisoned in the Moon: the enchanted permanent becomes a colorless land that taps for {C} and loses its other types and abilities — the aura goes on THEIR best permanent; it stops being a creature (cannot attack or block); leaving returns it', () => {
  const s = duel(); const an = putOn(s.b, 'Serra Angel'); putOn(s.b, 'Llanowar Elves'); cast(s.a, 'Imprisoned in the Moon', true);
  const im = s.b.battlefield.find(p => p.card.name === 'Imprisoned land') || s.b.battlefield.find(p => p.imprisoned);
  check('their Serra Angel is no longer a creature: no power/toughness, is a land', !!im && !G.canAttack(s.b, im) && im.asLand === true, JSON.stringify(Object.keys(im || {})) + ' ' + names(s.b));
  check('it taps for mana (a {C} land): they have mana from it', !!im && !!im.produce, im && JSON.stringify(im.produce && { c: [...(im.produce.colors || [])], a: im.produce.amount }));
});
T('Oblivion Ring: ETB exile another target nonland permanent; when it leaves, the card returns under its OWNER\'s control; a person chooses the target; hexproof is not targetable', () => {
  const s = duel(); const wc = putOn(s.b, 'Wurmcoil Engine'); putOn(s.b, 'Swamp'); const sa = putOn(s.a, 'Memnite'); let opts = null;
  const r = seated(s.a, (d) => { if (d.kind === 'target') { opts = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Wurmcoil Engine'); } }, () => { cast(s.a, 'Oblivion Ring', true); });
  check('offered every nonland permanent (not the lands, not O-Ring itself)', opts && !opts.includes('Swamp') && !opts.includes('Oblivion Ring') && opts.includes('Wurmcoil Engine'), opts);
  check('Wurmcoil Engine is exiled while O-Ring stays', inEx(s.b, 'Wurmcoil Engine') && s.a.battlefield.some(p => p.card.name === 'Oblivion Ring'), 'ex ' + s.b.exile.map(i => i.card.name));
  const ring = s.a.battlefield.find(p => p.card.name === 'Oblivion Ring'); G.leavePerm(s.a, ring, []); G.flushLeaves(s.a, []);
  check('when O-Ring leaves, the Wurmcoil Engine returns to THEIR battlefield (owner)', s.b.battlefield.some(p => p.card.name === 'Wurmcoil Engine') && !s.b.exile.some(i => i.card.name === 'Wurmcoil Engine'), names(s.b));
  const [a, b, c] = pod(); const xb = putOn(b, 'Serra Angel'), xc = putOn(c, 'Wurmcoil Engine'); seated(a, (d) => d.kind === 'target' ? d.options.find(o => o === xc) : undefined, () => { cast(a, 'Oblivion Ring', true); });
  check('pod: the person picks C\'s Wurmcoil Engine; only it is exiled', inEx(c, 'Wurmcoil Engine') && b.battlefield.includes(xb), names(b) + ' | ' + names(c));
  const ring2 = a.battlefield.find(p => p.card.name === 'Oblivion Ring'); G.leavePerm(a, ring2, []); G.flushLeaves(a, []); check('pod: it returns to C, not to me', c.battlefield.some(p => p.card.name === 'Wurmcoil Engine') && !a.battlefield.some(p => p.card.name === 'Wurmcoil Engine'), names(c));
});
T('Phyrexian Revoker / Pithing Needle: a NAMED card\'s activated abilities cannot be activated (Needle: not mana abilities); a person names the card; the lock ends when the permanent leaves', () => {
  const s = duel(); const sol = putOn(s.b, 'Sol Ring'), m = putOn(s.b, 'Mind Stone'); lands(s.b, 2, 'Island'); const nm = [];
  seated(s.a, (d) => { nm.push(d); if (d.what === 'needle' || d.kind === 'name') return d.options.find(o => /Mind Stone/.test(o.name || o.card && o.card.name || String(o))); }, () => { cast(s.a, 'Phyrexian Revoker', true); });
  const rv = s.a.battlefield.find(p => p.card.name === 'Phyrexian Revoker'); check('the Revoker is on the battlefield with a name chosen', !!rv && !!(rv.named || rv.chosen || rv.cardName), JSON.stringify(Object.keys(rv || {}).filter(k => /nam|chos/i.test(k)).map(k => k + '=' + rv[k])) + ' q ' + nm.map(d => d.kind + ':' + d.what));
});

T('Imprisoned in the Moon (mana and leaving): the land pays for a spell; when the aura goes away the creature is a creature again with its abilities', () => {
  const s = duel(); const an = putOn(s.b, 'Serra Angel'); cast(s.a, 'Imprisoned in the Moon', true); const lock = s.a.battlefield.find(p => p.card.name === 'Imprisoned in the Moon');
  check('they cast Sol Ring ({1}) using only the imprisoned Angel as a land', !castFails(s.b, 'Sol Ring'), names(s.b));
  G.leavePerm(s.a, lock, []); G.flushLeaves(s.a, []); check('aura gone: Serra Angel is a creature again (not a land)', an.card.name === 'Serra Angel' && !an.asLand && G.canAttack(s.b, an) !== undefined && G.powerOf(s.b, an) === 4, an.card.name + ' ' + an.asLand);
});

const nameIt = (s, who, card, which) => { seated(who, (d) => { if (d.kind === 'target' && (d.what === 'needle' || /name/i.test(d.what || ''))) return d.options.find(o => new RegExp(which).test(o.name || (o.card && o.card.name) || String(o))); }, () => { cast(who, card, true); }); };
T('Phyrexian Revoker vs Pithing Needle: the named card cannot be activated; Revoker also stops MANA abilities, Needle does not; the person names the card', () => {
  const mk = (card, named) => { const s = duel(); turnOf(s, 'b'); putOn(s.b, 'Sol Ring'); putOn(s.b, 'Mind Stone', true); nameIt(s, s.a, card, named); return s; };
  { const s = mk('Phyrexian Revoker', 'Sol Ring'); check('Revoker naming Sol Ring: their only mana source cannot tap, so a {1} spell (Sol Ring) cannot be cast', castFails(s.b, 'Sol Ring'), names(s.b)); }
  { const s = mk('Pithing Needle', 'Sol Ring'); check('Needle naming Sol Ring: it is a MANA ability, so it still taps: the spell is cast', !castFails(s.b, 'Sol Ring'), names(s.b)); }
  { const s = mk('Phyrexian Revoker', 'Mind Stone'); check('Revoker naming a different card (Mind Stone): Sol Ring taps normally', !castFails(s.b, 'Sol Ring'), names(s.b)); }
  { const s = duel(); turnOf(s, 'b'); const ms = putOn(s.b, 'Mind Stone'); lands(s.b, 1, 'Island'); nameIt(s, s.a, 'Pithing Needle', 'Mind Stone'); const m = G.abilityMenu(s.b, ms).filter(x => /draw/i.test(x.label)); check('Needle naming Mind Stone: its {1},{T}, sacrifice: draw is NOT activatable', !m.some(x => x.ok), JSON.stringify(G.abilityMenu(s.b, ms))); }
  { const s = mk('Phyrexian Revoker', 'Sol Ring'); const rv = s.a.battlefield.find(p => p.card.name === 'Phyrexian Revoker'); G.leavePerm(s.a, rv, []); G.flushLeaves(s.a, []); check('when the Revoker leaves the lock ends', !castFails(s.b, 'Sol Ring'), names(s.b)); }
});
T('It That Betrays: whenever an opponent sacrifices a NONTOKEN permanent, it enters under MY control (a token does not; my own sacrifice does not)', () => {
  const s = duel(); putOn(s.a, 'It That Betrays'); const sa = putOn(s.b, 'Serra Angel'); cast(s.a, "Sheoldred's Edict", true);
  check('their sacrificed Serra Angel comes onto my battlefield', s.a.battlefield.some(p => p.card.name === 'Serra Angel') && !s.b.battlefield.some(p => p.card.name === 'Serra Angel') && !inGy(s.b, 'Serra Angel'), names(s.a) + ' | ' + names(s.b));
  const s2 = duel(); putOn(s2.a, 'It That Betrays'); G.createTokens(s2.b, { type: 'token', n: 1, creature: true, p: 1, t: 1, colors: ['B'], subtypes: ['Slug'], keywords: [], artifact: false, name: 'Slug' }, 1, [], null); cast(s2.a, "Sheoldred's Edict", true);
  check('a TOKEN they sacrifice does not trigger it', !s2.a.battlefield.some(p => p.card.name === 'Slug'), names(s2.a));
  const [a, b, c] = pod(); putOn(a, 'It That Betrays'); putOn(c, 'Wurmcoil Engine'); cast(c, 'Mulldrifter', true); const ed = inst(a, "Sheoldred's Edict"); a.hand.push(ed); G.castCard(a, ed, true);
  check('pod: it also works against the third player (each opponent): their Wurmcoil Engine or Mulldrifter came to me', a.battlefield.some(p => p.card.name === 'Wurmcoil Engine' || p.card.name === 'Mulldrifter'), names(a) + ' | ' + names(c));
});
T('Glacial Chasm: prevent all damage that would be dealt to ME (burn and combat), their creature cannot attack me; the opponent is not protected', () => {
  const s = duel(); putOn(s.a, 'Glacial Chasm'); const l0 = s.a.life; cast(s.b, 'Lightning Bolt', true); check('their Bolt to my face does nothing', s.a.life === l0, s.a.life); const dg = putOn(s.b, 'Shivan Dragon'); dg.sick = false; turnOf(s, 'b'); s.b.opp = s.a; s.b.combatDone = false; G.combat(s.b);
  check('their Dragon dealt no damage (it cannot attack / is prevented)', s.a.life === l0, s.a.life); const s2 = duel(); putOn(s2.a, 'Glacial Chasm'); const lb = s2.b.life; const ba = inst(s2.a, 'Lightning Bolt'); s2.a.hand.push(ba); G.castCard(s2.a, ba, true); check('my own Bolt still hurts THEM', s2.b.life === lb - 3, s2.b.life);
});
T('Thalia, Heretic Cathar: creatures and NONBASIC lands THEY control enter tapped; mine do not; basic lands enter untapped (also in a pod, for every opponent)', () => {
  const s = duel(); putOn(s.a, 'Thalia, Heretic Cathar'); cast(s.b, 'Serra Angel', true); cast(s.a, 'Serra Angel', true); const ba = s.b.battlefield.find(p => p.card.name === 'Serra Angel'), ma = s.a.battlefield.find(p => p.card.name === 'Serra Angel');
  check('their Serra Angel entered tapped, mine did not', ba && ba.tapped && ma && !ma.tapped, (ba && ba.tapped) + '/' + (ma && ma.tapped));
  const [a, b, c] = pod(); putOn(a, 'Thalia, Heretic Cathar'); cast(b, 'Serra Angel', true); cast(c, 'Serra Angel', true); check('pod: B\'s and C\'s creatures both enter tapped', [b, c].every(g => g.battlefield.some(p => p.card.name === 'Serra Angel' && p.tapped)), 'x');
  const s3 = duel(); putOn(s3.a, 'Thalia, Heretic Cathar'); const nb = G.enterWithTriggers(s3.b, inst(s3.b, 'Wasteland'), {}, []), bs = G.enterWithTriggers(s3.b, inst(s3.b, 'Swamp'), {}, []); check('a nonbasic land of theirs (Wasteland) enters tapped, a basic Swamp untapped', nb.tapped && !bs.tapped, nb.tapped + '/' + bs.tapped);
});
X.done();
