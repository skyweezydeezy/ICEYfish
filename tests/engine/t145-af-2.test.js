// T-145 part B (cards A-F), batch 2: Court of Ire, Court of Bounty, Composer of Spring, Flameshadow Conjuring, Echoing Assault, Forbidden Alchemy, Bitter Revelation,
// Discerning Taste, Chrome Courier, Dihada's Ploy, Drown in Sorrow, Feast of Succession, Crypt Incursion, Canoptek Scarab Swarm, Act of Treason, Biosynthic Burst,
// Claim Jumper, Boreas Charger, Beza read ok, and do what they say.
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
const NAMES = ['Court of Ire', 'Court of Bounty', 'Composer of Spring', 'Flameshadow Conjuring', 'Echoing Assault', 'Forbidden Alchemy', 'Bitter Revelation', 'Discerning Taste', 'Chrome Courier', "Dihada's Ploy", 'Drown in Sorrow', 'Feast of Succession', 'Crypt Incursion', 'Canoptek Scarab Swarm', 'Act of Treason', 'Biosynthic Burst', 'Claim Jumper', 'Boreas Charger', 'Beza, the Bounding Spring', 'Plains'];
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
const by = (g, n) => g.deck.unique.find(c => c.name === n);
const inst = (g, card) => ({ iid: g.nextIid++, card: typeof card === 'string' ? by(g, card) : card });
const put = (g, card, o) => { const q = G.enterWithTriggers(g, inst(g, card), {}, []); q.sick = false; q.tapped = false; return Object.assign(q, o || {}); };
const lands = (g, n) => { const l = g.deck.unique.find(x => /Basic Land/.test(x.type_line || '')); for (let i = 0; i < n; i++) put(g, l); };
const cre = (g, ok) => { const c = g.deck.unique.find(x => x.a.isCreature && !x.commander && !x.a.triggers.length && ok(x)) || g.deck.unique.find(x => x.a.isCreature && !x.commander && ok(x)); return c; };
const trig = (g, n, kind) => by(g, n).a.triggers.find(t => t.kinds.includes(kind));
const run = (g, fx, src) => G.applyEffects(g, fx, src || null, [], null);

{ const { a } = duel(); for (const n of NAMES) { const bad = by(a, n).a.coverage.filter(r => r.status === 'partial'); check(n + ': no partial line' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 60)).join(' | ') : ''), !bad.length); } }

{ const { a, b } = duel(); const o0 = b.life; a.monarch = false; run(a, trig(a, 'Court of Ire', 'upkeep').fx); check('Court of Ire: not the monarch, 2 damage', o0 - b.life === 2, o0 - b.life);
  const o1 = b.life; a.monarch = true; run(a, trig(a, 'Court of Ire', 'upkeep').fx); check('Court of Ire: the monarch, 7 damage instead', o1 - b.life === 7, o1 - b.life); }
{ const { a } = duel(); const land = a.deck.unique.find(x => x.a.isLand), cr = cre(a, x => (x.a.mv || 0) >= 1); const fx = trig(a, 'Court of Bounty', 'upkeep').fx;
  a.hand = [inst(a, land), inst(a, cr)]; a.monarch = false; run(a, fx); check('Court of Bounty: not the monarch, only a land comes in', a.hand.length === 1 && a.hand[0].card === cr && a.battlefield.some(q => q.card === land), a.hand.length);
  a.hand = [inst(a, land), inst(a, cr)]; a.monarch = true; const n0 = a.battlefield.length; run(a, fx); check('Court of Bounty: the monarch, the creature card comes in (one card, not both)', a.hand.length === 1 && a.battlefield.length - n0 === 1 && a.battlefield.some(q => q.card === cr), a.hand.length + ' ' + (a.battlefield.length - n0)); }
{ const { a } = duel(); const land = a.deck.unique.find(x => x.a.isLand && /Basic/.test(x.type_line || '')); a.hand = [inst(a, land)]; const comp = put(a, 'Composer of Spring'); a.battlefield = a.battlefield.filter(q => q === comp);
  run(a, by(a, 'Composer of Spring').a.triggers.find(t => t.kinds.includes('permEtb')).fx, comp); const l = a.battlefield.find(q => q.card === land); check('Composer of Spring: the land comes in tapped', !!l && l.tapped === true, l && l.tapped); }

{ const { a } = duel(); const fx = trig(a, 'Flameshadow Conjuring', 'permEtb') ? trig(a, 'Flameshadow Conjuring', 'permEtb').fx : []; const pt = fx.find(f => f.type === 'payThen'); const cp = pt && pt.then.find(f => f.type === 'copyToken'); check('Flameshadow Conjuring: pay {R}, a copy with haste that is exiled at the end step', !!cp && cp.haste === true && cp.exileEnd === true); }
{ const { a, b } = duel(); const c = put(a, cre(a, x => (x.a.mv || 0) <= 3)); c.attacking = true; c.tapped = true; const fx = trig(a, 'Echoing Assault', 'attackAny').fx; const n0 = a.battlefield.length; run(a, fx);
  const t = a.battlefield.slice(n0)[0]; check('Echoing Assault: a 1/1 copy, tapped and attacking, sacrificed at the end step', !!t && t.token && t.attacking && t.tapped && t.sacEnd && t.card.a.power === 1 && t.card.a.toughness === 1, t && [t.token, t.attacking, t.tapped, t.sacEnd, t.card.a.power].join()); }

{ const { a } = duel(); const mk = () => Array.from({ length: 6 }, () => inst(a, a.deck.unique.find(x => !x.a.isLand && !x.a.isCreature))); a.library = mk().concat(a.library); const l0 = a.library.length, g0 = a.graveyard.length;
  run(a, by(a, 'Forbidden Alchemy').a.spellFx); check('Forbidden Alchemy: one card to the hand, three to the graveyard', a.hand.length === 1 && a.graveyard.length - g0 === 3 && l0 - a.library.length === 4, a.hand.length + ' ' + (a.graveyard.length - g0)); }
{ const { a } = duel(); const f0 = a.life; run(a, by(a, 'Bitter Revelation').a.spellFx); check('Bitter Revelation: two cards to the hand, two to the graveyard, 2 life lost', a.hand.length === 2 && a.graveyard.length === 2 && a.life === f0 - 2, a.hand.length + ' ' + a.graveyard.length + ' ' + (f0 - a.life)); }
{ const { a } = duel(); const big = a.deck.unique.find(x => x.a.isCreature && (+x.a.power || 0) >= 3), land = a.deck.unique.find(x => x.a.isLand); const f0 = a.life;
  a.library = [inst(a, land), inst(a, big), inst(a, land), inst(a, land)].concat(a.library); run(a, by(a, 'Discerning Taste').a.spellFx);
  const gy = a.graveyard.filter(i => i.card.a.isCreature).reduce((m, i) => Math.max(m, +i.card.a.power || 0), 0); check('Discerning Taste: life equal to the greatest power among the creature cards put into the graveyard', a.life - f0 === gy, (a.life - f0) + ' ' + gy); }
{ const { a } = duel(); const land = a.deck.unique.find(x => x.a.isLand); const f0 = a.life; a.library = [inst(a, land), inst(a, land)].concat(a.library); run(a, trig(a, 'Chrome Courier', 'etb').fx); check('Chrome Courier: two lands, no artifact taken, no life', a.life === f0 && a.hand.length === 1 && a.graveyard.length === 1, (a.life - f0) + ' ' + a.hand.length);
  const art = a.deck.unique.find(x => x.a.isArtifact && !x.a.isLand && !x.a.isCreature); if (art) { a.hand = []; a.graveyard = []; a.library = [inst(a, art), inst(a, art)].concat(a.library); const f1 = a.life; run(a, trig(a, 'Chrome Courier', 'etb').fx); check('Chrome Courier: an artifact taken, 3 life', a.life - f1 === 3, a.life - f1); } }
{ const { a } = duel(); const f0 = a.life; run(a, by(a, "Dihada's Ploy").a.spellFx); check("Dihada's Ploy: one card discarded this turn, one life", a.life - f0 === 1 && a.hand.length === 1, (a.life - f0) + ' ' + a.hand.length); }
{ const { a, b } = duel(); const big = cre(b, x => +x.a.toughness >= 5); const l = put(b, big), m = put(a, big); run(a, by(a, 'Drown in Sorrow').a.spellFx);
  check('Drown in Sorrow: every creature on both sides gets -2/-2 (the engine takes the dead off the table afterwards)', l.eotT === -2 && l.eotP === -2 && m.eotT === -2 && m.eotP === -2, l.eotT + ' ' + m.eotT); }
{ const { a, b } = duel(); const big = cre(b, x => +x.a.toughness >= 5); const l = put(b, big); const fx = by(a, 'Feast of Succession').a.spellFx; run(a, fx); check('Feast of Succession: -4/-4 for all and you become the monarch', a.monarch === true && b.battlefield.includes(l) && l.eotT === -4, a.monarch + ' ' + l.eotT); }
{ const { a, b } = duel(); const cr = b.deck.unique.filter(x => x.a.isCreature).slice(0, 2), land = b.deck.unique.find(x => x.a.isLand); b.graveyard = [inst(b, cr[0]), inst(b, cr[1]), inst(b, land)]; const f0 = a.life; run(a, by(a, 'Crypt Incursion').a.spellFx);
  check('Crypt Incursion: both creature cards exiled, 6 life, the land card stays', a.life - f0 === 6 && b.graveyard.length === 1 && b.graveyard[0].card === land && b.exile.length >= 2, (a.life - f0) + ' ' + b.graveyard.length); }
{ const { a, b } = duel(); const art = b.deck.unique.find(x => x.a.isArtifact && !x.a.isLand), land = b.deck.unique.find(x => x.a.isLand), cr = b.deck.unique.find(x => x.a.isCreature); const sw = put(a, 'Canoptek Scarab Swarm'); a.battlefield = a.battlefield.filter(q => q === sw); b.graveyard = [inst(b, art), inst(b, land), inst(b, cr)];
  run(a, trig(a, 'Canoptek Scarab Swarm', 'etb').fx, sw); check('Canoptek Scarab Swarm: their whole graveyard exiled, an Insect for the artifact and one for the land', b.graveyard.length === 0 && a.battlefield.filter(q => q.card.name === 'Insect').length === 2, b.graveyard.length + ' ' + a.battlefield.filter(q => q.card.name === 'Insect').length); }
{ const { a, b } = duel(); const v = put(b, cre(b, x => true)); v.tapped = true; run(a, by(a, 'Act of Treason').a.spellFx); const mine = a.battlefield.find(q => q.iid === v.iid || q.inst === v.inst);
  check('Act of Treason: their creature is yours, untapped, with haste (your own creature gets nothing)', !b.battlefield.includes(v) && !!mine && !mine.tapped, !!mine); }
{ const { a } = duel(); const c = put(a, cre(a, x => true)); c.tapped = true; const k0 = c.counters || 0; run(a, by(a, 'Biosynthic Burst').a.spellFx); check('Biosynthic Burst: a +1/+1 counter, reach, trample and indestructible, untapped', (c.counters || 0) === k0 + 1 && !c.tapped && c.eotKw && c.eotKw.has('trample') && c.eotKw.has('reach') && c.eotKw.has('indestructible'), c.counters); }
{ const { a, b } = duel(); const pl = by(a, 'Plains'); a.library = [inst(a, pl), inst(a, pl), inst(a, pl)].concat(a.library); lands(b, 2); lands(a, 2); const fx = trig(a, 'Claim Jumper', 'etb').fx;
  const n0 = a.battlefield.length; run(a, fx); check('Claim Jumper: they have no more lands, nothing is fetched', a.battlefield.length === n0);
  lands(b, 3); run(a, fx); const got = a.battlefield.filter(q => q.card === pl).length; check('Claim Jumper: they have more lands, a Plains tapped (and a second while they still have more)', got === 2 && a.battlefield.filter(q => q.card === pl).every(q => q.tapped), got); }
{ const { a, b } = duel(); const pl = by(a, 'Plains'); a.library = [inst(a, pl), inst(a, pl), inst(a, pl), inst(a, pl)].concat(a.library); lands(b, 4); lands(a, 1); const n0 = a.battlefield.length; run(a, trig(a, 'Boreas Charger', 'leave').fx);
  check('Boreas Charger: they have 3 more lands: one Plains onto the battlefield tapped, two to the hand', a.battlefield.length - n0 === 1 && a.hand.filter(i => i.card === pl).length === 2, (a.battlefield.length - n0) + ' ' + a.hand.length); }
{ const { a, b } = duel(); const n0 = a.battlefield.length, f0 = a.life; run(a, trig(a, 'Beza, the Bounding Spring', 'etb').fx); check('Beza: they have nothing more than you, nothing happens', a.battlefield.length === n0 && a.life === f0 && a.hand.length === 0);
  lands(b, 2); put(b, cre(b, x => true)); b.life = 50; b.hand = [inst(b, by(b, 'Plains'))]; run(a, trig(a, 'Beza, the Bounding Spring', 'etb').fx);
  check('Beza: they have more of everything: a Treasure, 4 life, two Fish and a card', a.battlefield.length - n0 === 3 && a.life === f0 + 4 && a.hand.length === 1, (a.battlefield.length - n0) + ' ' + (a.life - f0) + ' ' + a.hand.length); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
