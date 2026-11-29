// Teach #240 (CT21): Kozilek, the Broken Reality. "When you cast ~, up to two target players each manifest two cards from their hands. For each card
// manifested this way, you draw a card." The autopilot manifests the cards it would discard; a seated person picks each one (kind 'discard',
// manifest: true, the autopilot's pick the default). You are the only target: the other player would draw cards too.
// Undying Evil (no issue; the deck Welcome to the Darkside needs it): "Target creature gains undying until end of turn" is the real keyword.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const D = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const NAMES = ['Kozilek, the Broken Reality', 'Undying Evil'];
const card = (name, type, text, extra) => Object.assign({ name, type_line: type, oracle_text: text, mana_cost: '{1}', cmc: 1, colors: [], color_identity: [], keywords: [], qty: 1, rarity: 'common' }, extra || {});
const GIANT = card('Homebrew Giant', 'Creature — Giant', '', { mana_cost: '{4}{R}', cmc: 5, power: '5', toughness: '5', colors: ['R'] });
const BEAR = card('Grizzly Bears', 'Creature — Bear', '', { mana_cost: '{1}{G}', cmc: 2, power: '2', toughness: '2', colors: ['G'] });
const DEMON = card('Homebrew Demon', 'Creature — Demon', '', { mana_cost: '{3}{B}', cmc: 4, power: '4', toughness: '4', colors: ['B'] });
const PRIZE = card('Homebrew Prize', 'Sorcery', 'Draw a card.', { mana_cost: '{2}{R}', cmc: 3, colors: ['R'] });
const SPARK = card('Homebrew Spark', 'Sorcery', 'Draw a card.', { mana_cost: '{1}{R}', cmc: 2, colors: ['R'], qty: 20 });
const STONE = card('Homebrew Stone', 'Artifact', '', { mana_cost: '{1}', cmc: 1 });
const ENCH = card('Homebrew Aura', 'Enchantment', '', { mana_cost: '{1}', cmc: 1 });
const FOREST = card('Forest', 'Basic Land — Forest', '{T}: Add {G}.', { mana_cost: '', cmc: 0, qty: 8 });
const cards = NAMES.map(find).concat([GIANT, BEAR, DEMON, PRIZE, SPARK, STONE, ENCH, FOREST]);
const deck = G.buildDeck(cards, []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const mana = (g, n, cols) => { for (let i = 0; i < n; i++) g.floating.push({ src: null, colors: new Set(cols || ['W', 'U', 'B', 'R', 'G', 'C']), floating: true }); };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const onBf = (g, n) => g.battlefield.find(p => p.card.name === n || p.copyOf === n);
const yardAdd = (g, n) => { const i = inst(g, n); g.graveyard.push(i); return i; };

T('coverage', () => {
  for (const n of NAMES) { const a = by(n).a, bad = a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral'); check(`${n}: every line ok or neutral`, !bad.length, bad.map(r => r.status + ' ' + r.text.slice(0, 50)).join(' / ')); }
});

T('kozilek: two cards manifested, two drawn', () => {
  const g = bare(4); const k = inst(g, 'Kozilek, the Broken Reality'); g.hand = [k, inst(g, 'Homebrew Spark'), inst(g, 'Homebrew Giant'), inst(g, 'Homebrew Spark'), inst(g, 'Homebrew Stone')]; mana(g, 12);
  const lib0 = g.library.length; G.castCard(g, k, true);
  const fd = g.battlefield.filter(p => p.faceDown);
  check('two cards from the hand are on the battlefield face down', fd.length === 2, fd.length);
  check('...and one card is drawn for each (hand 4 - 2 + 2)', g.hand.length === 4 && g.library.length === lib0 - 2, `hand ${g.hand.length}, library ${g.library.length - lib0}`);
  check('...a creature card can be turned face up for its mana cost, the rest cannot', fd.every(p => p.origCard && (p.origCard.a.isCreature ? p.faceDown.generic < 99 : p.faceDown.generic === 99)));
  const e = bare(5); const k2 = inst(e, 'Kozilek, the Broken Reality'); e.hand = [k2, inst(e, 'Homebrew Spark')]; mana(e, 12); const l1 = e.library.length; G.castCard(e, k2, true);
  check('with one card in hand: one manifested, one drawn', e.battlefield.filter(p => p.faceDown).length === 1 && e.library.length === l1 - 1, e.battlefield.filter(p => p.faceDown).length);
});

T('kozilek: a seated person picks the cards', () => {
  const seat = (g, pick) => { g.asked = []; g.ask = (gg, d) => { if (d.kind === 'discard' && d.manifest) { g.asked.push(d); return pick ? pick(d) : undefined; } return undefined; }; };
  const mk = pick => { const g = bare(24); const k = inst(g, 'Kozilek, the Broken Reality'); g.hand = [k, inst(g, 'Homebrew Spark'), inst(g, 'Homebrew Giant'), inst(g, 'Homebrew Stone'), inst(g, 'Grizzly Bears')]; mana(g, 12); seat(g, pick); G.castCard(g, k, true); return g; };
  const faces = g => g.battlefield.filter(p => p.faceDown).map(p => p.origCard.name).sort().join(',');
  const dflt = mk(null), chosen = mk(d => d.options.find(i => i.card.name === 'Homebrew Giant'));
  check('a person is asked once for each manifested card (kind discard, manifest)', dflt.asked.length === 2 && dflt.asked[0].options.length === 4 && dflt.asked[1].options.length === 3, dflt.asked.length);
  check('...taking every default manifests what the autopilot would', faces(dflt) === faces((() => { const g = bare(24); const k = inst(g, 'Kozilek, the Broken Reality'); g.hand = [k, inst(g, 'Homebrew Spark'), inst(g, 'Homebrew Giant'), inst(g, 'Homebrew Stone'), inst(g, 'Grizzly Bears')]; mana(g, 12); G.castCard(g, k, true); return g; })()));
  check('...choosing the Giant manifests the Giant (turn it face up later for {4}{R})', chosen.battlefield.some(p => p.faceDown && p.origCard.name === 'Homebrew Giant'), faces(chosen));
});

T('undying evil: the keyword, until end of turn', () => {
  const evil = (g, n) => { const e = inst(g, 'Undying Evil'); g.hand = [e]; mana(g, 1); G.castCard(g, e, true); return g.battlefield.find(p => p.card.name === n); };
  const g = bare(25); const gi = putOn(g, 'Homebrew Giant'); evil(g, 'Homebrew Giant');
  check('the creature gains undying', G.hasKw(g, gi, 'undying') || (gi.eotKw && gi.eotKw.has('undying')), gi.eotKw && [...gi.eotKw].join(','));
  gi.tapped = true; const ev = []; G.leavePerm(g, gi, ev); G.flushLeaves(g, ev);
  const back = g.battlefield.find(p => p.card.name === 'Homebrew Giant');
  check('when it dies it returns to the battlefield with a +1/+1 counter, untapped (not tapped: that was another card)', !!back && back.counters === 1 && !back.tapped, back ? `counters ${back.counters}, tapped ${back.tapped}` : 'gone');
  check('...and it does not come back a second time (it has a counter)', (() => { const e2 = []; G.leavePerm(g, back, e2); G.flushLeaves(g, e2); return !g.battlefield.some(p => p.card.name === 'Homebrew Giant'); })());
  const h = bare(26); const hi = putOn(h, 'Homebrew Giant'); G.addCounters(h, hi, '+1/+1', 1, [], null); evil(h, 'Homebrew Giant');
  G.leavePerm(h, hi, []); G.flushLeaves(h, []);
  check('a creature that already has a +1/+1 counter does not return', !h.battlefield.some(p => p.card.name === 'Homebrew Giant'));
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
