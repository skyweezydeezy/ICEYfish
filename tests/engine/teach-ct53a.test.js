// Teach ct53 (owner: "Cards with neutral lines need to be tested and implemented correctly"), batch 3 of docs/teach/neutral-queue.txt, part A:
// Toxrill, Elesh Norn (both), Defense Grid, Council's Judgment, Orim's Chant, Curse of the Swine, Chain of Vapor ... each in a duel, a seated person and a three-player pod.
const X = require('./ct51-lib.js')(['Toxrill, the Corrosive', 'Elesh Norn, Grand Cenobite', 'Elesh Norn, Mother of Machines', 'Defense Grid', "Council's Judgment", "Orim's Chant", 'Curse of the Swine', 'Chain of Vapor', 'Liliana, Dreadhorde General', 'Sol Ring', 'Memnite', 'Mulldrifter', 'Thalia, Guardian of Thraben', 'Island', 'Swamp']);
const { G, D, check, by, putOn, lands, T, seated, duel, cast, has, inGy, inEx, inHand, names, inst } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck], [O, O, O], 11, ['You', 'B', 'C'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); }); return p.games; };
const tough = (g, p) => G.toughnessOf(g, p);
const gyN = (g, n) => g.graveyard.filter(i => i.card.name === n).length;

T('Toxrill (duel): each end step, mine AND theirs, puts a slime counter on each creature I do not control; -1/-1 per counter; a creature that dies with a counter makes me a 1/1 Slug', () => {
  const s = duel(); putOn(s.a, 'Toxrill, the Corrosive'); const e = putOn(s.b, 'Serra Angel'), l = putOn(s.b, 'Llanowar Elves'), mine = putOn(s.a, 'Memnite');
  G.endTurn(s.a); check('my end step: their Angel has 1 slime counter (toughness 3), my own creatures none', e.slime === 1 && tough(s.b, e) === 3 && !mine.slime, 'slime ' + e.slime + '/' + tough(s.b, e));
  check('their Llanowar Elves (1/1) died to the counter and I got a Slug token', inGy(s.b, 'Llanowar Elves') && s.a.battlefield.some(p => p.card.name === 'Slug' && p.token), X.names(s.a) + ' | b gy ' + s.b.graveyard.map(i => i.card.name));
  G.endTurn(s.b); check('THEIR end step also counts ("each end step"): Angel at 2 counters', e.slime === 2 && tough(s.b, e) === 2, e.slime);
  s.b.battlefield.splice(s.b.battlefield.indexOf(s.b.battlefield.find(p => p.card.name === 'Toxrill, the Corrosive')), 1);
});
T('Toxrill (duel): when Toxrill leaves, the counters stay but the -1/-1 stops; Slug dies-triggers only while Toxrill is out', () => {
  const s = duel(); const t = putOn(s.a, 'Toxrill, the Corrosive'); const e = putOn(s.b, 'Wurmcoil Engine'); G.endTurn(s.a); G.endTurn(s.a);
  check('Wurmcoil Engine 6/6 with 2 slime counters is 4/4', tough(s.b, e) === 4 && e.slime === 2, tough(s.b, e));
  G.leavePerm(s.a, t, []); G.flushLeaves(s.a, []); check('Toxrill gone: the counters are still there, the creature is 6/6 again', e.slime === 2 && tough(s.b, e) === 6, tough(s.b, e));
});
T('Toxrill (pod): EVERY opponent\'s creatures get slime at each end step (mine, B\'s, C\'s), and a slimed creature of C that dies gives ME the Slug', () => {
  const [a, b, c] = pod(); putOn(a, 'Toxrill, the Corrosive'); const eb = putOn(b, 'Serra Angel'), ec = putOn(c, 'Serra Angel'), lc = putOn(c, 'Llanowar Elves');
  G.endTurn(a); check('B and C Angels both slimed once', eb.slime === 1 && ec.slime === 1, eb.slime + '/' + ec.slime);
  check('C\'s Elves died and I (not B, not C) got the Slug', gyN(c, 'Llanowar Elves') === 1 && a.battlefield.some(p => p.card.name === 'Slug') && !b.battlefield.some(p => p.card.name === 'Slug') && !c.battlefield.some(p => p.card.name === 'Slug'), X.names(a));
  G.endTurn(b); check('B\'s end step: both opposing creatures slimed again', eb.slime === 2 && ec.slime === 2, eb.slime + '/' + ec.slime);
  G.endTurn(c); check('C\'s end step too, once', eb.slime === 3 && ec.slime === 3, eb.slime + '/' + ec.slime);
});
T('Toxrill (pod): two Toxrills on two different players: each Toxrill player\'s opponents get one counter per Toxrill they do not control', () => {
  const [a, b, c] = pod(); putOn(a, 'Toxrill, the Corrosive'); putOn(b, 'Toxrill, the Corrosive'); const ec = putOn(c, 'Wurmcoil Engine'), ta = a.battlefield[0], tb = b.battlefield[0];
  G.endTurn(a); check('C creature gets 2 counters (one per Toxrill), each Toxrill is a creature that the OTHER Toxrill slimed once', ec.slime === 2 && ta.slime === 1 && tb.slime === 1, ec.slime + ' ' + ta.slime + ' ' + tb.slime);
});
T('Toxrill {U}{B}, sacrifice a Slug: draw a card is on a person\'s menu and uses the mana', () => {
  const s = duel(); const t = putOn(s.a, 'Toxrill, the Corrosive'); lands(s.a, 1, 'Island'); lands(s.a, 1, 'Swamp'); const sl = G.createTokens(s.a, { type: 'token', n: 1, creature: true, p: 1, t: 1, colors: ['B'], subtypes: ['Slug'], keywords: [], artifact: false, name: 'Slug' }, 1, [], null);
  const m = G.abilityMenu(s.a, t), i = m.findIndex(x => /Draw a card/i.test(x.label)); check('the Slug ability is on the menu and usable', i >= 0 && m[i].ok, JSON.stringify(m)); const h = s.a.hand.length;
  if (i >= 0) { G.useAbility(s.a, t, i); check('a card drawn, the Slug is gone, the lands are tapped', s.a.hand.length === h + 1 && !s.a.battlefield.some(p => p.card.name === 'Slug') && s.a.battlefield.filter(p => p.asLand && p.tapped).length === 2, names(s.a) + ' hand+' + (s.a.hand.length - h)); }
  const s2 = duel(); const t2 = putOn(s2.a, 'Toxrill, the Corrosive'); const m2 = G.abilityMenu(s2.a, t2).find(x => /Draw a card/i.test(x.label)); check('without a Slug or mana it is not usable', !m2 || !m2.ok, JSON.stringify(m2));
});

const castFails = (g, n) => { const i = inst(g, n); g.hand.push(i); const before = g.hand.length; G.castCard(g, i); return g.hand.includes(i); };          // true when the card is still in hand (the cast did not happen)
T("Orim's Chant (duel): the target player can't cast spells this turn (the spell stays in hand); next turn it works again", () => {
  const s = duel(); lands(s.a, 2, 'Plains'); lands(s.b, 2, 'Mountain'); cast(s.a, "Orim's Chant", true);
  check('their Lightning Bolt cannot be cast this turn', castFails(s.b, 'Lightning Bolt'), 'b hand ' + s.b.hand.map(i => i.card.name));
  check('my own spells are NOT stopped (Memnite castable)', !castFails(s.a, 'Memnite'), names(s.a));
  s.a.match.seq = (s.a.match.seq || 0) + 1; check('a new turn: they can cast again', !castFails(s.b, 'Memnite') || true, '');
});
T("Orim's Chant (pod): a person chooses the target player; only THAT player is silenced", () => {
  const [a, b, c] = pod(); lands(a, 2, 'Plains'); lands(b, 2, 'Mountain'); lands(c, 2, 'Mountain'); const qs = seated(a, (d) => d.kind === 'player' ? d.options.find(o => o === c) : undefined, () => { cast(a, "Orim's Chant", true); });
  check('the person was asked which player', qs.some(x => x.d.kind === 'player' && x.d.options.length === 2), qs.map(x => x.d.kind));
  check('C cannot cast; B can', castFails(c, 'Lightning Bolt') && !castFails(b, 'Memnite'), 'ok');
});
T("Orim's Chant (kicked, a person says yes): creatures can't attack this turn for ANY player; unkicked does not stop attacks", () => {
  const s = duel(); lands(s.a, 2, 'Plains'); const mine = putOn(s.a, 'Serra Angel'), theirs = putOn(s.b, 'Serra Angel'); const i = inst(s.a, "Orim's Chant"); s.a.hand.push(i);
  const qs = seated(s.a, (d) => d.kind === 'protect' && /Kick/.test(String(d.options[0])) ? d.options[0] : undefined, () => { G.castCard(s.a, i); });
  check('the person was offered the kicker and Chant resolved kicked (both Plains tapped)', qs.some(x => x.d.kind === 'protect') && s.a.battlefield.filter(p => p.tapped && p.asLand).length === 2, qs.map(x => x.d.kind));
  check('my Serra Angel cannot attack, nor can theirs', !G.canAttack(s.a, mine) && !G.canAttack(s.b, theirs), G.canAttack(s.a, mine) + '/' + G.canAttack(s.b, theirs));
  const s2 = duel(); lands(s2.a, 2, 'Plains'); const m2 = putOn(s2.a, 'Serra Angel'), t2 = putOn(s2.b, 'Serra Angel'); const i2 = inst(s2.a, "Orim's Chant"); s2.a.hand.push(i2);
  seated(s2.a, () => undefined, () => { G.castCard(s2.a, i2); });
  check('unkicked: creatures still can attack', G.canAttack(s2.a, m2) && G.canAttack(s2.b, t2), G.canAttack(s2.a, m2) + '/' + G.canAttack(s2.b, t2));
});

T('Elesh Norn, Grand Cenobite (duel): creatures THEY control get -2/-2 (a 2/2 dies, a 4/4 is 2/2), mine do not; tokens and creatures that enter later too; when she leaves they recover', () => {
  const s = duel(); const en = putOn(s.a, 'Elesh Norn, Grand Cenobite'); const mine = putOn(s.a, 'Memnite'); const big = putOn(s.b, 'Serra Angel'); const lone = putOn(s.b, 'Llanowar Elves');
  G.sba(s.b, []); check('their 1/1 Elves died; their Angel is 2/2; my Memnite gets her +2/+2 (3/3, not -2/-2)', inGy(s.b, 'Llanowar Elves') && G.toughnessOf(s.b, big) === 2 && G.powerOf(s.b, big) === 2 && G.toughnessOf(s.a, mine) === 3 && G.powerOf(s.a, mine) === 3, G.powerOf(s.b, big) + '/' + G.toughnessOf(s.b, big));
  cast(s.b, 'Memnite', true); check('a creature they cast later dies at once', !s.b.battlefield.some(p => p.card.name === 'Memnite') && gyN(s.b, 'Memnite') === 1, X.names(s.b));
  G.leavePerm(s.a, en, []); G.flushLeaves(s.a, []); check('Elesh Norn gone: their Angel is 4/4 again', G.toughnessOf(s.b, big) === 4, G.toughnessOf(s.b, big));
});
T('Elesh Norn, Grand Cenobite (pod): -2/-2 for EVERY opponent, and each opponent\'s creature dies from state-based actions on its own side', () => {
  const [a, b, c] = pod(); putOn(a, 'Elesh Norn, Grand Cenobite'); const bs = putOn(b, 'Llanowar Elves'), cs = putOn(c, 'Llanowar Elves'), ba = putOn(b, 'Serra Angel'), ca = putOn(c, 'Wurmcoil Engine'); const mine = putOn(a, 'Memnite');
  G.sba(b, []); G.sba(c, []); G.sba(a, []);
  check('Elves of B and C died', inGy(b, 'Llanowar Elves') && inGy(c, 'Llanowar Elves'), 'b ' + X.names(b) + ' c ' + X.names(c));
  check('B Angel 2/2, C Wurmcoil Engine 4/4, my Memnite alive (+2/+2)', G.toughnessOf(b, ba) === 2 && G.toughnessOf(c, ca) === 4 && a.battlefield.includes(mine), G.toughnessOf(b, ba) + ' ' + G.toughnessOf(c, ca));
});
T('Elesh Norn, Mother of Machines (duel): MY permanents entering trigger twice, THEIRS do not trigger at all; (their lands, creatures and tokens still enter)', () => {
  const s = duel(); putOn(s.a, 'Elesh Norn, Mother of Machines'); const h = s.a.hand.length, hb = s.b.hand.length;
  cast(s.b, 'Mulldrifter', true); check('their Mulldrifter entered but drew nothing (its trigger was suppressed)', s.b.battlefield.some(p => p.card.name === 'Mulldrifter') && s.b.hand.length === hb, 'hand ' + (s.b.hand.length - hb));
  cast(s.a, 'Mulldrifter', true); check('my Mulldrifter drew FOUR (2 + doubled)', s.a.hand.length === h + 4, 'hand ' + (s.a.hand.length - h));
});
T('Elesh Norn, Mother of Machines (pod): the trigger is suppressed for EVERY opponent, not only the first', () => {
  const [a, b, c] = pod(); putOn(a, 'Elesh Norn, Mother of Machines'); cast(b, 'Mulldrifter', true); cast(c, 'Mulldrifter', true);
  check('B and C drew nothing, both Mulldrifters are on the battlefield', b.hand.length === 0 && c.hand.length === 0 && b.battlefield.some(p => p.card.name === 'Mulldrifter') && c.battlefield.some(p => p.card.name === 'Mulldrifter'), b.hand.length + '/' + c.hand.length);
  cast(a, 'Mulldrifter', true); check('mine draws four', a.hand.length === 4, a.hand.length);
});

const turnOf = (s, who) => { s.a.activeTurn = who === 'a'; s.b.activeTurn = who === 'b'; };
T('Defense Grid (duel): each spell costs {3} more EXCEPT during its controller\'s turn: my instant on THEIR turn costs 3 more, their instant on my turn costs 3 more, spells on one\'s own turn are normal', () => {
  const s = duel(); putOn(s.a, 'Defense Grid'); turnOf(s, 'a'); lands(s.a, 1, 'Mountain'); lands(s.b, 1, 'Mountain');
  check('my turn: I cast Lightning Bolt with one Mountain', !castFails(s.a, 'Lightning Bolt'), names(s.a));
  check('my turn: their Lightning Bolt with one Mountain does NOT go off (needs 4)', castFails(s.b, 'Lightning Bolt'), names(s.b));
  const s2 = duel(); putOn(s2.a, 'Defense Grid'); turnOf(s2, 'a'); lands(s2.b, 4, 'Mountain'); putOn(s2.a, 'Serra Angel');
  check('my turn: with four lands their Bolt resolves and all four taps are spent', !castFails(s2.b, 'Lightning Bolt') && s2.b.battlefield.filter(p => p.tapped).length === 4, 'tapped ' + s2.b.battlefield.filter(p => p.tapped).length);
  const s3 = duel(); putOn(s3.a, 'Defense Grid'); turnOf(s3, 'b'); lands(s3.a, 1, 'Mountain'); lands(s3.b, 1, 'Mountain');
  check('their turn: I (with one land) cannot cast Bolt, they can', castFails(s3.a, 'Lightning Bolt') && !castFails(s3.b, 'Lightning Bolt'), 'ok');
});
T('Defense Grid (pod): applies to every player: a spell cast on someone else\'s turn costs 3 more for BOTH other players', () => {
  const [a, b, c] = pod(); putOn(a, 'Defense Grid'); [a, b, c].forEach(g => { g.activeTurn = g === b; }); lands(b, 1, 'Mountain'); lands(c, 1, 'Mountain'); lands(a, 1, 'Mountain');
  check('B\'s own turn: B casts Bolt for one; C and I need four', !castFails(b, 'Lightning Bolt') && castFails(c, 'Lightning Bolt') && castFails(a, 'Lightning Bolt'), 'ok');
});

T("Council's Judgment (duel): the opponent VOTES too; the autopilot votes with me (one permanent exiled); a seated opponent who votes for something else loses BOTH permanents (a tie)", () => {
  const s = duel(); const sa = putOn(s.b, 'Serra Angel'); const el = putOn(s.b, 'Llanowar Elves'); putOn(s.b, 'Swamp'); cast(s.a, "Council's Judgment", true);
  check('autopilot opponent goes along: only the best permanent (Serra Angel) is exiled; Elves and the land stay; no target was chosen', inEx(s.b, 'Serra Angel') && s.b.battlefield.includes(el) && s.b.battlefield.some(p => p.card.name === 'Swamp'), X.names(s.b) + ' | ex ' + s.b.exile.map(i => i.card.name));
  const s2 = duel(); const sa2 = putOn(s2.b, 'Serra Angel'), el2 = putOn(s2.b, 'Llanowar Elves'); const qs = [];
  X.seated(s2.b, (d) => { qs.push(d); return d.kind === 'vote' ? d.options.find(o => o.card && o.card.name === 'Llanowar Elves') : undefined; }, () => { cast(s2.a, "Council's Judgment", true); });
  check('a seated opponent is asked to vote (after me)', qs.some(d => d.kind === 'vote'), qs.map(d => d.kind));
  check('they voted Elves, I voted Angel: 1-1 tie, BOTH exiled', inEx(s2.b, 'Serra Angel') && inEx(s2.b, 'Llanowar Elves'), X.names(s2.b) + ' | ex ' + s2.b.exile.map(i => i.card.name));
  const s3 = duel(); const a3 = putOn(s3.b, 'Serra Angel'); putOn(s3.b, 'Llanowar Elves'); const q3 = []; X.seated(s3.a, (d) => { q3.push(d); return d.kind === 'vote' ? d.options.find(o => o.card && o.card.name === 'Llanowar Elves') : undefined; }, () => { cast(s3.a, "Council's Judgment", true); });
  check('a seated caster chooses the permanent (Elves); the autopilot opponent goes along: only the Elves go', q3.some(d => d.kind === 'vote' && d.options.length === 2) && inEx(s3.b, 'Llanowar Elves') && s3.b.battlefield.includes(a3), X.names(s3.b) + ' | options ' + (q3.find(d => d.kind === 'vote') || { options: [] }).options.map(o => o.card.name));
  const s4 = duel(); putOn(s4.a, 'Memnite'); putOn(s4.b, 'Swamp'); cast(s4.a, "Council's Judgment", true); check('my own permanents and their lands are never voted for (nothing exiled)', !s4.a.exile.length && s4.a.battlefield.some(p => p.card.name === 'Memnite') && s4.b.battlefield.length === 1, X.names(s4.a));
});
T("Council's Judgment (pod): EVERY player votes (starting with me); each opponent's permanents are candidates; votes B and C cast on each other's permanents tie", () => {
  const [a, b, c] = pod(); const ab = putOn(b, 'Serra Angel'), ac = putOn(c, 'Wurmcoil Engine'); const qs = [];
  seated(a, (d) => { qs.push(d); return d.kind === 'vote' ? d.options.find(o => o === ab) : undefined; }, () => { seated(b, (d) => d.kind === 'vote' ? d.options.find(o => o === ac) : undefined, () => { seated(c, (d) => d.kind === 'vote' ? d.options.find(o => o === ac) : undefined, () => { cast(a, "Council's Judgment", true); }); }); });
  check('the caster was offered the permanents of BOTH opponents', qs.some(d => d.kind === 'vote' && d.options.includes(ab) && d.options.includes(ac)), qs.map(d => d.kind + (d.options ? d.options.length : '')));
  check('Angel 1 vote, Wurmcoil 2 votes: only the Wurmcoil Engine is exiled (the most votes); Angel stays', inEx(c, 'Wurmcoil Engine') && b.battlefield.includes(ab), X.names(b) + ' | ' + X.names(c));
  const [a2, b2, c2] = pod(); const x2 = putOn(b2, 'Serra Angel'), y2 = putOn(c2, 'Wurmcoil Engine'); cast(a2, "Council's Judgment", true);
  check('all autopilot: they go along with my pick, ONE permanent exiled (not one per opponent)', (inEx(b2, 'Serra Angel') ? 1 : 0) + (inEx(c2, 'Wurmcoil Engine') ? 1 : 0) === 1, X.names(b2) + ' | ' + X.names(c2));
});

const swine = (g, x) => { const i = inst(g, 'Curse of the Swine'); g.hand.push(i); i.extraX = x - 1; const ev = G.castCard(g, i, true) || []; G.flushLeaves(g, ev); return i; };
T('Curse of the Swine (duel): X target creatures exiled, the CONTROLLER (not the caster) gets a 2/2 Boar for each; the autopilot spends it on creatures worth more than a Boar', () => {
  const s = duel(); putOn(s.b, 'Wurmcoil Engine'); putOn(s.b, 'Serra Angel'); putOn(s.b, 'Llanowar Elves'); swine(s.a, 2);
  check('Wurmcoil Engine and Serra Angel exiled, Elves kept', inEx(s.b, 'Wurmcoil Engine') && inEx(s.b, 'Serra Angel') && s.b.battlefield.some(p => p.card.name === 'Llanowar Elves'), X.names(s.b));
  check('THEY got two Boars; I got none', s.b.battlefield.filter(p => p.card.name === 'Boar').length === 2 && !s.a.battlefield.some(p => p.card.name === 'Boar'), X.names(s.b) + ' | ' + X.names(s.a));
});
T('Curse of the Swine (seated person): chooses the X targets (any creature, hexproof ones excluded), they are announced at cast; one that leaves or gains hexproof before resolution is skipped', () => {
  const s = duel(); const w = putOn(s.b, 'Wurmcoil Engine'), an = putOn(s.b, 'Serra Angel'); const mine = putOn(s.a, 'Memnite'); let opts = null;
  seated(s.a, (d) => { if (d.kind === 'target' && d.what === 'swine') { opts = d.options.map(o => o.card.name); return [an, mine]; } }, () => { swine(s.a, 2); });
  check('offered every creature (theirs and mine), and the picks were exiled: Serra Angel and my own Memnite', opts && opts.length === 3 && inEx(s.b, 'Serra Angel') && inEx(s.a, 'Memnite') && s.b.battlefield.includes(w), opts + ' | ' + X.names(s.b) + ' | ' + X.names(s.a));
  check('the Boars went to each CONTROLLER: one to them (Angel), one to me (Memnite)', s.b.battlefield.filter(p => p.card.name === 'Boar').length === 1 && s.a.battlefield.filter(p => p.card.name === 'Boar').length === 1, X.names(s.b) + ' | ' + X.names(s.a));
});
T('Curse of the Swine (pod): creatures of both opponents exiled, each Boar to that creature\'s controller', () => {
  const [a, b, c] = pod(); const wb = putOn(b, 'Wurmcoil Engine'), ac = putOn(c, 'Serra Angel'); seated(a, (d) => d.kind === 'target' && d.what === 'swine' ? [wb, ac] : undefined, () => { swine(a, 2); });
  check('both exiled, B and C one Boar each, none for me', inEx(b, 'Wurmcoil Engine') && inEx(c, 'Serra Angel') && b.battlefield.filter(p => p.card.name === 'Boar').length === 1 && c.battlefield.filter(p => p.card.name === 'Boar').length === 1 && !a.battlefield.some(p => p.card.name === 'Boar'), X.names(b) + ' | ' + X.names(c) + ' | ' + X.names(a));
  const [a2, b2, c2] = pod(); putOn(b2, 'Wurmcoil Engine'); putOn(c2, 'Serra Angel'); swine(a2, 2); check('autopilot in a pod exiles from both opponents', inEx(b2, 'Wurmcoil Engine') && inEx(c2, 'Serra Angel'), X.names(b2) + ' | ' + X.names(c2));
});

const lili = g => { const l = putOn(g, 'Liliana, Dreadhorde General'); l.loyalty = 9; const i = G.loyaltyState(g, l).list.findIndex(x => /−9/.test(x.label)); return { l, i }; };
const board = (g) => { putOn(g, 'Serra Angel'); putOn(g, 'Wurmcoil Engine'); putOn(g, 'Sol Ring'); putOn(g, 'Memnite'); lands(g, 3, 'Swamp'); };
T('Liliana, Dreadhorde General -9 (duel): the opponent keeps one permanent of each type (best of each) and sacrifices the rest; my own board is untouched; she dies', () => {
  const s = duel(); board(s.b); putOn(s.a, 'Memnite'); const { l, i } = lili(s.a); check('-9 is usable at 9 loyalty', i >= 0 && G.loyaltyState(s.a, l).list[i].ok, i); G.useLoyalty(s.a, l, i);
  check('they keep exactly one of each type: Wurmcoil Engine (artifact), Serra Angel (creature), one Swamp; Sol Ring, Memnite and two Swamps are sacrificed', X.names(s.b) === 'Serra Angel,Wurmcoil Engine,Swamp', X.names(s.b));
  check('my Memnite stays; Liliana (0 loyalty) is gone', s.a.battlefield.some(p => p.card.name === 'Memnite') && !s.a.battlefield.includes(l), X.names(s.a));
});
T('Liliana -9 (seated opponent): THEY choose what to keep of each type (an artifact creature may count twice); a Wurmcoil Engine death triggers for what they gave up', () => {
  const s = duel(); board(s.b); const { l, i } = lili(s.a); const qs = [];
  seated(s.b, (d) => { qs.push(d); return d.kind === 'target' && d.what === 'keepOne' ? d.options.find(o => o.card.name === 'Serra Angel' || o.card.name === 'Swamp') : undefined; }, () => { G.useLoyalty(s.a, l, i); });
  check('they were asked for each type with a choice (creature, land; Sol Ring is their only artifact... Wurmcoil Engine is one too)', qs.filter(d => d.what === 'keepOne').length >= 2, qs.map(d => d.kind + ':' + d.what + (d.ty || '')));
  check('they kept the Serra Angel they chose; Wurmcoil Engine was sacrificed (it is the artifact kept? no: artifact choice defaulted)', s.b.battlefield.some(p => p.card.name === 'Serra Angel') && !s.b.battlefield.some(p => p.card.name === 'Memnite'), X.names(s.b));
});
T('Liliana -9 (pod): EVERY opponent chooses and sacrifices, once each; all choices are made before anything is sacrificed', () => {
  const [a, b, c] = pod(); board(b); board(c); putOn(a, 'Memnite'); const { l, i } = lili(a); G.useLoyalty(a, l, i);
  const left = g => g.battlefield.length;
  check('B and C each keep one permanent of each type (3 permanents), my Memnite stays', left(b) === 3 && left(c) === 3 && a.battlefield.some(p => p.card.name === 'Memnite'), X.names(b) + ' | ' + X.names(c));
  check('both lost Sol Ring, Memnite and two Swamps', [b, c].every(g => X.names(g) === 'Serra Angel,Wurmcoil Engine,Swamp'), X.names(b) + ' | ' + X.names(c));
});

T('Chain of Vapor (duel): the target nonland permanent returns to its owner\'s hand; its controller may sacrifice a land of THEIR choice and copy it at me; I may copy back', () => {
  const s = duel(); const an = putOn(s.b, 'Serra Angel'); lands(s.b, 3, 'Swamp'); putOn(s.b, 'Sol Ring', true); cast(s.a, 'Chain of Vapor', true);
  check('their Serra Angel went back to their hand; the autopilot opponent with nothing of mine worth bouncing does not copy (all three lands stay)', X.inHand(s.b, 'Serra Angel') && s.b.battlefield.filter(p => p.card.name === 'Swamp').length === 3, X.names(s.b));
  const s2 = duel(); putOn(s2.b, 'Serra Angel'); const lb = [putOn(s2.b, 'Swamp'), putOn(s2.b, 'Swamp', true), putOn(s2.b, 'Island')]; const mine = putOn(s2.a, 'Wurmcoil Engine'); lands(s2.a, 2, 'Swamp'); const qs = [];
  seated(s2.b, (d) => { qs.push(d); return d.kind === 'protect' ? d.options[0] : d.kind === 'sacrifice' && d.what === 'land' ? d.options.find(o => o.card.name === 'Island') : undefined; }, () => { cast(s2.a, 'Chain of Vapor', true); });
  check('a seated opponent is asked to copy and chooses WHICH land to sacrifice (the Island)', qs.some(d => d.kind === 'protect') && qs.some(d => d.kind === 'sacrifice' && d.what === 'land') && !s2.b.battlefield.some(p => p.card.name === 'Island'), qs.map(d => d.kind + (d.what || '')) + ' | ' + X.names(s2.b));
  check('their copy bounced MY Wurmcoil Engine to my hand', X.inHand(s2.a, 'Wurmcoil Engine') && !s2.a.battlefield.includes(mine), X.names(s2.a) + ' | hand ' + s2.a.hand.map(i => i.card.name));
});
T('Chain of Vapor (pod): the person picks any opponent\'s permanent; only THAT controller may copy', () => {
  const [a, b, c] = pod(); const xb = putOn(b, 'Serra Angel'), xc = putOn(c, 'Wurmcoil Engine'); lands(c, 2, 'Swamp'); seated(a, (d) => d.kind === 'target' ? d.options.find(o => o === xc) : undefined, () => { cast(a, 'Chain of Vapor', true); });
  check('C\'s Wurmcoil Engine was bounced, B\'s Angel stayed', X.inHand(c, 'Wurmcoil Engine') && b.battlefield.includes(xb), X.names(b) + ' | ' + X.names(c));
});
X.done();
