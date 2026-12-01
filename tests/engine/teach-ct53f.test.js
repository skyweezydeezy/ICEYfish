// Teach ct53, batch 3 part F: Endurance, Farewell, Fiery Confluence, Ghost Quarter, Brazen Borrower
const X = require('./ct51-lib.js')(['Endurance', 'Farewell', 'Fiery Confluence', 'Ghost Quarter', 'Brazen Borrower // Petty Theft', 'Serra Angel', 'Memnite', 'Llanowar Elves', 'Wurmcoil Engine', 'Sol Ring', 'Island', 'Swamp', 'Plains', 'Mountain', 'Forest', 'Shivan Dragon', 'Mind Stone']);
const { G, D, check, by, putOn, lands, T, seated, duel, cast, has, inGy, inEx, inHand, names, inst } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck], [O, O, O], 11, ['You', 'B', 'C'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); }); return p.games; };
const turnOf = (s, who) => { s.a.activeTurn = who === 'a'; s.b.activeTurn = who === 'b'; };

T('Endurance: when it enters, up to ONE target player puts their whole graveyard on the bottom of their library; a person chooses who (or nobody); in a pod any player', () => {
  const s = duel(); s.b.graveyard = [inst(s.b, 'Memnite'), inst(s.b, 'Serra Angel')]; s.a.graveyard = [inst(s.a, 'Sol Ring')]; const lb = s.b.library.length, la = s.a.library.length; let q = null;
  seated(s.a, (d) => { if (d.kind === 'player') { q = d; return d.options.find(o => o === s.b); } }, () => { cast(s.a, 'Endurance', true); });
  check('the person was asked which player', !!q && q.options.length >= 2, q && q.options.length); check('THEIR graveyard went to the bottom of THEIR library (2 cards), mine stayed', s.b.graveyard.length === 0 && s.b.library.length === lb + 2 && s.a.graveyard.length === 1 && s.a.library.length === la, s.b.graveyard.length + ' ' + (s.b.library.length - lb) + ' mine ' + s.a.graveyard.length);
  check('the cards are at the BOTTOM (the last two cards of the library)', ['Memnite', 'Serra Angel'].every(n => s.b.library.slice(-2).some(i => i.card.name === n)), s.b.library.slice(-2).map(i => i.card.name));
  const s2 = duel(); s2.b.graveyard = [inst(s2.b, 'Memnite')]; s2.a.graveyard = [inst(s2.a, 'Sol Ring')]; seated(s2.a, (d) => d.kind === 'player' ? d.options.find(o => o === s2.a) : undefined, () => { cast(s2.a, 'Endurance', true); }); check('choosing MYSELF: my graveyard goes under my library, theirs stays', s2.a.graveyard.length === 0 && s2.b.graveyard.length === 1, s2.a.graveyard.length + '/' + s2.b.graveyard.length);
  const [a, b, c] = pod(); b.graveyard = [inst(b, 'Memnite')]; c.graveyard = [inst(c, 'Memnite')]; seated(a, (d) => d.kind === 'player' ? d.options.find(o => o === c) : undefined, () => { cast(a, 'Endurance', true); }); check('pod: only the chosen player C loses the graveyard', c.graveyard.length === 0 && b.graveyard.length === 1, b.graveyard.length + '/' + c.graveyard.length);
});
T('Fiery Confluence: choose three modes (the same one may repeat): 1 damage to each creature / 2 damage to each opponent / destroy target artifact; a person picks the modes; "each opponent" in a pod', () => {
  const s = duel(); putOn(s.b, 'Sol Ring'); const lb = s.b.life; cast(s.a, 'Fiery Confluence', true);
  check('the autopilot dealt damage to them and/or destroyed their artifact (some mode ran)', s.b.life < lb || !s.b.battlefield.some(p => p.card.name === 'Sol Ring'), 'life ' + (s.b.life - lb) + ' ' + names(s.b));
  const qs = []; const s2 = duel(); putOn(s2.b, 'Sol Ring'); const l2 = s2.b.life, a2 = putOn(s2.a, 'Llanowar Elves'), b2 = putOn(s2.b, 'Llanowar Elves');
  seated(s2.a, (d) => { qs.push(d); if (d.kind === 'mode') { const dm = d.options.find(o => /artifact/i.test(o.text || o.name || o.label || '')); return dm || d.options[0]; } }, () => { cast(s2.a, 'Fiery Confluence', true); });
  check('a person is asked to choose the modes (a mode question)', qs.some(d => d.kind === 'mode'), qs.map(d => d.kind + ':' + (d.options ? d.options.length : '')).join());
  const [a, b, c] = pod(); const lb2 = b.life, lc2 = c.life; cast(a, 'Fiery Confluence', true); check('pod: if the autopilot chose a damage mode, BOTH opponents took it', (b.life === lb2 && c.life === lc2) || (b.life < lb2 && c.life < lc2), (b.life - lb2) + '/' + (c.life - lc2));
});
T('Farewell: choose any number of modes: exile all artifacts / creatures / enchantments / graveyards; the exiled graveyards include both players; a person picks the modes', () => {
  const s = duel(); s.a.graveyard = [inst(s.a, 'Memnite')]; s.b.graveyard = [inst(s.b, 'Serra Angel'), inst(s.b, 'Wurmcoil Engine')]; putOn(s.b, 'Llanowar Elves'); const qs = [];
  seated(s.a, (d) => { qs.push(d); if (d.kind === 'mode') return d.options.findIndex ? d.options.find(o => /graveyard/i.test(o.text || o.name || o.label || '')) : undefined; }, () => { cast(s.a, 'Farewell', true); });
  check('a person is asked about the modes', qs.some(d => d.kind === 'mode'), qs.map(d => d.kind + ':' + d.what).join()); check('graveyards exiled (both)', s.b.graveyard.length === 0 && s.a.graveyard.every(i => i.card.name === 'Farewell'), s.b.graveyard.length + ' | ' + s.a.graveyard.map(i => i.card.name));
});
T('Ghost Quarter: {T}, sacrifice: destroy target land; its controller may search for a basic land (put onto the battlefield); a person chooses the land', () => {
  const s = duel(); const gq = putOn(s.a, 'Ghost Quarter'); putOn(s.b, 'Swamp'); putOn(s.b, 'Island'); const i = G.abilityMenu(s.a, gq).findIndex(x => /Destroy target land/i.test(x.label)); let opts = null;
  seated(s.a, (d) => { if (d.kind === 'target') { opts = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Island'); } }, () => { G.useAbility(s.a, gq, i); });
  check('offered their lands (and mine): chose the Island; Ghost Quarter is sacrificed', opts && opts.includes('Island') && !s.a.battlefield.includes(gq), opts + ' | ' + names(s.a));
  check('their Island was destroyed and they fetched a basic land onto the battlefield (still 2 lands)', !s.b.battlefield.some(p => p.card.name === 'Island') && s.b.battlefield.filter(p => p.asLand).length === 2, names(s.b));
});

T('Fiery Confluence (person): the three chosen modes are applied: three times "2 damage to each opponent" = 6 to EVERY opponent in a pod; three artifact modes destroy up to three of their artifacts', () => {
  const [a, b, c] = pod(); const lb = b.life, lc = c.life; seated(a, (d) => d.kind === 'mode' && d.what === 'confluence' ? d.options.find(o => o.mode === 'face') : undefined, () => { cast(a, 'Fiery Confluence', true); });
  check('B and C each lost 6 life, I lost none', b.life === lb - 6 && c.life === lc - 6 && a.life === 40, (b.life - lb) + '/' + (c.life - lc));
  const s = duel(); const e1 = putOn(s.b, 'Llanowar Elves'), e2 = putOn(s.a, 'Llanowar Elves'); seated(s.a, (d) => d.kind === 'mode' && d.what === 'confluence' ? d.options.find(o => o.mode === 'creatures') : undefined, () => { cast(s.a, 'Fiery Confluence', true); });
  check('three times 1 damage to each creature: both Llanowar Elves die (mine too)', !s.b.battlefield.includes(e1) && !s.a.battlefield.includes(e2), names(s.a) + ' | ' + names(s.b));
});
T('Brazen Borrower: it can block only creatures with flying (the autopilot never blocks a ground creature with it)', () => {
  const s = duel(); const bb = putOn(s.a, 'Brazen Borrower // Petty Theft'); const ground = putOn(s.b, 'Shivan Dragon'), fly = putOn(s.b, 'Serra Angel'); const can = (att) => G.canBlock(s.b, att, s.a, bb);
  check('it can block Serra Angel (flying) but not a ground creature; Shivan Dragon has flying so test with a ground Memnite', can(fly) === true, 'fly ' + can(fly));
  const gr = putOn(s.b, 'Memnite'); check('it cannot block a Memnite (no flying)', can(gr) === false, 'ground ' + can(gr));
});
X.done();
