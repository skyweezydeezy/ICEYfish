// T-145 part D batch 6 (P-Z): Sun Droplet (real opponent), Virtue of Loyalty, Strength of the Tajuru, Thousand Moons Smithy, Too Greedily Too Deep read AND do what the card says
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ["Sun Droplet", "Virtue of Loyalty", "Strength of the Tajuru", "Thousand Moons Smithy", "Too Greedily, Too Deep"];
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
for (const n of NAMES.filter(x => !/^(?:Island|Swamp|Plains|Wastes|The Necrobloom)$/.test(x))) check(n + ': every line ok or neutral', !bad(n).length, bad(n).map(r => r.text.slice(0, 60)).join(' | '));
const tok = (g, name, sub, extra) => { G.applyEffects(g, [Object.assign({ type: 'token', n: 1, tapped: false, creature: true, p: 2, t: 2, colors: ['B'], subtypes: [sub], keywords: [], artifact: false, name }, extra || {})], null, [], null); return g.battlefield[g.battlefield.length - 1]; };
const trigFx = (n, kind) => trig(n, kind).fx;
for (const n of NAMES) check(n + ': every line ok or neutral', !bad(n).length, bad(n).map(r => r.text.slice(0, 60)).join(' | '));
{ const [g, b] = mirror(); const sd = put2(g, 'Sun Droplet'); const l0 = g.life; G.applyEffects(b, [{ type: 'damage', n: 5 }], null, [], null);
  check('Sun Droplet: when the real opponent deals you 5 damage, 5 charge counters go on it (and you lose 5)', g.life === l0 - 5 && sd.other && sd.other.charge === 5, 'life ' + (g.life - l0) + ' charge ' + (sd.other && sd.other.charge)); }
{ const [g, b] = mirror(); const sd = put2(g, 'Sun Droplet'); G.applyEffects(b, [{ type: 'drain', n: 4 }], null, [], null); check('Sun Droplet: life loss (drain) is not damage: no counters', !(sd.other && sd.other.charge > 0), 'charge ' + (sd.other && sd.other.charge)); }
{ const [g, b] = mirror(); const sd = put2(g, 'Sun Droplet'); G.applyEffects(g, trigFx('Sun Droplet', 'upkeep'), sd, [], null); check('Sun Droplet: at upkeep with no counter you gain nothing (no free life)', g.life === mkG().life); }
{ const [g, b] = mirror(); const sd = put2(g, 'Sun Droplet'); sd.other = { charge: 3 }; const l0 = g.life; G.applyEffects(g, trigFx('Sun Droplet', 'upkeep'), sd, [], null); check('Sun Droplet: at upkeep it removes a counter and you gain 1 life', g.life === l0 + 1 && sd.other.charge === 2, 'life ' + (g.life - l0) + ' charge ' + sd.other.charge); }
{ const t = trig('Sun Droplet', 'upkeep'); check('Sun Droplet: the upkeep trigger is for EACH upkeep (each: true)', t.each === true); }
{ const [g, b] = mirror(); const sd = put2(g, 'Sun Droplet'); sd.other = { charge: 2 }; const l0 = g.life; G.eachTurnTriggers ? 0 : 0; const ev = []; G.applyEffects(g, trigFx('Sun Droplet', 'upkeep'), sd, ev, null); G.applyEffects(g, trigFx('Sun Droplet', 'upkeep'), sd, ev, null); check('Sun Droplet: two upkeeps (yours and theirs) take two counters and give 2 life', sd.other.charge === 0 && g.life === l0 + 2); }
{ const g = mkG(); const a = put2(g, 'Serra Angel'), e = put2(g, 'Llanowar Elves'); a.tapped = true; e.tapped = true; G.applyEffects(g, trigFx('Virtue of Loyalty', 'end'), null, [], null);
  check('Virtue of Loyalty: a +1/+1 counter on each creature you control and they untap', a.counters === 1 && e.counters === 1 && !a.tapped && !e.tapped, 'tapped ' + a.tapped + e.tapped); }
{ const g = mkG(); const a = put2(g, 'Serra Angel'), e = put2(g, 'Llanowar Elves'), f = put2(g, 'Birds of Paradise'); g.xValue = 2; g.lastCast = { card: by('Strength of the Tajuru'), kicks: 1 }; G.applyEffects(g, by('Strength of the Tajuru').a.spellFx, null, [], null);
  const got = [a, e, f].filter(q => q.counters === 2); check('Strength of the Tajuru kicked once, X=2: two target creatures (not all three) get two +1/+1 counters each', got.length === 2 && [a, e, f].filter(q => q.counters > 0).length === 2, 'counters ' + [a, e, f].map(q => q.counters)); }
{ const g = mkG(); const a = put2(g, 'Serra Angel'), e = put2(g, 'Llanowar Elves'); g.xValue = 3; g.lastCast = { card: by('Strength of the Tajuru'), kicks: 0 }; G.applyEffects(g, by('Strength of the Tajuru').a.spellFx, null, [], null);
  check('Strength of the Tajuru not kicked, X=3: exactly one creature gets three counters', [a, e].filter(q => q.counters === 3).length === 1 && [a, e].filter(q => q.counters > 0).length === 1, 'counters ' + [a, e].map(q => q.counters)); }
{ const g = mkG(); const sm = put2(g, 'Thousand Moons Smithy'); for (let i = 0; i < 2; i++) put2(g, 'Llanowar Elves'); G.applyEffects(g, trigFx('Thousand Moons Smithy', 'main'), sm, [], null);
  check('Thousand Moons Smithy: with four untapped artifacts/creatures (Smithy, its Gnome, two Elves) it does NOT transform (and taps nothing)', !sm.transformed && g.battlefield.filter(q => q.tapped).length === 0, 'tapped ' + g.battlefield.filter(q => q.tapped).length); }
{ const g = mkG(); const sm = put2(g, 'Thousand Moons Smithy'); const els = []; for (let i = 0; i < 6; i++) els.push(put2(g, 'Llanowar Elves')); const before = sm.card.name; G.applyEffects(g, trigFx('Thousand Moons Smithy', 'main'), sm, [], null);
  const tapped = g.battlefield.filter(q => q.tapped).length; check('Thousand Moons Smithy: with enough permanents it taps five and transforms (a different card face)', tapped === 5 && sm.card.name !== before, 'tapped ' + tapped + ' now ' + sm.card.name); }
{ const [g, b] = mirror(); const dead = { iid: g.nextIid++, card: by('Serra Angel') }; g.graveyard = [dead]; const mine = put2(g, 'Llanowar Elves'), big = put2(b, 'Vampire Nighthawk'), tough = put2(b, 'Serra Angel');
  G.applyEffects(g, by('Too Greedily, Too Deep').a.spellFx, null, [], null); const ang = g.battlefield.find(q => q.card.name === 'Serra Angel' && q.inst === dead);
  check('Too Greedily, Too Deep: Serra Angel (power 4) comes back under your control and deals 4 damage to each OTHER creature (your Elves and their 3-toughness Nighthawk die, their 4-toughness Angel does too)', ang && !g.battlefield.includes(mine) && !b.battlefield.includes(big) && !b.battlefield.includes(tough) && g.battlefield.includes(ang) && !(ang.dmg > 0), 'mine ' + g.battlefield.map(q => q.card.name) + ' theirs ' + b.battlefield.map(q => q.card.name)); }
{ const [g, b] = mirror(); g.graveyard = [{ iid: g.nextIid++, card: by('Llanowar Elves') }]; const big = put2(b, 'Serra Angel'); G.applyEffects(g, by('Too Greedily, Too Deep').a.spellFx, null, [], null);
  check('Too Greedily, Too Deep with a 1-power creature: their 4-toughness Angel survives with 1 damage marked', b.battlefield.includes(big) && big.dmg === 1, 'dmg ' + big.dmg); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
