// T-145 CT37 batch 1 (T-Z, digits): Valduk, Vexing Radgull, Undead Butler, Terra Magical Adept, Volcanic Vision, Worldsoul's Rage, Titania Nature's Force read AND do what the card says
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Valduk, Keeper of the Flame', 'Vexing Radgull', 'Undead Butler', 'Terra, Magical Adept', 'Volcanic Vision', "Worldsoul's Rage", "Titania, Nature's Force"];
const EXTRA = ['Serra Angel', 'Forest', 'Mountain', 'Llanowar Elves', 'Birds of Paradise', 'Sol Ring', 'Command Tower', 'Lightning Greaves', 'Lightning Bolt', 'Rhystic Study', 'Cancel', 'Island'];
const cards = base.cards.filter(c => !NAMES.concat(EXTRA).includes(c.name)).slice(0, 40).concat(NAMES.concat(EXTRA).map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n);
const trig = (n, kind) => by(n).a.triggers.find(t => t.kinds.includes(kind));
const bad = n => by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral' && !r.back);
const mkG = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.command = []; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (gg, n) => { const p = G.enterWithTriggers(gg, { iid: gg.nextIid++, card: by(n) }, {}, []); p.tapped = false; p.enteredTurn = 1; p.sick = false; return p; };
const mirror = () => { const g = mkG(), b = mkG(); G.linkMatch(g, b); return [g, b]; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const lands = (g, n) => { for (let i = 0; i < n; i++) { const l = G.enter(g, { iid: g.nextIid++, card: by('Command Tower') }, {}); l.tapped = false; l.enteredTurn = 1; } };
for (const n of NAMES) check(n + ': every line ok or neutral', !bad(n).length, bad(n).map(r => r.text.slice(0, 60)).join(' | '));
// Valduk
{ const g = mkG(); const v = put(g, 'Valduk, Keeper of the Flame'), e1 = put(g, 'Lightning Greaves'), e2 = put(g, 'Sol Ring'); e1.attachedTo = v.iid; e2.attachedTo = v.iid; e2.card.a.isEquipment; g.bfVer++;
  const before = g.battlefield.length; G.applyEffects(g, trig('Valduk, Keeper of the Flame', 'combat').fx, v, [], null); const toks = g.battlefield.filter(q => q.token && /Elemental/.test(q.card.name));
  check('Valduk: one 3/1 Elemental per Equipment attached (1 equipment here: Lightning Greaves; Sol Ring is not attached equipment)', toks.length === 1, toks.length); }
{ const g = mkG(); const v = put(g, 'Valduk, Keeper of the Flame'), e1 = put(g, 'Lightning Greaves'); e1.attachedTo = v.iid; g.bfVer++; G.applyEffects(g, trig('Valduk, Keeper of the Flame', 'combat').fx, v, [], null); const t = g.battlefield.find(q => q.token);
  check('Valduk: the token is marked to be exiled at the next end step', t && t.exileEnd === true); }
{ const g = mkG(); const v = put(g, 'Valduk, Keeper of the Flame'); G.applyEffects(g, trig('Valduk, Keeper of the Flame', 'combat').fx, v, [], null); check('Valduk: nothing attached, no token', !g.battlefield.some(q => q.token)); }
// Vexing Radgull
{ const g = mkG(); const r = put(g, 'Vexing Radgull'); G.applyEffects(g, trig('Vexing Radgull', 'combatDamage').fx, r, [], null); const a1 = g.goldOppRad; G.applyEffects(g, trig('Vexing Radgull', 'combatDamage').fx, r, [], null);
  check('Vexing Radgull (goldfish): first hit gives two rad counters, the second proliferates (3)', a1 === 2 && g.goldOppRad === 3, a1 + ' then ' + g.goldOppRad); }
{ const [g, b] = mirror(); const r = put(g, 'Vexing Radgull'); G.applyEffects(g, trig('Vexing Radgull', 'combatDamage').fx, r, [], null); const a1 = b.rad; G.applyEffects(g, trig('Vexing Radgull', 'combatDamage').fx, r, [], null);
  check('Vexing Radgull (real opponent): two rad counters, then proliferate adds one', a1 === 2 && b.rad === 3, a1 + ' then ' + b.rad); }
// Undead Butler
{ const g = mkG(); lands(g, 6); const bu = put(g, 'Undead Butler'); g.graveyard = [inst(g, 'Serra Angel')]; G.leavePerm(g, bu, [], 'graveyard');
  G.applyEffects(g, trig('Undead Butler', 'dies').fx, bu, [], null);
  check('Undead Butler: exiled, and the creature card goes to hand', g.hand.some(i => i.card.name === 'Serra Angel') && !g.graveyard.some(i => i.card.name === 'Undead Butler') && g.exile.some(i => i.card.name === 'Undead Butler'), 'hand ' + g.hand.map(i => i.card.name) + ' yard ' + g.graveyard.map(i => i.card.name)); }
{ const g = mkG(); lands(g, 6); const bu = put(g, 'Undead Butler'); g.graveyard = []; G.leavePerm(g, bu, [], 'graveyard'); G.applyEffects(g, trig('Undead Butler', 'dies').fx, bu, [], null);
  check('Undead Butler: with no other creature card it is not exiled and cannot return itself', g.graveyard.some(i => i.card.name === 'Undead Butler') && !g.hand.length); }
// Terra
{ const g = mkG(); const lib = [inst(g, 'Island'), inst(g, 'Rhystic Study'), inst(g, 'Forest'), inst(g, 'Island'), inst(g, 'Mountain'), inst(g, 'Cancel')]; const t = put(g, 'Terra, Magical Adept'); g.library = lib; g.graveyard = []; g.hand = []; G.applyEffects(g, trig('Terra, Magical Adept', 'etb').fx, t, [], null);
  check('Terra: mills five, the enchantment (Rhystic Study) goes to hand, the rest stay in the graveyard', g.hand.length === 1 && g.hand[0].card.name === 'Rhystic Study' && g.graveyard.length === 4 && g.library.length === 1, g.hand.map(i => i.card.name) + ' / yard ' + g.graveyard.length); }
{ const g = mkG(); const lib = [inst(g, 'Island'), inst(g, 'Forest'), inst(g, 'Island'), inst(g, 'Island'), inst(g, 'Mountain'), inst(g, 'Rhystic Study')]; const t = put(g, 'Terra, Magical Adept'); g.library = lib; g.graveyard = []; g.hand = []; G.applyEffects(g, trig('Terra, Magical Adept', 'etb').fx, t, [], null);
  check('Terra: an enchantment sixth from the top is not milled, so nothing to hand', g.hand.length === 0 && g.graveyard.length === 5); }
// Volcanic Vision
{ const [g, b] = mirror(); b.battlefield = []; const small = put(b, 'Llanowar Elves'), big = put(b, 'Serra Angel'); g.graveyard.push(inst(g, 'Lightning Bolt'));
  g.xValue = 0; g.lastCast = { card: by('Volcanic Vision') }; G.applyEffects(g, by('Volcanic Vision').a.spellFx, null, [], null);
  check('Volcanic Vision: returns the spell and deals its mana value (1) to each opposing creature: the Elves die, the Angel lives', g.hand.some(i => i.card.name === 'Lightning Bolt') && !b.battlefield.includes(small) && b.battlefield.includes(big) && big.dmg === 1, 'elves in play ' + b.battlefield.includes(small) + ' dmg ' + big.dmg); }
check('Volcanic Vision is exiled, not put into the graveyard (selfExile)', by('Volcanic Vision').a.selfExile === true);
// Worldsoul's Rage
{ const g = mkG(); g.hand = [inst(g, 'Forest'), inst(g, 'Mountain'), inst(g, 'Lightning Bolt')]; g.graveyard = [inst(g, 'Island'), inst(g, 'Command Tower')]; g.xValue = 3; G.applyEffects(g, [by("Worldsoul's Rage").a.spellFx[1]], null, [], null);
  const lands = g.battlefield.filter(q => q.asLand || q.card.a.isLand);
  check("Worldsoul's Rage X=3: three lands (hand first) enter tapped", lands.length === 3 && lands.every(q => q.tapped) && g.hand.length === 1 && g.hand[0].card.name === 'Lightning Bolt' && g.graveyard.length === 1, lands.length + ' tapped ' + lands.map(q => q.tapped)); }
{ const g = mkG(); g.hand = [inst(g, 'Forest')]; g.xValue = 0; G.applyEffects(g, [by("Worldsoul's Rage").a.spellFx[1]], null, [], null); check("Worldsoul's Rage X=0: no land", g.battlefield.length === 0); }
check("Worldsoul's Rage: damage half is X damage to any target (unchanged)", by("Worldsoul's Rage").a.spellFx[0].type === 'damage' && by("Worldsoul's Rage").a.spellFx[0].n === 'X');
// Titania
{ const t = by("Titania, Nature's Force"); check("Titania: lands from the graveyard limited to 'Forest'", t.a.statics.landsFromYard === 'Forest'); }
{ const g = mkG(); put(g, "Titania, Nature's Force"); g.graveyard = [inst(g, 'Mountain'), inst(g, 'Forest')]; g.hand = []; g.turn = 6; g.landsPlayedThisTurn = 0; g.bfVer++; G.landStep(g);
  const gotF = g.hand.concat(g.battlefield).some(x => (x.card || x).name === 'Forest') || g.battlefield.some(q => /Forest/.test(q.card.name)); const mtnBack = g.hand.some(i => i.card.name === 'Mountain');
  check("Titania: the Forest in the graveyard is playable, the Mountain is not taken", gotF && !mtnBack && g.graveyard.some(i => i.card.name === 'Mountain'), 'hand ' + g.hand.map(i => i.card.name) + ' yard ' + g.graveyard.map(i => i.card.name)); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
