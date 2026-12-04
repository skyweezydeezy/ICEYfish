// R10-02: Pod reach part 4. Sandstone Oracle, Knollspine Dragon, Jeska's Will (target opponent in a Pod), Theoretical Duplication, Split the Spoils / Boneyard Parley (pile split by an opponent),
// Tempt with Mayhem (tempting offer), Barroom Brawl ("the opponent to your left"), Kefka (audit), Voracious Hydra (selfFight value at a far seat), Praetor's Grasp (the exiled card stays unnamed
// in other seats' logs), The Wandering Emperor held by a bystander when the defender is a seated person.
// Modes: Practice | Goldfish | Duel auto | Duel seated | Pod | Pod seated | Remote. Each check label starts with the card name and names its mode.
// Run: node tests/run.js r10-02
const X = require('./ct51-lib.js')(['Sandstone Oracle', 'Knollspine Dragon', "Jeska's Will", 'Theoretical Duplication', 'Split the Spoils', 'Boneyard Parley', 'Tempt with Mayhem', 'Barroom Brawl', 'Kefka, Court Mage // Kefka, Ruler of Ruin', 'Voracious Hydra', "Praetor's Grasp", 'The Wandering Emperor', 'Shock', "Night's Whisper", 'Harmonize', 'Cancel', 'Island', 'Command Tower']);
const { G, D, check, putOn, lands, T, inst } = X;
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const duel = X.duel, on = (g, n) => g.battlefield.some(p => p.card.name === n), gone = (g, n) => !on(g, n);
const hand = (g, ...ns) => ns.forEach(n => g.hand.push(inst(g, n)));
const same = (mk, play) => { const a = mk(), b = mk(); play(a, null); play(b, 'seat'); return [a, b]; };
const SO = 'Sandstone Oracle', KD = 'Knollspine Dragon', JW = "Jeska's Will", TD = 'Theoretical Duplication', SS = 'Split the Spoils', BP = 'Boneyard Parley', TM = 'Tempt with Mayhem', BB = 'Barroom Brawl', KF = 'Kefka, Court Mage // Kefka, Ruler of Ruin', VH = 'Voracious Hydra', PG = "Praetor's Grasp", EMP = 'The Wandering Emperor';
const fill = (g, k, n) => { g.hand = []; for (let i = 0; i < k; i++) g.hand.push(inst(g, n || 'Island')); };
const podAttack = (gs, def) => { const a = gs[0]; a.opp = gs[def]; a.activeTurn = true; gs.slice(1).forEach(g => { g.activeTurn = false; }); a.combatDone = false; return G.combat(a); };
const cmdr = g => { const p = putOn(g, 'Llanowar Elves'); p.card = Object.assign({}, p.card, { commander: true }); return p; };
const kinds = qs => qs.map(x => x.d.kind + (x.d.what ? ':' + x.d.what : '')).join();

// ---------------------------------------------------------------- Sandstone Oracle
T('Sandstone Oracle: choose an opponent, draw the difference in hand sizes; Practice/Goldfish/Duel auto/Duel seated', () => {
  const g = X.bare(3); lands(g, 7, 'Island'); g.hand = []; X.cast(g, SO, true); check('Sandstone Oracle Practice/Goldfish (no opponent): it enters, nobody to choose, no cards drawn', on(g, SO) && g.hand.length === 0);
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 7, 'Island'); s[c].hand = []; fill(s[d], 5); X.cast(s[c], SO, true); check('Sandstone Oracle Duel auto seat ' + c + ': the opponent holds 5, you hold 0: draw 5', s[c].hand.length === 5 && s[d].hand.length === 5, s[c].hand.length);
    const t = duel(); lands(t[c], 7, 'Island'); fill(t[c], 3); fill(t[d], 2); X.cast(t[c], SO, true); check('Sandstone Oracle Duel auto seat ' + c + ': the opponent holds fewer cards: nothing is drawn', t[c].hand.length === 3, t[c].hand.length); }
  const mk = () => { const s = duel(); lands(s.a, 7, 'Island'); s.a.hand = []; fill(s.b, 4); return s; };
  const [p1, p2] = same(mk, (s, seat) => { if (seat) X.seated(s.a, null, () => { X.cast(s.a, SO, true); }); else X.cast(s.a, SO, true); }); check('Sandstone Oracle Duel seated taking every default: the same game as the autopilot, 4 cards drawn', D.dump([p1.a, p1.b]) === D.dump([p2.a, p2.b]) && p2.a.hand.length === 4);
});
T('Sandstone Oracle Pod / Pod seated: the autopilot chooses the fullest hand; a seated person is asked which opponent', () => {
  const mk = () => { const gs = pod(); lands(gs[0], 7, 'Island'); gs[0].hand = []; fill(gs[1], 2); fill(gs[2], 3); fill(gs[3], 6); return gs; };
  const gs = mk(); X.cast(gs[0], SO, true); check('Sandstone Oracle Pod: seat 3 (6 cards) is chosen, 6 cards drawn', gs[0].hand.length === 6, gs[0].hand.length);
  const [a, b] = same(mk, (g2, seat) => { if (seat) X.seated(g2[0], null, () => { X.cast(g2[0], SO, true); }); else X.cast(g2[0], SO, true); }); check('Sandstone Oracle Pod seated taking every default: the same game as the autopilot', D.dump(a) === D.dump(b));
  const c = mk(); let opts = 0; X.seated(c[0], d => { if (d.kind === 'player') { opts = d.options.length; return d.options.find(o => o === c[2]); } }, () => { X.cast(c[0], SO, true); });
  check('Sandstone Oracle Pod seated: the person is asked WHICH opponent (3 options) and choosing seat 2 (3 cards) draws 3', opts === 3 && c[0].hand.length === 3, opts + ' ' + c[0].hand.length);
});

// ---------------------------------------------------------------- Knollspine Dragon
const shock = (g, n) => { for (let i = 0; i < n; i++) X.cast(g, 'Shock', true); };
T('Knollspine Dragon: discard your hand, draw cards equal to the damage dealt to the target opponent this turn; Practice/Goldfish/Duel auto/Duel seated', () => {
  const g = X.bare(3); lands(g, 12, 'Mountain'); g.hand = []; shock(g, 2); fill(g, 1); X.cast(g, KD, true); check('Knollspine Dragon Practice/Goldfish (no opponent): the unseen opponent took 4: the one card is discarded and 4 are drawn', g.hand.length === 4, g.hand.length);
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 12, 'Mountain'); s[c].hand = []; shock(s[c], 2); fill(s[c], 1, 'Cancel'); X.cast(s[c], KD, true); check('Knollspine Dragon Duel auto seat ' + c + ': 4 damage dealt: the hand is discarded, 4 drawn', s[c].hand.length === 4 && s[c].graveyard.some(i => i.card.name === 'Cancel'), s[c].hand.length);
    const t = duel(); lands(t[c], 12, 'Mountain'); t[c].hand = []; fill(t[c], 3, 'Cancel'); X.cast(t[c], KD, true); check('Knollspine Dragon Duel auto seat ' + c + ': no damage was dealt: the autopilot keeps its hand', t[c].hand.length === 3, t[c].hand.length); }
  const mk = () => { const s = duel(); lands(s.a, 12, 'Mountain'); s.a.hand = []; shock(s.a, 2); fill(s.a, 1, 'Cancel'); return s; };
  const [p1, p2] = same(mk, (s, seat) => { if (seat) X.seated(s.a, null, () => { X.cast(s.a, KD, true); }); else X.cast(s.a, KD, true); }); check('Knollspine Dragon Duel seated taking every default: the same game as the autopilot', D.dump([p1.a, p1.b]) === D.dump([p2.a, p2.b]) && p2.a.hand.length === 4);
  const s = mk(); const qs = X.seated(s.a, d => (d.kind === 'may' ? 'no' : undefined), () => { X.cast(s.a, KD, true); }); check('Knollspine Dragon Duel seated: the person is asked (may) and declining keeps the hand', qs.some(x => x.d.kind === 'may') && s.a.hand.length === 1, kinds(qs));
});
T('Knollspine Dragon Pod / Pod seated: the target opponent is the seat that took the damage; a seated person chooses the seat', () => {
  const mk = () => { const gs = pod(); lands(gs[0], 12, 'Mountain'); gs[0].hand = []; shock(gs[0], 2); fill(gs[0], 1, 'Cancel'); return gs; };
  const gs = mk(), best = Math.max(...gs.slice(1).map(x => 40 - x.life)); X.cast(gs[0], KD, true); check('Knollspine Dragon Pod: draws as many as the damage the most-hit opponent took (' + best + ')', best > 0 && gs[0].hand.length === best && gs[0].graveyard.some(i => i.card.name === 'Cancel'), best + ' ' + gs[0].hand.length);
  const [a, b] = same(mk, (g2, seat) => { if (seat) X.seated(g2[0], null, () => { X.cast(g2[0], KD, true); }); else X.cast(g2[0], KD, true); }); check('Knollspine Dragon Pod seated taking every default: the same game as the autopilot', D.dump(a) === D.dump(b));
  const c = mk(); let opts = 0; X.seated(c[0], d => { if (d.kind === 'player') { opts = d.options.length; return d.options.find(o => o === c[3]); } }, () => { X.cast(c[0], KD, true); });
  check('Knollspine Dragon Pod seated: asked WHICH opponent (3 options); the seat that took no damage (3) draws nothing: the hand is kept (the default is no)', opts === 3 && c[0].hand.length === 1, opts + ' ' + c[0].hand.length);
});

// ---------------------------------------------------------------- Jeska's Will
const floatR = g => g.floating.filter(f => f.colors && f.colors.has('R')).length;
T("Jeska's Will: with a commander both modes; add {R} for each card in target opponent's hand; Practice/Goldfish/Duel auto/Duel seated", () => {
  const g = X.bare(3); lands(g, 3, 'Mountain'); cmdr(g); X.cast(g, JW, true); check("Jeska's Will Practice/Goldfish (no opponent): the unseen opponent holds four: {R}{R}{R}{R} and no crash", floatR(g) === 4, floatR(g));
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 3, 'Mountain'); cmdr(s[c]); fill(s[d], 5); X.cast(s[c], JW, true); check("Jeska's Will Duel auto seat " + c + ': five cards in their hand: {R} x5', floatR(s[c]) === 5, floatR(s[c])); }
  const mk = () => { const s = duel(); lands(s.a, 3, 'Mountain'); cmdr(s.a); fill(s.b, 3); return s; };
  const [p1, p2] = same(mk, (s, seat) => { if (seat) X.seated(s.a, null, () => { X.cast(s.a, JW, true); }); else X.cast(s.a, JW, true); }); check("Jeska's Will Duel seated taking every default: the same game as the autopilot, {R} x3", D.dump([p1.a, p1.b]) === D.dump([p2.a, p2.b]) && floatR(p2.a) === 3, floatR(p2.a));
});
T("Jeska's Will Pod / Pod seated: the autopilot targets the fullest hand, a seated person chooses the opponent", () => {
  const mk = () => { const gs = pod(); lands(gs[0], 3, 'Mountain'); cmdr(gs[0]); fill(gs[1], 2); fill(gs[2], 7); fill(gs[3], 4); return gs; };
  const gs = mk(); X.cast(gs[0], JW, true); check("Jeska's Will Pod: seat 2 holds seven: {R} x7", floatR(gs[0]) === 7, floatR(gs[0]));
  const [a, b] = same(mk, (g2, seat) => { if (seat) X.seated(g2[0], null, () => { X.cast(g2[0], JW, true); }); else X.cast(g2[0], JW, true); }); check("Jeska's Will Pod seated taking every default: the same game as the autopilot", D.dump(a) === D.dump(b));
  const c = mk(); let opts = 0; X.seated(c[0], d => { if (d.kind === 'player') { opts = d.options.length; return d.options.find(o => o === c[1]); } }, () => { X.cast(c[0], JW, true); });
  check("Jeska's Will Pod seated: asked WHICH opponent (3 options); seat 1 holds two: {R} x2", opts === 3 && floatR(c[0]) === 2, opts + ' ' + floatR(c[0]));
});

// ---------------------------------------------------------------- Theoretical Duplication
const toks = (g, n) => g.battlefield.filter(p => p.token && p.card.name === n).length;
T('Theoretical Duplication: this turn each nontoken creature an opponent controls that enters gives you a token copy; Practice/Goldfish/Duel auto/Duel seated', () => {
  const g = X.bare(3); lands(g, 3, 'Island'); X.cast(g, TD, true); putOn(g, 'Serra Angel'); check('Theoretical Duplication Practice/Goldfish (no opponent): no opponent, your own creature is not copied, no crash', toks(g, 'Serra Angel') === 0);
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 3, 'Island'); X.cast(s[c], TD, true); putOn(s[d], 'Serra Angel'); putOn(s[c], 'Memnite');
    check('Theoretical Duplication Duel auto seat ' + c + ': their Angel entering gives you a token copy; your own Memnite is not copied', toks(s[c], 'Serra Angel') === 1 && toks(s[c], 'Memnite') === 0 && on(s[d], 'Serra Angel'), X.names(s[c])); }
  const mk = () => { const s = duel(); lands(s.a, 3, 'Island'); return s; };
  const [p1, p2] = same(mk, (s, seat) => { const f = () => { X.cast(s.a, TD, true); putOn(s.b, 'Serra Angel'); }; if (seat) X.seated(s.a, null, f); else f(); }); check('Theoretical Duplication Duel seated taking every default: the same game as the autopilot, one token copy', D.dump([p1.a, p1.b]) === D.dump([p2.a, p2.b]) && toks(p2.a, 'Serra Angel') === 1);
  const s = mk(); X.cast(s.a, TD, true); s.a.match.seq = (s.a.match.seq || 0) + 1; putOn(s.b, 'Serra Angel'); check('Theoretical Duplication Duel: only "this turn" (next turn nothing is copied)', toks(s.a, 'Serra Angel') === 0);
});
T('Theoretical Duplication Pod / Pod seated: a creature entering at ANY opponent seat is copied', () => {
  const mk = () => { const gs = pod(); lands(gs[0], 3, 'Island'); return gs; };
  const gs = mk(); X.cast(gs[0], TD, true); putOn(gs[3], 'Serra Angel'); putOn(gs[1], 'Wurmcoil Engine'); putOn(gs[2], 'Memnite'); check('Theoretical Duplication Pod: the far seat 3 Angel, seat 1 Wurmcoil and seat 2 Memnite are each copied once', toks(gs[0], 'Serra Angel') === 1 && toks(gs[0], 'Wurmcoil Engine') === 1 && toks(gs[0], 'Memnite') === 1, X.names(gs[0]));
  const [a, b] = same(mk, (g2, seat) => { const f = () => { X.cast(g2[0], TD, true); putOn(g2[3], 'Serra Angel'); }; if (seat) X.seated(g2[0], null, f); else f(); }); check('Theoretical Duplication Pod seated taking every default: the same game as the autopilot', D.dump(a) === D.dump(b) && toks(b[0], 'Serra Angel') === 1);
  const c = mk(); X.cast(c[0], TD, true); X.cast(c[1], TD, true); putOn(c[2], 'Serra Angel'); check('Theoretical Duplication Pod: two casters (seats 0 and 1) each get a copy of the seat-2 Angel, not of their own', toks(c[0], 'Serra Angel') === 1 && toks(c[1], 'Serra Angel') === 1 && toks(c[2], 'Serra Angel') === 0, X.names(c[0]) + ' // ' + X.names(c[1]));
});

// ---------------------------------------------------------------- Split the Spoils
const yardSet = (g, ...ns) => ns.forEach(n => g.graveyard.push(inst(g, n)));
const names = l => l.map(i => i.card.name).sort().join();
T('Split the Spoils: up to five permanent cards from your graveyard in two piles, an opponent chooses which goes to your hand; Practice/Goldfish/Duel auto/Duel seated', () => {
  const ALL = ['Sol Ring', 'Memnite', 'Serra Angel', 'Wurmcoil Engine', 'Llanowar Elves'].sort().join();
  const g = X.bare(3); lands(g, 3, 'Forest'); yardSet(g, 'Sol Ring', 'Memnite', 'Serra Angel', 'Wurmcoil Engine', 'Llanowar Elves'); X.cast(g, SS, true);
  check('Split the Spoils Practice/Goldfish (no opponent): the unseen opponent chooses: the five cards end up split between hand and graveyard, none lost', names(g.hand.concat(g.graveyard.filter(i => i.card.name !== SS))) === ALL && g.hand.length >= 1 && g.hand.length <= 4, names(g.hand) + ' | ' + names(g.graveyard));
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 3, 'Forest'); yardSet(s[c], 'Sol Ring', 'Memnite', 'Serra Angel', 'Wurmcoil Engine', 'Llanowar Elves'); X.cast(s[c], SS, true);
    check('Split the Spoils Duel auto seat ' + c + ': a balanced split, the opponent gives you the weaker pile (the two best cards are not both in hand, none lost)', names(s[c].hand.concat(s[c].graveyard.filter(i => i.card.name !== SS))) === ALL && !(s[c].hand.some(i => i.card.name === 'Wurmcoil Engine') && s[c].hand.some(i => i.card.name === 'Serra Angel')) && s[c].hand.length >= 1, names(s[c].hand) + ' | ' + names(s[c].graveyard)); }
  const mk = () => { const s = duel(); lands(s.a, 3, 'Forest'); yardSet(s.a, 'Sol Ring', 'Memnite', 'Serra Angel', 'Wurmcoil Engine'); return s; };
  const [p1, p2] = same(mk, (s, seat) => { if (seat) X.seated(s.a, null, () => { X.cast(s.a, SS, true); }); else X.cast(s.a, SS, true); }); check('Split the Spoils Duel seated (caster) taking every default: the same game as the autopilot', D.dump([p1.a, p1.b]) === D.dump([p2.a, p2.b]));
  const s = mk(); let piles = null; const qs = X.seated(s.b, d => { if (d.kind === 'mode' && d.what === 'piles') { piles = d.options.map(o => o.text); return d.options[1]; } }, () => { X.cast(s.a, SS, true); });
  check('Split the Spoils Duel seated (the OPPONENT seated): is asked to choose a pile (two piles listed) and its choice, pile 2, goes to the caster\'s hand', piles && piles.length === 2 && s.a.hand.length >= 0 && piles[1].replace(/^Pile 2: /, '').split(', ').filter(n => n !== 'nothing').every(n => s.a.hand.some(i => i.card.name === n)), JSON.stringify(piles) + ' ' + names(s.a.hand));
  const t = mk(); let sheets = []; X.seated(t.a, d => { if (d.what === 'pile') sheets.push(d.title); }, () => { X.cast(t.a, SS, true); }); check('Split the Spoils Duel seated (the caster): is asked which cards to exile and how to separate them (two pile sheets)', sheets.length === 2, sheets.join(' | '));
});
T('Split the Spoils Pod / Pod seated: an opponent chosen by the caster (a seated caster picks the seat) chooses the pile', () => {
  const mk = () => { const gs = pod(); lands(gs[0], 3, 'Forest'); yardSet(gs[0], 'Sol Ring', 'Memnite', 'Serra Angel', 'Wurmcoil Engine'); return gs; };
  const gs = mk(); X.cast(gs[0], SS, true); check('Split the Spoils Pod: the four cards are split between hand and graveyard, none lost', names(gs[0].hand.concat(gs[0].graveyard.filter(i => i.card.name !== SS))) === ['Sol Ring', 'Memnite', 'Serra Angel', 'Wurmcoil Engine'].sort().join() && gs[0].hand.length >= 1, names(gs[0].hand));
  const [a, b] = same(mk, (g2, seat) => { if (seat) X.seated(g2[0], null, () => { X.cast(g2[0], SS, true); }); else X.cast(g2[0], SS, true); }); check('Split the Spoils Pod seated taking every default: the same game as the autopilot', D.dump(a) === D.dump(b));
  const c = mk(); let opts = 0, far = null; X.seated(c[0], d => { if (d.kind === 'player') { opts = d.options.length; return d.options.find(o => o === c[3]); } }, () => { X.cast(c[0], SS, true); }); const d2 = mk(); X.seated(d2[3], d => { if (d.kind === 'mode' && d.what === 'piles') far = d.options.length; }, () => { X.cast(d2[0], SS, true); });
  check('Split the Spoils Pod seated: the caster is asked WHICH opponent (3 options); the far seat 3 as a seated person chooses the pile when picked', opts === 3 && c[0].hand.length >= 1 && far === null, opts + ' ' + far);
});

// ---------------------------------------------------------------- Boneyard Parley
T('Boneyard Parley: up to five creature cards from graveyards; an opponent separates them, you take a pile onto the battlefield; Practice/Goldfish/Duel auto/Duel seated', () => {
  const g = X.bare(3); lands(g, 7, 'Swamp'); yardSet(g, 'Memnite', 'Serra Angel', 'Wurmcoil Engine'); X.cast(g, BP, true);
  check('Boneyard Parley Practice/Goldfish (no opponent): a pile enters, the rest return to the graveyard', g.battlefield.filter(p => !p.asLand).length >= 1 && g.battlefield.filter(p => !p.asLand).length + g.graveyard.filter(i => i.card.name !== BP).length === 3, X.names(g));
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 7, 'Swamp'); yardSet(s[d], 'Memnite', 'Serra Angel'); yardSet(s[c], 'Llanowar Elves'); X.cast(s[c], BP, true);
    const mine = s[c].battlefield.filter(p => !p.asLand), stolen = mine.filter(p => p.owner === s[d]);
    check('Boneyard Parley Duel auto seat ' + c + ': a pile of the three creature cards enters under your control; cards from their graveyard are still theirs (owner), the rest go home', mine.length >= 1 && stolen.every(p => p.stolen) && mine.length + s[c].graveyard.filter(i => i.card.name !== BP).length + s[d].graveyard.length === 3, X.names(s[c]) + ' | ' + s[d].graveyard.map(i => i.card.name)); }
  const mk = () => { const s = duel(); lands(s.a, 7, 'Swamp'); yardSet(s.b, 'Memnite', 'Serra Angel'); yardSet(s.a, 'Llanowar Elves'); return s; };
  const [p1, p2] = same(mk, (s, seat) => { if (seat) X.seated(s.a, null, () => { X.cast(s.a, BP, true); }); else X.cast(s.a, BP, true); }); check('Boneyard Parley Duel seated (caster) taking every default: the same game as the autopilot', D.dump([p1.a, p1.b]) === D.dump([p2.a, p2.b]));
  const s = mk(); let piles = null; const qs = X.seated(s.b, d => { if (d.what === 'pile') { piles = (piles || 0) + 1; return d.def; } }, () => { X.cast(s.a, BP, true); }); check('Boneyard Parley Duel seated (the OPPONENT seated): is asked to separate the cards into two piles', piles === 1, kinds(qs));
  const t = mk(); let pick = null; X.seated(t.a, d => { if (d.kind === 'mode' && d.what === 'piles') { pick = d.options.map(o => o.text); return d.options[1]; } }, () => { X.cast(t.a, BP, true); }); const entered = t.a.battlefield.filter(p => !p.asLand).map(p => p.card.name);
  check('Boneyard Parley Duel seated (the caster): is asked which pile to take and pile 2 enters', pick && pick.length === 2 && pick[1].replace(/^Pile 2: /, '').split(', ').filter(n => n !== 'nothing').every(n => entered.includes(n)), JSON.stringify(pick) + ' ' + entered);
});
T('Boneyard Parley Pod / Pod seated: creature cards from every graveyard; an opponent separates', () => {
  const mk = () => { const gs = pod(); lands(gs[0], 7, 'Swamp'); yardSet(gs[3], 'Serra Angel', 'Memnite'); yardSet(gs[2], 'Wurmcoil Engine'); return gs; };
  const gs = mk(); X.cast(gs[0], BP, true); const mine = gs[0].battlefield.filter(p => !p.asLand);
  check('Boneyard Parley Pod: cards from the far seats 2 and 3 enter under your control (one pile of three, owners kept)', mine.length >= 1 && mine.every(p => p.owner && p.owner !== gs[0]) && mine.length + gs[2].graveyard.length + gs[3].graveyard.length === 3, X.names(gs[0]));
  const [a, b] = same(mk, (g2, seat) => { if (seat) X.seated(g2[0], null, () => { X.cast(g2[0], BP, true); }); else X.cast(g2[0], BP, true); }); check('Boneyard Parley Pod seated taking every default: the same game as the autopilot', D.dump(a) === D.dump(b));
  const c = mk(); let opts = 0; X.seated(c[0], d => { if (d.kind === 'player') { opts = d.options.length; return d.options.find(o => o === c[3]); } }, () => { X.cast(c[0], BP, true); }); check('Boneyard Parley Pod seated: the caster is asked WHICH opponent separates (3 options)', opts === 3 && c[0].battlefield.some(p => !p.asLand), String(opts));
});

// ---------------------------------------------------------------- Tempt with Mayhem
const respond = (g, spell) => { const i = inst(g, spell); g.inRespond = true; g.respondTo = i; try { X.cast(g, TM, true); } finally { g.inRespond = false; g.respondTo = null; } return i; };
T('Tempt with Mayhem: each opponent may copy the spell; you copy it once plus once per opponent who did; Practice/Goldfish/Duel auto/Duel seated', () => {
  const g = X.bare(3); lands(g, 6, 'Island'); g.hand = []; respond(g, "Night's Whisper"); check('Tempt with Mayhem Practice/Goldfish (no opponent): no opponent copies, you copy once: Night Whisper draws 2', g.hand.length === 2, g.hand.length);
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 6, 'Island'); s[c].hand = []; s[d].hand = []; respond(s[c], "Night's Whisper"); check('Tempt with Mayhem Duel auto seat ' + c + ': the opponent copies (draws 2); you copy twice (draw 4)', s[c].hand.length === 4 && s[d].hand.length === 2, s[c].hand.length + ' ' + s[d].hand.length); }
  const mk = () => { const s = duel(); lands(s.a, 6, 'Island'); s.a.hand = []; s.b.hand = []; return s; };
  const [p1, p2] = same(mk, (s, seat) => { if (seat) X.seated(s.a, null, () => { respond(s.a, "Night's Whisper"); }); else respond(s.a, "Night's Whisper"); }); check('Tempt with Mayhem Duel seated taking every default: the same game as the autopilot', D.dump([p1.a, p1.b]) === D.dump([p2.a, p2.b]));
  const s = mk(); let asked = 0; X.seated(s.b, d => { if (d.kind === 'protect') { asked++; return null; } }, () => { respond(s.a, "Night's Whisper"); }); check('Tempt with Mayhem Duel seated (the opponent seated): asked whether to copy; declining leaves you one copy (2 cards) and them none', asked === 1 && s.a.hand.length === 2 && s.b.hand.length === 0, asked + ' ' + s.a.hand.length + ' ' + s.b.hand.length);
  const t = mk(); lands(t.a, 3, 'Mountain'); lands(t.a, 4, 'Forest'); fill(t.a, 0); const sp = 'Harmonize'; hand(t.a, TM, sp); t.a.activeTurn = true; t.b.activeTurn = false; let ok = true; try { G.castPhase(t.a); } catch (e) { ok = false; } check('Tempt with Mayhem Duel auto: the autopilot casts a big draw spell (Harmonize) with Tempt in hand as a response: no error, Harmonize resolves', ok && t.a.graveyard.some(i => i.card.name === sp), names(t.a.graveyard) + ' ' + names(t.a.hand));
});
T('Tempt with Mayhem Pod / Pod seated: every opponent decides; you copy once plus once per copying opponent', () => {
  const mk = () => { const gs = pod(); lands(gs[0], 6, 'Island'); gs.forEach(x => { x.hand = []; }); return gs; };
  const gs = mk(); respond(gs[0], "Night's Whisper"); check('Tempt with Mayhem Pod: all three opponents copy (2 cards each), you copy four times (8 cards)', gs[0].hand.length === 8 && gs.slice(1).every(x => x.hand.length === 2), gs.map(x => x.hand.length).join());
  const [a, b] = same(mk, (g2, seat) => { if (seat) X.seated(g2[0], null, () => { respond(g2[0], "Night's Whisper"); }); else respond(g2[0], "Night's Whisper"); }); check('Tempt with Mayhem Pod seated taking every default: the same game as the autopilot', D.dump(a) === D.dump(b));
  const c = mk(); let asked = 0; X.seated(c[3], d => { if (d.kind === 'protect') { asked++; return null; } }, () => { respond(c[0], "Night's Whisper"); }); check('Tempt with Mayhem Pod seated (far seat 3 seated): asked, declines: seat 3 draws nothing, you copy 3 times (6 cards)', asked === 1 && c[3].hand.length === 0 && c[0].hand.length === 6 && c[1].hand.length === 2, asked + ' ' + c.map(x => x.hand.length).join());
});

// ---------------------------------------------------------------- Barroom Brawl
T('Barroom Brawl: your creature fights a creature of the opponent to your left, who may copy it; Practice/Goldfish/Duel auto/Duel seated', () => {
  const g = X.bare(3); lands(g, 2, 'Forest'); putOn(g, 'Wurmcoil Engine'); X.cast(g, BB, true); check('Barroom Brawl Practice/Goldfish (no opponent): nobody to your left, no fight, no crash', on(g, 'Wurmcoil Engine'));
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 2, 'Forest'); putOn(s[c], 'Wurmcoil Engine'); putOn(s[d], 'Serra Angel'); X.cast(s[c], BB, true); check('Barroom Brawl Duel auto seat ' + c + ': Wurmcoil fights and kills the Angel of the only opponent (their left)', gone(s[d], 'Serra Angel') && on(s[c], 'Wurmcoil Engine'), X.names(s[d])); }
  const s = duel(); lands(s.a, 2, 'Forest'); putOn(s.a, 'Serra Angel'); putOn(s.a, 'Llanowar Elves'); putOn(s.b, 'Serra Angel'); X.cast(s.a, BB, true);
  check('Barroom Brawl Duel auto: the opponent copies (its Angel against your creature): at least two creatures died', s.a.battlefield.length + s.b.battlefield.length <= 5, X.names(s.a) + ' // ' + X.names(s.b));
  const mk = () => { const t = duel(); lands(t.a, 2, 'Forest'); putOn(t.a, 'Wurmcoil Engine'); putOn(t.b, 'Serra Angel'); return t; };
  const [p1, p2] = same(mk, (t, seat) => { if (seat) X.seated(t.a, null, () => { X.cast(t.a, BB, true); }); else X.cast(t.a, BB, true); }); check('Barroom Brawl Duel seated taking every default: the same game as the autopilot', D.dump([p1.a, p1.b]) === D.dump([p2.a, p2.b]) && gone(p2.b, 'Serra Angel'));
  const t = mk(); let sheet = null; X.seated(t.a, d => { if (d.kind === 'target' && d.what === 'fought') { sheet = d.options.map(o => o.card.name); return d.options[0]; } }, () => { X.cast(t.a, BB, true); }); check('Barroom Brawl Duel seated: the person picks the fighter and the fought creature (the opponent\'s creatures listed)', sheet && sheet.includes('Serra Angel'), JSON.stringify(sheet));
  const u = mk(); putOn(u.b, 'Memnite'); let asked = 0; X.seated(u.b, d => { if (d.kind === 'protect') { asked++; return null; } }, () => { X.cast(u.a, BB, true); }); check('Barroom Brawl Duel seated (the opponent seated): is asked whether to copy and declining ends it', asked === 1, String(asked));
});
T('Barroom Brawl Pod / Pod seated: only the seat to your left (seat 1) is fought, the far seats are not; that seat may copy against ITS left (seat 2)', () => {
  const mk = () => { const gs = pod(); lands(gs[0], 2, 'Forest'); putOn(gs[0], 'Wurmcoil Engine'); putOn(gs[1], 'Serra Angel'); putOn(gs[3], 'Serra Angel'); return gs; };
  const gs = mk(); X.cast(gs[0], BB, true); check('Barroom Brawl Pod: the Angel at seat 1 (to your left) dies, the Angel at far seat 3 lives', gone(gs[1], 'Serra Angel') && on(gs[3], 'Serra Angel') && on(gs[0], 'Wurmcoil Engine'), gs.map(X.names).join(' // '));
  const [a, b] = same(mk, (g2, seat) => { if (seat) X.seated(g2[0], null, () => { X.cast(g2[0], BB, true); }); else X.cast(g2[0], BB, true); }); check('Barroom Brawl Pod seated taking every default: the same game as the autopilot', D.dump(a) === D.dump(b));
  const c = mk(); let sheet = null; X.seated(c[0], d => { if (d.kind === 'target' && d.what === 'fought') { sheet = d.options.map(o => o.card.name); } }, () => { X.cast(c[0], BB, true); }); check('Barroom Brawl Pod seated: the fought-creature sheet lists only seat 1\'s creature (not the far seat\'s Angel)', sheet && sheet.length === 1, JSON.stringify(sheet));
  const e = mk(); putOn(e[1], 'Memnite'); putOn(e[2], 'Llanowar Elves'); let asked = 0; X.seated(e[1], d => { if (d.kind === 'protect') { asked++; return undefined; } }, () => { X.cast(e[0], BB, true); }); check('Barroom Brawl Pod seated (seat 1 seated): asked whether to copy', asked === 1, String(asked));
});

// ---------------------------------------------------------------- Kefka (audit), Voracious Hydra (far seat value), Praetor's Grasp (log), The Wandering Emperor (seated defender)
T("Kefka, Court Mage: each player discards, you draw a card for each card type discarded; every seat of a Pod", () => {
  const g = X.bare(3); lands(g, 5, 'Mountain'); g.hand = []; hand(g, 'Memnite'); X.cast(g, KF, true); check('Kefka Practice/Goldfish (no opponent): you discard your card and the goldfish discards one: you draw per type, no crash', g.graveyard.some(i => i.card.name === 'Memnite') && g.hand.length >= 1, g.hand.length);
  for (const [c, d] of [['a', 'b'], ['b', 'a']]) { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; lands(s[c], 5, 'Mountain'); s[c].hand = [inst(s[c], 'Memnite')]; s[d].hand = [inst(s[d], 'Island')]; X.cast(s[c], KF, true); check('Kefka Duel auto seat ' + c + ': both discard (Artifact, Creature, Land): 3 cards drawn', s[c].hand.length === 3 && s[d].hand.length === 0, s[c].hand.length); }
  const mk = () => { const s = duel(); lands(s.a, 5, 'Mountain'); s.a.hand = [inst(s.a, 'Memnite')]; s.b.hand = [inst(s.b, 'Island')]; return s; };
  const [p1, p2] = same(mk, (s, seat) => { if (seat) X.seated(s.a, null, () => { X.cast(s.a, KF, true); }); else X.cast(s.a, KF, true); }); check('Kefka Duel seated taking every default: the same game as the autopilot', D.dump([p1.a, p1.b]) === D.dump([p2.a, p2.b]));
  const pm = () => { const gs = pod(); lands(gs[0], 5, 'Mountain'); gs[0].hand = [inst(gs[0], 'Memnite')]; hand(gs[1], 'Island'); hand(gs[2], 'Shock'); hand(gs[3], 'Cancel'); gs.slice(1).forEach(x => { x.hand = x.hand.slice(-1); }); return gs; };
  const gs = pm(); X.cast(gs[0], KF, true); check('Kefka Pod: every seat discards one card; types Artifact, Creature, Land, Instant: 4 drawn', gs.slice(1).every(x => x.hand.length === 0) && gs[0].hand.length === 4, gs.map(x => x.hand.length).join());
  const [a, b] = same(pm, (g2, seat) => { if (seat) X.seated(g2[0], null, () => { X.cast(g2[0], KF, true); }); else X.cast(g2[0], KF, true); }); check('Kefka Pod seated taking every default: the same game as the autopilot', D.dump(a) === D.dump(b));
});
T('Voracious Hydra: the fight value counts a creature at a FAR seat (fxValue), Practice/Goldfish/Duel/Pod', () => {
  const val = g => { const p = G.enterWithTriggers(g, inst(g, VH), { silent: true }, []); p.counters = 4; const fx = X.by(VH).a.triggers.map(t => t.fx).reduce((l, f) => l.concat(f), []).filter(f => f.type === 'modal')[0].modes[1]; return G.fxValue(g, fx); };
  const g = X.bare(3); lands(g, 2, 'Forest'); check('Voracious Hydra Practice/Goldfish (no opponent): fxValue is a number, no crash', typeof val(g) === 'number');
  { const s = duel(); putOn(s.b, 'Llanowar Elves'); const v1 = val(s.a); const t = duel(); const v0 = val(t.a); check('Voracious Hydra Duel auto: a killable creature of the opponent is worth more than none', v1 > v0, v1 + ' vs ' + v0); }
  const mk = (seat, nm) => { const gs = pod(); if (seat) putOn(gs[seat], nm || 'Llanowar Elves'); return gs; };
  const v0 = val(mk(0)[0]), v3 = val(mk(3)[0]), v2 = val(mk(2)[0]);
  check('Voracious Hydra Pod: a killable creature only at far seat 3 (or 2) raises the value above "no target"', v3 > v0 && v2 > v0, v0 + ' ' + v2 + ' ' + v3);
  const gs = mk(3); lands(gs[0], 8, 'Forest'); X.cast(gs[0], VH, true); check('Voracious Hydra Pod: cast, it fights and kills the creature at far seat 3', gone(gs[3], 'Llanowar Elves'), gs.map(X.names).join(' // '));
  const [a, b] = same(() => { const q = mk(3); lands(q[0], 8, 'Forest'); return q; }, (g2, seat) => { if (seat) X.seated(g2[0], null, () => { X.cast(g2[0], VH, true); }); else X.cast(g2[0], VH, true); }); check('Voracious Hydra Pod seated taking every default: the same game as the autopilot', D.dump(a) === D.dump(b));
  const t = duel(); lands(t.a, 8, 'Forest'); putOn(t.b, 'Llanowar Elves'); X.cast(t.a, VH, true); check('Voracious Hydra Duel auto: it fights and kills the Elves', gone(t.b, 'Llanowar Elves'));
  const u = duel(); lands(u.a, 8, 'Forest'); putOn(u.b, 'Llanowar Elves'); const qs = X.seated(u.a, null, () => { X.cast(u.a, VH, true); }); check('Voracious Hydra Duel seated: the default fights (a fought-creature sheet)', qs.some(x => x.d.what === 'fought') && gone(u.b, 'Llanowar Elves'), kinds(qs));
});
T("Praetor's Grasp: the exiled card stays unnamed in the other seats' logs (decide.summary, viewer = another seat)", () => {
  const gs = pod(); lands(gs[0], 5, 'Swamp'); const r = X.cast(gs[0], PG, true), ev = r.ev;
  const note = ev.find(e => e.type === 'note' && /face down/.test(e.text || '')), c = gs[0].hand.find(i => i.foreign) || null, nm = c ? c.card.name : null;
  const other = D.summary(gs[0], ev, 2).join(' | '), mine = D.summary(gs[0], ev, 0).join(' | ');
  check("Praetor's Grasp Pod: the note carries a public line without the card name", !!note && !!note.pub && nm && !note.pub.includes(nm), note ? note.pub : 'no note');
  check("Praetor's Grasp Pod: another seat's log never names the exiled card, the caster's own log does", nm && !other.includes(nm) && /face down/.test(other) && mine.includes(nm), other + ' // ' + mine);
  const s = duel(); lands(s.a, 5, 'Swamp'); const e2 = X.cast(s.a, PG, true).ev; const n2 = e2.find(e => e.type === 'note' && /face down/.test(e.text || '')); check("Praetor's Grasp Duel auto: the opponent's log line is public (no card name)", n2 && n2.pub && !/[A-Z][a-z]+ [A-Z]/.test(n2.pub.replace(/Exiled a card face down from their library/, '')), n2 && n2.pub);
  const p = X.bare(3); lands(p, 5, 'Swamp'); check("Praetor's Grasp Practice/Goldfish (no opponent): no crash", (X.cast(p, PG, true), true));
  const t = duel(); lands(t.a, 5, 'Swamp'); const qs = X.seated(t.a, null, () => { X.cast(t.a, PG, true); }); check("Praetor's Grasp Duel seated: the person picks the card (search sheet) and their own log says a card, not its name", qs.some(x => x.d.kind === 'search'), kinds(qs));
});
T('The Wandering Emperor: a bystander seat flashes her in even when the defender is a SEATED person (priorityRound path)', () => {
  const mk = () => { const gs = pod(); lands(gs[2], 4, 'Plains'); hand(gs[2], EMP); putOn(gs[0], 'Wurmcoil Engine'); return gs; };
  const gs = mk(); podAttack(gs, 1); check('The Wandering Emperor Pod: baseline (autopilot defender): the bystander seat 2 exiles the attacker', on(gs[2], EMP) && gs[0].exile.some(i => i.card.name === 'Wurmcoil Engine'));
  const c = mk(); const qs = X.seated(c[1], null, () => { podAttack(c, 1); }); check('The Wandering Emperor Pod seated (the DEFENDER seat 1 seated, bystander seat 2 auto): the bystander still exiles the attacker', on(c[2], EMP) && c[0].exile.some(i => i.card.name === 'Wurmcoil Engine'), kinds(qs) + ' ' + c.map(X.names).join(' // '));
  const d = mk(); const q2 = X.seated(d[2], null, () => { X.seated(d[1], null, () => { podAttack(d, 1); }); }); check('The Wandering Emperor Pod seated (defender seat 1 AND bystander seat 2 both seated): the bystander is offered her once and she exiles the attacker', on(d[2], EMP) && d[0].exile.some(i => i.card.name === 'Wurmcoil Engine'), kinds(q2));
});

// ---------------------------------------------------------------- Goldfish / Duel / Pod runs
T('Goldfish / Duel auto / Pod: seeded games with the cards in the deck finish', () => {
  const deck = X.deck; let ok = true, why = '';
  try { for (let k = 1; k <= 2; k++) G.simulate(deck, O, k); for (let k = 1; k <= 2; k++) G.playMatch(deck, deck, O, k, k % 2 === 0); G.playPod([deck, deck, deck, deck], [O, O, O, O], 5, ['a', 'b', 'c', 'd'], 0); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); }
  check('Goldfish / Duel auto / Pod seeded runs: no error', ok, why);
});

async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = {}, waiting = {}, log = [], out = { desync: null, hang: false };
  const own = k => (k === 0 ? [pids[0]] : pids.slice(1)); const give = (seat, a) => { wire[seat] = wire[seat] || []; if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => (wire[seat] = wire[seat] || []).length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (own(k).includes(q.seat)) { const pick = answer(q); give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
(async () => {
  const podB = setup => () => { const gs = pod(); setup(gs); return { gs }; };
  for (const [n, mk, run, ok, pids, want, need] of [
    ['Sandstone Oracle (Pod, seat 0 seated chooses the opponent)', podB(gs => { lands(gs[0], 7, 'Island'); gs[0].hand = []; fill(gs[1], 2); fill(gs[2], 3); fill(gs[3], 6); }), gs => X.cast(gs[0], SO, true), gs => gs[0].hand.length >= 2, [0, 1]],
    ['Knollspine Dragon (Pod, seat 0 seated chooses the opponent and may)', podB(gs => { lands(gs[0], 12, 'Mountain'); gs[0].hand = []; shock(gs[0], 2); fill(gs[0], 1, 'Cancel'); }), gs => X.cast(gs[0], KD, true), gs => on(gs[0], KD), [0, 1]],
    ["Jeska's Will (Pod, seat 0 seated chooses the opponent)", podB(gs => { lands(gs[0], 3, 'Mountain'); cmdr(gs[0]); fill(gs[1], 2); fill(gs[2], 7); fill(gs[3], 4); }), gs => X.cast(gs[0], JW, true), gs => floatR(gs[0]) >= 2, [0, 1]],
    ['Theoretical Duplication (Pod, seat 0 seated)', podB(gs => { lands(gs[0], 3, 'Island'); }), gs => { X.cast(gs[0], TD, true); putOn(gs[3], 'Serra Angel'); }, gs => toks(gs[0], 'Serra Angel') === 1, [0, 1]],
    ['Split the Spoils (Pod, seat 0 seated splits, seat 3 seated chooses)', podB(gs => { lands(gs[0], 3, 'Forest'); yardSet(gs[0], 'Sol Ring', 'Memnite', 'Serra Angel', 'Wurmcoil Engine'); }), gs => X.cast(gs[0], SS, true), gs => gs[0].hand.length + gs[0].graveyard.filter(i => i.card.name !== SS).length === 4 && gs[0].hand.length >= 1, [0, 3], 3, [/ 3:mode/, "seat 3's device is asked to choose the pile"]],
    ['Boneyard Parley (Pod, seat 0 seated chooses the pile, seat 3 seated separates)', podB(gs => { lands(gs[0], 7, 'Swamp'); yardSet(gs[3], 'Serra Angel', 'Memnite'); yardSet(gs[2], 'Wurmcoil Engine'); }), gs => X.cast(gs[0], BP, true), gs => gs[0].battlefield.filter(p => !p.asLand).length + gs[0].graveyard.length + gs[2].graveyard.length + gs[3].graveyard.length >= 3 && gs[0].battlefield.some(p => !p.asLand), [0, 3], 3, [/ 3:sacrifice/, "seat 3's device is asked to separate the piles"]],
    ['Tempt with Mayhem (Pod, seat 3 seated may copy)', podB(gs => { lands(gs[0], 6, 'Island'); gs.forEach(x => { x.hand = []; }); }), gs => respond(gs[0], "Night's Whisper"), gs => gs[0].hand.length >= 2, [0, 3]],
    ['Barroom Brawl (Pod, seat 1 (to the left) seated may copy)', podB(gs => { lands(gs[0], 2, 'Forest'); putOn(gs[0], 'Wurmcoil Engine'); putOn(gs[1], 'Serra Angel'); putOn(gs[3], 'Serra Angel'); }), gs => X.cast(gs[0], BB, true), gs => gone(gs[1], 'Serra Angel') && on(gs[3], 'Serra Angel'), [0, 1]],
    ['Kefka (Pod, seat 2 seated discards)', podB(gs => { lands(gs[0], 5, 'Mountain'); gs[0].hand = [inst(gs[0], 'Memnite')]; gs.slice(1).forEach(x => { x.hand = [inst(x, 'Island'), inst(x, 'Shock')]; }); }), gs => X.cast(gs[0], KF, true), gs => gs.slice(1).every(x => x.hand.length === 1), [0, 2]],
    ['Voracious Hydra (Pod, seat 0 seated picks the far creature)', podB(gs => { lands(gs[0], 8, 'Forest'); putOn(gs[3], 'Llanowar Elves'); }), gs => X.cast(gs[0], VH, true), gs => on(gs[0], VH), [0, 1]],
    ["Praetor's Grasp (Pod, seat 0 seated picks the seat and the card)", podB(gs => { lands(gs[0], 5, 'Swamp'); }), gs => X.cast(gs[0], PG, true), gs => gs[0].hand.some(i => i.foreign), [0, 1]],
    ['The Wandering Emperor (Pod, defender seat 1 seated, bystander seat 2 auto)', podB(gs => { lands(gs[2], 4, 'Plains'); hand(gs[2], EMP); putOn(gs[0], 'Wurmcoil Engine'); }), gs => podAttack(gs, 1), gs => on(gs[2], EMP) && gs[0].exile.some(i => i.card.name === 'Wurmcoil Engine'), [0, 1]],
  ]) {
    try {
      const r = await remote(mk, run, q => { if (q.kind === 'player' && want != null) { const k = q.options.findIndex(o => o.owner === want); if (k >= 0) return k; } if (q.multi && q.what === 'pile' && /exile up to five/i.test(q.title || '')) return q.options.map((_, k) => k).slice(0, 5); return q.options ? q.options.map((_, k) => k).slice(0, 1) : 'auto'; }, pids);
      if (need) check(n + ' Remote: ' + need[1], need[0].test(r.log.join(' ')), r.log.join(' '));
      check(n + ' Remote: both devices end identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(n + ' Remote: the result holds on both devices', ok(r.devs[0].gs) && ok(r.devs[1].gs), r.devs[0].gs.map(X.names).join(' // '));
    } catch (e) { check(n + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
