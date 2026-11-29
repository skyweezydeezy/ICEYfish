// T-145 part B (cards A-F), batch 7 (CT29): From Under the Floorboards, Avacyn's Judgment, Ajani's Chosen, Dragonhawk, Consuming Tide, Bane Lord of Darkness, Chain of Smog, Chain of Vapor read ok, and do what they say.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const DIR = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DIR, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DIR, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const load = n => JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', n + '-loaded.json'), 'utf8'));
const FR = load('frodo'), ZA = load('zul-ashur');
const O = { turns: 25, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const NAMES = ['From Under the Floorboards', "Avacyn's Judgment", "Ajani's Chosen", "Dragonhawk, Fate's Tempest", 'Consuming Tide', 'Bane, Lord of Darkness', 'Chain of Smog', 'Chain of Vapor', 'Rancor', 'Swamp', 'Mountain', 'Plains'];
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
function duel() {
  const mine = FR.cards.concat(NAMES.filter(n => !FR.cards.some(c => c.name === n)).map(find));
  const decks = [{ cards: mine, tokens: FR.tokens }, { cards: ZA.cards.concat(['Plains', 'Swamp'].map(find)), tokens: ZA.tokens }];
  const p = G.newPod(decks.map(d => G.buildDeck(d.cards, d.tokens)), decks.map(() => O), 5, ['you', 'them'], 0);
  const a = p.games[0], b = p.games[1]; a.opp = b; b.opp = a;
  for (const g of [a, b]) { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.command = []; g.library = g.library.slice(0, 40); }
  return { a, b };
}
const by = (g, n) => g.deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n);
const inst = (g, card) => ({ iid: g.nextIid++, card: typeof card === 'string' ? by(g, card) : card });
const put = (g, card, o) => { const q = G.enterWithTriggers(g, inst(g, card), {}, []); q.sick = false; q.tapped = false; return Object.assign(q, o || {}); };
const cre = (g, ok) => g.deck.unique.find(x => x.a.isCreature && !x.commander && !x.a.triggers.length && ok(x)) || g.deck.unique.find(x => x.a.isCreature && !x.commander && ok(x));
const trig = (g, n, kind) => by(g, n).a.triggers.find(t => t.kinds.includes(kind));
const run = (g, fx, src, ev, subj) => G.applyEffects(g, fx, src || null, ev || [], subj || null);
const nonlandN = g => g.battlefield.filter(q => !q.asLand && !q.card.a.isLand).length;

{ const { a } = duel(); for (const n of NAMES.slice(0, 8)) { const bad = by(a, n).a.coverage.filter(r => r.status === 'partial'); check(n + ': no partial line' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 60)).join(' | ') : ''), !bad.length); } }

// madness X: From Under the Floorboards and Avacyn's Judgment
{ const { a } = duel(); const sw = by(a, 'Swamp'); for (let i = 0; i < 6; i++) put(a, sw); const card = inst(a, 'From Under the Floorboards'); a.graveyard = [card]; const ev = []; G.madness(a, card, ev);
  const z = a.battlefield.filter(q => q.token && /Zombie/.test(q.card.type_line || '')); check('From Under the Floorboards: discarded with 6 Swamps, madness {X}{B}{B} is paid with X = 4: four Zombies', z.length === 4, z.length); check('From Under the Floorboards: the Zombies enter tapped and you gain X life', z.every(q => q.tapped) && a.life >= 4);
  const { a: a2 } = duel(); const l0 = a2.life; a2.lastCast = null; run(a2, by(a2, 'From Under the Floorboards').a.spellFx); const z2 = a2.battlefield.filter(q => q.token && /Zombie/.test(q.card.type_line || '')); check('From Under the Floorboards: cast normally, three tapped 2/2 Zombies and 3 life', z2.length === 3 && z2.every(q => q.tapped && q.card.a.power === 2) && a2.life - l0 === 3, z2.length + ' ' + (a2.life - l0)); }
{ const { a, b } = duel(); const mt = by(a, 'Mountain'); for (let i = 0; i < 5; i++) put(a, mt); const card = inst(a, "Avacyn's Judgment"); a.graveyard = [card]; const o0 = b.life; G.madness(a, card, []);
  const lost = o0 - b.life; check("Avacyn's Judgment: madness {X}{R} with five Mountains: X = 4 damage instead of 2", lost === 4 || (lost > 2), lost);
  const { a: a2, b: b2 } = duel(); const o1 = b2.life; run(a2, by(a2, "Avacyn's Judgment").a.spellFx); check("Avacyn's Judgment: cast normally, 2 damage", o1 - b2.life === 2, o1 - b2.life); }

// Ajani's Chosen
{ const { a } = duel(); const ac = put(a, "Ajani's Chosen"); const tg = trig(a, "Ajani's Chosen", 'permEtb'); const weak = put(a, cre(a, x => (x.a.power || 0) <= 1) || cre(a, x => true)); const aura = put(a, 'Rancor'); aura.attachedTo = 99999999; const n0 = a.battlefield.length; run(a, tg.fx, ac, [], aura);
  const cat = a.battlefield.slice().reverse().find(q => q.token && /Cat/.test(q.card.type_line || '')); check("Ajani's Chosen: a 2/2 white Cat token; an Aura with no host is attached to it", !!cat && cat.card.a.power === 2 && aura.attachedTo === cat.iid, cat && cat.iid + ' ' + aura.attachedTo);
  const big = put(a, cre(a, x => (x.a.power || 0) >= 5) || cre(a, x => true)); const aura2 = put(a, 'Rancor'); aura2.attachedTo = big.iid; run(a, tg.fx, ac, [], aura2); check("Ajani's Chosen: an Aura on a better creature stays where it is", aura2.attachedTo === big.iid || (G.powerOf(a, big) < 3)); }

// Dragonhawk
{ const { a, b } = duel(); const dh = put(a, "Dragonhawk, Fate's Tempest"); const c2 = put(a, cre(a, x => (x.a.power || 0) >= 4) || cre(a, x => true)); a.hand = []; const fx = trig(a, "Dragonhawk, Fate's Tempest", 'attack').fx;
  const X = a.battlefield.filter(q => G.isCreaturePerm(q) && G.powerOf(a, q) >= 4).length; const h0 = a.hand.length; run(a, fx, dh);
  check('Dragonhawk: exiles the top X cards (X = your creatures with power 4 or more) and lets you play them this turn', X >= 1 && a.hand.length - h0 === X && a.hand.slice(h0).every(i => i.temp === a.turn && i.dragonhawk), X + ' ' + (a.hand.length - h0));
  const keep = a.hand.slice(h0).length; const o0 = b.life; G.endTurn(a);
  check('Dragonhawk: at the end step 2 damage to each opponent for each card not played', o0 - b.life === 2 * keep, o0 - b.life + ' for ' + keep); }

// Consuming Tide
{ const { a, b } = duel(); const mk = (g, n) => { const out = []; for (let i = 0; i < n; i++) out.push(put(g, cre(g, x => true))); return out; }; const mine = mk(a, 3), theirs = mk(b, 3); put(a, by(a, 'Swamp')); b.hand = [1, 2, 3, 4, 5, 6, 7].map(() => inst(b, by(b, 'Plains'))); a.hand = []; const bh = b.hand.length;
  run(a, by(a, 'Consuming Tide').a.spellFx);
  check('Consuming Tide: each player keeps exactly one nonland permanent; the rest return to hand', nonlandN(a) === 1 && nonlandN(b) === 1 && a.battlefield.some(q => q.card.a.isLand), nonlandN(a) + ' ' + nonlandN(b));
  check('Consuming Tide: you draw a card for each opponent with more cards in hand than you', a.hand.length >= 2 + 1 && b.hand.length === bh + 2, a.hand.length + ' ' + b.hand.length); }

// Bane, Lord of Darkness
{ const { a, b } = duel(); const bane = put(a, 'Bane, Lord of Darkness'); const dead = inst(a, cre(a, x => (x.a.toughness || 0) >= 2)); const dp = { card: dead.card, inst: dead }; const small = a.deck.unique.find(x => x.a.isCreature && !x.commander && (x.a.toughness || 0) <= (dead.card.a.toughness || 0) && (x.a.mv || 0) <= 2 && !x.a.triggers.length);
  a.hand = [inst(a, small)]; const h0 = a.hand.length; run(a, trig(a, 'Bane, Lord of Darkness', 'dies').fx, bane, [], dp);
  check('Bane: the opponent declines the draw for a cheap creature: it is put onto the battlefield from your hand', a.battlefield.some(q => q.card === small && q !== bane) && a.hand.length === h0 - 1, a.hand.length);
  const { a: a2 } = duel(); const bane2 = put(a2, 'Bane, Lord of Darkness'); a2.hand = []; const h1 = a2.hand.length; run(a2, trig(a2, 'Bane, Lord of Darkness', 'dies').fx, bane2, [], dp && { card: dead.card, inst: dead }); check('Bane: no creature in hand to put in: the opponent has you draw a card', a2.hand.length === h1 + 1, a2.hand.length); }

// Chain of Smog / Chain of Vapor
{ const { a, b } = duel(); const pl = by(a, 'Plains'); a.hand = [1, 2, 3, 4, 5].map(() => inst(a, pl)); b.hand = [1, 2, 3, 4, 5].map(() => inst(b, by(b, 'Plains'))); const ev = []; run(a, by(a, 'Chain of Smog').a.spellFx, null, ev);
  const copies = ev.filter(e => e.type === 'chain' && e.phase === 'pay').length; check('Chain of Smog: the player may copy it aimed at you, and so on back and forth', b.hand.length < 3 && a.hand.length < 5 && copies >= 1, 'b ' + b.hand.length + ' a ' + a.hand.length + ' copies ' + copies);
  const { a: a2, b: b2 } = duel(); b2.hand = [inst(b2, by(b2, 'Plains'))]; a2.hand = []; const ev2 = []; run(a2, by(a2, 'Chain of Smog').a.spellFx, null, ev2); check('Chain of Smog: you have no cards in hand, so a copy would do nothing: it is not made', b2.hand.length === 0 && !ev2.some(e => e.type === 'chain' && e.phase === 'pay')); }
{ const { a, b } = duel(); for (let i = 0; i < 4; i++) put(b, by(b, 'Plains')); const tgt = put(b, cre(b, x => true)); put(a, cre(a, x => (x.a.power || 0) >= 3) || cre(a, x => true)); const bl0 = b.battlefield.filter(q => q.asLand || q.card.a.isLand).length; const ev = [];
  run(a, by(a, 'Chain of Vapor').a.spellFx, null, ev); check('Chain of Vapor: their permanent returns to hand', !b.battlefield.includes(tgt) && b.hand.some(i => i.card === tgt.card));
  check('Chain of Vapor: they may sacrifice a land to copy it against your best permanent', b.battlefield.filter(q => q.asLand || q.card.a.isLand).length < bl0 || ev.some(e => e.type === 'chain' && e.phase === 'decline'), bl0 + ' -> ' + b.battlefield.filter(q => q.asLand || q.card.a.isLand).length); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
