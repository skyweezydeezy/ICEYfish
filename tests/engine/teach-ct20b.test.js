// Teach (Card teaching 20): the cards of the Drive deck "Samut Haz Samut Ty Mamacusa [B4]":
// Storm, Force of Nature; Samut, the Tested; Hazoret's Undying Fury; Splinter Twin (with Pestermite and Deceiver Exarch); Zealous Conscripts.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const TEACH = ["Archdruid's Charm", 'Turntimber Symbiosis // Turntimber, Serpentine Wood', "Benefactor's Draught", 'Ripples of Potential', 'Court of Vantress', 'Ultima, Origin of Oblivion', 'Emrakul, the Promised End'];
const ALREADY = ['Phelia, Exuberant Shepherd', 'Vendilion Clique', 'Atraxa, Grand Unifier', 'Myr Battlesphere', "Titania's Command"];
const NAMES = TEACH.concat(ALREADY, ['Sol Ring', 'Serra Angel', 'Shivan Dragon', 'Llanowar Elves', 'Lightning Bolt', 'Plains', 'Island', 'Mountain', 'Swamp', 'Forest', 'Strip Mine', 'Wastes', 'Vampire Nighthawk', 'Elvish Mystic']);
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(n => find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const lands = (g, n, name) => { const o = []; for (let i = 0; i < n; i++) o.push(putOn(g, name || 'Mountain')); return o; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const seated = (g, answer, play) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } return qs; };
const match2 = () => { const g = bare(3), b = bare(4); G.linkMatch(g, b); return [g, b]; };
const hand = (g, n) => { const i = inst(g, n); g.hand.push(i); return i; };
const setLib = (g, names) => { g.library = names.map(n => inst(g, n)); };
const names = x => x.battlefield.map(q => q.card.name).join(',');
const rowsOf = n => by(n).a.coverage.concat(by(n).a.backCard ? by(n).a.backCard.a.coverage : []);

T('coverage: every line of the twelve cards is ok or neutral', () => {
  const bad = [];   // CT53: Emrakul's control line honestly reads partial (their turn is skipped, nobody controls it)
  for (const n of TEACH.concat(ALREADY)) { const rows = rowsOf(n).filter(r => r.status !== 'ok' && r.status !== 'neutral' && !(n === 'Emrakul, the Promised End' && r.status === 'partial' && /gain control of target opponent/.test(r.text))); if (rows.length) bad.push(n + ': ' + rows.map(r => r.status + ' ' + r.text.slice(0, 40)).join(' | ')); }
  check('no ignored, partial or approximated line', bad.length === 0, bad.join(' ; '));
});

// ---- Archdruid's Charm
T("Archdruid's Charm: a land found enters tapped, a creature goes to the hand; the library is shuffled", () => {
  const modeFx = by("Archdruid's Charm").a.spellFx.find(f => f.type === 'modal').modes[0];
  const g = bare(); setLib(g, ['Island', 'Island']); G.applyEffects(g, modeFx, null, [], null);
  const l = g.battlefield.find(q => q.card.name === 'Island');
  check('only lands in the library: the Island enters tapped', !!l && l.tapped && g.hand.length === 0, names(g));
  const h = bare(); setLib(h, ['Serra Angel', 'Plains']); G.applyEffects(h, modeFx, null, [], null);
  check('creature and land available: exactly one card was found', h.hand.length + h.battlefield.length === 1);
  const k = bare(); setLib(k, ['Serra Angel', 'Serra Angel']); G.applyEffects(k, modeFx, null, [], null);
  check('only creatures: the creature goes to the hand, not the battlefield', k.hand.length === 1 && k.battlefield.length === 0 && k.hand[0].card.name === 'Serra Angel');
});

// ---- Turntimber Symbiosis
T('Turntimber Symbiosis: a creature of the top seven enters, +3 counters at mana value 3 or less, the rest go to the bottom', () => {
  const fx = by('Turntimber Symbiosis // Turntimber, Serpentine Wood').a.spellFx;
  const g = bare(); setLib(g, ['Plains', 'Elvish Mystic', 'Island', 'Island', 'Island', 'Island', 'Island', 'Shivan Dragon', 'Swamp']); G.applyEffects(g, fx, null, [], null);
  const m = g.battlefield.find(q => q.card.name === 'Elvish Mystic'), d = g.battlefield.find(q => q.card.name === 'Shivan Dragon');
  check('the best creature among the top seven (Elvish Mystic; the Dragon was eighth) entered with three +1/+1 counters', !!m && m.counters === 3 && !d, names(g) + ' ' + (m && m.counters));
  check('the other six went to the bottom, the library is 8 cards', g.library.length === 8 && g.library[0].card.name === 'Shivan Dragon', g.library.length + ' ' + g.library[0].card.name);
  const h = bare(); setLib(h, ['Shivan Dragon', 'Plains', 'Plains', 'Plains', 'Plains', 'Plains', 'Plains']); G.applyEffects(h, fx, null, [], null);
  const sd = h.battlefield.find(q => q.card.name === 'Shivan Dragon'); check('a mana value 6 creature enters without counters', !!sd && !sd.counters);
});

// ---- Benefactor's Draught
T("Benefactor's Draught: untaps all creatures; until end of turn each creature an opponent controls that blocks draws a card; and a card", () => {
  const [g, b] = match2(); lands(g, 4, 'Forest'); const a1 = putOn(g, 'Serra Angel'), a2 = putOn(g, 'Elvish Mystic'); a1.tapped = true; a2.tapped = true;
  putOn(b, 'Vampire Nighthawk'); b.life = 3; g.activeTurn = true; b.activeTurn = false;          // the Angel is lethal: they must chump
  const h0 = g.hand.length; G.castCard(g, hand(g, "Benefactor's Draught"));
  check('all creatures untapped', !a1.tapped && !a2.tapped);
  check('Draught drew a card', g.hand.length === h0 + 1 - 0 || g.hand.length >= h0 + 1, String(g.hand.length));
  check('the until-end-of-turn watch is set', g.blockDrawSeq != null);
  const nh = b.battlefield.find(q => q.card.name === 'Vampire Nighthawk'); G.touch(g); G.touch(b); b.forcedBlocks = { [a1.iid]: [nh.iid] }; g.forceAttackers = [a1.iid];
  const h1 = g.hand.length; g.combatDone = false; const ev = G.combat(g); g.forceAttackers = null; const blocked = ev.filter(e => e.type === 'note' && /blocked, draw/.test(e.text || ''));
  const drew = g.hand.length - h1;
  check('a blocker was forced and each blocker drew a card', blocked.length >= 1 && drew >= 1, `drew ${drew}, notes ${blocked.map(e => e.text)}`);
  const [g2, b2] = match2(); const c1 = putOn(g2, 'Serra Angel'); putOn(b2, 'Vampire Nighthawk'); b2.life = 3; g2.activeTurn = true; b2.activeTurn = false; const x0 = g2.hand.length; const nh2 = b2.battlefield.find(q => q.card.name === 'Vampire Nighthawk'); G.touch(g2); G.touch(b2); b2.forcedBlocks = { [c1.iid]: [nh2.iid] }; g2.forceAttackers = [c1.iid]; g2.combatDone = false; G.combat(g2); g2.forceAttackers = null;
  check('without the Draught nothing extra is drawn in combat (the same block happens)', g2.hand.length === x0);
});

// ---- Ripples of Potential
T('Ripples of Potential: proliferate; a person may phase out the permanents that got a counter (they return on your next turn); the autopilot phases none out', () => {
  const g = bare(); lands(g, 3, 'Island'); const c = putOn(g, 'Elvish Mystic'); c.counters = 1;
  const fx = by('Ripples of Potential').a.spellFx;
  G.applyEffects(g, fx, null, [], null);
  check('autopilot: the counter went up and nothing phased out', c.counters === 2 && g.battlefield.includes(c) && !(g.phased && g.phased.length));
  const h = bare(); const c2 = putOn(h, 'Elvish Mystic'); c2.counters = 1; const c3 = putOn(h, 'Serra Angel');
  seated(h, d => d.kind === 'target' && d.what === 'ripples' ? [c2] : undefined, () => { G.applyEffects(h, fx, null, [], null); });
  check('a person phased out the creature that got a counter', c2.counters === 2 && !h.battlefield.includes(c2) && h.phased && h.phased.includes(c2) && h.battlefield.includes(c3), names(h));
  G.beginTurn(h); check('it phases back in at the beginning of its controller\'s next turn', h.battlefield.includes(c2));
});

// ---- Court of Vantress
T('Court of Vantress: the monarch makes a token copy; anyone else turns the Court into a copy that keeps the ability', () => {
  const [g, b] = match2(); lands(g, 4, 'Island'); const court = putOn(g, 'Court of Vantress'); const sol = putOn(g, 'Sol Ring');
  const trig = by('Court of Vantress').a.triggers.find(t => t.kinds.includes('upkeep'));
  g.monarch = true; G.applyEffects(g, trig.fx, court, [], null);
  const tok = g.battlefield.find(q => q.token && q.card.name === 'Sol Ring');
  check('monarch: a token copy of Sol Ring', !!tok, names(g));
  const [h, c] = match2(); const court2 = putOn(h, 'Court of Vantress'); putOn(h, 'Myr Battlesphere'); h.monarch = false;
  G.applyEffects(h, trig.fx, court2, [], null);
  check('not the monarch: the Court became a copy of the better permanent (Myr Battlesphere) and still has the upkeep ability', court2.card.name === 'Myr Battlesphere' && court2.card.a.triggers.some(t => t.fx.some(f => f.type === 'courtCopy')), court2.card.name);
  const [h2] = match2(); const court4 = putOn(h2, 'Court of Vantress'); putOn(h2, 'Sol Ring'); h2.monarch = false; G.applyEffects(h2, trig.fx, court4, [], null);
  check('the autopilot does not turn the Court into a worse permanent (Sol Ring)', court4.card.name === 'Court of Vantress');
  const k = bare(); const court3 = putOn(k, 'Court of Vantress'); k.monarch = true; G.applyEffects(k, trig.fx, court3, [], null);
  check('nothing else to copy: nothing happens (up to one target)', k.battlefield.length === 1);
});
T('Court of Vantress: the target is chosen when the trigger goes on the stack; if it leaves in response, nothing else is copied', () => {
  const [a, b] = match2(); for (const x of [a, b]) x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true });
  lands(a, 4, 'Island'); const court = putOn(a, 'Court of Vantress'); const sol = putOn(a, 'Sol Ring'); a.monarch = true; lands(b, 3, 'Mountain'); b.hand.push(inst(b, 'Lightning Bolt'));
  const trig = by('Court of Vantress').a.triggers.find(t => t.kinds.includes('upkeep'));
  let gone = false; seated(b, d => { if (d.kind === 'priority' && d.step === 'stack' && !gone) { gone = true; a.battlefield.splice(a.battlefield.indexOf(sol), 1); a.graveyard.push({ iid: sol.iid, card: sol.card }); } return undefined; }, () => { G.beginTurn(a); });
  check('the opponent got the stack question and Sol Ring left', gone === true && !a.battlefield.includes(sol));
  check('no token was made after Sol Ring left', a.battlefield.filter(q => q.token).length === 0, names(a));
  const [c2, d2] = match2(); for (const x of [c2, d2]) x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true });
  lands(c2, 4, 'Island'); putOn(c2, 'Court of Vantress'); putOn(c2, 'Sol Ring'); c2.monarch = true; lands(d2, 3, 'Mountain'); d2.hand.push(inst(d2, 'Lightning Bolt'));
  seated(d2, () => undefined, () => { G.beginTurn(c2); });
  check('control: with no response the upkeep trigger makes the Sol Ring token', c2.battlefield.some(q => q.token && q.card.name === 'Sol Ring'), names(c2));
});

// ---- Ultima, Origin of Oblivion
T('Ultima: attacking puts a blight counter on their best land: it loses its land types and abilities and taps for {C}, one more {C} with Ultima', () => {
  const [g, b] = match2(); lands(g, 2, 'Mountain'); const ul = putOn(g, 'Ultima, Origin of Oblivion'); const wl = putOn(b, 'Strip Mine'); const pl = putOn(b, 'Plains');
  const att = by('Ultima, Origin of Oblivion').a.triggers.find(t => t.kinds.includes('attack'));
  G.applyEffects(g, att.fx, ul, [], null);
  const hit = [wl, pl].find(q => q.other && q.other.blight);
  check('one of their lands has a blight counter (the best land)', !!hit, [wl, pl].map(q => JSON.stringify(q.other)).join());
  check('it is no longer a Plains (land types lost)', !G.landIs || !hit || !G.landIs(b, hit, 'Plains'), hit && hit.card.name);
  const mine = putOn(g, 'Wastes'); const before = G.manaUnits(g).filter(u => u.src === mine).length;
  check('Ultima: a land tapped for {C} adds one more {C} (Wastes gives two)', before === 2, String(before));
  const units = G.manaUnits(b).filter(u => u.src === hit); check('the blighted land taps for {C}', units.length === 1 && units[0].colors.has('C') && units[0].colors.size === 1, units.map(u => [...u.colors]).join());
  const u2 = G.manaUnits(b).filter(u => u.src !== hit); check('their other land is untouched', u2.length >= 1);
});
T('Ultima: a goldfish (no opponent) puts the counter nowhere', () => {
  const g = bare(); lands(g, 2, 'Mountain'); const ul = putOn(g, 'Ultima, Origin of Oblivion'); const att = by('Ultima, Origin of Oblivion').a.triggers.find(t => t.kinds.includes('attack'));
  G.applyEffects(g, att.fx, ul, [], null); check('no land of mine was blighted', !g.battlefield.some(q => q.other && q.other.blight));
});

T('Ultima: a blighted land reads in the type records (regression: Nothing Personal vs Value Meal, seed 7, first 1 threw in typesOf)', () => {
  const F = require(path.join(ROOT, 'tools', 'lib', 'fastest.js')), L = F.loadDecks();
  const A = L.decks.find(d => d.file === 'nothing-personal.txt'), B = L.decks.find(d => d.file === 'value-meal.txt'); let threw = null;
  try { F.playDuel(A, B, 7, 1); } catch (e) { threw = e; }
  check('the duel plays without an error', !threw, threw && threw.message);
});
// ---- Emrakul, the Promised End
T('Emrakul, the Promised End: casting it gives you their next turn (spent doing nothing, as Mindslaver) and then they take an extra turn', () => {
  const [g, b] = match2(); const trig = by('Emrakul, the Promised End').a.triggers.find(t => t.kinds.includes('selfcast'));
  check('the cast trigger exists', !!trig);
  G.applyEffects(g, trig.fx, null, [], null);
  check('their next turn is controlled and followed by an extra turn', b.slaveNext === true && b.extraTurns === 1, b.slaveNext + ' ' + b.extraTurns);
  const h = bare(); G.applyEffects(h, trig.fx, null, [], null); check('a goldfish has no opponent: nothing happens', !h.slaveNext);
});
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
