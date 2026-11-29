// T-145 CT34 (cards G-J), batch 2: Gut, Herigast, Goblin Traprunner, Garnet, Heritage Reclamation, Get Lost, Hell to Pay, Highway Robbery, Golbez, Galepowder Mage, Hazel of the Rootbloom, Gandalf, Generous Plunderer.
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const CARDS = ['Gut, True Soul Zealot', 'Herigast, Erupting Nullkite', 'Goblin Traprunner', 'Garnet, Princess of Alexandria', 'Heritage Reclamation', 'Get Lost', 'Hell to Pay', 'Highway Robbery', 'Golbez, Crystal Collector', 'Galepowder Mage', 'Hazel of the Rootbloom', 'Gandalf, Westward Voyager', 'Generous Plunderer'];
const NAMES = CARDS.concat(['Serra Angel', 'Forest', 'Sol Ring', 'Elvish Mystic', 'The Eldest Reborn']);
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 40).concat(NAMES.map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const bare = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const duel = () => { const pod = G.newPod([deck, deck], [O, O], 5, ['you', 'them'], 0); pod.games.forEach(x => { x.turn = 6; x.hand = []; x.battlefield = []; x.graveyard = []; x.exile = []; x.command = []; x.library = x.library.slice(0, 40); }); return pod.games; };
const trig = (n, kind) => by(n).a.triggers.find(t => t.kinds.includes(kind));
for (const n of CARDS) { const bad = by(n).a.coverage.filter(r => r.status === 'partial' && r.unread); check(n + ': no line with an unread sentence', !bad.length, bad.map(r => (r.unread || []).join('|')).join(' ## ')); }
// Gut
{ const t = trig('Gut, True Soul Zealot', 'attackAny'); const g = bare(); const gut = put(g, 'Gut, True Soul Zealot'); const T = G.applyEffects;
  T(g, t.fx, gut, [], null); check('Gut with nothing to sacrifice: no Skeleton (before: a free Skeleton every attack)', !g.battlefield.some(p => p.card.name === 'Skeleton'));
  G.createTokens(g, { type: 'token', n: 1, tapped: false, creature: false, artifact: true, name: 'Treasure' }, 1, [], null); const tr = g.battlefield.find(p => p.card.name === 'Treasure');
  T(g, t.fx, gut, [], null); const sk = g.battlefield.find(p => p.card.name === 'Skeleton');
  check('Gut sacrifices a Treasure (an artifact) and makes a 4/1 menace Skeleton tapped and attacking', sk && !g.battlefield.includes(tr) && sk.tapped && sk.attacking && sk.card.a.power === 4 && sk.card.a.toughness === 1 && t.fx[0].then[0].tok.keywords.includes('menace'), sk && sk.card.a.power + '/' + sk.card.a.toughness); }
// Herigast
{ const t = trig('Herigast, Erupting Nullkite', 'selfcast'); check('Herigast: reads "exile your hand, if you do draw three"', t.fx.length === 1 && t.fx[0].type === 'exileHandDraw');
  const g = bare(); g.hand = [inst(g, 'Forest'), inst(g, 'Forest')]; const lib = g.library.length; G.applyEffects(g, t.fx, null, [], null);
  check('Herigast with two cards in hand: they are exiled and three are drawn', g.hand.length === 3 && g.exile.length === 2 && g.library.length === lib - 3, g.hand.length + ' ' + g.exile.length);
  const h = bare(); h.hand = ['Serra Angel', 'Serra Angel', 'Serra Angel', 'Serra Angel', 'Serra Angel'].map(n => inst(h, n)); G.applyEffects(h, t.fx, null, [], null);
  check('Herigast with five good cards: the autopilot keeps its hand (a "may")', h.hand.length === 5 && !h.exile.length); }
// Goblin Traprunner
{ const t = trig('Goblin Traprunner', 'attack'); check('Goblin Traprunner: three coin flips, a tapped and attacking Goblin for each win (before: one untapped Goblin every attack)', t.fx.length === 1 && t.fx[0].type === 'coinTokens' && t.fx[0].n === 3);
  let tot = 0, runs = 300, minmax = [9, 0]; for (let i = 0; i < runs; i++) { const g = G.newGame(deck, O, 100 + i); g.turn = 6; g.battlefield = []; const tr = put(g, 'Goblin Traprunner'); const before = g.battlefield.length; G.applyEffects(g, t.fx, tr, [], null); const n = g.battlefield.filter(p => p.card.name === 'Goblin').length; tot += n; minmax = [Math.min(minmax[0], n), Math.max(minmax[1], n)]; if (n) { const gb = g.battlefield.find(p => p.card.name === 'Goblin'); if (!(gb.tapped && gb.attacking)) { check('...every token is tapped and attacking', false); } } }
  check('...over 300 attacks: 0 to 3 Goblins, 1.5 on average', minmax[0] === 0 && minmax[1] === 3 && Math.abs(tot / runs - 1.5) < 0.25, (tot / runs).toFixed(2) + ' ' + minmax); }
// Garnet
{ const t = trig('Garnet, Princess of Alexandria', 'attack'); const g = bare(); const ga = put(g, 'Garnet, Princess of Alexandria'); const s1 = put(g, 'The Eldest Reborn'); const s2 = put(g, 'The Eldest Reborn');
  s1.lore = 2; s2.lore = 1; const c0 = ga.counters || 0; G.applyEffects(g, t.fx, ga, [], null);
  check('Garnet removes a lore counter from each Saga and gets a +1/+1 counter for each', s1.lore === 1 && s2.lore === 0 && (ga.counters || 0) - c0 === 2, s1.lore + ' ' + s2.lore + ' ' + ((ga.counters || 0) - c0));
  const h = bare(); const g2 = put(h, 'Garnet, Princess of Alexandria'); G.applyEffects(h, t.fx, g2, [], null); check('Garnet with no Saga: nothing (before: a counter on a random target)', !(g2.counters > 0)); }
// Highway Robbery
{ const sp = by('Highway Robbery').a.spellFx; check('Highway Robbery: a discard-or-sacrifice cost, then draw two (before: two cards for free)', sp.length === 1 && sp[0].type === 'discardOrSacLand' && sp[0].then[0].n === 2);
  const g = bare(); const l0 = g.library.length; G.applyEffects(g, sp, null, [], null); check('...an empty hand and few lands: nothing is paid, nothing drawn', g.library.length === l0 && !g.hand.length);
  const h = bare(); h.hand = [inst(h, 'Elvish Mystic')]; const m = h.library.length; G.applyEffects(h, sp, null, [], null);
  check('...with a card to spare: it is discarded and two cards are drawn', h.library.length === m - 2 && h.graveyard.some(i => i.card.name === 'Elvish Mystic') && h.hand.length === 2, h.hand.length);
  const k = bare(); for (let i = 0; i < 6; i++) put(k, 'Forest'); const n = k.library.length; G.applyEffects(k, sp, null, [], null);
  check('...with no spare card but six lands: a land is sacrificed for two cards', k.library.length === n - 2 && k.battlefield.filter(p => p.asLand).length === 5, k.battlefield.length); }
// Golbez
{ const t = trig('Golbez, Crystal Collector', 'end'); check('Golbez: needs four artifacts (before: it returned a card every end step)', t.cond && t.cond.kind === 'control' && t.cond.min === 4 && t.fx[0].drainPowArt === 8);
  const g = bare(); g.graveyard.push(inst(g, 'Serra Angel')); const run = () => { const ev = []; if (G.condMet ? G.condMet(g, t.cond, null) : true) G.applyEffects(g, t.fx, null, ev, null); };
  const mk = (g0, k) => { for (let i = 0; i < k; i++) G.createTokens(g0, { type: 'token', n: 1, tapped: false, creature: false, artifact: true, name: 'Treasure' }, 1, [], null); };
  const real = (k) => { const h = bare(); h.graveyard.push(inst(h, 'Serra Angel')); put(h, 'Golbez, Crystal Collector'); mk(h, k); const d0 = h.damage || 0; G.endTurn(h); return { back: h.hand.some(i => i.card.name === 'Serra Angel'), dmg: (h.damage || 0) - d0 }; };
  const r3 = real(3), r4 = real(4), r8 = real(8);
  check('Golbez in a real end step: three artifacts: nothing', !r3.back, JSON.stringify(r3)); check('...four artifacts: the creature returns, no life loss', r4.back && r4.dmg === 0, JSON.stringify(r4));
  check('...eight artifacts: it returns and each opponent loses life equal to its power (Serra Angel: 4)', r8.back && r8.dmg === 4, JSON.stringify(r8)); }
// Generous Plunderer
{ const t = trig('Generous Plunderer', 'upkeep'); const [a, b] = duel(); const p = put(a, 'Generous Plunderer'); const ev = []; G.applyEffects(a, t.fx, p, ev, null);
  const mine = a.battlefield.filter(q => q.card.name === 'Treasure'), theirs = b.battlefield.filter(q => q.card.name === 'Treasure');
  check('Generous Plunderer: you get a Treasure and the target opponent a TAPPED Treasure', mine.length === 1 && theirs.length === 1 && theirs[0].tapped, mine.length + ' ' + theirs.length + ' ' + (theirs[0] && theirs[0].tapped)); }
// Hazel
{ const t = trig('Hazel of the Rootbloom', 'end'); const g = bare(); put(g, 'Hazel of the Rootbloom'); put(g, 'Serra Angel');
  G.applyEffects(g, t.fx, g.battlefield[0], [], null); check('Hazel with no token: no copy (before: she copied your best nontoken creature)', g.battlefield.length === 2);
  G.createTokens(g, { type: 'token', n: 1, tapped: false, creature: true, p: 1, t: 1, colors: ['G'], subtypes: ['Elf'], keywords: [], artifact: false, name: 'Elf Warrior' }, 1, [], null); const n0 = g.battlefield.length; G.applyEffects(g, t.fx, g.battlefield[0], [], null);
  check('Hazel copies a token: one more', g.battlefield.length === n0 + 1 && g.battlefield.filter(p => p.card.name === 'Elf Warrior').length === 2, g.battlefield.length - n0);
  G.createTokens(g, { type: 'token', n: 1, tapped: false, creature: true, p: 1, t: 1, colors: ['G'], subtypes: ['Squirrel'], keywords: [], artifact: false, name: 'Squirrel' }, 1, [], null);
  const n1 = g.battlefield.length, sq = g.battlefield.filter(p => p.card.name === 'Squirrel').length; G.applyEffects(g, t.fx, g.battlefield[0], [], null);
  check('Hazel with a Squirrel token (the autopilot picks it): TWO copies instead of one', g.battlefield.length === n1 + 2 && g.battlefield.filter(p => p.card.name === 'Squirrel').length === sq + 2, g.battlefield.length - n1); }
// Hell to Pay / Get Lost / Galepowder / Heritage Reclamation / Gandalf: a real opponent
{ const sp = by('Hell to Pay').a.spellFx; check('Hell to Pay: X damage with the excess marked for Treasures', sp.some(f => f.type === 'burnCreature' && f.excessTreasure));
  const [a, b] = duel(); const v = put(b, 'Serra Angel'); a.xValue = 7; G.applyEffects(a, sp, null, [], null);
  const tr = a.battlefield.filter(q => q.card.name === 'Treasure');
  check('Hell to Pay, X = 7 on a 4/4: it dies and you get 3 tapped Treasures (excess)', !b.battlefield.includes(v) && tr.length === 3 && tr.every(q => q.tapped), tr.length + ' treasures; angel dead ' + !b.battlefield.includes(v)); }
{ const sp = by('Get Lost').a.spellFx; check('Get Lost: destroy, and its controller gets two Maps', sp.some(f => f.type === 'removal' && f.give && f.give.name === 'Map' && f.give.n === 2), JSON.stringify(sp[0]));
  const [a, b] = duel(); const v = put(b, 'Serra Angel'); G.applyEffects(a, sp, null, [], null);
  check('Get Lost in a duel: their creature is destroyed and THEY get two Map tokens', !b.battlefield.includes(v) && b.battlefield.filter(q => q.card.name === 'Map').length === 2 && !a.battlefield.some(q => q.card.name === 'Map'), b.battlefield.map(q => q.card.name).join(',')); }
{ const t = trig('Galepowder Mage', 'attack'); const [a, b] = duel(); const m = put(a, 'Galepowder Mage'); const v = put(b, 'Serra Angel'); G.applyEffects(a, t.fx, m, [], null);
  check('Galepowder Mage: their creature is exiled', !b.battlefield.includes(v) && b.exile.some(i => i.card.name === 'Serra Angel'));
  G.endTurn(a); check('...and it returns to the battlefield at the beginning of the next end step (before: exiled for good)', b.battlefield.some(q => q.card.name === 'Serra Angel') && !b.exile.some(i => i.card.name === 'Serra Angel'), b.battlefield.length + ' ' + b.exile.length); }
{ const sp = by('Heritage Reclamation').a.spellFx[0]; const m3 = sp.modes[2]; check('Heritage Reclamation: the third mode exiles a graveyard card and draws', m3.some(f => f.type === 'yardExileOne') && m3.some(f => f.type === 'draw'));
  const [a, b] = duel(); b.graveyard.push({ iid: 9001, card: by('Serra Angel') }); const h0 = a.library.length; G.applyEffects(a, m3, null, [], null);
  check('...their graveyard card is exiled and you draw', !b.graveyard.length && b.exile.length === 1 && a.library.length === h0 - 1); }
{ const t = trig('Gandalf, Westward Voyager', 'cast'); check('Gandalf: the cast trigger is a reveal-and-compare effect (minMv 5 kept)', t.fx.length === 1 && t.fx[0].type === 'gandalfReveal' && t.minMv === 5);
  const g = bare(); const l0 = g.library.length; G.applyEffects(g, t.fx, null, [], { card: by('Serra Angel'), iid: 1 }); check('Gandalf with no opponent (goldfish): nothing is shared, you draw a card', g.library.length === l0 - 1);
  const [a, b] = duel(); b.library.unshift({ iid: 9002, card: by('Elvish Mystic') }); const ls = a.library.length; const sp = { iid: 9003, card: by('Serra Angel') }; a.lastCast = sp; const bl = b.library.length; G.applyEffects(a, t.fx, null, [], sp);
  check('Gandalf, opponent reveals a creature, the spell is a creature: the spell is copied and the opponent draws (you do not)', b.library.length === bl - 1 && a.library.length === ls, (bl - b.library.length) + ' ' + (ls - a.library.length));
  const [c, d] = duel(); d.library.unshift({ iid: 9004, card: by('Forest') }); const lc = c.library.length, ld = d.library.length; const sp2 = { iid: 9005, card: by('Serra Angel') }; c.lastCast = sp2; G.applyEffects(c, t.fx, null, [], sp2);
  check('Gandalf, opponent reveals a land, the spell is a creature: nothing shared, you draw', c.library.length === lc - 1 && d.library.length === ld); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
