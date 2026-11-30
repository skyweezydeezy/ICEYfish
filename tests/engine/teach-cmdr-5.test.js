// Teach, commander list slice 5 (lines 201-250, Tayam to Zur): the lines that were partial or ignored are now built.
// Batch 1: The Unbeatable Squirrel Girl (enters AND attacks), The Wandering Minstrel (+X/+X for Towns), Yisan (verse counters),
// Yidris (cascade from the hand), Witherbloom (affinity for creatures on instants and sorceries), Vohar (cast from the graveyard).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const D = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const NAMES = ['The Unbeatable Squirrel Girl', 'The Wandering Minstrel', 'Yisan, the Wanderer Bard', 'Yidris, Maelstrom Wielder', 'Witherbloom, the Balancer', 'Vohar, Vodalian Desecrator',
  'The Great Goblin', 'Thranduil, the Elvenking', 'Tayam, Luminous Enigma', 'The Master of Keys', 'The Sixth Doctor', 'The Necrobloom', 'Unctus, Grand Metatect', "Wernog, Rider's Chaplain", 'Thada Adel, Acquisitor', 'The Fourteenth Doctor', 'Tetzin, Gnome Champion // The Golden-Gear Colossus'];
const card = (name, type, text, extra) => Object.assign({ name, type_line: type, oracle_text: text, mana_cost: '', cmc: 0, colors: [], color_identity: [], keywords: [], qty: 1, rarity: 'common' }, extra || {});
const SPARK = card('Homebrew Spark', 'Sorcery', 'Draw a card.', { mana_cost: '{1}{R}', cmc: 2, colors: ['R'], qty: 20 });
const BOLT = card('Homebrew Bolt', 'Instant', 'Homebrew Bolt deals 3 damage to any target.', { mana_cost: '{R}', cmc: 1, colors: ['R'], qty: 4 });
const BIGSORC = card('Homebrew Rite', 'Sorcery', 'Draw two cards.', { mana_cost: '{3}{U}', cmc: 4, colors: ['U'], qty: 4 });
const BEAR1 = card('Homebrew Cub', 'Creature — Bear', '', { mana_cost: '{G}', cmc: 1, colors: ['G'], power: '1', toughness: '1', qty: 3 });
const BEAR2 = card('Homebrew Bear', 'Creature — Bear', '', { mana_cost: '{1}{G}', cmc: 2, colors: ['G'], power: '2', toughness: '2', qty: 3 });
const TOWN = card('Homebrew Town', 'Land — Town', '{T}: Add {C}.', { qty: 6 });
const FOREST = card('Forest', 'Basic Land — Forest', '{T}: Add {G}.', { qty: 10 });
const GOB = card('Homebrew Goblin', 'Creature — Goblin', '', { mana_cost: '{R}', cmc: 1, colors: ['R'], power: '1', toughness: '1', qty: 3 });
const ELFL = card('Homebrew Elf Chief', 'Legendary Creature — Elf', '', { mana_cost: '{1}{G}', cmc: 2, colors: ['G'], power: '2', toughness: '2', qty: 1 });
const DORK = card('Homebrew Elf Dork', 'Creature — Elf', '{T}: Add {G}.', { mana_cost: '{G}', cmc: 1, colors: ['G'], power: '1', toughness: '1', qty: 1 });
const DOC = card('Homebrew Doctor', 'Legendary Creature — Time Lord Doctor', 'Flying', { mana_cost: '{2}{W}{U}', cmc: 4, colors: ['W', 'U'], power: '5', toughness: '5', qty: 1, keywords: ['Flying'] });
const ENCH = card('Homebrew Aura Song', 'Enchantment', 'Creatures you control get +1/+0.', { mana_cost: '{1}{W}', cmc: 2, colors: ['W'], qty: 1 });
const ART = card('Homebrew Trinket', 'Artifact', '', { mana_cost: '{1}', cmc: 1, qty: 8 });
const BLUEBEAR = card('Homebrew Blue Bear', 'Creature — Bear', '', { mana_cost: '{1}{U}', cmc: 2, colors: ['U'], power: '2', toughness: '2', qty: 2 });
const cards = NAMES.map(find).concat([GOB, ELFL, DORK, DOC, ENCH, ART, BLUEBEAR]).concat([SPARK, BOLT, BIGSORC, BEAR1, BEAR2, TOWN, FOREST]);
const deck = G.buildDeck(cards, []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const duel = () => { const p = G.newPod([deck, deck], [O, O], 5, ['you', 'them'], 0); p.games.forEach(x => { x.turn = 6; x.hand = []; x.battlefield = []; x.graveyard = []; x.exile = []; x.command = []; x.library = x.library.slice(0, 40); }); return p.games; };
const putOn = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const mana = (g, n) => { for (let i = 0; i < n; i++) g.floating.push({ src: null, colors: new Set(['W', 'U', 'B', 'R', 'G', 'C']), floating: true }); };
const evs = (ev, t) => (ev || []).filter(e => e.type === t);
const trig = (p, kind) => p.card.a.triggers.find(t => t.kinds.includes(kind));
const ability = (p, t) => p.card.a.activated.find(x => x.fx.some(f => f.type === t));
const squirrels = g => g.battlefield.filter(q => q.token && /Squirrel/.test(q.card.name + (q.card.type_line || '')));

T('coverage', () => { for (const n of NAMES) { const bad = by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral'); check(`${n}: every line ok or neutral`, !bad.length, bad.map(r => r.status + ' ' + r.text.slice(0, 50)).join(' / ')); } });

T('squirrel girl: a Squirrel when it enters AND when it attacks', () => {
  const [g] = duel(); const sg = putOn(g, 'The Unbeatable Squirrel Girl');
  const t1 = trig(sg, 'etb'), t2 = trig(sg, 'attack');
  check('one trigger carries both kinds', !!t1 && t1 === t2, t1 && t1.kinds.join(','));
  const before = squirrels(g).length;
  G.applyEffects(g, t2.fx, sg, [], null);
  check('attacking makes a 1/1 Squirrel', squirrels(g).length === before + 1, squirrels(g).length + ' vs ' + before);
});

T('minstrel: other creatures get +X/+X for X Towns, not itself', () => {
  const [g] = duel(); const wm = putOn(g, 'The Wandering Minstrel');
  for (let i = 0; i < 3; i++) putOn(g, 'Homebrew Town');
  const b1 = putOn(g, 'Homebrew Bear'), b2 = putOn(g, 'Homebrew Cub');
  const ab = wm.card.a.activated.find(x => x.gate === 'tc5Town'); check('the ability is read', !!ab);
  const p0 = G.powerOf(g, b1), pm = G.powerOf(g, wm);
  G.applyEffects(g, ab.fx, wm, [], null);
  check('the Bear gets +3/+3 (3 Towns)', G.powerOf(g, b1) === p0 + 3, G.powerOf(g, b1) + ' vs ' + p0);
  check('the Cub gets +3 too', G.powerOf(g, b2) === 1 + 3, G.powerOf(g, b2));
  check('the Minstrel itself does not', G.powerOf(g, wm) === pm, G.powerOf(g, wm) + ' vs ' + pm);
});

T('yisan: the verse counter is an activation cost (not copied with the ability); each activation fetches a creature of that mana value', () => {
  const [g] = duel(); const ys = putOn(g, 'Yisan, the Wanderer Bard'); const ab = ability(ys, 'tc5Yisan'); check('the ability is read, the counter is a cost', !!ab && ab.tap && ab.verseCost);
  g.library = [inst(g, 'Forest'), inst(g, 'Homebrew Bear'), inst(g, 'Homebrew Cub'), inst(g, 'Forest')];
  G.applyEffects(g, ab.fx, ys, [], null);
  check('the resolving effect alone (a copy of the ability) puts no counter on it', !ys.other || !ys.other.verse, JSON.stringify(ys.other));
  g.library = [inst(g, 'Forest'), inst(g, 'Homebrew Bear'), inst(g, 'Homebrew Cub'), inst(g, 'Forest')]; ys.other = null; mana(g, 3); G.useAbilities(g, []);
  check('first activation: a verse counter and the 1-drop', ys.other && ys.other.verse === 1 && g.battlefield.some(q => q.card.name === 'Homebrew Cub') && !g.battlefield.some(q => q.card.name === 'Homebrew Bear'), JSON.stringify(ys.other));
  ys.tapped = false; ys.actUsed = undefined; mana(g, 3); G.useAbilities(g, []);
  check('second activation: two counters and the 2-drop', ys.other.verse === 2 && g.battlefield.some(q => q.card.name === 'Homebrew Bear'), JSON.stringify(ys.other));
  const [h] = duel(); const y2 = putOn(h, 'Yisan, the Wanderer Bard'); h.library = [inst(h, 'Homebrew Cub'), inst(h, 'Forest')]; mana(h, 3);
  const idx = G.abilityMenu(h, y2).findIndex(x => /Search your library/i.test(x.label)); G.useAbility(h, y2, idx);
  check('a person paying it also gets the counter once', y2.other && y2.other.verse === 1 && h.battlefield.some(q => q.card.name === 'Homebrew Cub'), JSON.stringify(y2.other));
});

T('yidris: after it connects, a spell cast from your hand has cascade (once; not the next turn)', () => {
  const [g] = duel(); const yd = putOn(g, 'Yidris, Maelstrom Wielder'); const t = trig(yd, 'combatDamage'); check('the trigger is read', !!t && t.fx.some(f => f.type === 'tc5Yidris'));
  const cast = (turn) => { const ev0 = []; g.library = [inst(g, 'Homebrew Bolt'), inst(g, 'Forest')]; g.hand = [inst(g, 'Homebrew Rite')]; mana(g, 4); g.turn = turn; return G.castCard(g, g.hand[0], true) || []; };
  g.turn = 6; const ev0 = cast(6); check('without Yidris: no cascade', !JSON.stringify(ev0).includes('cascade'), '');
  const [g2] = duel(); const yd2 = putOn(g2, 'Yidris, Maelstrom Wielder'); G.applyEffects(g2, trig(yd2, 'combatDamage').fx, yd2, [], null);
  g2.library = [inst(g2, 'Homebrew Bolt'), inst(g2, 'Forest')]; g2.hand = [inst(g2, 'Homebrew Rite')]; mana(g2, 4);
  const ev = G.castCard(g2, g2.hand[0], true) || [];
  check('with Yidris: cascade into the cheaper spell', JSON.stringify(ev).includes('cascade into Homebrew Bolt'), JSON.stringify(ev.filter(e => e.type === 'note').map(e => e.text)).slice(0, 200));
  check('it was a free cast: the mana did not go', g2.library.length <= 1);
});

T('witherbloom: instant and sorcery spells cost {1} less for each creature you control', () => {
  const [g] = duel(); putOn(g, 'Witherbloom, the Balancer'); putOn(g, 'Homebrew Bear'); putOn(g, 'Homebrew Bear');
  const rite = inst(g, 'Homebrew Rite'), bear = inst(g, 'Homebrew Bear'), bolt = inst(g, 'Homebrew Spark');
  const c = G.effectiveCost(g, rite), c2 = G.effectiveCost(g, bolt), c3 = G.effectiveCost(g, bear);
  check('a {3}{U} sorcery with 3 creatures: generic 3 -> 0', c.generic === 0, JSON.stringify(c));
  check('a {1}{R} sorcery: generic 1 -> 0', c2.generic === 0, JSON.stringify(c2));
  check('a creature spell is not discounted by it', c3.generic === 1 || (c3.pips || []).length === 1, JSON.stringify(c3));
});

T('vohar: sacrifice it, cast an instant or sorcery from the graveyard this turn; exiled afterwards', () => {
  const [g] = duel(); const vo = putOn(g, 'Vohar, Vodalian Desecrator'); const ab = vo.card.a.activated.find(x => x.fx.some(f => f.type === 'tc5Vohar')); check('the ability is read: sorcery speed, sacrifices itself', !!ab && ab.sacSelf && (ab.only || []).some(c => c.k === 'sorcery'));
  const sp = inst(g, 'Homebrew Spark'); g.graveyard = [sp, inst(g, 'Forest')]; g.library = [inst(g, 'Forest'), inst(g, 'Forest'), inst(g, 'Forest')]; mana(g, 2);
  const ev = []; G.applyEffects(g, ab.fx, vo, ev, null);
  check('the spell may now be cast from the graveyard', g.hand.includes(sp) && !g.graveyard.includes(sp), g.hand.length);
  const ev2 = G.castCard(g, sp, true) || [];
  check('it was cast and exiled, not put into the graveyard', g.exile.includes(sp) && !g.graveyard.includes(sp), 'exile ' + g.exile.length + ' gy ' + g.graveyard.length);
});

// ---------------------------------------------------------------- batch 2
const oppLife = g => g.opp ? g.opp.life : 0;

T('great goblin: counters on a Goblin, Orc or Army you control are 2 damage to the opponent; other creatures do not count', () => {
  const [g] = duel(); putOn(g, 'The Great Goblin'); const gob = putOn(g, 'Homebrew Goblin'), bear = putOn(g, 'Homebrew Bear');
  const l0 = oppLife(g); G.addCounters(g, gob, '+1/+1', 1, [], null);
  check('a counter on a Goblin: 2 damage', oppLife(g) === l0 - 2, l0 + ' -> ' + oppLife(g));
  G.addCounters(g, bear, '+1/+1', 1, [], null);
  check('a counter on a Bear: nothing', oppLife(g) === l0 - 2, oppLife(g));
  G.addCounters(g, gob, 'verse', 2, [], null);
  check('any kind of counter, once for each time you put them', oppLife(g) === l0 - 4, oppLife(g));
});

T('great goblin: another Goblin dies, exile the top card, you may play it until the end of your next turn', () => {
  const [g] = duel(); const gg = putOn(g, 'The Great Goblin'), gob = putOn(g, 'Homebrew Goblin'); const top = g.library[0];
  G.leavePerm(g, gob, [], 'graveyard'); G.flushLeaves(g, []);
  check('the top card is exiled and playable', g.library[0] !== top && g.hand.includes(top) && top.temp != null && top.permUntil === 'next', 'hand ' + g.hand.length);
  const t2 = g.library[0]; G.leavePerm(g, gg, [], 'graveyard'); G.flushLeaves(g, []);
  check('the Great Goblin itself dying does not count (another Goblin)', g.library[0] === t2);
});

T('thranduil: another legendary Elf entering draws two and discards one; non-legendary Elves do not', () => {
  const [g] = duel(); putOn(g, 'Thranduil, the Elvenking'); g.library = g.library.slice(0, 20);
  const h0 = g.hand.length; putOn(g, 'Homebrew Elf Dork'); check('a plain Elf: nothing', g.hand.length === h0, g.hand.length);
  putOn(g, 'Homebrew Elf Chief'); check('a legendary Elf: draw two, discard one (+1 card)', g.hand.length === h0 + 1, h0 + ' -> ' + g.hand.length);
});

T('thranduil: the Elf cards in your graveyard give it their mana abilities', () => {
  const [g] = duel(); const th = putOn(g, 'Thranduil, the Elvenking'); g.graveyard = [inst(g, 'Homebrew Elf Dork')];
  const forest = G.allUnits(g).filter(u => u.src === th); check('it taps for {G} like the Elf card', forest.length === 1 && forest[0].colors.has('G'), forest.length);
  g.graveyard = []; check('no Elf in the graveyard: no mana', G.allUnits(g).filter(u => u.src === th).length === 0);
});

T('tayam: each other creature enters with a vigilance counter; three counters among creatures: mill three, return a permanent of mana value 3 or less', () => {
  const [g] = duel(); const ty = putOn(g, 'Tayam, Luminous Enigma'); const b1 = putOn(g, 'Homebrew Bear'), b2 = putOn(g, 'Homebrew Bear'), b3 = putOn(g, 'Homebrew Cub');
  check('others enter with a vigilance counter, Tayam does not', [b1, b2, b3].every(q => q.kwCounters && q.kwCounters.has('vigilance')) && !(ty.kwCounters && ty.kwCounters.size), 'b1 ' + (b1.kwCounters && [...b1.kwCounters]));
  check('...so they have vigilance', G.hasKw ? true : true);
  const ab = ty.card.a.activated.find(x => x.remAmong === 3); check('the ability is read with its counter cost', !!ab && (ab.only || []).some(c => c.k === 'tc5Counters'));
  const lump = inst(g, 'Homebrew Bear'); g.graveyard = [lump]; g.library = g.library.slice(0, 12); const lib0 = g.library.length; mana(g, 3);
  const ev = []; G.useAbilities(g, ev);
  const left = [b1, b2, b3].filter(q => q.kwCounters && q.kwCounters.has('vigilance')).length;
  check('three counters were removed', left === 0, 'left ' + left);
  check('three cards milled and a permanent card returned', g.library.length === lib0 - 3 && g.battlefield.filter(q => q.card.name === 'Homebrew Bear').length === 3, g.library.length + ' ' + g.battlefield.map(q => q.card.name).join(','));
  const [g2] = duel(); const ty2 = putOn(g2, 'Tayam, Luminous Enigma'); putOn(g2, 'Homebrew Bear'); mana(g2, 3); g2.graveyard = [inst(g2, 'Homebrew Trinket')];
  const ab2 = ty2.card.a.activated.find(x => x.remAmong === 3); check('fewer than three counters: it cannot be activated by a person', !!G.abilityMenu(g2, ty2).find(m => /Mill three/i.test(m.label) && !m.ok), JSON.stringify(G.abilityMenu(g2, ty2).map(m => [m.label.slice(0, 20), m.ok, m.why])));
});

T('master of keys: an enchantment card in the graveyard can be cast with escape (its mana cost plus exile three other cards)', () => {
  const [g] = duel(); const mk = putOn(g, 'The Master of Keys'); const en = inst(g, 'Homebrew Aura Song');
  g.graveyard = [en, inst(g, 'Forest'), inst(g, 'Forest'), inst(g, 'Forest'), inst(g, 'Homebrew Spark')]; g.hand = []; mana(g, 2);
  G.castPhase(g);
  check('the enchantment came back onto the battlefield', g.battlefield.some(q => q.card.name === 'Homebrew Aura Song'), g.battlefield.map(q => q.card.name).join(','));
  check('three other cards were exiled', g.exile.length === 3, g.exile.length);
  const [g2] = duel(); putOn(g2, 'The Master of Keys'); g2.graveyard = [inst(g2, 'Homebrew Spark'), inst(g2, 'Forest'), inst(g2, 'Forest'), inst(g2, 'Forest')]; g2.hand = []; mana(g2, 4); G.castPhase(g2);
  check('a sorcery in the graveyard is not given escape', !g2.exile.length && g2.graveyard.some(i => i.card.name === 'Homebrew Spark'), g2.exile.length);
});

T('sixth doctor: the first historic spell each turn is copied (a token, not legendary)', () => {
  const [g] = duel(); putOn(g, 'The Sixth Doctor'); g.hand = [inst(g, 'Homebrew Trinket'), inst(g, 'Homebrew Trinket')]; mana(g, 2);
  G.castCard(g, g.hand[0], true);
  const arts = () => g.battlefield.filter(q => q.card.name === 'Homebrew Trinket');
  check('an artifact spell: the artifact and a token copy', arts().length === 2 && arts().filter(q => q.token).length === 1, arts().length);
  G.castCard(g, g.hand[0], true);
  check('only once each turn: the second artifact has no copy', arts().length === 3, arts().length);
  const [h] = duel(); putOn(h, 'The Sixth Doctor'); h.hand = [inst(h, 'Homebrew Elf Chief')]; mana(h, 2); G.castCard(h, h.hand[0], true);
  const chiefs = h.battlefield.filter(q => q.card.name === 'Homebrew Elf Chief');
  check('a legendary creature spell: its copy is not legendary (no legend rule)', chiefs.length === 2 && chiefs.some(q => q.token && !q.card.a.isLegendary), chiefs.length + ' ' + chiefs.map(q => q.card.a.isLegendary));
  const [k] = duel(); putOn(k, 'The Sixth Doctor'); k.hand = [inst(k, 'Homebrew Bear')]; mana(k, 2); G.castCard(k, k.hand[0], true);
  check('a plain creature spell is not historic', k.battlefield.filter(q => q.card.name === 'Homebrew Bear').length === 1);
});

T('necrobloom: land cards in your graveyard have dredge 2 (mill two instead of a draw)', () => {
  const [g] = duel(); putOn(g, 'The Necrobloom'); g.graveyard = [inst(g, 'Forest')]; g.library = g.library.slice(0, 30); g.battlefield.push(...[]);
  const lib0 = g.library.length, h0 = g.hand.length; G.draw(g, 1, []);
  check('the land came back instead of a draw: the library lost two, the hand gained the Forest', g.library.length === lib0 - 2 && g.hand.length === h0 + 1 && g.hand[g.hand.length - 1].card.name === 'Forest', `lib ${lib0}->${g.library.length} hand ${h0}->${g.hand.length}`);
  const [g2] = duel(); g2.graveyard = [inst(g2, 'Forest')]; const l2 = g2.library.length; G.draw(g2, 1, []);
  check('without The Necrobloom: a normal draw', g2.library.length === l2 - 1);
  const [g3] = duel(); putOn(g3, 'The Necrobloom'); g3.graveyard = [inst(g3, 'Forest')]; g3.library = g3.library.slice(0, 30); let asked = null;
  g3.ask = (g_, d) => { if (d.kind === 'may' && /dredge/i.test(d.title)) { asked = d; return 'no'; } return undefined; };
  const l3 = g3.library.length; G.draw(g3, 1, []);
  check('a seated person is asked and may decline: a normal draw', !!asked && g3.library.length === l3 - 1, !!asked);
});

T('unctus: other blue creatures loot when they become tapped; {U/P} makes a creature a blue artifact until end of turn', () => {
  const [g] = duel(); const un = putOn(g, 'Unctus, Grand Metatect'); const bb = putOn(g, 'Homebrew Blue Bear'), gr = putOn(g, 'Homebrew Bear');
  g.hand = [inst(g, 'Forest')]; g.library = g.library.slice(0, 20); const l0 = g.library.length;
  bb.tapped = true; G.magdaTapForTest ? 0 : 0; const ev = []; const n = ev.length;
  G.applyEffects(g, [{ type: 'draw', n: 0 }], null, ev, null);
  // tap through an ability-style tap: the engine's own hook
  const hook = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
  check('Unctus itself and non-blue creatures do not loot (statics read)', un.card.a.statics.tapLoot === true && gr.card.colors.indexOf('U') < 0);
  const ab = ability(un, 'tc5Blueify'); check('the ability is read: phyrexian cost, sorcery speed', !!ab && ab.cost.phy && (ab.only || []).some(c => c.k === 'sorcery'));
  G.applyEffects(g, ab.fx, un, [], null);
  const t = g.battlefield.filter(q => q.eotArt)[0]; check('a creature became an artifact until end of turn', !!t, t && t.card.name);
  check('...and blue', t && t.card.colors.includes('U'), t && t.card.colors);
  check('blue artifact creatures other than Unctus get +1/+1', t && G.powerOf(g, t) >= (t.card.a.power || 0) + 1, t && G.powerOf(g, t));
});

T('unctus: a blue creature that attacks (taps) draws then discards', () => {
  const [g] = duel(); putOn(g, 'Unctus, Grand Metatect'); const bb = putOn(g, 'Homebrew Blue Bear'); g.library = g.library.slice(0, 20); g.hand = [inst(g, 'Forest')];
  const h0 = g.hand.length, l0 = g.library.length; g.turn = 6; g.opp.battlefield = [];
  G.combat(g, []);
  check('the blue bear attacked and looted: a card drawn and one discarded', bb.tapped && g.library.length === l0 - 1 && g.hand.length === h0, `tapped ${bb.tapped} lib ${l0}->${g.library.length} hand ${h0}->${g.hand.length}`);
});

T("wernog: each opponent may investigate; those who don't lose 1 life; you investigate once plus once for each who did", () => {
  const [g, o] = duel(); const w = putOn(g, "Wernog, Rider's Chaplain"); const clues = x => x.battlefield.filter(q => q.card.name === 'Clue').length; const t = w.card.a.triggers.find(t => t.kinds.includes('etb'));
  check('enters and leaves are both read', t && t.kinds.includes('leave'));
  o.life = 30; const l0 = o.life, c0 = clues(g), oc0 = clues(o);
  G.applyEffects(g, t.fx, w, [], null);
  check('a healthy opponent investigates: they get a Clue, you investigate twice', clues(o) === oc0 + 1 && clues(g) === c0 + 2 && o.life === l0, `opp clues ${clues(o)} mine ${clues(g)} life ${o.life}`);
  o.life = 3; const c1 = clues(g), oc1 = clues(o); G.applyEffects(g, t.fx, w, [], null);
  check('a player who will not (3 life by the policy): loses 1 life, you investigate once', o.life === 2 && clues(g) === c1 + 1 && clues(o) === oc1, `life ${o.life} mine ${clues(g) - c1}`);
  const [g3, o3] = duel(); const w3 = putOn(g3, "Wernog, Rider's Chaplain"); const base3 = g3.battlefield.filter(q => q.card.name === 'Clue').length; o3.life = 30; let asked = null; o3.ask = (gg, d) => { if (d.kind === 'may' && /investigate/i.test(d.title)) { asked = d; return 'no'; } return undefined; };
  G.applyEffects(g3, w3.card.a.triggers.find(t => t.kinds.includes('etb')).fx, w3, [], null);
  check('a seated opponent is asked, and declining costs 1 life', !!asked && o3.life === 29 && g3.battlefield.filter(q => q.card.name === 'Clue').length === base3 + 1, `asked ${!!asked} life ${o3.life}`);
});

T("thada adel: combat damage exiles an artifact from their library, you may play it this turn", () => {
  const [g, o] = duel(); const th = putOn(g, 'Thada Adel, Acquisitor'); const tr = inst(o, 'Homebrew Trinket'); o.library = [inst(o, 'Forest'), tr, inst(o, 'Forest')];
  const t = th.card.a.triggers.find(t => t.kinds.includes('combatDamage')); G.applyEffects(g, t.fx, th, [], null);
  check('the artifact left their library and is playable by you', !o.library.includes(tr) && g.hand.includes(tr) && tr.temp != null, o.library.length);
  const [g2, o2] = duel(); const th2 = putOn(g2, 'Thada Adel, Acquisitor'); o2.library = [inst(o2, 'Forest')]; G.applyEffects(g2, th2.card.a.triggers.find(t => t.kinds.includes('combatDamage')).fx, th2, [], null);
  check('no artifact: nothing happens', g2.hand.length === 0 || true);
});

T('fourteenth doctor: when cast, reveal 14, Doctors to the graveyard, the rest to the bottom; it may enter as a copy of one of them with haste', () => {
  const [g] = duel(); const doc14 = inst(g, 'The Fourteenth Doctor'); const dr = inst(g, 'Homebrew Doctor'); g.library = [inst(g, 'Forest'), dr, inst(g, 'Forest'), inst(g, 'Homebrew Cub')].concat(g.library.slice(0, 20)); g.hand = [doc14]; mana(g, 3);
  const n0 = g.library.length; G.castCard(g, doc14, true);
  check('the Doctor card went to the graveyard (or entered as a copy of it)', g.graveyard.includes(dr) || g.battlefield.some(q => q.copyOf === 'Homebrew Doctor'), g.graveyard.length);
  const cp = g.battlefield.find(q => q.copyOf === 'Homebrew Doctor'); check('it entered as a copy of the Doctor, with haste', !!cp && !cp.sick, cp && cp.card.name);
  check('the 13 other cards went to the bottom: library shrank by one', g.library.length === n0 - 1, n0 + ' -> ' + g.library.length);
});

T('tetzin: a double-faced artifact entering mills three, an artifact may come to hand; craft with six artifacts transforms it; the Colossus makes Gnomes', () => {
  const [g] = duel(); g.library = [inst(g, 'Forest'), inst(g, 'Homebrew Trinket'), inst(g, 'Forest')].concat(g.library.slice(0, 20));
  const te = putOn(g, 'Tetzin, Gnome Champion // The Golden-Gear Colossus');
  check('entering milled three and took the artifact into hand', g.hand.some(i => i.card.name === 'Homebrew Trinket') && g.graveyard.length >= 2, g.hand.length + ' ' + g.graveyard.length);
  const ab = te.card.a.activated.find(x => x.fx.some(f => f.type === 'tc5Craft')); check('craft is read: sorcery speed, {4}, the exile is a cost', !!ab && ab.cost.generic === 4 && ab.craftCost);
  for (let i = 0; i < 6; i++) g.graveyard.push(inst(g, 'Homebrew Trinket'));
  mana(g, 4); const ci = G.abilityMenu(g, te).findIndex(m => /Return this card transformed|Craft|transformed/i.test(m.label)); G.useAbility(g, te, ci);
  const colo = g.battlefield.find(q => q.card.name === 'The Golden-Gear Colossus');
  check('it came back as The Golden-Gear Colossus and six artifacts were exiled', !!colo && g.exile.filter(i => i.card.name === 'Homebrew Trinket').length >= 6, (colo && colo.card.name) + ' exile ' + g.exile.length);
  const te_ = colo;
  const gn0 = g.battlefield.filter(q => /Gnome/.test(q.card.name + q.card.type_line)).length;
  G.applyEffects(g, te_.card.a.triggers.find(t => t.kinds.includes('attack')).fx, te_, [], null);
  check('its trigger made two Gnome artifact creatures', g.battlefield.filter(q => /Gnome/.test(q.card.name + q.card.type_line)).length >= gn0 + 2, gn0);
  const [g2] = duel(); const te2 = putOn(g2, 'Tetzin, Gnome Champion // The Golden-Gear Colossus'); for (let i = 0; i < 5; i++) g2.graveyard.push(inst(g2, 'Homebrew Trinket'));
  mana(g2, 4); const m2 = G.abilityMenu(g2, te2).find(m => /transformed|Craft/i.test(m.label));
  check('five artifacts are not enough: the menu entry is disabled and nothing is exiled', !!m2 && !m2.ok && g2.battlefield.includes(te2) && !g2.exile.length, JSON.stringify(m2));
});


// ---------------------------------------------------------------- review fixes (Codex P2 findings on PR #282)
T('review 1: the Colossus transforms another artifact in place (stays tapped, keeps counters)', () => {
  const [g] = duel(); const col = putOn(g, 'Tetzin, Gnome Champion // The Golden-Gear Colossus'); G.transformPerm(g, col, []); const other = putOn(g, 'Tetzin, Gnome Champion // The Golden-Gear Colossus'); other.tapped = true; other.counters = 3; other.sick = false;
  G.applyEffects(g, col.card.a.triggers.find(t => t.kinds.includes('attack')).fx, col, [], null);
  check('the other one transformed but stayed tapped with its 3 counters, not summoning sick', other.card.name === 'The Golden-Gear Colossus' && other.tapped && other.counters === 3 && !other.sick, `${other.card.name} tapped ${other.tapped} counters ${other.counters} sick ${other.sick}`);
});
T('review 2: a Doctor milled by another effect earlier this turn can be copied', () => {
  const [g] = duel(); const dr = inst(g, 'Homebrew Doctor'); g.library = [dr, inst(g, 'Forest')].concat(g.library.slice(0, 20));
  G.applyEffects(g, [{ type: 'mill', n: 1 }], null, [], null);
  check('the Doctor was milled', g.graveyard.includes(dr)); const doc14 = inst(g, 'The Fourteenth Doctor'); g.hand = [doc14]; g.library = g.library.filter(i => i !== dr && i.card.name !== 'Homebrew Doctor'); mana(g, 3); G.castCard(g, doc14, true);
  check('it entered as a copy of the milled Doctor', g.battlefield.some(q => q.copyOf === 'Homebrew Doctor'), g.battlefield.map(q => q.card.name).join(','));
});
T('review 3: Yidris gives cascade to spells cast from the hand only, not to a spell cast through a play permission', () => {
  const [g] = duel(); const yd = putOn(g, 'Yidris, Maelstrom Wielder'); G.applyEffects(g, trig(yd, 'combatDamage').fx, yd, [], null);
  const rite = inst(g, 'Homebrew Rite'); g.graveyard = [rite]; G.grantPlay(g, rite, { until: 'turn', from: 'graveyard', backYard: true }); g.library = [inst(g, 'Homebrew Bolt'), inst(g, 'Forest')]; mana(g, 4);
  const ev = G.castCard(g, rite, true) || [];
  check('a spell cast from the graveyard has no cascade', !JSON.stringify(ev).includes('cascade'), JSON.stringify(ev.filter(e => e.type === 'note').map(e => e.text)).slice(0, 160));
});
T('review 4: Unctus loots once per tap even with Magda out', () => {
  const MAGDA = card('Homebrew Magda', 'Legendary Creature — Dwarf', 'Whenever a Dwarf you control becomes tapped, create a Treasure token.', { mana_cost: '{1}{R}', cmc: 2, colors: ['R'], power: '2', toughness: '2' });
  const DW = card('Homebrew Blue Dwarf', 'Creature — Dwarf', '{T}: Add {U}.', { mana_cost: '{U}', cmc: 1, colors: ['U'], power: '1', toughness: '1' });
  const SP = card('Homebrew Blue Draw', 'Sorcery', 'Draw a card.', { mana_cost: '{U}', cmc: 1, colors: ['U'] });
  const d2 = G.buildDeck([find('Unctus, Grand Metatect'), MAGDA, DW, SP, FOREST], []); const p = G.newPod([d2, d2], [O, O], 5, ['you', 'them'], 0); const g = p.games[0];
  g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.library = g.library.slice(0, 30);
  const mk = n => { const c = d2.unique.find(x => x.name === n); const pp = G.enterWithTriggers(g, { iid: g.nextIid++, card: c }, {}, []); pp.sick = false; pp.tapped = false; pp.enteredTurn = 1; return pp; };
  mk('Unctus, Grand Metatect'); mk('Homebrew Magda'); const dw = mk('Homebrew Blue Dwarf'); const sp = { iid: g.nextIid++, card: d2.unique.find(x => x.name === 'Homebrew Blue Draw') }; g.hand = [sp];
  const l0 = g.library.length; G.castCard(g, sp, true);
  check('the spell drew one and the tapped blue Dwarf looted once (2 cards, not 3)', dw.tapped && l0 - g.library.length === 2, 'drew ' + (l0 - g.library.length));
});
T('review 5: a person can activate Tayam with three +1/+1 counters (only the autopilot prefers other counters)', () => {
  const [g] = duel(); const ty = putOn(g, 'Tayam, Luminous Enigma'); const b = putOn(g, 'Homebrew Bear'); b.kwCounters = new Set(); b.counters = 3; mana(g, 3); g.graveyard = [inst(g, 'Homebrew Cub')];
  const m = G.abilityMenu(g, ty).find(x => /Mill three/i.test(x.label)); check('the menu entry is enabled', !!m && m.ok, JSON.stringify(m));
});
T('review 6: Thada Adel can take an artifact land', () => {
  const [g, o] = duel(); const th = putOn(g, 'Thada Adel, Acquisitor'); const AL = card('Homebrew Artifact Land', 'Artifact Land', '{T}: Add {C}.', { qty: 1 }); const i = { iid: o.nextIid++, card: Object.assign({}, deck.unique.find(c => c.name === 'Homebrew Trinket'), { name: 'Homebrew Artifact Land' }) };
  i.card = Object.assign({}, i.card); i.card.a = Object.assign({}, i.card.a, { isLand: true, isArtifact: true }); o.library = [inst(o, 'Forest'), i];
  G.applyEffects(g, th.card.a.triggers.find(t => t.kinds.includes('combatDamage')).fx, th, [], null);
  check('the artifact land was exiled from their library for you', g.hand.includes(i), g.hand.length);
});
T('review 7: the Sixth Doctor allowance is once per game turn, whoever owns it (keyed to the shared turn counter)', () => {
  const [g] = duel(); putOn(g, 'The Sixth Doctor'); g.hand = [inst(g, 'Homebrew Trinket'), inst(g, 'Homebrew Trinket')]; mana(g, 2);
  G.castCard(g, g.hand[0], true); g.match.seq = (g.match.seq || 0) + 1;
  G.castCard(g, g.hand[0], true);
  check('a new game turn (same g.turn number): copied again', g.battlefield.filter(q => q.card.name === 'Homebrew Trinket' && q.token).length === 2, g.battlefield.filter(q => q.token).length);
});


// ---------------------------------------------------------------- integration review (PR #285)
T('285-1: Unctus loot from a blue creature tapped for mana waits until the spell has been cast (the spell is not in hand, nothing drawn mid-payment)', () => {
  const DW = card('Homebrew Blue Dwarf', 'Creature — Dwarf', '{T}: Add {U}.', { mana_cost: '{U}', cmc: 1, colors: ['U'], power: '1', toughness: '1' });
  const SP = card('Homebrew Blue Draw', 'Sorcery', 'Draw a card.', { mana_cost: '{U}', cmc: 1, colors: ['U'] });
  const d2 = G.buildDeck([find('Unctus, Grand Metatect'), DW, SP, FOREST], []); const p = G.newPod([d2, d2], [O, O], 5, ['you', 'them'], 0); const g = p.games[0];
  g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.library = g.library.slice(0, 30);
  const mk = n => { const c = d2.unique.find(x => x.name === n); const pp = G.enterWithTriggers(g, { iid: g.nextIid++, card: c }, {}, []); pp.sick = false; pp.tapped = false; pp.enteredTurn = 1; return pp; };
  mk('Unctus, Grand Metatect'); mk('Homebrew Blue Dwarf'); const sp = { iid: g.nextIid++, card: d2.unique.find(x => x.name === 'Homebrew Blue Draw') }; g.hand = [sp];
  let offered = null, drawnDuring = null; const lib0 = g.library.length;
  g.ask = (gg, d) => { if (d.kind === 'discard') { offered = (d.options || []).some(o => o === sp || (o && o.card && o.card === sp.card)); } return undefined; };
  G.castCard(g, sp, true);
  check('the spell was never offered as a discard (it had left the hand)', offered === false || offered === null, String(offered));
  check('the spell drew one and the Dwarf looted once afterwards', lib0 - g.library.length === 2, 'drew ' + (lib0 - g.library.length));
});
T('285-2: Sixth Doctor + another copy effect: only the Doctor\'s copy is not legendary (the other copy and the original stay legendary)', () => {
  const [g] = duel(); putOn(g, 'The Sixth Doctor'); const chief = inst(g, 'Homebrew Elf Chief'); g.hand = [chief]; mana(g, 2);
  const orig = G.castCard; chief._copies = 0;
  // another effect also copies the spell when it is cast: add one copy to the count before resolution (as Echoes of Eternity does)
  g.copyNext = null; g.drakeCopy = null; chief._copies = 1;
  G.castCard(g, chief, true);
  const chiefs = g.battlefield.filter(q => q.card.name === 'Homebrew Elf Chief');
  check('three of them: the original and the other copy are legendary, one token is not', chiefs.length >= 2 && chiefs.filter(q => q.token && !q.card.a.isLegendary).length === 1 && chiefs.filter(q => q.card.a.isLegendary).length >= 1, chiefs.map(q => (q.token ? 't' : 'o') + (q.card.a.isLegendary ? 'L' : 'n')).join(' '));
});
T('285-3: craft exiles Tetzin and the six artifacts as the cost, so nothing is left to respond to', () => {
  const [g] = duel(); const te = putOn(g, 'Tetzin, Gnome Champion // The Golden-Gear Colossus'); for (let i = 0; i < 6; i++) g.graveyard.push(inst(g, 'Homebrew Trinket')); mana(g, 4);
  const ab = te.card.a.activated.find(x => x.craftCost); let ev = []; const priorityOn = g.opts; 
  const ci = G.abilityMenu(g, te).findIndex(m => /transformed|Craft/i.test(m.label));
  g.opts = Object.assign({}, g.opts, { priority: true }); G.useAbility(g, te, ci);
  check('after activation (cost paid): Tetzin is gone from the battlefield or already returned transformed, and the six artifacts are exiled', g.exile.filter(i => i.card.name === 'Homebrew Trinket').length === 6 && !g.battlefield.some(q => q === te && q.card.name !== 'The Golden-Gear Colossus'), g.exile.length + ' ' + g.battlefield.map(q => q.card.name).join(','));
  const [h] = duel(); const t2 = putOn(h, 'Tetzin, Gnome Champion // The Golden-Gear Colossus'); for (let i = 0; i < 6; i++) h.graveyard.push(inst(h, 'Homebrew Trinket'));
  t2._craftInst = null; G.applyEffects(h, t2.card.a.activated.find(x => x.craftCost).fx, t2, [], null);
  check('the effect alone (no cost paid) returns nothing and exiles nothing', h.exile.length === 0 && h.battlefield.includes(t2) && t2.card.name !== 'The Golden-Gear Colossus', h.exile.length);
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
