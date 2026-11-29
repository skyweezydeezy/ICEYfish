// T-146 part B (CR 613.1e, 613.7): colour-changing effects are layer 5 and apply in timestamp order. Mycosynth Lattice makes every card colorless, Painter's Servant gives every card the
// chosen colour in addition; the NEWER one decides (Servant after Lattice: coloured; Lattice after Servant: colorless). Caged Sun, Heraldic Banner and Gauntlet of Power read the real colours.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const D = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } return null; };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'zul-ashur-loaded.json'), 'utf8'));
const tmpl = find('Blood Moon');
const synth = (name, type_line, oracle, cmc, extra) => Object.assign({}, tmpl, { id: 'synth-' + name, name, type_line, full_type_line: type_line, oracle_text: oracle, front_oracle: oracle, mana_cost: '{' + cmc + '}', cmc, colors: [], color_identity: [], produced_mana: [], keywords: [], faces: [], qty: 1 }, extra || {});
const LIB = {
  "Painter's Servant": synth("Painter's Servant", 'Artifact Creature — Scarecrow', "As Painter's Servant enters, choose a color.\nAll cards that aren't on the battlefield, spells, and permanents are the chosen color in addition to their other colors.", 2, { power: '1', toughness: '3' }),
  'Mycosynth Lattice': find('Mycosynth Lattice'), 'Caged Sun': find('Caged Sun'), 'Heraldic Banner': find('Heraldic Banner'),
  'Gauntlet of Power': find('Gauntlet of Power'), 'Red Bear': synth('Red Bear', 'Creature — Bear', '', 2, { power: '2', toughness: '2', colors: ['R'] }), 'Green Bear': synth('Green Bear', 'Creature — Bear', '', 2, { power: '2', toughness: '2', colors: ['G'] }),
  'Blue Spell': synth('Blue Spell', 'Instant', 'Draw a card.', 2, { colors: ['U'] }),
};
for (const k of Object.keys(LIB)) if (!LIB[k]) throw new Error('missing test card ' + k);
const filler = base.cards.filter(c => !LIB[c.name]).slice(0, 30);
const deck = G.buildDeck(filler.concat(Object.values(LIB).map(c => Object.assign({}, c, { qty: 1 }))), base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('not in deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const mirror = () => { const g = bare(3), b = bare(4); G.linkMatch(g, b); return { g, b }; };
const putOn = (g, n, col) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; if (col) { G.setChosenColor(g, p, col); } return p; };
const colors = (g, p) => G.chars(g, p).colors.slice().sort().join('');
const size = (g, p) => G.powerOf(g, p) + '/' + G.toughnessOf(g, p);

T('Painter\'s Servant: every permanent is the chosen colour in addition to its other colours', () => {
  const g = bare(); const rb = putOn(g, 'Red Bear'); const ps = putOn(g, "Painter's Servant", 'U');
  check('a red Bear is red and blue', colors(g, rb) === 'RU', colors(g, rb));
  check("the Servant itself is blue (\"permanents\" includes it)", colors(g, ps) === 'U', colors(g, ps));
  check('a card in hand too ("cards that aren\'t on the battlefield")', G.colorsOf(g, by('Blue Spell')).join('') === 'U' && G.colorsOf(g, by('Green Bear')).slice().sort().join('') === 'GU');
  check('the record has the Servant as its source and its timestamp', G.chars(g, rb).effects.some(e => e.layer === '5' && e.src === ps && e.ts === ps.ts));
});

T('Lattice then Servant (613.7): Servant is newer, so the permanents are blue', () => {
  const g = bare(); const rb = putOn(g, 'Red Bear'); const l = putOn(g, 'Mycosynth Lattice'); const ps = putOn(g, "Painter's Servant", 'U');
  check('the red Bear: colorless from the Lattice, then blue from the Servant', colors(g, rb) === 'U', colors(g, rb));
});

T('Servant then Lattice (613.7): Lattice is newer, so everything is colorless', () => {
  const g = bare(); const rb = putOn(g, 'Red Bear'); const ps = putOn(g, "Painter's Servant", 'U'); const l = putOn(g, 'Mycosynth Lattice');
  check('the red Bear: red and blue from the Servant, then colorless from the Lattice', colors(g, rb) === '', colors(g, rb));
  check('a card in hand is colorless too', G.colorsOf(g, by('Blue Spell')).length === 0);
});

T('Caged Sun and Heraldic Banner read the real colours (layer 5), not the printed ones', () => {
  const g = bare(); const rb = putOn(g, 'Red Bear'), gb = putOn(g, 'Green Bear'); putOn(g, 'Caged Sun', 'R');
  check('Caged Sun (red): the red Bear gets +1/+1, the green one does not', size(g, rb) === '3/3' && size(g, gb) === '2/2', size(g, rb) + ' ' + size(g, gb));
  putOn(g, 'Mycosynth Lattice');
  check('Mycosynth Lattice: the red Bear is colorless, no bonus (this is the bug: Caged Sun read card.colors)', size(g, rb) === '2/2', size(g, rb));
  const h = bare(); const r2 = putOn(h, 'Red Bear'), g2 = putOn(h, 'Green Bear'); putOn(h, 'Heraldic Banner', 'R'); putOn(h, "Painter's Servant", 'R');
  check('Heraldic Banner (red) with Painter\'s Servant (red): every creature is red, both Bears get +1/+0', G.powerOf(h, r2) === 3 && G.powerOf(h, g2) === 3, G.powerOf(h, r2) + ' ' + G.powerOf(h, g2));
});

T('Gauntlet of Power reads the real colours too', () => {
  const g = bare(); const rb = putOn(g, 'Red Bear'); const gp = putOn(g, 'Gauntlet of Power', 'R');
  check('Gauntlet (red): the red Bear is 3/3', size(g, rb) === '3/3', size(g, rb));
  putOn(g, 'Mycosynth Lattice');
  check('with the Lattice it is a colorless 2/2', size(g, rb) === '2/2', size(g, rb));
});

T('in a match the Servant of one player colours the other\'s cards', () => {
  const { g, b } = mirror(); putOn(g, "Painter's Servant", 'G'); const rb = putOn(b, 'Red Bear');
  check("the opponent's red Bear is red and green", colors(b, rb) === 'GR', colors(b, rb));
});

T('fast path: without those cards colours are the printed ones', () => {
  const g = bare(); const rb = putOn(g, 'Red Bear');
  check('no layer 5 effect on the table, colours unchanged', !G.fxTable(g) && colors(g, rb) === 'R');
});

console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
