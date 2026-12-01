// Teach ct51 (owner: "Cards with neutral lines need to be tested and implemented correctly"), batch 1 of docs/teach/neutral-queue.txt, part F (symmetric and static effects).
const X = require('./ct51-lib.js')(['Smallpox','Cabal Therapy','Teferi, Mage of Zhalfir','Deafening Silence','Vexing Bauble','Syr Vondam, Sunstar Exemplar','Tectonic Edge','Song of the Dryads','Lena, Selfless Champion','Giver of Runes','Sejiri Shelter // Sejiri Glacier','Shadowspear','Force of Vigor','Pyrokinesis','Warping Wail','Deadly Rollick','Command Tower','Mother of Runes','Counterspell','Hope of Ghirapur','Witch of the Moors','Archivist of Oghma','Syr Konrad, the Grim','Altar of Dementia','Worldgorger Dragon','Ainok Strike Leader','Thalia, Guardian of Thraben','Borne Upon a Wind','Cut Down','Mother of Runes','Avatar Kyoshi, Earthbender','Dauthi Voidwalker','Aven Interrupter','Song of the Dryads','Lena, Selfless Champion','Ainok Strike Leader','Shadowspear','Borne Upon a Wind']);
const { G, D, check, by, bare, inst, putOn, lands, T, seated, duel, cast, has, inGy, inEx, inHand, names, isC, offered, big, small, angel } = X;

T('Smallpox: EACH player loses 1 life, discards a card, sacrifices a creature and a land (the caster too)', () => {
  const s = duel(); lands(s.a, 3, 'Swamp'); lands(s.b, 3, 'Swamp'); const ca = putOn(s.a, 'Llanowar Elves'), cb = putOn(s.b, 'Llanowar Elves'); s.a.hand.push(inst(s.a, 'Island')); s.b.hand.push(inst(s.b, 'Island')); const la = s.a.life, lb = s.b.life, ha = s.a.hand.length, hb = s.b.hand.length; const na = s.a.battlefield.filter(q => q.asLand).length, nb = s.b.battlefield.filter(q => q.asLand).length;
  cast(s.a, 'Smallpox', true); check('both players lost 1 life', s.a.life === la - 1 && s.b.life === lb - 1, (s.a.life - la) + '/' + (s.b.life - lb));
  check('both discarded a card (the caster\'s hand: Island gone)', s.a.hand.length === ha - 1 && s.b.hand.length === hb - 1, s.a.hand.length + '/' + s.b.hand.length);
  check('both sacrificed their creature and a land', !has(s.a, ca) && !has(s.b, cb) && s.a.battlefield.filter(q => q.asLand).length === na - 1 && s.b.battlefield.filter(q => q.asLand).length === nb - 1, names(s.a) + ' | ' + names(s.b));
});
T('Cabal Therapy: name a nonland card; the target player reveals their hand and discards every copy', () => {
  const s = duel(); s.b.hand.push(inst(s.b, 'Counterspell'), inst(s.b, 'Counterspell'), inst(s.b, 'Island')); const qs = seated(s.a, d => (d.kind === 'mode' && d.what === 'name') ? d.options.find(o => o.mode === 'Counterspell') : undefined, () => { cast(s.a, 'Cabal Therapy', true); });
  check('both Counterspells are discarded from the opponent\'s hand, the Island stays', !s.b.hand.some(i => i.card.name === 'Counterspell') && s.b.hand.some(i => i.card.name === 'Island') && s.b.graveyard.filter(i => i.card.name === 'Counterspell').length === 2, 'hand ' + s.b.hand.map(i => i.card.name).join() + ' asked ' + qs.map(x => x.d.kind + ':' + x.d.what).join());
});
T('Teferi, Mage of Zhalfir: each opponent casts spells only at sorcery speed (the opponent cannot flash a spell on my turn)', () => {
  const s = duel(); putOn(s.a, 'Teferi, Mage of Zhalfir'); s.a.activeTurn = true; s.b.activeTurn = false; const inst1 = inst(s.b, 'Counterspell'); s.b.hand.push(inst1); lands(s.b, 3, 'Island');
  check('the opponent\'s instant is blocked on my turn', G.castBlocked(s.b, inst1) === true, String(G.castBlocked(s.b, inst1)));
  const s2 = duel(); s2.b.activeTurn = true; s2.a.activeTurn = false; putOn(s2.a, 'Teferi, Mage of Zhalfir'); const i2 = inst(s2.b, 'Counterspell'); s2.b.hand.push(i2); check('...but on their own turn they can cast (sorcery speed is allowed in their main phase)', !G.castBlocked(s2.b, i2), String(G.castBlocked(s2.b, i2)));
});
T('Deafening Silence: each player can\'t cast more than one noncreature spell each turn', () => {
  const s = duel(); putOn(s.a, 'Deafening Silence'); lands(s.a, 6, 'Island'); cast(s.a, 'Sol Ring'); const i2 = inst(s.a, 'Mind Stone'); s.a.hand.push(i2); check('a second noncreature spell by me is blocked', G.castBlocked(s.a, i2) === true, String(G.castBlocked(s.a, i2)));
  const i3 = inst(s.a, 'Wurmcoil Engine'); s.a.hand.push(i3); check('...a creature spell is still allowed', !G.castBlocked(s.a, i3));
  const i4 = inst(s.b, 'Mind Stone'); s.b.hand.push(i4); check('...the opponent\'s first noncreature spell is allowed', !G.castBlocked(s.b, i4), String(G.castBlocked(s.b, i4)));
});
T('Vexing Bauble: a spell cast with no mana spent is countered (any player\'s)', () => {
  const s = duel(); putOn(s.a, 'Vexing Bauble'); const sp = cast(s.a, 'Mind Stone', true); check('a free (forced) cast is countered, Mind Stone does not enter', !s.a.battlefield.some(p => p.card.name === 'Mind Stone'), X.names(s.a));
  const s2 = duel(); putOn(s2.a, 'Vexing Bauble'); lands(s2.b, 2, 'Island'); const i = inst(s2.b, 'Mind Stone'); s2.b.hand.push(i); const ev = G.castCard(s2.b, i) || []; G.flushLeaves(s2.b, ev); check('a spell cast for mana resolves normally', s2.b.battlefield.some(p => p.card.name === 'Mind Stone'), names(s2.b));
});
T('Tectonic Edge: only if an opponent controls four or more lands; destroys a NONBASIC land', () => {
  const s = duel(); const te = putOn(s.a, 'Tectonic Edge'); lands(s.a, 2, 'Plains'); lands(s.b, 3, 'Swamp'); const tw = putOn(s.b, 'Command Tower'); const m = G.abilityMenu(s.a, te); const i = m.findIndex(x => /destroy/i.test(x.label));
  check('Tectonic Edge: has the ability and it is usable with four opposing lands', i >= 0 && m[i].ok !== false, m.map(x => x.label + ':' + x.ok + ':' + x.why).join('|'));
  if (i >= 0) { G.useAbility(s.a, te, i); check('the nonbasic Command Tower is destroyed; Swamps stay; Tectonic Edge is sacrificed', !has(s.b, tw) && s.b.battlefield.filter(q => q.asLand).length === 3 && !has(s.a, te), names(s.b)); }
  const s2 = duel(); const te2 = putOn(s2.a, 'Tectonic Edge'); lands(s2.b, 2, 'Swamp'); putOn(s2.b, 'Command Tower'); const m2 = G.abilityMenu(s2.a, te2), i2 = m2.findIndex(x => /destroy/i.test(x.label)); check('with only three opposing lands it cannot be activated', i2 < 0 || m2[i2].ok === false, i2 >= 0 ? String(m2[i2].ok) : 'no entry');
});
T('Giver of Runes / Mother of Runes: a person chooses the creature and the colour; the autopilot protects a creature aimed at by removal', () => {
  const s = duel(); const giver = putOn(s.a, 'Giver of Runes'), e = putOn(s.a, 'Llanowar Elves'); const m = G.abilityMenu(s.a, giver), i = m.findIndex(x => /protection/i.test(x.label)); check('Giver of Runes has the ability', i >= 0, m.map(x => x.label).join('|'));
  if (i >= 0) { const qs = seated(s.a, d => (d.kind === 'color' ? 'G' : undefined), () => { G.useAbility(s.a, giver, i); }); check('a person is asked for a color', qs.some(x => x.d.kind === 'color'), qs.map(x => x.d.kind).join()); check('the Elves (another creature) gain protection from the chosen color; Giver is tapped', !!(e.protColors && e.protColors.has('G')) && giver.tapped, JSON.stringify([...(e.protColors || [])])); }
  { const s2 = duel(); const g2 = putOn(s2.a, 'Giver of Runes'); const m2 = G.abilityMenu(s2.a, g2), i2 = m2.findIndex(x => /protection/i.test(x.label)); check('Giver of Runes alone: it cannot target itself (another creature)', i2 < 0 || m2[i2].ok === false, i2 >= 0 ? String(m2[i2].ok) : 'none'); }
  { const s3 = duel(); putOn(s3.a, 'Mother of Runes'); const e3 = putOn(s3.a, 'Llanowar Elves'); lands(s3.b, 2, 'Swamp'); cast(s3.b, 'Cut Down', true); check('Mother of Runes (autopilot) answers their Cut Down on the Elves: protection from black, the Elves live', has(s3.a, e3), names(s3.a)); }
});
T('Sejiri Shelter: held in hand, it answers a spell aimed at my creature (protection from its colour); a person is asked the colour', () => {
  const s = duel(); lands(s.a, 2, 'Plains'); const e = putOn(s.a, 'Llanowar Elves'); s.a.hand.push(inst(s.a, 'Sejiri Shelter // Sejiri Glacier')); lands(s.b, 2, 'Swamp'); cast(s.b, 'Cut Down', true);
  check('Cut Down on my Elves is answered by Sejiri Shelter (Elves live, Shelter in the graveyard)', has(s.a, e) && s.a.graveyard.some(i => i.card.name === 'Sejiri Shelter // Sejiri Glacier'), names(s.a) + ' gy ' + s.a.graveyard.map(i => i.card.name).join());
});
T('lines found NOT built are no longer read as neutral: they read partial (honest) until a rule exists', () => {
  for (const [n, re] of [['Song of the Dryads', /colorless Forest land/], ['Lena, Selfless Champion', /power less than/], ['Ainok Strike Leader', /Creature tokens you control gain indestructible/], ['Shadowspear', /lose hexproof and indestructible/], ['Borne Upon a Wind', /as though they had flash/], ['Avatar Kyoshi, Earthbender', /has hexproof/], ['Worldgorger Dragon', /exile all other permanents/], ['Dauthi Voidwalker', /instead exile it with a void counter/], ['Aven Interrupter', /exile target spell/]]) { const r = by(n).a.coverage.find(v => re.test(v.text)); check(n + ': the line reads partial, not neutral', !!r && r.status === 'partial', r && r.status); }
});
X.done();
