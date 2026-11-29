// Fae Accompli (Korvold) deck cards, Teach request from MAIN 4: Eternal Scourge, Mayhem Devil, Beseech the Mirror, Veil of Summer, Animate Dead, Necromancy.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Eternal Scourge', 'Mayhem Devil', 'Beseech the Mirror', 'Veil of Summer', 'Animate Dead', 'Necromancy', 'Serra Angel', 'Shivan Dragon', 'Llanowar Elves', 'Lightning Bolt', 'Dark Ritual', 'Doom Blade', 'Counterspell', 'Sol Ring', 'Forest', 'Swamp', 'Mountain', 'Island', 'Plains', 'Korvold, Fae-Cursed King'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(n => find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const lands = (g, n, name) => { for (let i = 0; i < n; i++) putOn(g, name || 'Mountain'); };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const seated = (g, answer, play) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } return qs; };
const match2 = () => { const g = bare(3), b = bare(4); G.linkMatch(g, b); return [g, b]; };
const isOk = n => by(n).a.coverage.every(r => r.status === 'ok' || r.status === 'neutral');

T('every line of the six cards reads ok or neutral', () => {
  for (const n of ['Eternal Scourge', 'Mayhem Devil', 'Beseech the Mirror', 'Veil of Summer', 'Animate Dead', 'Necromancy']) check(`${n}: ${JSON.stringify(by(n).a.coverage.map(r => r.status))}`, isOk(n));
});

// ---------------- Eternal Scourge ----------------
T('Eternal Scourge: an opponent\'s targeting exiles it, and it may be cast from exile', () => {
  const [g, b] = match2(); const sc = putOn(b, 'Eternal Scourge'); const ev = [];
  G.applyEffects(g, [{ type: 'removal', what: 'creature', how: 'destroy' }], null, ev, null); G.flushLeaves(b, ev);
  check('targeted by an opponent\'s removal: exiled, not destroyed', !b.battlefield.includes(sc) && b.exile.some(i => i.card.name === 'Eternal Scourge') && !b.graveyard.some(i => i.card.name === 'Eternal Scourge'), b.exile.length + ' exiled');
  check('the log says it became a target and was exiled', ev.some(e => e.type === 'note' && /Eternal Scourge became the target/.test(e.text)));
  lands(b, 3);
  G.castOne(b);
  check('the autopilot casts it from exile for {3}', b.battlefield.some(q => q.card.name === 'Eternal Scourge') && !b.exile.some(i => i.card.name === 'Eternal Scourge'), b.battlefield.map(q => q.card.name).join());
});
T('Eternal Scourge: your own effects do not exile it', () => {
  const g = bare(); const sc = putOn(g, 'Eternal Scourge'); const ev = [];
  G.applyEffects(g, [{ type: 'pumpOne', self: false, p: 1, t: 1 }], null, ev, null);
  check('a pump from you leaves it on the battlefield', g.battlefield.includes(sc));
});

// ---------------- Mayhem Devil ----------------
T('Mayhem Devil: every player\'s sacrifice, yours and theirs, is 1 damage to any target', () => {
  const [g, b] = match2(); const md = putOn(g, 'Mayhem Devil'); const l0 = b.life;
  const mine = putOn(g, 'Llanowar Elves'); G.applyEffects(g, [{ type: 'sacSelf' }], mine, [], null); G.flushLeaves(g, []);
  check('your own sacrifice: 1 damage (to the opponent: nothing better to hit)', b.life === l0 - 1, l0 - b.life);
  const theirs = putOn(b, 'Llanowar Elves'); G.applyEffects(b, [{ type: 'sacSelf' }], theirs, [], null); G.flushLeaves(b, []); G.flushLeaves(g, []);
  check('the opponent\'s sacrifice: another 1 damage from your Devil', b.life === l0 - 2, l0 - b.life);
  check('the Devil is still there and its line reads ok', g.battlefield.includes(md) && isOk('Mayhem Devil') && by('Mayhem Devil').a.triggers[0].anyPlayer === true);
});
T('Mayhem Devil: the target is chosen as the trigger goes on the stack (a person is asked once, for each sacrifice)', () => {
  const [g, b] = match2(); putOn(g, 'Mayhem Devil'); const foe = putOn(b, 'Llanowar Elves'); const mine = putOn(g, 'Llanowar Elves'); let asked = 0;
  seated(g, d => { if (d.kind === 'target') { asked++; return foe; } }, () => { G.applyEffects(g, [{ type: 'sacSelf' }], mine, [], null); G.flushLeaves(g, []); });
  check('one target question, and their Elves (the damage kills what it is aimed at) died', asked >= 1 && !b.battlefield.includes(foe), asked + ' / ' + b.battlefield.length);
});

// ---------------- Beseech the Mirror ----------------
T('Beseech the Mirror: bargained, a card with mana value 4 or less is cast for free', () => {
  const g = bare(); lands(g, 4, 'Swamp'); const tok = putOn(g, 'Sol Ring'); tok.token = true; g.hand.push(inst(g, 'Beseech the Mirror'));
  const sa = g.library.findIndex(i => i.card.name === 'Llanowar Elves'); if (sa < 0) g.library.unshift(inst(g, 'Llanowar Elves'));
  const ev = G.castCard(g, g.hand[0]); G.flushLeaves(g, []);
  check('it was bargained (the token was sacrificed) and cast', !!ev && !g.battlefield.includes(tok) && g.graveyard.some(i => i.card.name === 'Beseech the Mirror'), g.battlefield.map(q => q.card.name).join());
  check('a card came from the library onto the stack/battlefield for free, not into the hand', g.hand.length === 0 || g.battlefield.some(q => !q.asLand && q.card.name !== 'Beseech the Mirror'), g.battlefield.map(q => q.card.name).join() + ' / hand ' + g.hand.map(i => i.card.name).join());
});
T('Beseech the Mirror: not bargained, the card goes to your hand', () => {
  const g = bare(); lands(g, 4, 'Swamp'); g.hand.push(inst(g, 'Beseech the Mirror')); const n0 = g.library.length;
  const ev = G.castCard(g, g.hand[0]); G.flushLeaves(g, []);
  check('nothing was sacrificed and one library card is now in the hand (the spell itself is gone)', !!ev && g.library.length === n0 - 1 && g.hand.length === 1, g.hand.length + ' in hand, library ' + (n0 - g.library.length) + ' fewer');
});
T('Beseech the Mirror: a person chooses the card, the bargain and whether to cast', () => {
  const g = bare(); lands(g, 4, 'Swamp'); const tok = putOn(g, 'Sol Ring'); tok.token = true; g.hand.push(inst(g, 'Beseech the Mirror')); g.library.unshift(inst(g, 'Lightning Bolt'));
  const bolt = g.library[0]; let sawSac = false, sawMay = false;
  const qs = seated(g, d => { if (d.kind === 'sacrifice') { sawSac = true; return tok; } if (d.kind === 'search') return bolt; if (d.kind === 'may' && /Beseech/.test(d.title)) { sawMay = true; return 'no'; } }, () => { G.castCard(g, g.hand[0]); G.flushLeaves(g, []); });
  check('asked about the bargain, the card and the free cast', sawSac && sawMay && qs.some(x => x.d.kind === 'search'));
  check('declining the free cast: the Bolt is in the hand, the token was sacrificed', g.hand.some(i => i.card.name === 'Lightning Bolt') && !g.battlefield.includes(tok));
});

// ---------------- Veil of Summer ----------------
T('Veil of Summer: draws if an opponent cast a blue or black spell this turn, and your spells can\'t be countered', () => {
  const [g, b] = match2(); lands(b, 1, 'Swamp'); b.hand.push(inst(b, 'Dark Ritual')); G.castCard(b, b.hand[0]);
  lands(g, 1, 'Forest'); g.hand.push(inst(g, 'Veil of Summer')); const h0 = g.hand.length;
  G.castCard(g, g.hand[0]); G.flushLeaves(g, []);
  check('the Veil drew a card (a black spell was cast this turn)', g.hand.length === h0 - 1 + 1, g.hand.length - h0);
  const [h, c] = match2(); lands(h, 1, 'Forest'); h.hand.push(inst(h, 'Veil of Summer')); const h1 = h.hand.length; G.castCard(h, h.hand[0]); G.flushLeaves(h, []);
  check('no draw when the opponent cast nothing blue or black', h.hand.length === h1 - 1, h.hand.length - h1);
});
T('Veil of Summer: a counterspell does nothing against your spells this turn', () => {
  const [g, b] = match2(); lands(g, 1, 'Forest'); g.hand.push(inst(g, 'Veil of Summer')); G.castCard(g, g.hand[0]); G.flushLeaves(g, []);
  lands(g, 1, 'Mountain'); g.hand.push(inst(g, 'Lightning Bolt')); lands(b, 2, 'Island'); b.hand.push(inst(b, 'Counterspell'));
  const l0 = b.life; G.castCard(g, g.hand[g.hand.length - 1]); G.flushLeaves(g, []);
  check('the Bolt resolved (3 damage) and the Counterspell is still in their hand', l0 - b.life === 3 && b.hand.some(i => i.card.name === 'Counterspell'), (l0 - b.life) + ' damage');
});
T('Veil of Summer: you and your permanents have hexproof from blue and from black', () => {
  const [g, b] = match2(); const ang = putOn(g, 'Serra Angel'); lands(g, 1, 'Forest'); g.hand.push(inst(g, 'Veil of Summer')); G.castCard(g, g.hand[0]); G.flushLeaves(g, []);
  b.lastCast = inst(b, 'Doom Blade'); b.lastCast.card.colors = ['B']; const ev = [];
  G.applyEffects(b, [{ type: 'removal', what: 'creature', how: 'destroy' }], null, ev, null); G.flushLeaves(g, ev);
  check('a black spell\'s removal does nothing to the Angel', g.battlefield.includes(ang) && ev.some(e => e.type === 'note' && /Veil of Summer/.test(e.text)), ev.filter(e => e.type === 'note').map(e => e.text).join(' | '));
  const [g2, c2] = match2(); const ang2 = putOn(g2, 'Serra Angel'); lands(g2, 1, 'Forest'); g2.hand.push(inst(g2, 'Veil of Summer')); G.castCard(g2, g2.hand[0]); G.flushLeaves(g2, []);
  c2.lastCast = inst(c2, 'Lightning Bolt'); const ev2 = []; G.applyEffects(c2, [{ type: 'removal', what: 'creature', how: 'destroy' }], null, ev2, null); G.flushLeaves(g2, ev2);
  check('a red spell\'s removal still works (only blue and black are stopped)', !g2.battlefield.includes(ang2));
  const [g3, c3] = match2(); lands(g3, 1, 'Forest'); g3.hand.push(inst(g3, 'Veil of Summer')); G.castCard(g3, g3.hand[0]); G.flushLeaves(g3, []);
  c3.lastCast = inst(c3, 'Doom Blade'); c3.lastCast.card.colors = ['B']; const l0 = g3.life; G.applyEffects(c3, [{ type: 'damage', n: 3, any: true }], null, [], null);
  check('you can\'t be the target of a black spell\'s damage (no creature to hit, so no target at all)', g3.life === l0, g3.life + ' vs ' + l0);
});

// ---------------- Animate Dead and Necromancy ----------------
T('Animate Dead: returns the creature card under your control, -1/-0, and when the Aura leaves its controller sacrifices it', () => {
  const g = bare(); lands(g, 2, 'Swamp'); g.graveyard.push(inst(g, 'Serra Angel')); g.hand.push(inst(g, 'Animate Dead'));
  const ev = G.castCard(g, g.hand[0]); G.flushLeaves(g, []);
  const ang = g.battlefield.find(q => q.card.name === 'Serra Angel'), ad = g.battlefield.find(q => q.card.name === 'Animate Dead');
  check('Serra Angel returned and the Aura is attached to it', !!ang && !!ad && ad.attachedTo === ang.iid && !g.graveyard.some(i => i.card.name === 'Serra Angel'));
  check('-1/-0: a 3/4 Angel', G.powerOf(g, ang) === 3 && G.toughnessOf(g, ang) === 4, G.powerOf(g, ang) + '/' + G.toughnessOf(g, ang));
  G.leavePerm(g, ad, []); G.flushLeaves(g, []);
  check('the Aura left: the Angel is sacrificed (both in the graveyard)', !g.battlefield.some(q => q.card.name === 'Serra Angel') && g.graveyard.some(i => i.card.name === 'Serra Angel'));
});
T('Animate Dead: if the creature leaves first, the Aura goes to the graveyard and nothing else is sacrificed', () => {
  const g = bare(); lands(g, 2, 'Swamp'); g.graveyard.push(inst(g, 'Serra Angel')); g.hand.push(inst(g, 'Animate Dead')); G.castCard(g, g.hand[0]); G.flushLeaves(g, []);
  const ang = g.battlefield.find(q => q.card.name === 'Serra Angel'); G.leavePerm(g, ang, []); G.flushLeaves(g, []);
  check('Angel and Aura both in the graveyard', g.graveyard.some(i => i.card.name === 'Serra Angel') && g.graveyard.some(i => i.card.name === 'Animate Dead') && !g.battlefield.some(q => q.card.name === 'Animate Dead'));
});
T('Animate Dead / Necromancy: a creature card from an opponent\'s graveyard comes under your control', () => {
  const [g, b] = match2(); lands(g, 3, 'Swamp'); b.graveyard.push(inst(b, 'Shivan Dragon')); g.hand.push(inst(g, 'Necromancy'));
  G.castCard(g, g.hand[0]); G.flushLeaves(g, []);
  const dr = g.battlefield.find(q => q.card.name === 'Shivan Dragon');
  check('the Dragon is yours, not in their graveyard', !!dr && !b.graveyard.some(i => i.card.name === 'Shivan Dragon') && !b.battlefield.some(q => q.card.name === 'Shivan Dragon'));
});
T('Necromancy: cast with flash; at instant speed the creature is sacrificed at the cleanup, at sorcery speed it stays', () => {
  const g = bare(); lands(g, 3, 'Swamp'); g.graveyard.push(inst(g, 'Serra Angel')); g.hand.push(inst(g, 'Necromancy'));
  check('instantSpeedFor says yes (flash)', G.instantSpeedFor(g, g.hand[0].card));
  G.castCard(g, g.hand[0]); G.flushLeaves(g, []);
  const nec = g.battlefield.find(q => q.card.name === 'Necromancy');
  check('cast in the main phase: no sacrifice mark', !!nec && !nec.sacEnd && g.battlefield.some(q => q.card.name === 'Serra Angel'));
  const h = bare(); lands(h, 3, 'Swamp'); h.graveyard.push(inst(h, 'Serra Angel')); h.hand.push(inst(h, 'Necromancy')); h.inWindow = true;
  G.castCard(h, h.hand[0]); h.inWindow = false; G.flushLeaves(h, []);
  const n2 = h.battlefield.find(q => q.card.name === 'Necromancy');
  check('cast in a response window: it will be sacrificed at the cleanup step', !!n2 && n2.sacEnd === true);
  const ev = []; for (const p of h.battlefield.slice()) if (p.sacEnd) { G.leavePerm(h, p, ev); } G.flushLeaves(h, ev);
  check('and the Angel goes with it', !h.battlefield.some(q => q.card.name === 'Serra Angel') && h.graveyard.some(i => i.card.name === 'Serra Angel'));
});
T('Animate Dead / Necromancy: a person chooses the creature card (all graveyards); the default is the autopilot\'s pick', () => {
  const [g, b] = match2(); lands(g, 3, 'Swamp'); g.graveyard.push(inst(g, 'Llanowar Elves')); b.graveyard.push(inst(b, 'Shivan Dragon')); g.hand.push(inst(g, 'Animate Dead'));
  let def = null; const elf = g.graveyard[0];
  const qs = seated(g, d => { if (d.kind === 'target' && d.what === 'graveyard') { def = d.def; return elf; } }, () => { G.castCard(g, g.hand[0]); G.flushLeaves(g, []); });
  check('a graveyard question lists both creature cards; the default is the Dragon', qs.some(x => x.d.what === 'graveyard' && x.d.options.length === 2) && def && def.card.name === 'Shivan Dragon', def && def.card.name);
  check('the chosen Elves returned instead', g.battlefield.some(q => q.card.name === 'Llanowar Elves') && !g.battlefield.some(q => q.card.name === 'Shivan Dragon'));
});
T('Animate Dead: with no creature card anywhere the autopilot does not cast it, and a fizzled Aura goes to the graveyard', () => {
  const g = bare(); lands(g, 2, 'Swamp'); g.hand.push(inst(g, 'Animate Dead')); G.castOne(g);
  check('still in hand', g.hand.some(i => i.card.name === 'Animate Dead'));
  const h = bare(); lands(h, 2, 'Swamp'); h.hand.push(inst(h, 'Animate Dead')); G.castCard(h, h.hand[0]); G.flushLeaves(h, []);
  check('forced onto an empty graveyard it goes to the graveyard', !h.battlefield.some(q => q.card.name === 'Animate Dead') && h.graveyard.some(i => i.card.name === 'Animate Dead'));
});
T('Korvold sees the sacrifice when an Aura leaves (the creature\'s controller sacrifices it)', () => {
  const g = bare(); const k = putOn(g, 'Korvold, Fae-Cursed King'); lands(g, 2, 'Swamp'); g.graveyard.push(inst(g, 'Serra Angel')); g.hand.push(inst(g, 'Animate Dead')); G.castCard(g, g.hand[0]); G.flushLeaves(g, []);
  const ad = g.battlefield.find(q => q.card.name === 'Animate Dead'), c0 = k.counters || 0;
  G.leavePerm(g, ad, []); G.flushLeaves(g, []);
  check('the Angel was sacrificed and Korvold got a counter for it', !g.battlefield.some(q => q.card.name === 'Serra Angel') && (k.counters || 0) === c0 + 1, (k.counters || 0) - c0);
});

T('games run clean', () => { let ok = true, msg = ''; try { G.simulate(deck, Object.assign({}, O, { turns: 10 }), 60, 5); } catch (e) { ok = false; msg = String(e.stack).split('\n').slice(0, 2).join(' | '); } check('sixty games with these cards run clean', ok, msg); });

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
