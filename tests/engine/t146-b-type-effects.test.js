// T-146 part B (CR 613.1d, 613.4b, 613.7): "becomes a creature in addition to its other types" is a layer 4 effect with the timestamp of its source. Opalescence, Starfield of Nyx,
// March of the Machines and Bello, Bard of the Brambles; Mycosynth Lattice makes everything an artifact; filters ("artifact creatures you control get +2/+2", "Elementals ...")
// read the types an effect added, not the printed line.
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
  'Opalescence': synth('Opalescence', 'Enchantment', 'Each other non-Aura enchantment is a creature in addition to its other types and has base power and base toughness each equal to its mana value.', 4, { colors: ['W'] }),
  'Starfield of Nyx': synth('Starfield of Nyx', 'Enchantment', "At the beginning of your upkeep, you may return target enchantment card from your graveyard to the battlefield.\nAs long as you control five or more enchantments, each other non-Aura enchantment you control is a creature in addition to its other types and has base power and base toughness each equal to its mana value.", 5, { colors: ['W'] }),
  'Test Ench 2': synth('Test Ench 2', 'Enchantment', 'Hexproof', 2), 'Test Ench 3': synth('Test Ench 3', 'Enchantment', 'Hexproof', 3), 'Test Ench 5': synth('Test Ench 5', 'Enchantment', 'Hexproof', 5),
  'Test Aura': synth('Test Aura', 'Enchantment — Aura', 'Enchant creature', 2),
  'Test Rock': synth('Test Rock', 'Artifact', '{T}: Add {C}.', 3), 'Test Equip': synth('Test Equip', 'Artifact — Equipment', 'Equipped creature gets +1/+1.\nEquip {2}', 5),
  'Elemental Lord': synth('Elemental Lord', 'Creature — Elemental', 'Other Elemental creatures you control get +1/+1.', 3, { power: '2', toughness: '2', colors: ['R'] }),
  'Bello, Bard of the Brambles': find('Bello, Bard of the Brambles'), 'March of the Machines': find('March of the Machines'), 'Mycosynth Lattice': find('Mycosynth Lattice'), 'Tempered Steel': find('Tempered Steel'),
  'Forest': base.cards.find(c => c.name === 'Forest') || find('Forest'),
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
const putOn = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const isCr = (g, p) => G.chars(g, p).types.has('Creature');
const size = (g, p) => G.powerOf(g, p) + '/' + G.toughnessOf(g, p);

T('Opalescence: every other non-Aura enchantment is a creature, base size = mana value (613.1d, 613.4b)', () => {
  const g = bare(); const o = putOn(g, 'Opalescence'), e3 = putOn(g, 'Test Ench 3'), e2 = putOn(g, 'Test Ench 2'), au = putOn(g, 'Test Aura'), rock = putOn(g, 'Test Rock');
  check('a 3-mana enchantment is a 3/3 creature', isCr(g, e3) && size(g, e3) === '3/3', size(g, e3));
  check('a 2-mana enchantment is a 2/2 creature', isCr(g, e2) && size(g, e2) === '2/2', size(g, e2));
  check('an Aura is not', !isCr(g, au));
  check('Opalescence itself is not ("each other")', !isCr(g, o));
  check('an artifact is not', !isCr(g, rock));
  const r = G.chars(g, e3).effects.find(x => x.layer === '4' && /creature/.test(x.text));
  check('the record names Opalescence and its timestamp (613.7a)', r && r.src === o && r.ts === o.ts, r && r.text);
  check('types keep Enchantment and add Creature', G.chars(g, e3).types.has('Enchantment') && G.chars(g, e3).types.has('Creature'));
  g.battlefield.splice(g.battlefield.indexOf(o), 1); G.touch && G.touch(g); G.starfieldSync(g);
  check('Opalescence leaves: they are enchantments again', !isCr(g, e3) && !isCr(g, e2));
});

T('two Opalescences make each other a creature, and Opalescence in a match reaches the opponent', () => {
  const { g, b } = mirror(); const o1 = putOn(g, 'Opalescence'), o2 = putOn(b, 'Opalescence'), e = putOn(b, 'Test Ench 3');
  check('each is a creature because of the other: 4/4', isCr(g, o1) && isCr(b, o2) && size(g, o1) === '4/4', size(g, o1));
  check("the opponent's enchantment too (\"each other non-Aura enchantment\", not \"you control\")", isCr(b, e) && size(b, e) === '3/3', size(b, e));
  check("...and animated.src is the OLDER... the newest Opalescence other than itself", e.animated.src === o2 || e.animated.src === o1);
});

T('Starfield of Nyx: five enchantments, yours only; the record keeps Starfield as its source', () => {
  const g = bare(); const s = putOn(g, 'Starfield of Nyx'); const es = ['Test Ench 2', 'Test Ench 3', 'Test Ench 5', 'Test Ench 2'].map(n => putOn(g, n));
  check('with five enchantments they are creatures with base size = mana value', es.every(e => isCr(g, e)) && size(g, es[2]) === '5/5', size(g, es[2]));
  const r = G.chars(g, es[0]).effects.find(x => x.layer === '4' && /creature/.test(x.text));
  check('the effect has Starfield\'s timestamp', r && r.src === s && r.ts === s.ts);
  const h = bare(); putOn(h, 'Starfield of Nyx'); const e = putOn(h, 'Test Ench 3');
  check('with fewer than five they are not creatures', !isCr(h, e));
});

T('March of the Machines reaches both players', () => {
  const { g, b } = mirror(); const m = putOn(g, 'March of the Machines'), r1 = putOn(g, 'Test Rock'), r2 = putOn(b, 'Test Rock');
  check('your 3-mana artifact is a 3/3 creature', isCr(g, r1) && size(g, r1) === '3/3', size(g, r1));
  check("the opponent's too", isCr(b, r2) && size(b, r2) === '3/3', size(b, r2));
});

T('Bello: during your turn only, non-Equipment artifacts and non-Aura enchantments with mana value 4 or more are 4/4 Elemental creatures', () => {
  const g = bare(); g.activeTurn = true; const bl = putOn(g, 'Bello, Bard of the Brambles'), e5 = putOn(g, 'Test Ench 5'), e3 = putOn(g, 'Test Ench 3'), eq = putOn(g, 'Test Equip'), au = putOn(g, 'Test Aura');
  check('a 5-mana enchantment is a 4/4 Elemental creature (not 5/5: the size is set, not its mana value)', isCr(g, e5) && size(g, e5) === '4/4' && G.chars(g, e5).subtypes.has('Elemental'), size(g, e5));
  check('a 3-mana enchantment is not', !isCr(g, e3));
  check('an Equipment is not', !isCr(g, eq));
  g.activeTurn = false; G.starfieldSync(g);
  check('on the opponent\'s turn it is an enchantment again', !isCr(g, e5));
  g.activeTurn = true; G.starfieldSync(g);
  check('and a creature again on yours', isCr(g, e5));
});

T('the newest size-setting effect wins (613.7): Starfield vs Bello on one enchantment', () => {
  const g = bare(); g.activeTurn = true; putOn(g, 'Starfield of Nyx'); putOn(g, 'Bello, Bard of the Brambles'); const e5 = putOn(g, 'Test Ench 5'); ['Test Ench 2', 'Test Ench 2', 'Test Ench 3'].forEach(n => putOn(g, n));
  check('Starfield older, Bello newer: 4/4', size(g, e5) === '4/4', size(g, e5));
  const h = bare(); h.activeTurn = true; putOn(h, 'Bello, Bard of the Brambles'); putOn(h, 'Starfield of Nyx'); const f5 = putOn(h, 'Test Ench 5'); ['Test Ench 2', 'Test Ench 2', 'Test Ench 3'].forEach(n => putOn(h, n));
  check('Bello older, Starfield newer: 5/5', size(h, f5) === '5/5', size(h, f5));
});

T('a type-filtered anthem reads the types an effect added: Elementals (Bello), artifact creatures (Mycosynth Lattice)', () => {
  const g = bare(); g.activeTurn = true; putOn(g, 'Bello, Bard of the Brambles'); putOn(g, 'Elemental Lord'); const e5 = putOn(g, 'Test Ench 5');
  check('Bello makes a 4/4 Elemental; "Other Elemental creatures you control get +1/+1" gives 5/5', size(g, e5) === '5/5', size(g, e5));
  const h = bare(); putOn(h, 'Opalescence'); const ts = putOn(h, 'Tempered Steel'), e3 = putOn(h, 'Test Ench 3');
  check('Opalescence alone: the enchantment creatures are not artifacts, no +2/+2', size(h, e3) === '3/3' && size(h, ts) === '3/3', size(h, e3) + ' ' + size(h, ts));
  putOn(h, 'Mycosynth Lattice');
  check('with Mycosynth Lattice every one is an artifact creature: Tempered Steel gives +2/+2', size(h, e3) === '5/5' && size(h, ts) === '5/5', size(h, e3) + ' ' + size(h, ts));
  check('chars(): the Lattice record is in layer 4 and the types include Artifact', G.chars(h, e3).types.has('Artifact') && G.chars(h, e3).effects.some(e => e.layer === '4' && /Lattice/.test(e.text)));
  const k = bare(); putOn(k, 'March of the Machines'); putOn(k, 'Tempered Steel'); const r = putOn(k, 'Test Rock');
  check('March of the Machines: an artifact creature, so Tempered Steel buffs it: 3/3 + 2/+2 = 5/5', size(k, r) === '5/5', size(k, r));
});

console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
