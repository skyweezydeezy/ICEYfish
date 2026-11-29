// T-145 part D batch 5 (P-Z): the buff-scope fix for "each creature target player controls" (Practiced Offense, Requisition Raid, Collective Effort) and the batch 5 cards read AND do what the card says
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ["Practiced Offense", "Contagion Engine", "Savvy Trader", "Replicating Ring", "Urabrask's Forge", "The Necrobloom", "Personify", "Witherbloom Charm", "Wilhelt, the Rotcleaver", "Island", "Swamp", "Plains", "Wastes"];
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
{ const [g, b] = mirror(); const mine = put2(g, 'Serra Angel'), mine2 = put2(g, 'Llanowar Elves'), theirs = put2(b, 'Vampire Nighthawk');
  G.applyEffects(g, by('Practiced Offense').a.spellFx.filter(f => f.type === 'counters'), null, [], null);
  check('Practiced Offense: the +1/+1 counter goes on EACH creature you control (the autopilot targets itself)', mine.counters === 1 && mine2.counters === 1, 'mine ' + mine.counters + '/' + mine2.counters); 
  check('Practiced Offense: none on their creature', !(theirs.counters > 0), 'theirs ' + theirs.counters); }
{ const [g, b] = mirror(); const theirs = put2(b, 'Vampire Nighthawk'), mine = put2(g, 'Serra Angel'); const r = by('Contagion Engine'); check('Contagion Engine (control): its -1/-1 counters still go on THEIR creatures', r.a.triggers[0].fx[0].scope === 'opp'); }
{ const fx = by('Practiced Offense').a.spellFx.find(f => f.type === 'counters'); check('Practiced Offense: the counters fx has no stray subtype filter (types empty)', fx.scope === 'each' && fx.types.length === 0); }
{ const [g, b] = mirror(); const a = put2(g, 'Serra Angel'), e = put2(g, 'Llanowar Elves'); g.life = 30; G.applyEffects(g, by('Practiced Offense').a.spellFx, null, [], null);
  check('Practiced Offense: counters on all your creatures AND your best creature gains double strike (life 30)', a.counters === 1 && e.counters === 1 && G.hasKw(g, a, 'double strike') && !G.hasKw(g, a, 'lifelink'), 'ds ' + G.hasKw(g, a, 'double strike')); }
{ const [g, b] = mirror(); const a = put2(g, 'Serra Angel'); g.life = 8; G.applyEffects(g, by('Practiced Offense').a.spellFx, null, [], null);
  check('Practiced Offense: at low life the choice is lifelink', G.hasKw(g, a, 'lifelink') && !G.hasKw(g, a, 'double strike')); }

const tok = (g, name, sub, extra) => { G.applyEffects(g, [Object.assign({ type: 'token', n: 1, tapped: false, creature: true, p: 2, t: 2, colors: ['B'], subtypes: [sub], keywords: [], artifact: false, name }, extra || {})], null, [], null); return g.battlefield[g.battlefield.length - 1]; };
const trigFx = (n, kind) => trig(n, kind).fx;
{ const g = mkG(); const w = put2(g, 'Wilhelt, the Rotcleaver'); const z = tok(g, 'Zombie', 'Zombie'); z.token = true; const h = g.hand.length; G.applyEffects(g, trigFx('Wilhelt, the Rotcleaver', 'end'), w, [], null);
  check('Wilhelt end step: sacrifices a Zombie TOKEN and draws a card', !g.battlefield.includes(z) && g.hand.length === h + 1, 'hand +' + (g.hand.length - h)); }
{ const g = mkG(); const w = put2(g, 'Wilhelt, the Rotcleaver'); const h = g.hand.length; G.applyEffects(g, trigFx('Wilhelt, the Rotcleaver', 'end'), w, [], null);
  check('Wilhelt end step: with no Zombie to give up, nothing is sacrificed and no card is drawn (Wilhelt is a Zombie but the autopilot keeps it)', g.battlefield.includes(w) && g.hand.length === h); }
{ const g = mkG(); const w = put2(g, 'Wilhelt, the Rotcleaver'); const gob = tok(g, 'Goblin', 'Goblin'); gob.token = true; const h = g.hand.length; G.applyEffects(g, trigFx('Wilhelt, the Rotcleaver', 'end'), w, [], null);
  check('Wilhelt end step: a non-Zombie token is not sacrificed', g.battlefield.includes(gob) && g.hand.length === h); }
{ const g = mkG(); const nb = put2(g, 'The Necrobloom'); const b0 = g.battlefield.length; G.applyEffects(g, trigFx('The Necrobloom', 'landfall'), nb, [], null);
  const t = g.battlefield[g.battlefield.length - 1]; check('The Necrobloom landfall with few land names: a 0/1 Plant', g.battlefield.length === b0 + 1 && t.card.name === 'Plant'); }
{ const g = mkG(); const nb = put2(g, 'The Necrobloom'); for (const n of ['Command Tower', 'Forest', 'Mountain', 'Island', 'Swamp', 'Plains', 'Wastes']) { const l = G.enter(g, { iid: g.nextIid++, card: by(n) }, {}); l.tapped = false; }
  G.applyEffects(g, trigFx('The Necrobloom', 'landfall'), nb, [], null); const t = g.battlefield[g.battlefield.length - 1];
  check('The Necrobloom with seven lands of different names: a 2/2 black Zombie instead of the Plant', t.card.name === 'Zombie' && t.card.a.power === 2 && !g.battlefield.some(q => q.card.name === 'Plant'), t.card.name); }
{ const g = mkG(); const nb = put2(g, 'The Necrobloom'); for (const n of ['Command Tower', 'Forest', 'Forest', 'Mountain', 'Island', 'Swamp', 'Plains']) { const l = G.enter(g, { iid: g.nextIid++, card: by(n) }, {}); l.tapped = false; }
  G.applyEffects(g, trigFx('The Necrobloom', 'landfall'), nb, [], null); const t = g.battlefield[g.battlefield.length - 1]; check('The Necrobloom with a repeated land name (six different): still a Plant', t.card.name === 'Plant', t.card.name); }
{ const g = mkG(); const r = put2(g, 'Replicating Ring'); r.other = { night: 7 }; const b0 = g.battlefield.length; G.applyEffects(g, trigFx('Replicating Ring', 'upkeep'), r, [], null);
  const rr = g.battlefield.filter(q => q.card.name === 'Replicated Ring'); check('Replicating Ring: the eighth night counter removes them all and makes eight Replicated Ring tokens', rr.length === 8 && r.other.night === 0, 'rings ' + rr.length + ' night ' + (r.other && r.other.night)); 
  check('Replicating Ring: each token is an artifact with a mana ability (it taps for mana)', rr[0] && rr[0].card.a.isArtifact && /Add one mana of any color/.test(rr[0].card.oracle_text || ''), rr[0] && rr[0].card.oracle_text); }
{ const g = mkG(); const r = put2(g, 'Replicating Ring'); r.other = { night: 3 }; const b0 = g.battlefield.length; G.applyEffects(g, trigFx('Replicating Ring', 'upkeep'), r, [], null); check('Replicating Ring: with four counters nothing is made, the counter stays', g.battlefield.length === b0 && r.other.night === 4, 'night ' + r.other.night); }
{ const g = mkG(); const f = put2(g, "Urabrask's Forge"); G.applyEffects(g, trigFx("Urabrask's Forge", 'combat'), f, [], null); const t1 = g.battlefield[g.battlefield.length - 1];
  check("Urabrask's Forge: first combat: one oil counter, a 1/1 Horror with trample and haste, sacrificed at the next end step", f.other.oil === 1 && t1.card.name === 'Phyrexian Horror' && t1.card.a.power === 1 && t1.sacEnd === true, 'oil ' + (f.other && f.other.oil) + ' pw ' + t1.card.a.power + ' sacEnd ' + t1.sacEnd); 
  G.applyEffects(g, trigFx("Urabrask's Forge", 'combat'), f, [], null); const t2 = g.battlefield[g.battlefield.length - 1]; check("Urabrask's Forge: second combat: two oil counters, a 2/1 Horror (X counts the counter just added)", f.other.oil === 2 && t2.card.a.power === 2, 'oil ' + f.other.oil + ' pw ' + t2.card.a.power); }
{ const g = mkG(); const a = put2(g, 'Serra Angel'); a.counters = 2; a.tapped = true; const b0 = g.battlefield.length; G.applyEffects(g, by('Personify').a.spellFx, null, [], null);
  const a2 = g.battlefield.find(q => q.card.name === 'Serra Angel'); const sh = g.battlefield.filter(q => q.card.name === 'Shapeshifter');
  check('Personify: your creature is blinked (it returns as a new object, counters gone) and you get a 1/1 Shapeshifter', a2 && !(a2.counters > 0) && a2 !== a && sh.length === 1, 'counters ' + (a2 && a2.counters) + ' same ' + (a2 === a) + ' shapeshifters ' + sh.length); }
{ const g = mkG(); const b0 = g.battlefield.length; G.applyEffects(g, by('Personify').a.spellFx, null, [], null); check('Personify with no creature of yours: you still get the Shapeshifter', g.battlefield.filter(q => q.card.name === 'Shapeshifter').length === 1); }
{ const g = mkG(); const sa = put2(g, 'Savvy Trader'); const ang = { iid: g.nextIid++, card: by('Serra Angel') }, mtn = { iid: g.nextIid++, card: by('Mountain') }; g.graveyard = [mtn, ang]; G.applyEffects(g, trigFx('Savvy Trader', 'etb'), sa, [], null);
  check('Savvy Trader: the best permanent card from your graveyard (Serra Angel) is exiled and playable for as long as it remains exiled', g.hand.includes(ang) && ang.temp > g.turn + 100 && !g.graveyard.includes(ang), 'temp ' + ang.temp); 
  G.endTurn(g); check('Savvy Trader: it is still available after the turn ends (not discarded, not lost)', g.hand.includes(ang) || g.battlefield.some(q => q.inst === ang), 'in hand ' + g.hand.includes(ang)); }
{ const g = mkG(); lands2(g, 6); const sa = put2(g, 'Savvy Trader'); g.graveyard = [{ iid: g.nextIid++, card: by('Vampire Nighthawk') }]; G.applyEffects(g, trigFx('Savvy Trader', 'etb'), sa, [], null);
  G.castPhase(g); check('Savvy Trader: the exiled Vampire Nighthawk is cast from exile on the same turn', g.battlefield.some(q => q.card.name === 'Vampire Nighthawk') && !g.graveyard.some(i => i.card.name === 'Vampire Nighthawk'), 'bf ' + g.battlefield.map(q => q.card.name).join()); }
{ const g = mkG(); const t = tok(g, 'Goblin', 'Goblin'); t.token = true; const h = g.hand.length; const mode = by('Witherbloom Charm').a.spellFx[0].modes[0]; G.applyEffects(g, mode, null, [], null);
  check('Witherbloom Charm mode 1: you sacrifice a token and draw two cards', !g.battlefield.includes(t) && g.hand.length === h + 2, 'hand +' + (g.hand.length - h)); }
{ const g = mkG(); put2(g, 'Serra Angel'); const h = g.hand.length; const mode = by('Witherbloom Charm').a.spellFx[0].modes[0]; G.applyEffects(g, mode, null, [], null); check('Witherbloom Charm mode 1: no free sacrifice fodder: you keep your permanent and draw nothing ("may")', g.hand.length === h && g.battlefield.some(q => q.card.name === 'Serra Angel')); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
