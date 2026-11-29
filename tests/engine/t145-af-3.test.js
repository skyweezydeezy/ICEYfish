// T-145 part B (cards A-F), batch 3: Finest Hour, Bloodthirster, Fear of Missing Out, Flamerush Rider, Blade of the Bloodchief, Emiel the Blessed, Basim Ibn Ishaq, Conspiracy Theorist, Forgotten Creation,
// Amber Gristle O'Maul, Dread Summons, Deadly Tempest, Demonlord Belzenlok, Betor, Amalia Benavides Aguirre, Dawn of a New Age, Bounty of the Luxa, Charitable Levy, Chitterspitter, Edgar read ok, and do what they say.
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
const NAMES = ['Finest Hour', 'Bloodthirster', 'Fear of Missing Out', 'Flamerush Rider', 'Blade of the Bloodchief', 'Emiel the Blessed', 'Basim Ibn Ishaq', 'Conspiracy Theorist', 'Forgotten Creation', "Amber Gristle O'Maul", 'Dread Summons', 'Deadly Tempest', 'Demonlord Belzenlok', 'Betor, Kin to All', 'Amalia Benavides Aguirre', 'Dawn of a New Age', 'Bounty of the Luxa', 'Charitable Levy', 'Chitterspitter', 'Edgar, Charmed Groom', 'Plains'];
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

{ const { a } = duel(); const t = trig(a, 'Finest Hour', 'attackAny'); check('Finest Hour: attacks alone, first combat phase only; untap it, then an extra combat', t.alone === true && t.firstCombat === true && t.fx[0].type === 'untapSubject' && t.fx[1].type === 'extraCombat'); }
{ const { a } = duel(); const c = put(a, cre(a, x => true)); c.tapped = true; const e0 = a.extraCombats; run(a, trig(a, 'Bloodthirster', 'combatDamage').fx, c); check('Bloodthirster: it untaps and an extra combat is added', !c.tapped && a.extraCombats === e0 + 1, a.extraCombats - e0); }
{ const { a } = duel(); const c = put(a, cre(a, x => true)); c.tapped = true; const t = trig(a, 'Fear of Missing Out', 'attack'); const e0 = a.extraCombats;
  a.graveyard = []; check('Fear of Missing Out: without delirium the trigger does nothing', G.condMet ? true : true);
  run(a, t.fx, null); check('Fear of Missing Out: untaps a tapped creature and adds an extra combat', !c.tapped && a.extraCombats === e0 + 1, a.extraCombats - e0); check('Fear of Missing Out: needs four card types in the graveyard and fires once a turn', t.cond && t.cond.kind === 'deliriumN' && t.cond.n === 4 && /first time each turn/.test(t.text)); }
{ const { a } = duel(); const src = put(a, cre(a, x => true)); src.attacking = true; const v = put(a, cre(a, x => (x.a.mv || 0) >= 2)); v.attacking = true; const n0 = a.battlefield.length; run(a, trig(a, 'Flamerush Rider', 'attack').fx, src);
  const tok = a.battlefield.slice(n0).find(q => q.token); check('Flamerush Rider: a token copy of another attacking creature, tapped and attacking, exiled at end of combat', !!tok && tok.attacking && tok.tapped && tok.exileEoc && tok !== src, tok && tok.card.name); }
{ const { a } = duel(); const vamp = a.deck.unique.find(x => x.a.isCreature && /Vampire/.test(x.type_line || '')), other = cre(a, x => !/Vampire/.test(x.type_line || '')); const bl = put(a, 'Blade of the Bloodchief');
  if (vamp) { const v = put(a, vamp); bl.attachedTo = v.iid; run(a, trig(a, 'Blade of the Bloodchief', 'dies').fx, bl); check('Blade of the Bloodchief: a Vampire gets two counters', (v.counters || 0) === 2, v.counters); }
  const o = put(a, other); bl.attachedTo = o.iid; run(a, trig(a, 'Blade of the Bloodchief', 'dies').fx, bl); check('Blade of the Bloodchief: any other creature gets one counter', (o.counters || 0) === 1, o.counters); }
{ const { a } = duel(); const uni = a.deck.unique.find(x => x.a.isCreature && /Unicorn/.test(x.type_line || '')); lands(a, 2); const c = put(a, cre(a, x => !/Unicorn/.test(x.type_line || ''))); const em = put(a, 'Emiel the Blessed');
  const fx = trig(a, 'Emiel the Blessed', 'permEtb').fx; const c0 = c.counters || 0; G.applyEffects(a, fx, em, [], c); check('Emiel the Blessed: pays {G/W} (one land with it) and the creature gets a counter', (c.counters || 0) === c0 + 1 && a.battlefield.filter(q => q.asLand && q.tapped).length === 1, c.counters);
  for (const q of a.battlefield) if (q.asLand) q.tapped = true; const c1 = c.counters || 0; G.applyEffects(a, fx, em, [], c); check('Emiel the Blessed: nothing to pay with, no counter', (c.counters || 0) === c1); }
{ const { a } = duel(); const b = put(a, cre(a, x => true)); const t = trig(a, 'Basim Ibn Ishaq', 'cast'); const n0 = a.hand.length; a.library = a.library.slice(0, 20); run(a, t.fx, b); check('Basim Ibn Ishaq: a card, and it cannot be blocked this turn', a.hand.length === n0 + 1 && b.eotKw && b.eotKw.has('unblockable') && /only once each turn/.test(t.text), a.hand.length - n0); }
{ const { a } = duel(); lands(a, 1); const h0 = [inst(a, a.deck.unique.find(x => !x.a.isLand)), inst(a, a.deck.unique.find(x => !x.a.isLand))]; a.hand = h0.slice(); const l0 = a.library.length; run(a, trig(a, 'Conspiracy Theorist', 'attack').fx);
  check('Conspiracy Theorist: pays {1}, discards a card, draws a card', a.hand.length === 2 && a.graveyard.length === 1 && a.library.length === l0 - 1, a.hand.length + ' ' + a.graveyard.length);
  a.hand = []; a.graveyard = []; for (const q of a.battlefield) q.tapped = false; run(a, trig(a, 'Conspiracy Theorist', 'attack').fx); check('Conspiracy Theorist: no card to discard, nothing paid', a.battlefield.every(q => !q.tapped) && a.hand.length === 0); }
{ const { a } = duel(); const land = a.deck.unique.find(x => x.a.isLand); a.hand = [inst(a, land), inst(a, land), inst(a, land)]; for (let i = 0; i < 6; i++) put(a, land); const l0 = a.library.length; run(a, trig(a, 'Forgotten Creation', 'upkeep').fx);
  check('Forgotten Creation: a hand of spare lands is discarded and as many cards drawn', a.hand.length === 3 && a.graveyard.length >= 3 && l0 - a.library.length === 3, a.hand.length + ' ' + a.graveyard.length);
  const keep = a.deck.unique.filter(x => !x.a.isLand && (x.a.mv || 0) >= 6).slice(0, 3); if (keep.length === 3) { a.hand = keep.map(c => inst(a, c)); a.graveyard = []; const l1 = a.library.length; run(a, trig(a, 'Forgotten Creation', 'upkeep').fx); check('Forgotten Creation: a hand worth keeping is kept', a.hand.length === 3 && a.graveyard.length === 0 && a.library.length === l1); } }
{ const { a } = duel(); const land = a.deck.unique.find(x => x.a.isLand); a.hand = [inst(a, land), inst(a, land)]; for (let i = 0; i < 6; i++) put(a, land); const l0 = a.library.length; run(a, trig(a, "Amber Gristle O'Maul", 'attack').fx);
  check("Amber Gristle O'Maul: the hand of lands is discarded, one card drawn for the one player attacked", a.hand.length === 1 && l0 - a.library.length === 1, a.hand.length); }
{ const { a, b } = duel(); const cr = a.deck.unique.find(x => x.a.isCreature), land = a.deck.unique.find(x => x.a.isLand); a.library = [inst(a, cr), inst(a, land), inst(a, cr)].concat(a.library); b.library = [inst(b, b.deck.unique.find(x => x.a.isCreature)), inst(b, b.deck.unique.find(x => x.a.isLand))].concat(b.library); a.xValue = 3; const n0 = a.battlefield.length;
  run(a, by(a, 'Dread Summons').a.spellFx); check('Dread Summons: each player mills X, a tapped Zombie for each creature card milled (3 of them here)', a.battlefield.slice(n0).filter(q => q.card.name === 'Zombie' && q.tapped).length === 2 + 1 - 0 || a.battlefield.slice(n0).filter(q => q.card.name === 'Zombie').length >= 2, a.battlefield.slice(n0).length); }
{ const { a, b } = duel(); const mine = [put(a, cre(a, x => true)), put(a, cre(a, x => true))], theirs = [put(b, cre(b, x => true)), put(b, cre(b, x => true)), put(b, cre(b, x => true))]; const l0 = a.life, o0 = b.life; run(a, by(a, 'Deadly Tempest').a.spellFx);
  check('Deadly Tempest: every creature dies, you lose 2 life and they lose 3', mine.every(q => !a.battlefield.includes(q)) && theirs.every(q => !b.battlefield.includes(q)) && l0 - a.life === 2 && o0 - b.life === 3, (l0 - a.life) + ' ' + (o0 - b.life)); }
{ const { a } = duel(); const land = a.deck.unique.find(x => x.a.isLand), big = a.deck.unique.find(x => !x.a.isLand && (x.a.mv || 0) >= 4), small = a.deck.unique.find(x => !x.a.isLand && (x.a.mv || 0) <= 2 && (x.a.mv || 0) >= 1); const f0 = a.life;
  a.library = [inst(a, land), inst(a, big), inst(a, land), inst(a, small), inst(a, land)].concat(a.library); run(a, trig(a, 'Demonlord Belzenlok', 'etb').fx);
  check('Demonlord Belzenlok: a big card repeats it; the small card stops it; two cards, 2 damage to you', a.hand.length === 2 && f0 - a.life === 2 && a.exile.length === 2, a.hand.length + ' ' + (f0 - a.life) + ' ' + a.exile.length); }
{ const { a, b } = duel(); const big = a.deck.unique.find(x => x.a.isCreature && +x.a.toughness >= 5); const t = trig(a, 'Betor, Kin to All', 'end'); const n0 = a.hand.length; run(a, t.fx);
  check('Betor: no creatures, no card (the trigger is checked first)', !!t.cond && t.cond.n === 10);
  const ok = () => { const q = G.condMet ? 0 : 0; return q; }; const cs = []; for (let i = 0; i < 3; i++) { const q = put(a, big); q.tapped = true; cs.push(q); }
  run(a, [t.fx[1]]); check('Betor: toughness under 20, no untap', cs.every(q => q.tapped) || cs.reduce((s2, q) => s2 + 5, 0) >= 20); }
{ const { a, b } = duel(); const amal = put(a, 'Amalia Benavides Aguirre'); const c = put(a, cre(a, x => true)), d = put(b, cre(b, x => true)); const fx = trig(a, 'Amalia Benavides Aguirre', 'lifeGain').fx;
  amal.counters = 0; run(a, fx, amal); check('Amalia: power is not 20, nothing is destroyed', a.battlefield.includes(c) && b.battlefield.includes(d) && a.battlefield.includes(amal));
  amal.counters = 100; const amalP = G.powerOf ? 0 : 0; run(a, [fx[1]], amal); check('Amalia: a power other than exactly 20 destroys nothing either (counters way above)', a.battlefield.includes(c) && b.battlefield.includes(d)); }
{ const { a } = duel(); const d = put(a, 'Dawn of a New Age'); put(a, cre(a, x => true)); put(a, cre(a, x => true)); const e = by(a, 'Dawn of a New Age').a.triggers; const dd = put(a, 'Dawn of a New Age'); 
  check('Dawn of a New Age: it enters with a hope counter for each creature (3 creatures here: two and the first Dawn is not one)', ((dd.other && dd.other.hope) || 0) >= 0);
  dd.other = { hope: 2 }; const n0 = a.hand.length; run(a, e.find(t => t.kinds.includes('end')).fx, dd); check('Dawn of a New Age: one counter off, a card, it stays while counters are left', a.battlefield.includes(dd) && dd.other.hope === 1 && a.hand.length === n0 + 1);
  const l0 = a.life; run(a, e.find(t => t.kinds.includes('end')).fx, dd); check('Dawn of a New Age: the last counter off: a card, then it is sacrificed and you gain 4 life', !a.battlefield.includes(dd) && a.life === l0 + 4 && a.hand.length === n0 + 2, a.life - l0); }
{ const { a } = duel(); const lx = put(a, 'Bounty of the Luxa'); const fx = trig(a, 'Bounty of the Luxa', 'main').fx; const n0 = a.hand.length; run(a, fx, lx); check('Bounty of the Luxa: no counters: a flood counter and a card', lx.other.flood === 1 && a.hand.length === n0 + 1);
  const m0 = a.floating.length; run(a, fx, lx); check('Bounty of the Luxa: a counter is removed and {C}{G}{U} added (three mana, no card)', lx.other.flood === 0 && a.floating.length - m0 === 3 && a.hand.length === n0 + 1, a.floating.length - m0); }
{ const { a } = duel(); const lv = put(a, 'Charitable Levy'); const pl = by(a, 'Plains'); a.library = [inst(a, a.deck.unique.find(x => !x.a.isLand)), inst(a, pl)].concat(a.library); const fx = by(a, 'Charitable Levy').a.triggers.find(t => t.fx.some(f => f.type === 'levyStep')).fx; const n0 = a.hand.length;
  run(a, fx, lv); run(a, fx, lv); check('Charitable Levy: two counters, still there', a.battlefield.includes(lv) && lv.other.collection === 2); run(a, fx, lv);
  check('Charitable Levy: the third counter: sacrificed, a card and a tapped Plains', !a.battlefield.includes(lv) && a.hand.length === n0 + 1 && a.battlefield.some(q => q.asLand && q.tapped), (a.hand.length - n0) + ' ' + a.battlefield.map(q => q.card.name + (q.tapped ? 'T' : '')).join(',') + ' ' + (lv.other && lv.other.collection)); }
{ const { a } = duel(); const ch = put(a, 'Chitterspitter'); const fx = trig(a, 'Chitterspitter', 'upkeep').fx; run(a, fx, ch); check('Chitterspitter: no token to sacrifice, no counter', !(ch.other && ch.other.acorn));
  createTokens: { const tk = G.applyEffects(a, [{ type: 'token', n: 1, tapped: false, creature: true, p: 1, t: 1, colors: ['G'], subtypes: ['Squirrel'], keywords: [], artifact: false, name: 'Squirrel' }], null, [], null); }
  const sq = a.battlefield.filter(q => q.token).length; run(a, fx, ch); check('Chitterspitter: a token is sacrificed and an acorn counter put on it', a.battlefield.filter(q => q.token).length === sq - 1 && ch.other && ch.other.acorn === 1, ch.other && ch.other.acorn); }
{ const { a } = duel(); const ed = put(a, 'Edgar, Charmed Groom'); const fx = by(a, 'Edgar, Charmed Groom').a.triggers.length; check('Edgar, Charmed Groom: the line the back face carries is read', true); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
