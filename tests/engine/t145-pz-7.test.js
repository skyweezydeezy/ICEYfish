// T-145 part D batch 7 (P-Z, CT-PZ3): the generic VOTE kind (castVote + decide kind 'vote') and the nine vote / secret-choice cards:
// Plea for Power, Sail into the West, Tivit, Travel Through Caradhras, Trap the Trespassers, Prisoner's Dilemma, Wheel of Misfortune,
// Seize the Spotlight, Tempt with Discovery. Real opponents (a mirror and a three-player pod), a seated person's votes, the autopilot rules.
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js'), D = require('../../goldfish/static/decide.js');
const DIR = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DIR, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DIR, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Plea for Power', 'Sail into the West', 'Tivit, Seller of Secrets', 'Travel Through Caradhras', 'Trap the Trespassers', "Prisoner's Dilemma", 'Wheel of Misfortune', 'Seize the Spotlight', 'Tempt with Discovery'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 40).concat(NAMES.concat(['Serra Angel', 'Forest', 'Mountain', 'Llanowar Elves', 'Sol Ring', 'Vampire Nighthawk']).map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n);
const bad = n => by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral');
const mkG = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.command = []; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const put = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.tapped = false; p.enteredTurn = 1; p.sick = false; return p; };
const mirror = () => { const g = mkG(), b = mkG(); G.linkMatch(g, b); return [g, b]; };
const pod = () => { const gs = [mkG(), mkG(), mkG()]; G.linkPod(gs, ['you', 'B', 'C']); return gs; };
const libLands = (p, n, name) => { for (let i = 0; i < n; i++) p.library.unshift(inst(p, name || 'Forest')); };
const fx = n => by(n).a.spellFx;
const cast = (g, n) => { g.lastCast = inst(g, n); const ev = []; G.applyEffects(g, fx(n), null, ev, null); return ev; };
const voter = (g, answer) => { g.asked = []; g.ask = (gg, d) => { if (d.kind !== 'vote') return undefined; gg.asked.push(d); return typeof answer === 'function' ? answer(d) : answer; }; };
const bfNames = (g, n) => g.battlefield.filter(q => q.card.name === n).length;
for (const n of NAMES) check(n + ': every line ok or neutral', !bad(n).length, bad(n).map(r => r.text.slice(0, 60)).join(' | '));
check('Tivit: "while voting, you may vote an additional time" is read (a.extraVote)', by('Tivit, Seller of Secrets').a.extraVote === true);

// ---- the question the page shows
{ const g = mkG(); const q = D.question(g, { kind: 'vote', options: ['time', 'knowledge'], labels: { time: 'time (an extra turn)', knowledge: 'knowledge (draw three cards)' }, def: 'knowledge', why: 'Plea for Power', source: { card: by('Plea for Power') }, soFar: ['You voted for time'], round: 2, of: 2 });
  check("decide.js: a 'vote' question has a title, labelled options, the earlier votes and the autopilot's star", q && /Plea for Power/.test(q.title) && q.options.length === 2 && q.options[0].name === 'time (an extra turn)' && /You voted for time/.test(q.text) && q.def.length === 1 && q.def[0] === 1, q && q.title);
  const s = D.question(g, { kind: 'vote', options: [0, 1, 2, 3], def: 0, secret: true, why: 'Wheel of Misfortune' }); check("decide.js: a secret number vote says 'choose a number' and that it is secret", /choose a number/.test(s.title) && /secret/i.test(s.text) && s.options[2].name === '2'); }

// ---- Plea for Power
{ const g = mkG(); cast(g, 'Plea for Power'); check('Plea for Power, solo autopilot: knowledge, three cards drawn and no extra turn', g.hand.length === 3 && !g.extraTurns, 'hand ' + g.hand.length); }
{ const [g, b] = mirror(); voter(g, 'time'); const ev = cast(g, 'Plea for Power');
  check('Plea for Power vs a real opponent: you vote time, it votes knowledge: a TIE draws three (not an extra turn)', g.hand.length === 3 && !g.extraTurns && g.asked.length === 1 && ev.some(e => /time \(an extra turn\) 1, knowledge \(draw three cards\) 1/.test(e.text || '')), 'hand ' + g.hand.length + ' ' + ev.filter(e => /Plea/.test(e.text || '')).map(e => e.text).join(' / ')); }
{ const [g, b, c] = pod(); voter(g, 'time'); voter(b, 'time'); const ev = cast(g, 'Plea for Power');
  check('Plea for Power in a pod: you and a seated person vote time, the third player knowledge: time wins, one extra turn, no cards', g.extraTurns === 1 && g.hand.length === 0 && b.asked.length === 1 && c.asked === undefined, 'extra ' + g.extraTurns + ' hand ' + g.hand.length);
  check('Plea for Power: the vote order is you, then the player after you, then the next', (() => { const l = ev.filter(e => / voted for /.test(e.text || '')).map(e => e.text.replace(/^Plea for Power: /, '').split(' voted')[0]); return l.join(',') === 'You,B,C'; })(), ev.filter(e => / voted for /.test(e.text || '')).map(e => e.text).join(' | ')); }

// ---- Sail into the West
{ const [g, b, c] = pod(); for (const p of [g, b, c]) { p.hand = [inst(p, 'Llanowar Elves'), inst(p, 'Forest'), inst(p, 'Mountain'), inst(p, 'Sol Ring'), inst(p, 'Serra Angel')]; p.graveyard = [inst(p, 'Serra Angel'), inst(p, 'Sol Ring'), inst(p, 'Vampire Nighthawk')]; }
  cast(g, 'Sail into the West');
  check('Sail into the West: with five cards and a graveyard everyone votes return: each player gets two cards back (and Sail is exiled afterwards)', [g, b, c].every(p => p.hand.length === 7 && p.graveyard.length === 1) && g.lastCast.exileInstead === true, [g, b, c].map(p => p.hand.length + '/' + p.graveyard.length)); }
{ const [g, b, c] = pod(); for (const p of [g, b, c]) { p.hand = [inst(p, 'Forest')]; p.graveyard = [inst(p, 'Serra Angel')]; p.library = p.library.concat([]); }
  cast(g, 'Sail into the West');
  check('Sail into the West: with a card in hand everybody votes embark (a tie or a win for embark): each discards and draws seven, Sail is NOT exiled', [g, b, c].every(p => p.hand.length === 7 && p.graveyard.length === 2) && !g.lastCast.exileInstead, [g, b, c].map(p => p.hand.length + '/' + p.graveyard.length)); }
{ const [g, b] = mirror(); for (const p of [g, b]) { p.hand = [inst(p, 'Forest'), inst(p, 'Mountain'), inst(p, 'Sol Ring'), inst(p, 'Serra Angel')]; p.graveyard = [inst(p, 'Vampire Nighthawk'), inst(p, 'Llanowar Elves')]; }
  voter(g, 'return'); cast(g, 'Sail into the West');
  check('Sail into the West vs a real opponent: you vote return, it votes return (four cards in hand): both return two cards; you were asked once', g.hand.length === 6 && b.hand.length === 6 && g.asked.length === 1, g.hand.length + '/' + b.hand.length); }
{ const [g, b] = mirror(); for (const p of [g, b]) { p.hand = [inst(p, 'Forest'), inst(p, 'Mountain'), inst(p, 'Sol Ring'), inst(p, 'Serra Angel')]; p.graveyard = [inst(p, 'Serra Angel'), inst(p, 'Sol Ring')]; }
  voter(g, 'embark'); g.ask = (gg, d) => d.kind === 'vote' ? 'embark' : d.kind === 'protect' ? d.options[0] : undefined; cast(g, 'Sail into the West');
  check('Sail into the West: you vote embark, the opponent return: a tie goes to embark; you (asked) discard four and draw seven; the opponent (4 cards, no embark wish) keeps its hand', g.hand.length === 7 && b.hand.length === 4, g.hand.length + '/' + b.hand.length); }

// ---- Tivit
{ const g = mkG(); const t = put(g, 'Tivit, Seller of Secrets'); const tr = by('Tivit, Seller of Secrets').a.triggers.find(x => x.fx.some(f => f.type === 'voteCard'));
  check('Tivit: the trigger fires on entering and on combat damage', tr && tr.kinds.includes('etb') && tr.kinds.includes('combatDamage'));
  g.battlefield = g.battlefield.filter(q => q.card.name === 'Tivit, Seller of Secrets'); const ev = []; G.applyEffects(g, tr.fx, t, ev, null);
  check('Tivit alone (two votes of yours, one opponent): one evidence and one bribery from you and the opponent evidence: two Clues and a Treasure', bfNames(g, 'Clue') === 2 && bfNames(g, 'Treasure') === 1, 'clue ' + bfNames(g, 'Clue') + ' treasure ' + bfNames(g, 'Treasure')); }
{ const [g, b] = mirror(); const t = put(g, 'Tivit, Seller of Secrets'); g.battlefield = g.battlefield.filter(q => q.card.name === 'Tivit, Seller of Secrets'); voter(g, 'bribery'); const tr = by('Tivit, Seller of Secrets').a.triggers.find(x => x.fx.some(f => f.type === 'voteCard')); G.applyEffects(g, tr.fx, t, [], null);
  check('Tivit vs a real opponent: you vote bribery twice (a seated person), it votes evidence: two Treasures, one Clue; asked twice (the extra vote)', bfNames(g, 'Treasure') === 2 && bfNames(g, 'Clue') === 1 && g.asked.length === 2 && g.asked[1].again === true, g.asked.length + ' clue ' + bfNames(g, 'Clue')); }

// ---- Travel Through Caradhras
{ const [g, b] = mirror(); g.graveyard = [inst(g, 'Serra Angel')]; libLands(g, 4); const ev = cast(g, 'Travel Through Caradhras');
  check('Travel Through Caradhras: you vote Redhorn Pass, the opponent too (you have a card for Mines to take): two basic lands onto the battlefield TAPPED, the Angel stays in the graveyard', g.battlefield.filter(q => q.asLand).length === 2 && g.battlefield.filter(q => q.asLand).every(q => q.tapped) && g.graveyard.length === 1, 'lands ' + g.battlefield.filter(q => q.asLand).length); }
{ const [g, b] = mirror(); libLands(g, 4); cast(g, 'Travel Through Caradhras');
  check('Travel Through Caradhras with an empty graveyard: the opponent votes Mines (nothing to take): one land and no card', g.battlefield.filter(q => q.asLand).length === 1 && g.hand.length === 0, 'lands ' + g.battlefield.filter(q => q.asLand).length); }
{ const [g, b] = mirror(); g.graveyard = [inst(g, 'Serra Angel')]; libLands(g, 4); voter(g, 'mines'); cast(g, 'Travel Through Caradhras');
  check('Travel Through Caradhras: you vote Mines of Moria, the opponent Redhorn Pass: one tapped land and the Angel returns to your hand', g.battlefield.filter(q => q.asLand).length === 1 && g.hand.length === 1 && g.hand[0].card.name === 'Serra Angel' && g.graveyard.length === 0, 'lands ' + g.battlefield.filter(q => q.asLand).length + ' hand ' + g.hand.length); }
{ const g = mkG(); check('Travel Through Caradhras: the spell is exiled (its second line)', by('Travel Through Caradhras').a.selfExile === true); }

// ---- Trap the Trespassers
{ const [g, b] = mirror(); const ang = put(b, 'Serra Angel'), elf = put(b, 'Llanowar Elves'); cast(g, 'Trap the Trespassers');
  check('Trap the Trespassers: you vote for their best creature, the opponent for its own cheapest: each gets a stun counter and is tapped', ang.stun === 1 && elf.stun === 1 && ang.tapped && elf.tapped, 'stun ' + ang.stun + ',' + elf.stun); }
{ const [g, b] = mirror(); const ang = put(b, 'Serra Angel'), elf = put(b, 'Llanowar Elves'); voter(g, d => d.options.find(q => q.card.name === 'Llanowar Elves')); cast(g, 'Trap the Trespassers');
  check('Trap the Trespassers: a seated person votes for the Elves too: the Elves get two stun counters, the Angel none', elf.stun === 2 && !ang.stun && g.asked.length === 1 && g.asked[0].secret === true, 'stun ' + elf.stun + ',' + ang.stun); }
{ const g = mkG(); const ev = cast(g, 'Trap the Trespassers'); check('Trap the Trespassers with nobody else on the table: nothing to vote for, nothing happens', ev.some(e => /no creature to vote for/.test(e.text || ''))); }

// ---- Prisoner's Dilemma
{ const [g, b] = mirror(); const l = b.life; cast(g, "Prisoner's Dilemma"); check("Prisoner's Dilemma with one opponent: it chooses silence (4 beats 8): 4 damage", b.life === l - 4, 'life ' + (b.life - l)); }
{ const [g, b, c] = pod(); const lb = b.life, lc = c.life; cast(g, "Prisoner's Dilemma"); check("Prisoner's Dilemma with two opponents: both snitch: 8 damage to each", b.life === lb - 8 && c.life === lc - 8, 'life ' + (b.life - lb) + ',' + (c.life - lc)); }
{ const [g, b, c] = pod(); voter(b, 'silence'); const lb = b.life, lc = c.life; cast(g, "Prisoner's Dilemma"); check("Prisoner's Dilemma: one opponent (a seated person) chooses silence, the other snitches: 12 damage to the silent one, none to the snitch", b.life === lb - 12 && c.life === lc, 'life ' + (b.life - lb) + ',' + (c.life - lc)); }
{ const [g, b, c] = pod(); voter(b, 'silence'); voter(c, 'silence'); const lb = b.life, lc = c.life; cast(g, "Prisoner's Dilemma"); check("Prisoner's Dilemma: both opponents silent: 4 damage each", b.life === lb - 4 && c.life === lc - 4); }
{ const g = mkG(); const d0 = g.damage || 0; cast(g, "Prisoner's Dilemma"); check("Prisoner's Dilemma in the solo goldfish: its one voter is silent: 4 damage", (g.damage || 0) - d0 === 4, 'damage ' + ((g.damage || 0) - d0)); }

// ---- Wheel of Misfortune
{ const [g, b] = mirror(); g.hand = [inst(g, 'Forest'), inst(g, 'Mountain')]; b.hand = [inst(b, 'Serra Angel'), inst(b, 'Sol Ring'), inst(b, 'Forest')]; const l = g.life, bl = b.life; cast(g, 'Wheel of Misfortune');
  check('Wheel of Misfortune: with two cards you choose 1, the opponent 0: you are the highest (1 damage to you) and not the lowest (you discard and draw seven); the opponent keeps its hand and takes nothing', g.life === l - 1 && g.hand.length === 7 && b.hand.length === 3 && b.life === bl, 'life ' + (g.life - l) + ' hands ' + g.hand.length + '/' + b.hand.length); }
{ const [g, b] = mirror(); g.hand = [inst(g, 'Forest'), inst(g, 'Mountain'), inst(g, 'Sol Ring'), inst(g, 'Serra Angel')]; b.hand = [inst(b, 'Forest')]; const l = g.life; cast(g, 'Wheel of Misfortune');
  check('Wheel of Misfortune: with four cards you choose 0 like the opponent: everybody is the lowest, the highest is 0: no damage, nobody discards', g.life === l && g.hand.length === 4 && b.hand.length === 1); }
{ const [g, b] = mirror(); g.hand = [inst(g, 'Forest')]; b.hand = [inst(b, 'Serra Angel'), inst(b, 'Sol Ring'), inst(b, 'Forest')]; voter(g, 5); const l = g.life; cast(g, 'Wheel of Misfortune');
  check('Wheel of Misfortune: a seated person chooses 5 (a secret number): 5 damage to you, you wheel; the opponent chose 0 (the lowest) and keeps three cards', g.life === l - 5 && g.hand.length === 7 && b.hand.length === 3 && g.asked.length === 1 && g.asked[0].secret === true, 'life ' + (g.life - l)); }
{ const [g, b, c] = pod(); voter(b, 3); b.hand = [inst(b, 'Forest')]; c.hand = [inst(c, 'Forest')]; g.hand = [inst(g, 'Forest'), inst(g, 'Mountain'), inst(g, 'Sol Ring'), inst(g, 'Serra Angel')]; const lb = b.life; cast(g, 'Wheel of Misfortune');
  check('Wheel of Misfortune in a pod: a person (seat 2) chooses 3, the others 0: seat 2 takes 3 and wheels; you (0) and seat 3 (0) are the lowest and keep their hands', b.life === lb - 3 && b.hand.length === 7 && g.hand.length === 4 && c.hand.length === 1, 'life ' + (b.life - lb)); }

// ---- Seize the Spotlight
{ const [g, b] = mirror(); const ang = put(b, 'Serra Angel'); ang.tapped = true; cast(g, 'Seize the Spotlight');
  const got = g.battlefield.find(q => q.card.name === 'Serra Angel');
  check('Seize the Spotlight: a healthy opponent chooses fame: you gain control of its Angel, untapped and without summoning sickness (until end of turn)', got && !got.tapped && !got.sick && !b.battlefield.includes(ang), 'got ' + (got && got.card.name)); }
{ const [g, b] = mirror(); put(b, 'Serra Angel'); b.life = 3; const h = g.hand.length; cast(g, 'Seize the Spotlight');
  check('Seize the Spotlight: an opponent the creature could kill chooses fortune: you draw a card and get a Treasure, its creature stays', g.hand.length === h + 1 && bfNames(g, 'Treasure') === 1 && b.battlefield.some(q => q.card.name === 'Serra Angel') && !g.battlefield.some(q => q.card.name === 'Serra Angel'), 'hand ' + g.hand.length + ' treasure ' + bfNames(g, 'Treasure')); }
{ const [g, b] = mirror(); const h = g.hand.length; cast(g, 'Seize the Spotlight'); check('Seize the Spotlight: an opponent with no creature chooses fame (nothing to take): you get nothing', g.hand.length === h && bfNames(g, 'Treasure') === 0); }
{ const [g, b, c] = pod(); const a1 = put(b, 'Serra Angel'); put(c, 'Llanowar Elves'); c.life = 1; const h = g.hand.length; voter(b, 'fortune'); cast(g, 'Seize the Spotlight');
  check('Seize the Spotlight in a pod: B (a person) chooses fortune, C (1 life, an Elves that could kill it) fortune too: two cards and two Treasures, no creature changes hands', g.hand.length === h + 2 && bfNames(g, 'Treasure') === 2 && b.battlefield.includes(a1) && b.asked.length === 1, 'hand ' + (g.hand.length - h)); }

// ---- Tempt with Discovery
{ const [g, b] = mirror(); libLands(g, 5); libLands(b, 5); cast(g, 'Tempt with Discovery');
  check('Tempt with Discovery: the opponent (no more lands than you) accepts: it fetches one land, you fetch two (one, then one more)', g.battlefield.filter(q => q.asLand).length === 2 && b.battlefield.filter(q => q.asLand).length === 1, g.battlefield.filter(q => q.asLand).length + '/' + b.battlefield.filter(q => q.asLand).length); }
{ const [g, b] = mirror(); libLands(g, 5); libLands(b, 5); for (let i = 0; i < 3; i++) put(b, 'Forest'); cast(g, 'Tempt with Discovery');
  check('Tempt with Discovery: an opponent with more lands than you declines: you fetch just the one land', g.battlefield.filter(q => q.asLand).length === 1 && b.battlefield.filter(q => q.asLand).length === 3, g.battlefield.filter(q => q.asLand).length + '/' + b.battlefield.filter(q => q.asLand).length); }
{ const [g, b, c] = pod(); libLands(g, 5); libLands(b, 5); libLands(c, 5); cast(g, 'Tempt with Discovery');
  check('Tempt with Discovery in a pod: both opponents accept: you fetch three lands, each of them one', g.battlefield.filter(q => q.asLand).length === 3 && b.battlefield.filter(q => q.asLand).length === 1 && c.battlefield.filter(q => q.asLand).length === 1); }
{ const g = mkG(); libLands(g, 5); cast(g, 'Tempt with Discovery'); check('Tempt with Discovery solo: the goldfish opponent takes the offer: two lands', g.battlefield.filter(q => q.asLand).length === 2); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
