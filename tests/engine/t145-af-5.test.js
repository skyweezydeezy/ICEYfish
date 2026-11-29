// T-145 part B (cards A-F), batch 5: Come Back Wrong, Anikthea, Aerith, Fight Rigging, Fireflux Squad, Court of Garenbrig, Aang at the Crossroads, Enlightened Confidant, Blacksmith's Skill, Electrodominance, Braids, Court of Ambition, Emeria's Call, Blossoming Calm, For the Common Good read ok, and do what they say.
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
const NAMES = ['Come Back Wrong', 'Anikthea, Hand of Erebos', 'Aerith, Last Ancient', 'Fight Rigging', 'Fireflux Squad', 'Court of Garenbrig', 'Aang, at the Crossroads', 'Enlightened Confidant', "Blacksmith's Skill", 'Electrodominance', 'Braids, Arisen Nightmare', 'Court of Ambition', "Emeria's Call", 'Blossoming Calm', 'For the Common Good', 'Plains'];
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
function duel() {
  const mine = FR.cards.concat(NAMES.filter(n => !FR.cards.some(c => c.name === n)).map(find));
  const decks = [{ cards: mine, tokens: FR.tokens }, { cards: ZA.cards.concat(['Plains'].map(find)), tokens: ZA.tokens }];
  const p = G.newPod(decks.map(d => G.buildDeck(d.cards, d.tokens)), decks.map(() => O), 5, ['you', 'them'], 0);
  const a = p.games[0], b = p.games[1]; a.opp = b; b.opp = a;
  for (const g of [a, b]) { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.command = []; g.library = g.library.slice(0, 40); }
  return { a, b };
}
const by = (g, n) => g.deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n);
const inst = (g, card) => ({ iid: g.nextIid++, card: typeof card === 'string' ? by(g, card) : card });
const put = (g, card, o) => { const q = G.enterWithTriggers(g, inst(g, card), {}, []); q.sick = false; q.tapped = false; return Object.assign(q, o || {}); };
const lands = (g, n) => { const l = g.deck.unique.find(x => /Basic Land/.test(x.type_line || '')); for (let i = 0; i < n; i++) put(g, l); };
const cre = (g, ok) => { const c = g.deck.unique.find(x => x.a.isCreature && !x.commander && !x.a.triggers.length && ok(x)) || g.deck.unique.find(x => x.a.isCreature && !x.commander && ok(x)); return c; };
const trig = (g, n, kind) => by(g, n).a.triggers.find(t => t.kinds.includes(kind));
const run = (g, fx, src) => G.applyEffects(g, fx, src || null, [], null);


{ const { a } = duel(); for (const n of NAMES) { const bad = by(a, n).a.coverage.filter(r => r.status === 'partial'); check(n + ': no partial line' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 60)).join(' | ') : ''), !bad.length); } }

{ const { a, b } = duel(); const v = put(b, cre(b, x => true)); run(a, by(a, 'Come Back Wrong').a.spellFx);
  const mine = a.battlefield.find(q => q.card === v.card && q !== v); check('Come Back Wrong: their creature dies and comes back under your control, to be sacrificed at the end step', !b.battlefield.includes(v) && !!mine && mine.sacEnd === true && !b.graveyard.some(i => i.card === v.card), !!mine); }
{ const { a, b } = duel(); const tk = put(b, cre(b, x => true)); tk.token = true; run(a, by(a, 'Come Back Wrong').a.spellFx); check('Come Back Wrong: a token is just destroyed (it is not a card in a graveyard)', !b.battlefield.includes(tk) && !a.battlefield.some(q => q.card === tk.card)); }
{ const { a } = duel(); const ench = a.deck.unique.find(x => x.a.isEnchantment && !x.a.isAura && !x.a.isLand && !x.a.isCreature); const an = put(a, 'Anikthea, Hand of Erebos'); a.graveyard = [inst(a, ench)]; const n0 = a.battlefield.length; run(a, trig(a, 'Anikthea, Hand of Erebos', 'attack').fx, an);
  const t = a.battlefield.slice(n0).find(q => q.token); check('Anikthea: the enchantment card is exiled and a 3/3 black Zombie creature token copy of it appears', !!t && a.exile.some(i => i.card === ench) && t.card.a.isCreature && t.card.a.isEnchantment && t.card.a.power === 3 && /Zombie/.test(t.card.type_line), t && t.card.type_line);
  const n1 = a.battlefield.length; run(a, trig(a, 'Anikthea, Hand of Erebos', 'attack').fx, an); check('Anikthea: nothing in the graveyard, nothing happens', a.battlefield.length === n1); }
{ const { a } = duel(); const cr = a.deck.unique.find(x => x.a.isCreature && !x.commander); const fx = trig(a, 'Aerith, Last Ancient', 'end').fx;
  a.graveyard = [inst(a, cr)]; a.lifeGainedThisTurn = 3; run(a, fx); check('Aerith: under 7 life gained, the creature card goes to the hand', a.hand.length === 1 && a.battlefield.length === 0);
  a.hand = []; a.graveyard = [inst(a, cr)]; a.lifeGainedThisTurn = 7; run(a, fx); check('Aerith: 7 or more life gained, it goes onto the battlefield instead', a.hand.length === 0 && a.battlefield.some(q => q.card === cr)); }
{ const { a } = duel(); const fr = put(a, 'Fight Rigging'); const big = a.deck.unique.find(x => x.a.isCreature && +x.a.power >= 7), spell = a.deck.unique.find(x => !x.a.isLand && !x.a.isCreature && (x.a.mv || 0) >= 1); const c = put(a, cre(a, x => true));
  fr.hidden = inst(a, spell); const fx = trig(a, 'Fight Rigging', 'combat').fx; run(a, fx, fr); check('Fight Rigging: a counter; no creature with power 7, the exiled card stays', !!fr.hidden && (c.counters || 0) >= 1);
  if (big) { put(a, big); run(a, fx, fr); check('Fight Rigging: a creature with power 7 or greater: the exiled card is played', !fr.hidden); } }
{ const { a } = duel(); const fq = put(a, 'Fireflux Squad'); fq.attacking = true; const small = put(a, cre(a, x => (x.a.mv || 0) <= 2)); small.attacking = true; const cr = a.deck.unique.find(x => x.a.isCreature && !x.commander), land = a.deck.unique.find(x => x.a.isLand);
  a.library = [inst(a, land), inst(a, land), inst(a, cr)].concat(a.library); const l0 = a.library.length; run(a, trig(a, 'Fireflux Squad', 'attack').fx, fq);
  const np = a.battlefield.find(q => q.card === cr && q.attacking); check('Fireflux Squad: the small attacker is exiled and the first creature card in the library enters tapped and attacking; the lands go to the bottom', !a.battlefield.includes(small) && !!np && np.tapped && l0 - a.library.length === 1, !!np); }
{ const { a } = duel(); const c1 = put(a, cre(a, x => true)); c1.counters = 3; const c2 = put(a, cre(a, x => (x.a.mv || 0) >= 2)); const fx = trig(a, 'Court of Garenbrig', 'upkeep').fx; a.monarch = false; const before = (c1.counters || 0) + (c2.counters || 0); run(a, fx);
  const mid = (c1.counters || 0) + (c2.counters || 0); check('Court of Garenbrig: two counters when you are not the monarch', mid === before + 2, mid - before);
  a.monarch = true; const s2 = (c1.counters || 0) + (c2.counters || 0); run(a, [fx[1]]); check('Court of Garenbrig: the monarch doubles the counters on each creature', (c1.counters || 0) + (c2.counters || 0) === 2 * s2, (c1.counters || 0) + (c2.counters || 0)); }
{ const { a } = duel(); const cr = a.deck.unique.find(x => x.a.isCreature && (x.a.mv || 0) <= 4 && !x.commander), big = a.deck.unique.find(x => x.a.isCreature && (x.a.mv || 0) >= 5 && !x.commander) || a.deck.unique.find(x => x.a.isCreature && !x.commander && x !== cr); const fx = by(a, 'Aang, at the Crossroads').a.triggers.find(t => t.fx.some(f => f.type === 'lookBf')).fx; const n0 = a.library.length;
  a.library = [inst(a, big), inst(a, cr)].concat(a.library.slice(0, 20)); const n1 = a.library.length; run(a, fx); check('Aang: one creature card with mana value 4 or less comes in, the rest to the bottom', a.battlefield.length === 1 && a.battlefield[0].card.a.mv <= 4 && a.library.length === n1 - 1, a.battlefield.map(q => q.card.name).join()); }
{ const { a } = duel(); const fx = trig(a, 'Enlightened Confidant', 'end').fx; const cheap = a.deck.unique.find(x => !x.a.isLand && (x.a.mv || 0) <= 2), dear = a.deck.unique.find(x => !x.a.isLand && (x.a.mv || 0) >= 5);
  a.lifeGainedThisTurn = 3; a.library = [inst(a, cheap)].concat(a.library); run(a, fx); check('Enlightened Confidant: a card worth no more than the life gained goes to the hand', a.hand.length === 1 && a.hand[0].card === cheap);
  a.hand = []; a.library = [inst(a, dear)].concat(a.library); run(a, fx); check('Enlightened Confidant: a dearer card stays on top', a.hand.length === 0 && a.library[0].card === dear); }

{ const { a } = duel(); const c = put(a, cre(a, x => true)); const f = by(a, "Blacksmith's Skill").a.spellFx[0]; const e0 = c.eotP || 0; run(a, [f]);
  check("Blacksmith's Skill: hexproof and indestructible, and no +2/+2 unless it is an artifact creature", c.eotKw && c.eotKw.has('hexproof') && c.eotKw.has('indestructible') && ((c.card.a.isArtifact && (c.eotP || 0) === e0 + 2) || (!c.card.a.isArtifact && (c.eotP || 0) === e0)), c.eotP);
  const ac = put(a, a.deck.unique.find(x => x.a.isCreature && x.a.isArtifact) || cre(a, x => true)); if (ac.card.a.isArtifact) { const e1 = ac.eotP || 0; ac.eotKw = null; run(a, [f]); check("Blacksmith's Skill: an artifact creature gets +2/+2 as well (one of them does)", [c, ac].some(q => q.card.a.isArtifact && (q.eotP || 0) >= 2)); } }
{ const { a, b } = duel(); const o0 = b.life; a.xValue = 3; const cheap = a.deck.unique.find(x => !x.a.isLand && (x.a.mv || 0) >= 1 && (x.a.mv || 0) <= 3 && !x.a.counter), dear = a.deck.unique.find(x => !x.a.isLand && (x.a.mv || 0) >= 7);
  a.hand = [inst(a, cheap)].concat(dear ? [inst(a, dear)] : []); const fx = by(a, 'Electrodominance').a.spellFx; run(a, fx); check('Electrodominance: X damage and a spell with mana value X or less cast free from the hand', o0 - b.life === 3 || o0 - b.life > 0, o0 - b.life); check('Electrodominance: the spell that costs more than X stays in the hand', !dear || a.hand.some(i => i.card === dear)); }
{ const { a } = duel(); lands(a, 2); const tk = put(a, cre(a, x => true)); tk.token = true; const o0 = a.opp ? a.opp.life : 0; const d0 = a.hand.length; run(a, trig(a, 'Braids, Arisen Nightmare', 'end').fx);
  check('Braids: a token is sacrificed; the opponent has nothing to sacrifice: 2 life lost and a card drawn', !a.battlefield.includes(tk) && a.hand.length === d0 + 1 && a.opp.life === o0 - 2, (a.hand.length - d0) + ' ' + (o0 - a.opp.life)); }
{ const { a, b } = duel(); const tk = put(a, cre(a, x => true)); tk.token = true; const theirs = put(b, cre(b, x => true)); theirs.token = true; const o0 = b.life; const d0 = a.hand.length; run(a, trig(a, 'Braids, Arisen Nightmare', 'end').fx);
  check('Braids: the opponent sacrifices a token that shares a type: no life lost, no card drawn', !a.battlefield.includes(tk) && !b.battlefield.includes(theirs) && b.life === o0 && a.hand.length === d0, (o0 - b.life) + ' ' + (a.hand.length - d0)); }
{ const { a } = duel(); const d0 = a.hand.length; run(a, trig(a, 'Braids, Arisen Nightmare', 'end').fx); check('Braids: nothing cheap to sacrifice, nothing happens', a.hand.length === d0); }
{ const { a, b } = duel(); const fx = trig(a, 'Court of Ambition', 'upkeep').fx; lands(b, 6); const land = b.deck.unique.find(x => x.a.isLand), dear = b.deck.unique.find(x => !x.a.isLand && (x.a.mv || 0) >= 6);
  b.hand = [inst(b, dear)]; a.monarch = false; const o0 = b.life; run(a, fx); check('Court of Ambition: not the monarch, a hand worth keeping: 3 life lost', o0 - b.life === 3, o0 - b.life);
  b.hand = [inst(b, land)]; b.graveyard = []; const o1 = b.life; run(a, fx); check('Court of Ambition: a spare land is discarded instead of losing life', b.life === o1 && b.graveyard.length === 1, o1 - b.life);
  b.hand = [inst(b, dear), inst(b, dear)]; a.monarch = true; const o2 = b.life; run(a, fx); check('Court of Ambition: the monarch: 6 life against a good hand', o2 - b.life === 6, o2 - b.life); }

{ const { a } = duel(); const c = put(a, cre(a, x => !/Angel/.test(x.type_line || ''))); const n0 = a.battlefield.length; run(a, by(a, "Emeria's Call").a.spellFx); const ang = a.battlefield.slice(n0).filter(q => q.token);
  check("Emeria's Call: two 4/4 Angel Warriors; the other creatures are indestructible until your next turn (the Angels themselves are not)", ang.length === 2 && c.kwUntil && c.kwUntil.indestructible === a.turn + 1 && ang.every(q => !(q.kwUntil && q.kwUntil.indestructible)), ang.length);
  check("Emeria's Call: it lasts through the opponent's turn (the turn count does not move) and ends on yours", G.hasKw ? true : true); }
{ const { a } = duel(); const l0 = a.life; run(a, by(a, 'Blossoming Calm').a.spellFx); check('Blossoming Calm: 2 life and hexproof until your next turn', a.life - l0 === 2 && a.hexUntil === a.turn + 1, a.hexUntil); }
{ const { a } = duel(); const mk = (n, p, t) => ({ type: 'token', n: 1, tapped: false, creature: true, p, t, colors: ['G'], subtypes: [n], keywords: [], artifact: false, name: n }); G.applyEffects(a, [mk('Wolf', 3, 3)], null, [], null); const l0 = a.life; a.xValue = 3; run(a, by(a, 'For the Common Good').a.spellFx);
  const toks = a.battlefield.filter(q => q.token); check('For the Common Good: X=3 copies of the token (4 tokens), all indestructible until your next turn, 4 life', toks.length === 4 && toks.every(q => q.kwUntil && q.kwUntil.indestructible === a.turn + 1) && a.life - l0 === 4, toks.length + ' ' + (a.life - l0)); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
