// Tutor filter (Goblin Matron class): "search your library for a <qualifiers> card" must keep EVERY qualifier. Before, only a fixed list of type words and colours
// was kept, so "a Goblin card" became an unrestricted search that still read 'ok'. These cover Goblin Matron (a library with a Goblin and non-Goblins; none = finds nothing),
// one case per qualifier family, the seated person's list (only legal cards), and a qualifier the reader cannot name no longer reading ok.
const L = require('../../tools/engine/lib.js'), G = require('../../goldfish/static/sim.js');
const NAMES = ['Goblin Matron', 'Mogg Fanatic', 'Goblin Chieftain', 'Llanowar Elves', 'Elvish Mystic', 'Birds of Paradise', 'Sol Ring', 'Bonesplitter', 'Lightning Greaves', 'Mind Stone',
  'Ornithopter', 'Rancor', 'Lightning Bolt', 'Forest', 'Island', 'Command Tower', 'Woodland Bellower', 'Krosan Tusker', 'Imperial Recruiter', 'Tribute Mage', 'Counterspell', 'Sakura-Tribe Elder', 'Open the Armory', 'Rampant Growth'];
const deck = G.buildDeck(NAMES.map(n => Object.assign({ qty: 1 }, L.db().byName.get(n))), []);
const OPTS = { turns: 10, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const card = n => deck.unique.find(c => c.name === n);
const fresh = () => { const g = G.newGame(deck, OPTS, 3); g.turn = 1; g.library = []; g.hand = []; return g; };
const lib = (g, ...names) => { g.library = names.map(n => ({ iid: g.nextIid++, card: card(n) })); };
const fxOf = text => G.parseEffects(text).fx.find(f => f.type === 'tutor' || f.type === 'ramp');
const found = (text, ...names) => { const g = fresh(); lib(g, ...names); return G.tutorOptions(g, fxOf(text)).map(i => i.card.name).sort(); };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify([].concat(b).sort());
const S = d => `Search your library for ${d}, reveal it, put it into your hand, then shuffle.`;
const ALL = NAMES.filter(n => !['Goblin Matron'].includes(n));

// ---- Goblin Matron
{
  const m = card('Goblin Matron'), t = m.a.triggers.find(x => x.fx.some(f => f.type === 'tutor'));
  check('Goblin Matron reads a Goblin filter (not an empty one)', t && t.fx[0].alts && t.fx[0].alts[0].sub[0] === 'goblin', JSON.stringify(t && t.fx[0]));
  check('Goblin Matron: the line is read ok', m.a.coverage.filter(r => /search your library/i.test(r.text)).every(r => r.status === 'ok'));
  let g = fresh(); lib(g, 'Sol Ring', 'Llanowar Elves', 'Mogg Fanatic', 'Forest', 'Goblin Chieftain');
  const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: m }, {}, []); G.resolveStack ? G.resolveStack(g, []) : 0;
  const names = g.hand.map(i => i.card.name);
  check('Matron fetches a Goblin from a library with Goblins and non-Goblins', names.length === 1 && /Mogg Fanatic|Goblin Chieftain/.test(names[0]), names.join());
  g = fresh(); lib(g, 'Sol Ring', 'Llanowar Elves', 'Forest', 'Rancor'); const before = g.library.length;
  G.enterWithTriggers(g, { iid: g.nextIid++, card: m }, {}, []);
  check('Matron with no Goblin in the library finds nothing', g.hand.length === 0 && g.library.length === before, g.hand.map(i => i.card.name).join());
  g = fresh(); lib(g, 'Sol Ring', 'Mogg Fanatic', 'Llanowar Elves', 'Goblin Chieftain', 'Forest');
  const opts = G.tutorOptions(g, t.fx[0]).map(i => i.card.name).sort();
  check("a seated person's choice list for Matron shows ONLY Goblins", eq(opts, ['Goblin Chieftain', 'Mogg Fanatic']), opts.join());
}

// ---- one case per qualifier family (the choice list is the search's legal cards)
check('subtype: a Goblin card', eq(found(S('a Goblin card'), ...ALL), ['Goblin Chieftain', 'Mogg Fanatic']));
check('subtype + type: an Elf creature card is not a Goblin', eq(found(S('an Elf card'), ...ALL), ['Elvish Mystic', 'Llanowar Elves']));
check('Aura or Equipment card', eq(found(S('an Aura or Equipment card'), ...ALL), ['Bonesplitter', 'Lightning Greaves', 'Rancor']));
check('an Equipment card alone', eq(found(S('an Equipment card'), ...ALL), ['Bonesplitter', 'Lightning Greaves']));
check('noncreature artifact: not Ornithopter', eq(found(S('a noncreature artifact card'), ...ALL), ['Bonesplitter', 'Lightning Greaves', 'Mind Stone', 'Sol Ring']));
check('nonland card: no lands', !found(S('a nonland card'), ...ALL).some(n => ['Forest', 'Island', 'Command Tower'].includes(n)) && found(S('a nonland card'), ...ALL).length === ALL.length - 3);
check('mana value limit: an artifact card with mana value 2', eq(found(S('an artifact card with mana value 2'), ...ALL), ['Lightning Greaves', 'Mind Stone']));
check('mana value or greater: a creature card with mana value 6 or greater', eq(found(S('a creature card with mana value 6 or greater'), ...ALL), ['Krosan Tusker', 'Woodland Bellower']));
check('mana value or less: a creature card with mana value 1 or less', eq(found(S('a creature card with mana value 1 or less'), ...ALL), ['Birds of Paradise', 'Elvish Mystic', 'Llanowar Elves', 'Mogg Fanatic', 'Ornithopter']));
check('colour + type + mana value: a green creature card with mana value 1 or less', eq(found(S('a green creature card with mana value 1 or less'), ...ALL), ['Birds of Paradise', 'Elvish Mystic', 'Llanowar Elves']));
check('power limit: a creature card with power 2 or less', !found(S('a creature card with power 2 or less'), ...ALL).includes('Krosan Tusker') && found(S('a creature card with power 2 or less'), ...ALL).includes('Elvish Mystic'));
check('basic land card or Town card: the basic, not the nonbasic', eq(found('Search your library for a basic land card or Town card, put it onto the battlefield tapped, then shuffle.', ...ALL), ['Forest', 'Island']));
check('instant or sorcery keeps both types', eq(found(S('an instant or sorcery card'), ...ALL), ['Counterspell', 'Lightning Bolt', 'Open the Armory', 'Rampant Growth']));
check('"legendary creature" is AND, not "legendary OR creature"', found(S('a legendary creature card'), ...ALL).length === 0);
check('a card named: only that card', eq(found(S('a card named Sol Ring'), ...ALL), ['Sol Ring']));
{ const g = fresh(); lib(g, 'Command Tower', 'Forest', 'Island'); G.applyEffects(g, G.parseEffects('Search your library for a basic land card, reveal it, put it into your hand, then shuffle.').fx, null, []);
  check('basic land search: a basic, never Command Tower', g.hand.length === 1 && /Forest|Island/.test(g.hand[0].card.name), g.hand.map(i => i.card.name).join()); }
{ const g = fresh(); lib(g, 'Sol Ring', 'Llanowar Elves', 'Forest'); G.applyEffects(g, [fxOf(S('a Goblin card'))], null, []);
  check('a Goblin search with no Goblin does not take the best other card', g.hand.length === 0 && g.library.length === 3); }

{ const g = fresh(); lib(g, 'Llanowar Elves', 'Imperial Recruiter', 'Woodland Bellower', 'Sol Ring'); g._sacStats = { p: 1, t: 1, mv: 2, leg: false };
  const o = G.tutorOptions(g, fxOf('Search your library for a creature card with mana value equal to 1 plus the sacrificed creature\'s mana value, put that card onto the battlefield with an additional +1/+1 counter on it, then shuffle.')).map(i => i.card.name);
  check('Neoform: mana value 1 plus the sacrificed creature (2): only the 3-drop', eq(o.sort(), ['Imperial Recruiter']), o.join()); }
{ const g = fresh(); lib(g, 'Sol Ring', 'Forest', 'Mind Stone'); g.battlefield.push({ iid: 900, card: card('Forest'), asLand: true }, { iid: 901, card: card('Forest'), asLand: true });
  const bq = fxOf(S('a card with mana value less than or equal to the number of lands you control')); lib(g, 'Sol Ring', 'Forest', 'Mind Stone', 'Woodland Bellower');
  check('Beseech the Queen style: mana value up to the number of lands you control (2)', eq(G.tutorOptions(g, bq).map(i => i.card.name).sort(), ['Forest', 'Mind Stone', 'Sol Ring'])); }
check("Aang's Journey (kicked: a basic land and a Shrine) reads ok now: the kicked search is built (teach-ct44)", L.engine().analyze(Object.assign({ qty: 1 }, L.db().byName.get("Aang's Journey")), ['W', 'U', 'B', 'R', 'G']).coverage.every(r => r.status === 'ok'));

// ---- readings that were already right stay as they were
check('a plain "a creature card" is unchanged (filters only)', (f => f.filters[0] === 'creature' && !f.alts)(fxOf(S('a creature card'))));
check('a plain "a green creature card" is unchanged', (f => f.filters[0] === 'creature' && f.colors[0] === 'G' && !f.alts)(fxOf(S('a green creature card'))));
check('creature card with mana value X or less keeps maxMv X', fxOf(S('a creature card with mana value X or less')).maxMv === 'X');
check('Auratouched Mage still searches for an Aura that could enchant it', (f => f.subtype === 'Aura' && f.auraFor === 'creature')(fxOf('Search your library for an Aura card that could enchant it. If Auratouched Mage is still on the battlefield, put that Aura card onto the battlefield attached to it. Otherwise, reveal the Aura card and put it into your hand. Then shuffle.')));

// ---- an unreadable qualifier no longer reads ok
for (const [d, why] of [['a card with a funny quality', 'unknown words'], ['a card that shares a color with the sacrificed creature', 'a colour limit the reader cannot name'], ['an artifact card with mana value equal to the number of cards in your hand', 'dynamic value it cannot name']]) {          // (CT44 built "shares a colour with a legendary creature you control" and "1 plus the sacrificed artifact's mana value")
  const r = G.parseEffects(S(d));
  check(`unreadable (${why}) is approx, not ok`, r.approx === true, JSON.stringify(r).slice(0, 120));
}
check('a readable one is not approx', G.parseEffects(S('a Goblin card')).approx === false);
check('Ringsight reads ok now: the colour-sharing search is built (teach-ct44)', (c => (c.a || c).coverage.every(r => r.status === 'ok'))(L.engine().analyze(Object.assign({ qty: 1 }, L.db().byName.get('Ringsight')), ['W', 'U', 'B', 'R', 'G'])));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
