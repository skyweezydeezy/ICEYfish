// T-145 part S (CT36) batch 1: Stargaze, Strixhaven Stadium, Scuzzback Scrounger, Sauron the Dark Lord, Sword of Once and Future, Scythecat Cub,
// Shadowgrange Archfiend (+ madness with life), Scapeshift, Suspend, Saw in Half: every line read AND the effect does what the card says
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Stargaze', 'Strixhaven Stadium', 'Scuzzback Scrounger', 'Sauron, the Dark Lord', 'Sword of Once and Future', 'Scythecat Cub', 'Shadowgrange Archfiend', 'Scapeshift', 'Suspend', 'Saw in Half'];
const EXTRA = ['Serra Angel', 'Llanowar Elves', 'Vampire Nighthawk', 'Lightning Bolt', 'Harmonize', 'Island', 'Swamp', 'Forest', 'Mountain', 'Plains', 'Command Tower', 'Sol Ring', 'Lightning Bolt'];
const cards = base.cards.filter(c => !NAMES.concat(EXTRA).includes(c.name)).slice(0, 40).concat(NAMES.concat(EXTRA).map(n => find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n);
const bad = n => by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral');
const mkG = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.command = []; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (gg, n) => { const p = G.enterWithTriggers(gg, { iid: gg.nextIid++, card: by(n) }, {}, []); p.tapped = false; p.enteredTurn = 1; p.sick = false; return p; };
const mirror = () => { const g = mkG(), b = mkG(); G.linkMatch(g, b); return [g, b]; };
const lib = (g, ...ns) => { g.library = ns.map(n => ({ iid: g.nextIid++, card: by(n) })).concat(g.library); };
const trig = (n, kind) => by(n).a.triggers.find(t => t.kinds.includes(kind));
for (const n of NAMES) check(n + ': every line ok or neutral', !bad(n).length, bad(n).map(r => r.text.slice(0, 60)).join(' | '));

{ const g = mkG(); g.xValue = 3; g.life = 40; lib(g, 'Serra Angel', 'Island', 'Swamp', 'Forest', 'Mountain', 'Plains'); const h = g.hand.length, y = g.graveyard.length, l0 = g.library.length;
  G.applyEffects(g, by('Stargaze').a.spellFx, null, [], null);
  check('Stargaze X=3: look at six cards, three to your hand, three to the graveyard, lose 3 life', g.hand.length === h + 3 && g.graveyard.length === y + 3 && g.library.length === l0 - 6 && g.life === 37, `hand +${g.hand.length - h} yard +${g.graveyard.length - y} lib -${l0 - g.library.length} life ${g.life}`); }
{ const g = mkG(); g.xValue = 0; const h = g.hand.length, l0 = g.library.length; G.applyEffects(g, by('Stargaze').a.spellFx, null, [], null); check('Stargaze X=0: nothing is looked at', g.hand.length === h && g.library.length === l0); }

{ const g = mkG(); const s = put(g, 'Strixhaven Stadium'); s.other = { point: 8 }; const fx = trig('Strixhaven Stadium', 'combatDamage').fx;
  G.applyEffects(g, fx, s, [], null); check('Strixhaven Stadium: the ninth counter does nothing yet', s.other.point === 9 && !g.killTurn && g.damage < O.oppLife, 'points ' + s.other.point);
  G.applyEffects(g, fx, s, [], null); check('Strixhaven Stadium: the tenth counter removes them all and that player loses the game', (s.other.point || 0) === 0 && g.killTurn != null, 'points ' + s.other.point + ' kill ' + g.killTurn); }
{ const [g, b] = mirror(); const s = put(g, 'Strixhaven Stadium'); s.other = { point: 9 }; G.applyEffects(g, trig('Strixhaven Stadium', 'combatDamage').fx, s, [], null); check('Strixhaven Stadium in a match: the opponent loses', g.match && g.match.winner === g.pid, JSON.stringify(g.match && g.match.winner)); }

{ const g = mkG(); const sc = put(g, 'Scuzzback Scrounger'), bear = put(g, 'Serra Angel'); const t = g.battlefield.length; G.applyEffects(g, trig('Scuzzback Scrounger', 'main').fx, sc, [], null);
  check('Scuzzback Scrounger: blights 1 (a -1/-1 counter on a creature you control) and then makes a Treasure', g.battlefield.some(q => q.card.name === 'Treasure') && (bear.counters === -1 || sc.counters === -1), 'bear ' + bear.counters + ' scrounger ' + sc.counters); }
{ const g = mkG(); const sc = put(g, 'Scuzzback Scrounger'); sc.counters = -1; const t = g.battlefield.length; G.applyEffects(g, trig('Scuzzback Scrounger', 'main').fx, sc, [], null);
  check('Scuzzback Scrounger: no creature that survives a -1/-1 counter (it is a 1/3 with one counter already... or none): no Treasure unless a blight was paid', g.battlefield.length === t + (sc.counters === -2 ? 1 : 0), 'counters ' + sc.counters); }
{ const g = mkG(); const sc = put(g, 'Scuzzback Scrounger'); sc.counters = -2; const t = g.battlefield.length; G.applyEffects(g, trig('Scuzzback Scrounger', 'main').fx, sc, [], null);
  check('Scuzzback Scrounger: a creature that would die to the counter is not blighted, and no Treasure is made', sc.counters === -2 && g.battlefield.length === t, 'counters ' + sc.counters); }

{ const g = mkG(); const s = put(g, 'Sauron, the Dark Lord'); g.hand = [{ iid: g.nextIid++, card: by('Island') }]; lib(g, 'Plains', 'Swamp', 'Forest', 'Mountain', 'Serra Angel'); G.applyEffects(g, trig('Sauron, the Dark Lord', 'ringTempts').fx, s, [], null);
  check('Sauron: the Ring tempts you: discard your hand (1 card, to the graveyard) and draw four', g.hand.length === 4 && g.graveyard.some(i => i.card.name === 'Island'), 'hand ' + g.hand.length); }
{ const g = mkG(); const s = put(g, 'Sauron, the Dark Lord'); g.hand = ['Island', 'Swamp', 'Forest', 'Mountain', 'Plains'].map(n => ({ iid: g.nextIid++, card: by(n) })); const gy = g.graveyard.length; G.applyEffects(g, trig('Sauron, the Dark Lord', 'ringTempts').fx, s, [], null);
  check('Sauron: with a full hand it keeps the hand (the discard is optional: no card is drawn without it)', g.hand.length === 5 && g.graveyard.length === gy, 'hand ' + g.hand.length); }

{ const g = mkG(); const sw = put(g, 'Sword of Once and Future'); const bolt = { iid: g.nextIid++, card: by('Lightning Bolt') }, ang = { iid: g.nextIid++, card: by('Harmonize') }; g.graveyard = [bolt, ang]; g.life = 40;
  const ev = []; G.applyEffects(g, trig('Sword of Once and Future', 'combatDamage').fx, sw, ev, null);
  check('Sword of Once and Future: casts an instant or sorcery of mana value 2 or less from the graveyard for free and exiles it (Harmonize is mana value 3: not it)', g.exile.includes(bolt) && !g.graveyard.includes(bolt) && g.graveyard.includes(ang), 'bolt in exile ' + g.exile.includes(bolt)); }
{ const g = mkG(); const sw = put(g, 'Sword of Once and Future'); const ang = { iid: g.nextIid++, card: by('Harmonize') }; g.graveyard = [ang]; G.applyEffects(g, trig('Sword of Once and Future', 'combatDamage').fx, sw, [], null); check('Sword of Once and Future: a mana value 3 spell is not cast', g.graveyard.includes(ang)); }

{ const g = mkG(); const c = put(g, 'Scythecat Cub'), e = put(g, 'Llanowar Elves'); const fx = trig('Scythecat Cub', 'landfall').fx;
  G.applyEffects(g, fx, c, [], null); const first = (c.counters || 0) + (e.counters || 0);
  check('Scythecat Cub: the first landfall puts one +1/+1 counter', first === 1, 'counters ' + first);
  G.applyEffects(g, fx, c, [], null); const second = (c.counters || 0) + (e.counters || 0);
  check('Scythecat Cub: the second landfall of the turn doubles the counters on that creature instead (1 -> 2, not 1 -> 3... and not a new counter)', second === 2, 'counters ' + second);
  G.applyEffects(g, fx, c, [], null); const third = (c.counters || 0) + (e.counters || 0);
  check('Scythecat Cub: the third landfall puts a plain counter again (2 -> 3)', third === 3, 'counters ' + third); }

{ const [g, b] = mirror(); const big = put(b, 'Serra Angel'), small = put(b, 'Llanowar Elves'); g.life = 20; const sh = G.enter(g, { iid: g.nextIid++, card: by('Shadowgrange Archfiend') }, {}); G.applyEffects(g, trig('Shadowgrange Archfiend', 'etb').fx, sh, [], null);
  check('Shadowgrange Archfiend: each opponent sacrifices the creature with the greatest power (Serra Angel, not the Elves) and you gain life equal to it', !b.battlefield.includes(big) && b.battlefield.includes(small) && g.life === 24, 'life ' + g.life + ' angel on bf ' + b.battlefield.includes(big)); }
{ const [g, b] = mirror(); g.life = 20; const sh = G.enter(g, { iid: g.nextIid++, card: by('Shadowgrange Archfiend') }, {}); G.applyEffects(g, trig('Shadowgrange Archfiend', 'etb').fx, sh, [], null); check('Shadowgrange Archfiend: no creature to sacrifice, no life', g.life === 20); }
{ const g = mkG(); g.life = 40; const m = by('Shadowgrange Archfiend').a; check('Shadowgrange Archfiend: madness costs {2}{B} and 8 life', m.madness && m.madnessLife === 8, JSON.stringify(m.madness) + ' life ' + m.madnessLife); }
{ const g = mkG(); g.life = 40; for (let i = 0; i < 3; i++) { const l = G.enter(g, { iid: g.nextIid++, card: by('Swamp') }, {}); l.tapped = false; }
  const sh = { iid: g.nextIid++, card: by('Shadowgrange Archfiend') }; g.hand = [sh]; g.graveyard = []; g.discardBatch = null; G.applyEffects(g, [{ type: 'discardHand' }], null, [], null);
  check('Shadowgrange Archfiend: discarded with plenty of life and mana, it is cast for its madness cost (life -8)', g.battlefield.some(q => q.card.name === 'Shadowgrange Archfiend') && g.life === 32, 'life ' + g.life); }
{ const g = mkG(); g.life = 9; for (let i = 0; i < 3; i++) { const l = G.enter(g, { iid: g.nextIid++, card: by('Swamp') }, {}); l.tapped = false; }
  const sh = { iid: g.nextIid++, card: by('Shadowgrange Archfiend') }; g.hand = [sh]; g.graveyard = []; G.applyEffects(g, [{ type: 'discardHand' }], null, [], null);
  check('Shadowgrange Archfiend: at 9 life the autopilot does not pay 8 life for madness', g.graveyard.includes(sh) && g.life === 9, 'life ' + g.life); }

{ const g = mkG(); for (let i = 0; i < 4; i++) { const l = G.enter(g, { iid: g.nextIid++, card: by('Forest') }, {}); l.tapped = true; } const cmd = G.enter(g, { iid: g.nextIid++, card: by('Command Tower') }, {}); cmd.tapped = true;
  g.library = ['Mountain', 'Island', 'Plains', 'Swamp', 'Serra Angel'].map(n => ({ iid: g.nextIid++, card: by(n) })).concat(g.library); const L0 = g.library.filter(i => i.card.a.isLand).length; G.applyEffects(g, by('Scapeshift').a.spellFx, null, [], null);
  const lands = g.battlefield.filter(q => q.asLand); check('Scapeshift: sacrifices tapped basics (four Forests) and fetches that many lands tapped; the Command Tower stays', lands.length === 5 && lands.filter(q => q.card.name === 'Forest').length === 0 && lands.includes(cmd) && lands.filter(q => q !== cmd).every(q => q.tapped) && g.graveyard.filter(i => i.card.name === 'Forest').length === 4, lands.map(q => q.card.name).join(',')); }
{ const g = mkG(); const l = G.enter(g, { iid: g.nextIid++, card: by('Forest') }, {}); l.tapped = false; G.applyEffects(g, by('Scapeshift').a.spellFx, null, [], null); check('Scapeshift: an untapped land is kept (its mana is worth more)', g.battlefield.includes(l)); }

{ const [g, b] = mirror(); const v = put(b, 'Serra Angel'); const sw = G.applyEffects(g, by('Suspend').a.spellFx, null, [], null); const inst = b.exile.find(i => i.card.name === 'Serra Angel');
  check('Suspend: the creature is exiled with two time counters', !b.battlefield.includes(v) && inst && inst.suspendN === 2, inst && inst.suspendN);
  G.beginTurn(b); check('Suspend: one counter is removed at its owner\'s upkeep', inst.suspendN === 1 && !b.battlefield.some(q => q.card.name === 'Serra Angel'), 'counters ' + inst.suspendN);
  G.beginTurn(b); const back = b.battlefield.find(q => q.card.name === 'Serra Angel'); check('Suspend: the last counter is removed: it is cast for free and has haste', !!back && back.sick === false && !b.exile.includes(inst), 'back ' + !!back); }

{ const [g, b] = mirror(); const v = put(b, 'Serra Angel'); G.applyEffects(g, by('Saw in Half').a.spellFx, null, [], null); const ts = b.battlefield.filter(q => q.card.name === 'Serra Angel');
  check('Saw in Half: the creature dies and its controller gets two token copies with half the power and toughness (4/4 -> 2/2)', !b.battlefield.includes(v) && ts.length === 2 && ts.every(q => q.token && G.powerOf(b, q) === 2 && G.toughnessOf(b, q) === 2), ts.map(q => G.powerOf(b, q) + '/' + G.toughnessOf(b, q)).join(' ')); }
{ const [g, b] = mirror(); const v = put(b, 'Vampire Nighthawk'); G.applyEffects(g, by('Saw in Half').a.spellFx, null, [], null); const ts = b.battlefield.filter(q => q.card.name === 'Vampire Nighthawk');
  check('Saw in Half: 2/3 -> two 1/2 tokens (rounded up each time)', ts.length === 2 && ts.every(q => G.powerOf(b, q) === 1 && G.toughnessOf(b, q) === 2), ts.map(q => G.powerOf(b, q) + '/' + G.toughnessOf(b, q)).join(' ')); }

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
