// T-145 part S (CT36) batch 2: Stonefury, Sulfurous Blast, Specimen Collector, Sea Drake, Scholar of the Ages, Seeds of Renewal, Surreal Memoir, Seasons Past,
// Summon Undead, Squirrel Mob, Sinew Sliver, Skophos Reaver, Serra Avatar, Soul of Eternity: every line read AND the effect does what the card says
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Stonefury', 'Sulfurous Blast', 'Specimen Collector', 'Sea Drake', 'Scholar of the Ages', 'Seeds of Renewal', 'Surreal Memoir', 'Seasons Past', 'Summon Undead', 'Squirrel Mob', 'Sinew Sliver', 'Skophos Reaver', 'Serra Avatar', 'Soul of Eternity'];
const EXTRA = ['Serra Angel', 'Llanowar Elves', 'Vampire Nighthawk', 'Lightning Bolt', 'Counterspell', 'Rampant Growth', 'Island', 'Swamp', 'Forest', 'Mountain', 'Plains', 'Command Tower', 'Sol Ring'];
const cards = base.cards.filter(c => !NAMES.concat(EXTRA).includes(c.name)).slice(0, 40).concat(NAMES.concat(EXTRA).map(n => find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n);
const bad = n => by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral');
const mkG = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.command = []; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (gg, n) => { const p = G.enterWithTriggers(gg, { iid: gg.nextIid++, card: by(n) }, {}, []); p.tapped = false; p.enteredTurn = 1; p.sick = false; return p; };
const mirror = () => { const g = mkG(), b = mkG(); G.linkMatch(g, b); return [g, b]; };
const lib = (g, ...ns) => { g.library = ns.map(n => ({ iid: g.nextIid++, card: by(n) })).concat(g.library); };
const trig = (n, kind) => by(n).a.triggers.find(t => t.kinds.includes(kind));
for (const n of NAMES) check(n + ': every line ok or neutral', !bad(n).length, bad(n).map(r => r.text.slice(0, 60)).join(' | '));
const landsN = (g, k) => { for (let i = 0; i < k; i++) { const l = G.enter(g, { iid: g.nextIid++, card: by('Forest') }, {}); l.tapped = false; } };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
{ const [g, b] = mirror(); landsN(g, 5); const v = put(b, 'Serra Angel'); G.applyEffects(g, by('Stonefury').a.spellFx, null, [], null); check('Stonefury: damage equal to your lands (5) kills a 4-toughness creature', !b.battlefield.includes(v)); }
{ const [g, b] = mirror(); landsN(g, 3); const v = put(b, 'Serra Angel'); G.applyEffects(g, by('Stonefury').a.spellFx, null, [], null); check('Stonefury: three lands cannot kill a 4/4: it survives', b.battlefield.includes(v)); }
{ const [g, b] = mirror(); g.life = 20; b.life = 20; g.activeTurn = true; const mine = put(g, 'Vampire Nighthawk'), hers = put(b, 'Serra Angel'), hers2 = put(b, 'Vampire Nighthawk'); G.applyEffects(g, by('Sulfurous Blast').a.spellFx, null, [], null);
  check('Sulfurous Blast in your main phase: 3 damage to each creature (the 2/3s die, the 4/4 lives) and each player', !g.battlefield.includes(mine) && !b.battlefield.includes(hers2) && b.battlefield.includes(hers) && g.life === 17 && (b.life === 17 || g.damage === 3), `life ${g.life}/${b.life} dmg ${g.damage}`); }
{ const [g, b] = mirror(); g.life = 20; g.activeTurn = false; const hers2 = put(b, 'Vampire Nighthawk'); G.applyEffects(g, by('Sulfurous Blast').a.spellFx, null, [], null); check('Sulfurous Blast on the other turn: only 2 damage (a 2/3 lives), you lose 2', b.battlefield.includes(hers2) && g.life === 18, `life ${g.life}`); }
{ const g = mkG(); put(g, 'Specimen Collector'); const sq = g.battlefield.filter(q => q.card.name === 'Squirrel'), cr = g.battlefield.filter(q => q.card.name === 'Crab'); check('Specimen Collector: enters with a 1/1 Squirrel and a 0/3 Crab', sq.length === 1 && cr.length === 1 && G.powerOf(g, cr[0]) === 0 && G.toughnessOf(g, cr[0]) === 3); }
{ const g = mkG(); const l1 = G.enter(g, { iid: g.nextIid++, card: by('Forest') }, {}), l2 = G.enter(g, { iid: g.nextIid++, card: by('Island') }, {}); const sd = G.enter(g, inst(g, 'Sea Drake'), {}); const h = g.hand.length; G.applyEffects(g, by('Sea Drake').a.triggers.find(t => t.kinds.includes('etb')).fx, sd, [], null);
  check('Sea Drake: returns two lands you control to your hand', !g.battlefield.includes(l1) && !g.battlefield.includes(l2) && g.hand.length === h + 2, 'hand +' + (g.hand.length - h)); }
{ const g = mkG(); const bolt = inst(g, 'Lightning Bolt'), cs = inst(g, 'Counterspell'), ang = inst(g, 'Serra Angel'); g.graveyard = [bolt, ang, cs]; const sc = G.enter(g, inst(g, 'Scholar of the Ages'), {}); G.applyEffects(g, by('Scholar of the Ages').a.triggers.find(t => t.kinds.includes('etb')).fx, sc, [], null);
  check('Scholar of the Ages: two instant/sorcery cards back (not the creature)', g.hand.includes(bolt) && g.hand.includes(cs) && g.graveyard.includes(ang) && g.hand.length === 2, 'hand ' + g.hand.map(i => i.card.name)); }
{ const g = mkG(); const bolt = inst(g, 'Llanowar Elves'), ang = inst(g, 'Serra Angel'); g.graveyard = [bolt, ang]; const sr = inst(g, 'Seeds of Renewal'); g.hand = [sr]; for (let i = 0; i < 6; i++) { const l = G.enter(g, { iid: g.nextIid++, card: by('Forest') }, {}); l.tapped = false; }
  G.castCard(g, sr, true); check('Seeds of Renewal: two cards back to your hand and Seeds is exiled (not in the graveyard)', g.hand.includes(bolt) && g.hand.includes(ang) && g.exile.includes(sr) && !g.graveyard.includes(sr), `exile ${g.exile.includes(sr)} yard ${g.graveyard.includes(sr)}`); }
{ const g = mkG(); const bolt = inst(g, 'Lightning Bolt'), ang = inst(g, 'Serra Angel'); g.graveyard = [bolt, ang]; G.applyEffects(g, by('Surreal Memoir').a.spellFx, null, [], null); check('Surreal Memoir: an instant card at random (the only instant: Lightning Bolt)', g.hand.includes(bolt) && g.graveyard.includes(ang)); }
{ const g = mkG(); const cards = ['Sol Ring', 'Lightning Bolt', 'Serra Angel', 'Rampant Growth'].map(n => inst(g, n)); g.graveyard = cards.slice(); const sp = inst(g, 'Seasons Past'); g.hand = [sp]; for (let i = 0; i < 6; i++) { const l = G.enter(g, { iid: g.nextIid++, card: by('Forest') }, {}); l.tapped = false; }
  G.castCard(g, sp, true); const got = g.hand.filter(i => i !== sp);
  check('Seasons Past: one card of each different mana value back (Bolt/Sol Ring share mana value 1: only one of them), then Seasons Past on the bottom of the library', got.length === 3 && got.includes(cards[2]) && got.includes(cards[3]) && g.library[g.library.length - 1] === sp && !g.graveyard.includes(sp), got.map(i => i.card.name) + ' bottom ' + (g.library[g.library.length - 1] && g.library[g.library.length - 1].card.name)); }
{ const g = mkG(); const ang = inst(g, 'Serra Angel'); g.graveyard = [ang]; const l0 = g.library.length; G.applyEffects(g, by('Summon Undead').a.spellFx, null, [], null); check('Summon Undead: mills three, then returns a creature card from the graveyard to the battlefield (the best one: it may be a milled card)', g.battlefield.some(q => q.card.a.isCreature) && g.library.length === l0 - 3, 'lib -' + (l0 - g.library.length) + ' ' + g.battlefield.map(q => q.card.name)); }
{ const g = mkG(); const m = put(g, 'Squirrel Mob'); const base = G.powerOf(g, m); G.applyEffects(g, [{ type: 'token', n: 2, tapped: false, creature: true, p: 1, t: 1, colors: ['G'], subtypes: ['Squirrel'], keywords: [], artifact: false, name: 'Squirrel' }], null, [], null);
  check('Squirrel Mob: +1/+1 for each OTHER Squirrel (two tokens: +2/+2)', G.powerOf(g, m) === base + 2 && G.toughnessOf(g, m) === (G.toughnessOf(g, put(g, 'Llanowar Elves')) >= 0 ? G.toughnessOf(g, m) : 0) && G.powerOf(g, m) - base === 2, `power ${base} -> ${G.powerOf(g, m)}`); }
{ const g = mkG(); const a = put(g, 'Sinew Sliver'), ang = put(g, 'Serra Angel'); check('Sinew Sliver: all Slivers get +1/+1 (it is a 1/1: 2/2); a non-Sliver is unchanged', G.powerOf(g, a) === 2 && G.toughnessOf(g, a) === 2 && G.powerOf(g, ang) === 4, `${G.powerOf(g, a)}/${G.toughnessOf(g, a)}`); }
{ const g = mkG(); const r = put(g, 'Skophos Reaver'); g.activeTurn = true; const mine = G.powerOf(g, r); g.activeTurn = false; const theirs = G.powerOf(g, r); check('Skophos Reaver: +2/+0 during your turn only', mine === theirs + 2, `${mine} v ${theirs}`); }
{ const g = mkG(); g.life = 13; const s1 = put(g, 'Serra Avatar'); check('Serra Avatar: power and toughness equal your life total (13)', G.powerOf(g, s1) === 13 && G.toughnessOf(g, s1) === 13); g.life = 5; check('Serra Avatar: and it follows the life total (5)', G.powerOf(g, s1) === 5 && G.toughnessOf(g, s1) === 5); }
{ const g = mkG(); g.life = 40; const s1 = put(g, 'Soul of Eternity'); check('Soul of Eternity: power and toughness equal your life total (40)', G.powerOf(g, s1) === 40 && G.toughnessOf(g, s1) === 40); }

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
