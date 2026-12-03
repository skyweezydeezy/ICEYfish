// T-145 part D batch 9 (P-R, CT-PZ3): the GIFT hook (fx 'gift', g.giftOn) with Parting Gust, and counter thresholds / riders: Prize Pig, Primal Amulet,
// Pako, Rosheen (its mill line), Rose Room Treasurer.
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js'), D = require('../../goldfish/static/decide.js');
const DIR = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DIR, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DIR, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Parting Gust', 'Prize Pig', 'Primal Amulet', 'Pako, Arcane Retriever', 'Rosheen, Roaring Prophet', 'Rose Room Treasurer'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 40).concat(NAMES.concat(['Serra Angel', 'Forest', 'Mountain', 'Llanowar Elves', 'Sol Ring', 'Vampire Nighthawk', 'Fireball']).map(n => base.cards.find(c => c.name === n) || find(n)));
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


const trigFx = (n, kind) => by(n).a.triggers.find(t => t.kinds.includes(kind)).fx;
const runTrig = (g, n, kind, perm) => { const ev = []; G.applyEffects(g, trigFx(n, kind), perm, ev, null); return ev; };
for (const n of NAMES.filter(x => x !== 'Rosheen, Roaring Prophet')) check(n + ': every line ok or neutral', !bad(n).length, bad(n).map(r => r.text.slice(0, 60)).join(' | '));
check('Rosheen: its enters line is read; only the restricted-mana {T} line is left (needs mana that only pays {X} costs)', bad('Rosheen, Roaring Prophet').length === 1 && /^\{T\}: Reveal any number/.test(bad('Rosheen, Roaring Prophet')[0].text), bad('Rosheen, Roaring Prophet').map(r => r.text.slice(0, 30)));

// ---- the gift hook
{ const [g, b] = mirror(); const h = b.hand.length; G.applyEffects(g, [{ type: 'gift', what: 'card', live: true }], null, [], null); check("gift hook: 'a card' promised (the autopilot's default): the opponent draws and g.giftOn is on", b.hand.length === h + 1 && g.giftOn === true); }
{ const [g, b] = mirror(); G.applyEffects(g, [{ type: 'gift', what: 'fish', live: true }], null, [], null); const f = b.battlefield.find(q => q.card.name === 'Fish' || /Fish/.test(q.card.type_line || '')); check("gift hook: 'a tapped Fish': the opponent gets a tapped 1/1 Fish", f && f.tapped && G.powerOf(b, f) === 1, f && f.card.name); }
{ const [g, b] = mirror(); G.applyEffects(g, [{ type: 'gift', what: 'extra', live: true }], null, [], null); check("gift hook: 'an extra turn' is never promised by the autopilot", g.giftOn === false && !b.extraTurns); }
{ const [g, b] = mirror(); g.ask = (gg, d) => d.kind === 'protect' ? d.options[0] : undefined; G.applyEffects(g, [{ type: 'gift', what: 'extra', live: true }], null, [], null); check('gift hook: a person promises the extra-turn gift (asked through a may-question): the opponent takes an extra turn', g.giftOn === true && b.extraTurns === 1); }
{ const [g, b] = mirror(); const h = b.hand.length; g.ask = (gg, d) => d.kind === 'protect' ? null : undefined; G.applyEffects(g, [{ type: 'gift', what: 'card', live: true }], null, [], null); check('gift hook: a person declines: no gift, giftOn is false', g.giftOn === false && b.hand.length === h); }
{ const g = mkG(); G.applyEffects(g, [{ type: 'gift', what: 'card', live: true }], null, [], null); check('gift hook, solo goldfish: nobody to give to, nothing breaks', g.giftOn === true); }

{ const [g, b] = mirror(); const h = b.hand.length; g.ask = (gg, d) => { gg.asked = (gg.asked || 0) + 1; return d.options && d.options[0]; }; G.applyEffects(g, [{ type: 'gift', what: 'card', live: false }], null, [], null); check('gift hook: a dormant gift (the card\'s other sentence is not read) gives nothing and asks nothing', g.giftOn === undefined && b.hand.length === h && !g.asked); }

// ---- Parting Gust
{ const [g, b] = mirror(); const a = put(b, 'Serra Angel'); cast(g, 'Parting Gust');
  check('Parting Gust, gift promised (autopilot): their Angel is exiled for good and they get a tapped Fish', !b.battlefield.includes(a) && b.exile.some(i => i.card.name === 'Serra Angel') && !(b.endFlicker || []).length && b.battlefield.some(q => /Fish/.test(q.card.type_line || q.card.name)), 'bf ' + b.battlefield.map(q => q.card.name)); }
{ const [g, b] = mirror(); const a = put(b, 'Serra Angel'); g.ask = (gg, d) => d.kind === 'protect' ? null : undefined; cast(g, 'Parting Gust');
  check('Parting Gust, no gift: the Angel is exiled and comes back at the next end step', !b.battlefield.includes(a) && (b.endFlicker || []).length === 1 && !b.battlefield.some(q => /Fish/.test(q.card.type_line || q.card.name))); 
  G.endTurn(g); const back = b.battlefield.find(q => q.card.name === 'Serra Angel');
  check('Parting Gust, no gift: at the end step the Angel is back under its owner\'s control with a +1/+1 counter', back && back.counters === 1, back && back.counters); }

// ---- Prize Pig
{ const g = mkG(); const pig = put(g, 'Prize Pig'); pig.tapped = true; g.thatMuch = 2; const fx = trigFx('Prize Pig', 'lifeGain'); G.applyEffects(g, fx, pig, [], null);
  check('Prize Pig: gaining 2 life puts 2 ribbon counters on it (it stays tapped)', pig.other && pig.other.ribbon === 2 && pig.tapped, JSON.stringify(pig.other));
  G.applyEffects(g, fx, pig, [], null);
  check('Prize Pig: 2 more is four counters: they are all removed and the Pig untaps', pig.other.ribbon === 0 && !pig.tapped, JSON.stringify(pig.other) + ' tapped ' + pig.tapped); }

// ---- Primal Amulet
{ const g = mkG(); const am = put(g, 'Primal Amulet'); const fx = trigFx('Primal Amulet', 'cast'); for (let i = 0; i < 3; i++) G.applyEffects(g, fx, am, [], null);
  check('Primal Amulet: three instants or sorceries: three charge counters and it has not transformed', am.other.charge === 3 && !am.transformed, JSON.stringify(am.other)); G.applyEffects(g, fx, am, [], null);
  check('Primal Amulet: the fourth removes the counters and transforms it into Primal Wellspring', am.other.charge === 0 && am.transformed && /Primal Wellspring/.test(am.card.name), am.card.name + ' ' + JSON.stringify(am.other)); }

// ---- Pako
{ const [g, b] = mirror(); const pk = put(g, 'Pako, Arcane Retriever'); g.library.unshift(inst(g, 'Sol Ring')); b.library.unshift(inst(b, 'Forest')); const gl = g.library.length, bl = b.library.length; runTrig(g, 'Pako, Arcane Retriever', 'attack', pk);
  check('Pako: the top card of each library is exiled with a fetch counter (a Sol Ring and a Forest: two noncreature cards): two +1/+1 counters on Pako', g.library.length === gl - 1 && b.library.length === bl - 1 && g.exile.some(i => i.card.name === 'Sol Ring' && i.fetch) && g.exile.some(i => i.card.name === 'Forest' && i.fetch && i.fOwner === b) && pk.counters === 2, 'counters ' + pk.counters); }
{ const [g, b] = mirror(); const pk = put(g, 'Pako, Arcane Retriever'); g.library.unshift(inst(g, 'Serra Angel')); b.library.unshift(inst(b, 'Serra Angel')); runTrig(g, 'Pako, Arcane Retriever', 'attack', pk); check('Pako: two creature cards exiled: no counter', !(pk.counters > 0), 'counters ' + pk.counters); }
{ const g = mkG(); const pk = put(g, 'Pako, Arcane Retriever'); g.library.unshift(inst(g, 'Sol Ring')); runTrig(g, 'Pako, Arcane Retriever', 'attack', pk); check('Pako, solo goldfish: only your own library: one counter for the Sol Ring', pk.counters === 1); }

// ---- Rosheen
{ const g = mkG(); const ro = put(g, 'Rosheen, Roaring Prophet'); g.hand = []; g.graveyard = []; g.library = [inst(g, 'Forest'), inst(g, 'Forest'), inst(g, 'Fireball'), inst(g, 'Forest'), inst(g, 'Forest'), inst(g, 'Forest'), inst(g, 'Forest')]; runTrig(g, 'Rosheen, Roaring Prophet', 'etb', ro);
  check('Rosheen: six cards milled and the {X} card among them (Fireball) goes to your hand; the other five stay in the graveyard', g.hand.length === 1 && g.hand[0].card.name === 'Fireball' && g.graveyard.length === 5, 'hand ' + g.hand.map(i => i.card.name) + ' yard ' + g.graveyard.length); }
{ const g = mkG(); const ro = put(g, 'Rosheen, Roaring Prophet'); g.hand = []; g.graveyard = []; g.library = []; for (let i = 0; i < 8; i++) g.library.push(inst(g, 'Forest')); runTrig(g, 'Rosheen, Roaring Prophet', 'etb', ro); check('Rosheen: no {X} card among the six: nothing to hand', g.hand.length === 0 && g.graveyard.length === 6); }

// ---- Rose Room Treasurer
{ const [g, b] = mirror(); const rr = put(g, 'Rose Room Treasurer'); for (let i = 0; i < 4; i++) put(g, 'Forest'); const fx = trigFx('Rose Room Treasurer', 'permEtb'); const l = b.life;
  G.applyEffects(g, fx, rr, [], null); G.applyEffects(g, fx, rr, [], null);
  check('Rose Room Treasurer: the first and second creature this turn each make a Treasure', bfNames(g, 'Treasure') === 2 && b.life === l, 'treasures ' + bfNames(g, 'Treasure'));
  G.applyEffects(g, fx, rr, [], null);
  check('Rose Room Treasurer: the third: no Treasure; you pay half your mana (the Forests and 2 Treasures: X) and it deals X damage to the opponent', bfNames(g, 'Treasure') === 2 && b.life < l, 'life ' + (b.life - l)); }
{ const [g, b] = mirror(); const rr = put(g, 'Rose Room Treasurer'); for (let i = 0; i < 4; i++) put(g, 'Forest'); const fx = trigFx('Rose Room Treasurer', 'permEtb'); const l = b.life; g.ask = (gg, d) => d.kind === 'x' ? 3 : undefined; for (let i = 0; i < 3; i++) G.applyEffects(g, fx, rr, [], null);
  check('Rose Room Treasurer: a person chooses X = 3 on the third trigger: 3 damage', b.life === l - 3, 'life ' + (b.life - l)); }
{ const [g, b] = mirror(); const rr = put(g, 'Rose Room Treasurer'); for (let i = 0; i < 4; i++) put(g, 'Forest'); const fx = trigFx('Rose Room Treasurer', 'permEtb'); G.applyEffects(g, fx, rr, [], null); G.applyEffects(g, fx, rr, [], null); g.turn++; (g.match || g).seq = ((g.match || g).seq || 0) + 1; const t0 = bfNames(g, 'Treasure'); G.applyEffects(g, fx, rr, [], null);
  check('Rose Room Treasurer: the count restarts the next turn (a Treasure again)', bfNames(g, 'Treasure') === t0 + 1, bfNames(g, 'Treasure') + ' vs ' + t0); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
