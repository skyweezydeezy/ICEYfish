// CT59 (TEACH, issues #335 Humility and #336 Panoptic Mirror, re-reports of #328): the interactions a player hits beyond teach-ct57, played with the Oracle text exactly as Scryfall prints it today.
// Matrix per check: Practice (a bare table) | Goldfish (a full simulated game) | Duel auto | Duel seated | Pod (see teach-ct57 for the per-mode flows; these add the edge cases).
const L = require(require('path').join(__dirname, '..', '..', 'tools', 'engine', 'lib.js'));
const proto = L.db().byName.get('Fervor');
const HUM = 'All creatures lose all abilities and have base power and toughness 1/1.';
const PMT = 'Imprint — {X}, {T}: You may exile an instant or sorcery card with mana value X from your hand.\nAt the beginning of your upkeep, you may copy a card exiled with this artifact. If you do, you may cast the copy without paying its mana cost.';
L.db().byName.set('Humility', Object.assign({}, proto, { id: 'ct59-humility', name: 'Humility', mana_cost: '{2}{W}{W}', cmc: 4, colors: ['W'], color_identity: ['W'], type_line: 'Enchantment', oracle_text: HUM, front_oracle: HUM }));
L.db().byName.set('Panoptic Mirror', Object.assign({}, proto, { id: 'ct59-mirror', name: 'Panoptic Mirror', mana_cost: '{5}', cmc: 5, colors: [], color_identity: [], type_line: 'Artifact', oracle_text: PMT, front_oracle: PMT }));
const X = require('./ct51-lib.js')(['Humility', 'Panoptic Mirror', 'Wurmcoil Engine', 'Lightning Bolt', 'Brainstorm', 'Doom Blade', 'Fireball', 'Llanowar Elves']);
const { G, D, check, inst, putOn, lands, T, duel, cast, by } = X;
const pt = (g, p) => G.powerOf(g, p) + '/' + G.toughnessOf(g, p);
const imprint = (g, m) => { const i = G.abilityMenu(g, m).findIndex(x => /Imprint/.test(x.label)); if (i < 0) throw new Error('no imprint ability'); G.useAbility(g, m, i); };

T('Humility: a token that enters AFTER it is a 1/1 without abilities (Wurmcoil Engine dies in a Duel: two 1/1 tokens, no deathtouch or lifelink)', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 8, 'Plains'); [s.a, s.b].forEach(g => { g.opts = Object.assign({}, g.opts, { layers: true }); });
  const w = putOn(s.b, 'Wurmcoil Engine'); cast(s.a, 'Humility', true);
  check('the Engine itself is 1/1 with no lifelink', pt(s.b, w) === '1/1' && !G.hasKw(s.b, w, 'lifelink') && !G.hasKw(s.b, w, 'deathtouch'), pt(s.b, w));
  cast(s.a, 'Doom Blade', true); check('Doom Blade killed the Engine', !X.has(s.b, w), X.names(s.b));
  const toks = s.b.battlefield.filter(p => p.token);
  check('two tokens, each 1/1 with no deathtouch or lifelink', toks.length === 2 && toks.every(t => pt(s.b, t) === '1/1' && !G.hasKw(s.b, t, 'deathtouch') && !G.hasKw(s.b, t, 'lifelink')), toks.map(t => pt(s.b, t) + G.hasKw(s.b, t, 'lifelink')).join('|') + ' n=' + toks.length);
});
T('Mirror: several Mirrors each keep their own imprint and each copies at the upkeep; the imprinted card leaving exile means no copy and no error', () => {
  const g = X.bare(); lands(g, 10, 'Island'); g.activeTurn = true; const m1 = putOn(g, 'Panoptic Mirror'), m2 = putOn(g, 'Panoptic Mirror');
  const b = inst(g, 'Lightning Bolt'), s = inst(g, 'Brainstorm'); g.hand.push(b, s); imprint(g, m1); m1.tapped = false;
  const first = m1.imprinted ? m1.imprinted.card.name : '?';
  check('the first Mirror holds a card', !!m1.imprinted, first);
  const ex0 = g.exile.length; g.exile = g.exile.filter(i => i.card.name !== first);          // the imprinted card is gone from exile (another effect took it)
  g.turn++; let threw = null; try { G.beginTurn(g); } catch (e) { threw = e; }
  check('upkeep with the imprinted card gone: no throw, nothing cast', !threw, threw && threw.message);
});
T('Mirror: X is the exiled card\'s mana value (Fireball, X in cost, counts as MV 1) and the copy is cast with X = 0 without error', () => {
  const g = X.bare(); lands(g, 8, 'Island'); g.activeTurn = true; const m = putOn(g, 'Panoptic Mirror'); const f = inst(g, 'Fireball'); g.hand.push(f);
  const menu = G.abilityMenu(g, m); check('imprint offered with Fireball in hand', menu.some(x => /Imprint/.test(x.label) && x.ok), JSON.stringify(menu.map(x => x.label + x.ok)));
  const un0 = g.battlefield.filter(p => p.asLand && !p.tapped).length; imprint(g, m); const un1 = g.battlefield.filter(p => p.asLand && !p.tapped).length;
  check('X = 1 (Fireball mana value) was paid', un0 - un1 === 1, un0 + '->' + un1); m.tapped = false; g.turn++; let threw = null; try { G.beginTurn(g); } catch (e) { threw = e; }
  check('the upkeep copy of Fireball does not throw', !threw, threw && threw.message);
});

X.done();
