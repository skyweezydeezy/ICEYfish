// Teach #240 (CT21): Kozilek, the Broken Reality. "When you cast ~, up to two target players each manifest two cards from their hands. For each card
// manifested this way, you draw a card." The autopilot manifests the cards it would discard; a seated person picks each one (kind 'discard',
// manifest: true, the autopilot's pick the default). You are the only target: the other player would draw cards too.
// #242 (second report): Activated Sleeper (enters as a Phyrexian copy of a creature card put into a graveyard from the battlefield this turn), K'rrik (2 life
// for a {B} of an activated ability too), Phyrexian Delver (reanimate, lose life equal to its mana value), Putrid Imp (flying: matters only against blockers),
// Timeline Culler (cast from the graveyard for its warp cost {B} + 2 life), Malakir Rebirth (death return until end of turn, 2 life), Shallow Grave (the
// top creature card of the graveyard, haste, exiled at the end step), Demonic Counsel (a Demon card; with delirium, any card).
// Undying Evil (no issue; the deck Welcome to the Darkside needs it): "Target creature gains undying until end of turn" is the real keyword.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const D = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const NAMES = ['Kozilek, the Broken Reality', 'Undying Evil', 'Activated Sleeper', "K'rrik, Son of Yawgmoth", 'Phyrexian Delver', 'Putrid Imp', 'Timeline Culler', 'Malakir Rebirth // Malakir Mire', 'Shallow Grave', 'Demonic Counsel'];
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

T('putrid imp', () => { check('Putrid Imp: the flying line is neutral for a reason (opponent only)', by('Putrid Imp').a.coverage.some(r => /gains flying/.test(r.text) && r.status === 'neutral' && r.tag === 'opp')); });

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

T('phyrexian delver', () => {
  const g = bare(6); g.life = 40; yardAdd(g, 'Homebrew Giant'); const d = inst(g, 'Phyrexian Delver'); g.hand = [d]; mana(g, 8); G.castCard(g, d, true);
  check('the creature card returns to the battlefield', !!onBf(g, 'Homebrew Giant') && !g.graveyard.some(i => i.card.name === 'Homebrew Giant'));
  check('...and you lose life equal to its mana value (5)', g.life === 35, g.life);
  const e = bare(7); e.life = 3; yardAdd(e, 'Homebrew Giant'); const d2 = inst(e, 'Phyrexian Delver'); e.hand = [d2]; mana(e, 8); G.castCard(e, d2, true);
  check('...never when it would cost more life than you can afford', !onBf(e, 'Homebrew Giant') && e.life === 3, e.life);
});

T("k'rrik: abilities too", () => {
  const g = bare(8); g.life = 40; const kr = putOn(g, "K'rrik, Son of Yawgmoth"); const ab = putOn(g, 'Homebrew Stone');
  const c = G.actCost(g, ab, { generic: 0, pips: [['B']], x: 0 });
  check("an ability costing {B} is paid with 2 life when no mana can pay it", c.pips.length === 0 && c._krrikLife === 2, JSON.stringify(c));
  check('...paying takes the life', G.pay(g, c) != null && g.life === 38, g.life);
  const g2 = bare(9); g2.life = 40; putOn(g2, "K'rrik, Son of Yawgmoth"); mana(g2, 1, ['B']); const c2 = G.actCost(g2, putOn(g2, 'Homebrew Stone'), { generic: 0, pips: [['B']], x: 0 });
  check('...but with {B} available the mana pays, not the life', c2.pips.length === 1 && !c2._krrikLife);
  const g3 = bare(10); g3.life = 16; putOn(g3, "K'rrik, Son of Yawgmoth"); const c3 = G.actCost(g3, putOn(g3, 'Homebrew Stone'), { generic: 0, pips: [['B']], x: 0 });
  check('...and not below 15 life', c3.pips.length === 1 && !c3._krrikLife);
});

T('timeline culler: cast from the graveyard for its warp cost', () => {
  const g = bare(11); g.life = 40; const cu = yardAdd(g, 'Timeline Culler'); mana(g, 1, ['B']);
  const ev = G.castOne(g);
  const p = onBf(g, 'Timeline Culler');
  check('cast from the graveyard for {B}', !!p && !g.graveyard.includes(cu) && g.floating.length === 0, ev && ev.length);
  check('...and 2 life', g.life === 38, g.life);
  check('...it is exiled at the end step and can be cast again later (warp)', !!p && p.warped === true);
  const g2 = bare(12); g2.life = 40; yardAdd(g2, 'Timeline Culler'); mana(g2, 3, ['G']); G.castOne(g2);
  check('no {B}: it is not cast', !onBf(g2, 'Timeline Culler'));
  const g3 = bare(13); g3.life = 6; yardAdd(g3, 'Timeline Culler'); mana(g3, 1, ['B']); G.castOne(g3);
  check('too little life to pay: it is not cast', !onBf(g3, 'Timeline Culler') && g3.life === 6);
});

T('malakir rebirth: death return, 2 life', () => {
  const g = bare(14); g.life = 40; const gi = putOn(g, 'Homebrew Giant'); const m = inst(g, 'Malakir Rebirth // Malakir Mire'); g.hand = [m]; mana(g, 2);
  G.castCard(g, m, true);
  check('you lose 2 life', g.life === 38, g.life);
  check('the creature has the death return until end of turn', !!(gi.deathReturn && gi.deathReturn.turn === g.turn), JSON.stringify(gi.deathReturn));
  const ev = []; G.leavePerm(g, gi, ev); G.flushLeaves(g, ev);
  const back = g.battlefield.find(p => p.card.name === 'Homebrew Giant');
  check('when it dies it returns to the battlefield tapped', !!back && back.tapped === true, g.battlefield.map(p => p.card.name).join(','));
});

T('shallow grave: the top creature card', () => {
  const g = bare(15); yardAdd(g, 'Homebrew Giant'); yardAdd(g, 'Grizzly Bears'); yardAdd(g, 'Homebrew Spark');
  const s = inst(g, 'Shallow Grave'); g.hand = [s]; mana(g, 2); G.castCard(g, s, true);
  const bears = onBf(g, 'Grizzly Bears');
  check('the top creature card (Bears, not the Giant below it) returns', !!bears && !onBf(g, 'Homebrew Giant') && g.graveyard.some(i => i.card.name === 'Homebrew Giant'));
  check('...with haste', !!bears && !bears.sick && G.hasKw(g, bears, 'haste'));
  check('...exiled at the beginning of the next end step', !!bears && bears.exileEnd === true);
  const e = bare(16); yardAdd(e, 'Homebrew Spark'); const s2 = inst(e, 'Shallow Grave'); e.hand = [s2]; mana(e, 2); G.castCard(e, s2, true);
  check('no creature card in the graveyard: nothing returns', !e.battlefield.length);
  const w = bare(17); yardAdd(w, 'Homebrew Giant'); const s3 = inst(w, 'Shallow Grave'); w.hand = [s3]; mana(w, 2);
  const lands = w.battlefield.length; G.castOne(w);
  check('the autopilot casts it for a creature worth a haste attack', !!onBf(w, 'Homebrew Giant') || w.battlefield.length > lands);
});

T('activated sleeper: a copy of a creature that died this turn', () => {
  const g = bare(18); const gi = putOn(g, 'Homebrew Giant'); G.leavePerm(g, gi, []); G.flushLeaves(g, []);
  check('the dead creature card is in the graveyard', g.graveyard.some(i => i.card.name === 'Homebrew Giant'));
  const sl = inst(g, 'Activated Sleeper'); g.hand = [sl]; mana(g, 3); G.castCard(g, sl, true);
  const p = g.battlefield.find(q => q.copyOf === 'Homebrew Giant');
  check('it enters as a copy of it (a 5/5 Giant)', !!p && G.powerOf(g, p) === 5, p ? G.powerOf(g, p) : 'no copy');
  check("...which is a Phyrexian in addition to its other types", !!p && (p.addTypes || []).includes('Phyrexian'));
  const e = bare(19); const gi2 = putOn(e, 'Homebrew Giant'); G.leavePerm(e, gi2, []); G.flushLeaves(e, []); e.seq = (e.seq || 0) + 1;
  const sl2 = inst(e, 'Activated Sleeper'); e.hand = [sl2]; mana(e, 3); G.castOne(e);
  check('a creature that died on an earlier turn is not a legal copy: the autopilot does not cast it', !e.battlefield.some(q => q.card.name === 'Activated Sleeper' || q.copyOf));
  const f = bare(20); f.graveyard.push(inst(f, 'Homebrew Giant')); const sl3 = inst(f, 'Activated Sleeper'); f.hand = [sl3]; mana(f, 3); G.castOne(f);
  check('a creature card that was never on the battlefield (discarded) is not a legal copy', !f.battlefield.some(q => q.copyOf));
});

T('demonic counsel: a Demon, any card with delirium', () => {
  const g = bare(21); g.library = [inst(g, 'Homebrew Prize'), inst(g, 'Homebrew Demon')]; const dc = inst(g, 'Demonic Counsel'); g.hand = [dc]; mana(g, 2); G.castCard(g, dc, true);
  check('without delirium it finds the Demon card (not any card)', g.hand.some(i => i.card.name === 'Homebrew Demon') && !g.hand.some(i => i.card.name === 'Homebrew Prize'), g.hand.map(i => i.card.name).join(','));
  const e = bare(22); e.library = [inst(e, 'Homebrew Prize')]; const dc2 = inst(e, 'Demonic Counsel'); e.hand = [dc2]; mana(e, 2); G.castCard(e, dc2, true);
  check('...with no Demon in the library it finds nothing', !e.hand.some(i => i.card.name === 'Homebrew Prize'));
  const d = bare(23); d.library = [inst(d, 'Homebrew Prize')]; ['Homebrew Giant', 'Homebrew Spark', 'Homebrew Stone', 'Homebrew Aura'].forEach(n => yardAdd(d, n));
  const dc3 = inst(d, 'Demonic Counsel'); d.hand = [dc3]; mana(d, 2); G.castCard(d, dc3, true);
  check('with delirium (creature, sorcery, artifact, enchantment) it searches for any card', d.hand.some(i => i.card.name === 'Homebrew Prize'), d.hand.map(i => i.card.name).join(','));
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
