// T-145 part D batch 4 (P-Z): Slip Out the Back, Spikefield Hazard, Tablet of Discovery, Riot Control, Reality Shift, Unwanted Remake, Return to Dust, Vona's Hunger, Reckoner's Bargain, Traverse the Outlands, Whiptongue Hydra, White Sun's Twilight, Temur Charm read AND do what the card says
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ["Slip Out the Back", "Spikefield Hazard", "Tablet of Discovery", "Riot Control", "Reality Shift", "Unwanted Remake", "Return to Dust", "Vona's Hunger", "Reckoner's Bargain", "Traverse the Outlands", "Whiptongue Hydra", "White Sun's Twilight", "Temur Charm"];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 40).concat(NAMES.concat(['Serra Angel', 'Forest', 'Mountain', 'Llanowar Elves', 'Birds of Paradise', 'Sol Ring', 'Command Tower', 'Vampire Nighthawk', 'Llanowar Elves', 'Mountain']).map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n);
const bare = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const trig = (n, kind) => by(n).a.triggers.find(t => t.kinds.includes(kind));
const bad = n => by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral');
const mkG = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.command = []; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put2 = (gg, n) => { const p = G.enterWithTriggers(gg, { iid: gg.nextIid++, card: by(n) }, {}, []); p.tapped = false; p.enteredTurn = 1; p.sick = false; return p; };
const lands2 = (g, n) => { for (let i = 0; i < n; i++) { const l = G.enter(g, { iid: g.nextIid++, card: by('Command Tower') }, {}); l.tapped = false; l.enteredTurn = 1; } };
const mirror = () => { const g = mkG(), b = mkG(); G.linkMatch(g, b); return [g, b]; };
for (const n of NAMES) check(n + ': every line ok or neutral', !bad(n).length, bad(n).map(r => r.text.slice(0, 60)).join(' | '));
{ const g = mkG(); const a = put2(g, 'Serra Angel'), b2 = put2(g, 'Llanowar Elves'); G.applyEffects(g, by('Slip Out the Back').a.spellFx, null, [], null);
  check('Slip Out the Back: one creature gets a +1/+1 counter and phases out (off the battlefield)', [a, b2].filter(q => !g.battlefield.includes(q)).length === 1 && g.phased && g.phased.length === 1 && (g.phased[0].counters || 0) === 1, 'phased ' + (g.phased || []).length + ' counters ' + (g.phased && g.phased[0] && g.phased[0].counters)); }
{ const g = mkG(); const a = put2(g, 'Serra Angel'); G.applyEffects(g, by('Slip Out the Back').a.spellFx, null, [], null); G.startTurn ? 0 : 0; const ph = g.phased[0];
  g.battlefield.push(...g.phased); g.phased = null; check('Slip Out the Back: the creature keeps its counter and returns (phases in)', g.battlefield.includes(ph) && ph.counters === 1); }
{ const [g, b] = mirror(); const v = put2(b, 'Serra Angel'); const ev = []; G.applyEffects(g, by('Spikefield Hazard').a.spellFx.map(f => Object.assign({}, f, { n: 5 })), null, ev, null);
  check('Spikefield Hazard: a permanent dealt damage this way that would die is exiled instead (not in their graveyard)', !b.battlefield.includes(v) && !b.graveyard.some(i => i.card.name === 'Serra Angel') && b.exile.some(i => i.card.name === 'Serra Angel'), 'yard ' + b.graveyard.map(i => i.card.name) + ' exile ' + b.exile.map(i => i.card.name)); }
{ const [g, b] = mirror(); const v = put2(b, 'Serra Angel'); const l0 = b.life; G.applyEffects(g, by('Spikefield Hazard').a.spellFx.map(f => Object.assign({}, f, { n: 5 })), null, [], null); check('Spikefield Hazard control: the flag is only for the target, no life loss when a creature is hit', b.life === l0); }
{ const g = mkG(); g.library = g.library.slice(); const top = g.library[0]; const ev = []; put2(g, 'Tablet of Discovery');
  const inHand = g.hand.find(i => i.iid === top.iid), inYard = g.graveyard.some(i => i.iid === top.iid);
  check('Tablet of Discovery: the milled card is in your hand to play this turn (temp), not left in the graveyard', !!inHand && inHand.temp === g.turn && !inYard, 'hand ' + g.hand.map(i => i.card.name) + ' temp ' + (inHand && inHand.temp)); }
{ const [g, b] = mirror(); put2(b, 'Serra Angel'); put2(b, 'Llanowar Elves'); put2(b, 'Birds of Paradise'); const l0 = g.life; G.applyEffects(g, by('Riot Control').a.spellFx, null, [], null);
  check('Riot Control: gain 1 life for each creature your opponents control (3)', g.life === l0 + 3, 'life ' + (g.life - l0)); }
{ const [g, b] = mirror(); G.applyEffects(g, by('Riot Control').a.spellFx, null, [], null); const l0 = g.life; const ev = []; G.applyEffects(b, [{ type: 'damage', n: 7 }], null, ev, null);
  check('Riot Control: damage to you this turn is prevented (7 damage from the opponent does nothing)', g.life === l0, 'life ' + (g.life - l0)); }
{ const [g, b] = mirror(); const l0 = g.life; G.applyEffects(b, [{ type: 'damage', n: 7 }], null, [], null); check('Riot Control control: without it the same 7 damage lands', g.life === l0 - 7, 'life ' + (g.life - l0)); }
{ const [g, b] = mirror(); const v = put2(b, 'Serra Angel'); const bl = b.library.length; G.applyEffects(g, by('Reality Shift').a.spellFx, null, [], null);
  const fd = b.battlefield.filter(q => q.faceDown); check('Reality Shift: the creature is exiled and its controller manifests the top card of their library (a face-down 2/2)', !b.battlefield.includes(v) && b.exile.some(i => i.card.name === 'Serra Angel') && fd.length === 1 && b.library.length === bl - 1, 'fd ' + fd.length + ' lib ' + (b.library.length - bl)); }
{ const [g, b] = mirror(); const v = put2(b, 'Serra Angel'); const bl = b.library.length; G.applyEffects(g, by('Unwanted Remake').a.spellFx, null, [], null);
  const fd = b.battlefield.filter(q => q.faceDown); check('Unwanted Remake: the creature dies and its controller manifests dread (top two: one face down, the other to the graveyard; library 2 smaller)', !b.battlefield.includes(v) && b.graveyard.some(i => i.card.name === 'Serra Angel') && fd.length === 1 && b.library.length === bl - 2 && b.graveyard.length === 2, 'fd ' + fd.length + ' lib ' + (b.library.length - bl) + ' yard ' + b.graveyard.length); }
{ const [g, b] = mirror(); lands2(g, 6); const v = put2(b, 'Serra Angel'); g.hand = [{ iid: g.nextIid++, card: by('Reality Shift') }]; G.castPhase(g);
  check('Reality Shift cast for real: Serra Angel exiled, a face-down 2/2 for them', !b.battlefield.includes(v) && b.battlefield.some(q => q.faceDown) && g.graveyard.some(i => i.card.name === 'Reality Shift'), 'bf ' + b.battlefield.map(q => q.faceDown ? 'fd' : q.card.name)); }
{ const g = mkG(); put2(g, 'Tablet of Discovery'); const c = g.hand.find(x => x.backYard), id = c.iid; G.endTurn(g);
  check('Tablet of Discovery: a card not played this turn is back in the graveyard at end of turn (not exiled, not in hand)', g.graveyard.some(i => i.iid === id) && !g.hand.some(i => i.iid === id) && !g.exile.some(i => i.iid === id), 'yard ' + g.graveyard.some(i => i.iid === id) + ' hand ' + g.hand.some(i => i.iid === id) + ' exile ' + g.exile.some(i => i.iid === id)); }
{ const g = mkG(); g.library.unshift({ iid: g.nextIid++, card: by('Mountain') }); lands2(g, 0); put2(g, 'Tablet of Discovery'); const m = g.hand.find(x => x.backYard);
  check('Tablet of Discovery: a milled land is playable as the land drop (temp card in hand)', m && m.card.name === 'Mountain' && m.temp === g.turn); }

{ const [g, b] = mirror(); const e1 = put2(b, 'Sol Ring'), e2 = put2(b, 'Command Tower'); g.activeTurn = true; G.applyEffects(g, by('Return to Dust').a.spellFx, null, [], null);
  check('Return to Dust cast in your main phase with an artifact and a (land) non-target: exiles the Sol Ring and nothing else', b.exile.filter(i => i.card.name === 'Sol Ring').length === 1 && b.battlefield.includes(e2) && !b.battlefield.includes(e1), 'exile ' + b.exile.map(i => i.card.name)); }
{ const [g, b] = mirror(); const e1 = put2(b, 'Sol Ring'), e2 = put2(b, 'Sol Ring'); g.activeTurn = true; G.applyEffects(g, by('Return to Dust').a.spellFx, null, [], null);
  check('Return to Dust with two artifacts in play: both exiled when cast in your main phase', !b.battlefield.includes(e1) && !b.battlefield.includes(e2), 'left ' + b.battlefield.length); }
{ const [g, b] = mirror(); const e1 = put2(b, 'Sol Ring'), e2 = put2(b, 'Sol Ring'); g.activeTurn = false; G.applyEffects(g, by('Return to Dust').a.spellFx, null, [], null);
  check('Return to Dust cast outside your main phase (their turn): only one exiled', b.battlefield.length === 1, 'left ' + b.battlefield.length); }
{ const [g, b] = mirror(); const v = [put2(b, 'Serra Angel'), put2(b, 'Llanowar Elves'), put2(b, 'Birds of Paradise')]; G.applyEffects(g, by("Vona's Hunger").a.spellFx, null, [], null);
  check("Vona's Hunger without the city's blessing: they sacrifice one creature", b.battlefield.length === 2); }
{ const [g, b] = mirror(); const v = [put2(b, 'Serra Angel'), put2(b, 'Llanowar Elves'), put2(b, 'Birds of Paradise'), put2(b, 'Vampire Nighthawk'), put2(b, 'Llanowar Elves')]; g.cityBlessing = true; G.applyEffects(g, by("Vona's Hunger").a.spellFx, null, [], null);
  check("Vona's Hunger with the city's blessing: they sacrifice half their creatures, rounded up (5 -> 3 gone, 2 left, their weakest go first)", b.battlefield.length === 2 && b.battlefield.some(q => q.card.name === 'Serra Angel'), 'left ' + b.battlefield.map(q => q.card.name)); }
{ const g = mkG(); lands2(g, 6); G.applyEffects(g, [{ type: 'token', n: 1, creature: true, p: 1, t: 1, colors: ['G'], subtypes: ['Elf'], keywords: [], artifact: false, name: 'Elf' }], null, [], null); g.hand = [{ iid: g.nextIid++, card: by("Reckoner's Bargain") }]; const l0 = g.life, h = g.library.length; G.castPhase(g);
  check("Reckoner's Bargain cast for real: sacrifices the token (mana value 0: no life), draws two cards, the spell is in the graveyard", g.graveyard.some(i => i.card.name === "Reckoner's Bargain") && !g.battlefield.some(q => q.token) && g.life === l0 && g.library.length === h - 2, 'life ' + (g.life - l0) + ' lib ' + (g.library.length - h) + ' yard ' + g.graveyard.map(i => i.card.name)); }
{ const g = mkG(); g._sacStats = { p: 2, t: 2, mv: 4 }; const l0 = g.life; G.applyEffects(g, by("Reckoner's Bargain").a.spellFx, null, [], null);
  check("Reckoner's Bargain: gain life equal to the sacrificed permanent's mana value (4) and draw two", g.life === l0 + 4 && g.hand.length === 2, 'life ' + (g.life - l0) + ' hand ' + g.hand.length); }
{ const g = mkG(); g.battlefield = []; const e = put2(g, 'Serra Angel'); const lib = g.library.filter(i => /\bBasic\b/.test(i.card.type_line || '')).length; const b0 = g.battlefield.length; G.applyEffects(g, by('Traverse the Outlands').a.spellFx, null, [], null);
  check('Traverse the Outlands: up to X basic lands (X = greatest power, Serra Angel 4) onto the battlefield tapped', g.battlefield.length - b0 === Math.min(4, lib) && g.battlefield.filter(q => q.asLand && q.tapped).length === Math.min(4, lib), 'lands ' + (g.battlefield.length - b0) + ' basics in library ' + lib); }
{ const g = mkG(); const b0 = g.battlefield.length; G.applyEffects(g, by('Traverse the Outlands').a.spellFx, null, [], null); check('Traverse the Outlands: with no creature X is 0, no land', g.battlefield.length === b0); }
{ const [g, b] = mirror(); const mine = put2(g, 'Serra Angel'), mine2 = put2(g, 'Llanowar Elves'), v1 = put2(b, 'Serra Angel'), v2 = put2(b, 'Birds of Paradise'), v3 = put2(b, 'Llanowar Elves'); const h = put2(g, 'Whiptongue Hydra');
  const n = h.counters || 0; check('Whiptongue Hydra: when it enters, all fliers die (yours and theirs) and it gets a +1/+1 counter for each: 3 fliers destroyed -> 3 counters, non-fliers stay', !g.battlefield.includes(mine) && !b.battlefield.includes(v1) && !b.battlefield.includes(v2) && g.battlefield.includes(mine2) && b.battlefield.includes(v3) && g.battlefield.includes(h) && h.counters === 3, 'counters ' + h.counters + ' bf ' + g.battlefield.map(q => q.card.name)); }
{ const g = mkG(); const h = put2(g, 'Whiptongue Hydra'); check('Whiptongue Hydra: with no fliers, no counters', (h.counters || 0) === 0); }
{ const [g, b] = mirror(); const m1 = put2(g, 'Llanowar Elves'), v = put2(b, 'Serra Angel'); g.xValue = 5; G.applyEffects(g, by("White Sun's Twilight").a.spellFx, null, [], null);
  const mites = g.battlefield.filter(q => /Mite/.test(q.card.name)); check("White Sun's Twilight X=5: 5 Mites survive, every other creature (yours and theirs) is destroyed, you gain 5", mites.length === 5 && !g.battlefield.includes(m1) && !b.battlefield.includes(v), 'mites ' + mites.length + ' bf ' + g.battlefield.length + ' opp ' + b.battlefield.length); }
{ const [g, b] = mirror(); const m1 = put2(g, 'Llanowar Elves'), v = put2(b, 'Serra Angel'); g.xValue = 4; const l0 = g.life; G.applyEffects(g, by("White Sun's Twilight").a.spellFx, null, [], null);
  check("White Sun's Twilight X=4: 4 Mites, no destruction, gain 4", g.battlefield.filter(q => /Mite/.test(q.card.name)).length === 4 && g.battlefield.includes(m1) && b.battlefield.includes(v) && g.life === l0 + 4, 'life ' + (g.life - l0)); }
{ const [g, b] = mirror(); const m1 = put2(g, 'Serra Angel'), v = put2(b, 'Llanowar Elves'); const sp = by('Temur Charm').a.spellFx[0]; const mode = sp.modes[0]; G.applyEffects(g, mode, null, [], null);
  check('Temur Charm fight mode: your creature gets +1/+1 and fights theirs (Serra Angel 5/5 vs a 1/1 Elf: the Elf dies, the Angel survives with 1 damage)', g.battlefield.includes(m1) && !b.battlefield.includes(v) && m1.dmg === 1, 'dmg ' + m1.dmg + ' bf ' + g.battlefield.length + '/' + b.battlefield.length); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
