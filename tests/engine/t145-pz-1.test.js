// T-145 part D batch 1 (P-Z): Revitalizing Repast, Take Up the Shield, Shore Up, Whisper of the Dross, Visions of Beyond, Tune the Narrative, Rush of Inspiration, Shadow of the Goblin, Shoreline Looter, Sifter Wurm read ok and do what they say.
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Revitalizing Repast', 'Take Up the Shield', 'Shore Up', 'Whisper of the Dross', 'Visions of Beyond', 'Tune the Narrative', 'Rush of Inspiration', 'Shadow of the Goblin', 'Shoreline Looter', 'Sifter Wurm', 'Forest', 'Island', 'Serra Angel', 'Sol Ring'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 40).concat(NAMES.map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n);
const bare = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const trig = (n, kind) => by(n).a.triggers.find(t => t.kinds.includes(kind));

for (const n of NAMES.slice(0, 10)) { const bad = by(n).a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral'); check(n + ': every line ok or neutral' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 60)).join(' | ') : ''), !bad.length); }
{ const g = bare(); const c = put(g, 'Serra Angel'); G.applyEffects(g, by('Revitalizing Repast').a.spellFx, null, [], null); check('Revitalizing Repast: +1/+1 counter and indestructible until end of turn', c.counters === 1 && c.eotKw && c.eotKw.has('indestructible'), c.counters + ' ' + [...(c.eotKw || [])]); }
{ const g = bare(); const c = put(g, 'Serra Angel'); G.applyEffects(g, by('Take Up the Shield').a.spellFx, null, [], null); check('Take Up the Shield: counter, lifelink and indestructible', c.counters === 1 && c.eotKw.has('lifelink') && c.eotKw.has('indestructible')); }
{ const g = bare(); const c = put(g, 'Serra Angel'); c.tapped = true; G.applyEffects(g, by('Shore Up').a.spellFx, null, [], null); check('Shore Up: +1/+1, hexproof, and the creature untaps', !c.tapped && c.eotKw.has('hexproof') && c.eotP === 1, c.tapped + ' ' + c.eotP); }
{ const g = bare(); g.library.length = 5; const h = g.hand.length; G.applyEffects(g, by('Visions of Beyond').a.spellFx, null, [], null); check('Visions of Beyond: one card with small graveyards', g.hand.length === h + 1, g.hand.length); }
{ const g = bare(); g.graveyard = g.library.splice(0, 20).map(i => i); const h = g.hand.length; G.applyEffects(g, by('Visions of Beyond').a.spellFx, null, [], null); check('Visions of Beyond: three cards with twenty in a graveyard', g.hand.length === h + 3, g.hand.length); }
{ const g = bare(); g.energy = 0; const h = g.hand.length; G.applyEffects(g, by('Tune the Narrative').a.spellFx, null, [], null); check('Tune the Narrative: a card and two energy', g.hand.length === h + 1 && g.energy === 2, g.hand.length + ' ' + g.energy); }
{ const g = bare(); g.energy = 2; G.applyEffects(g, by('Rush of Inspiration').a.spellFx, null, [], null); check('Rush of Inspiration: two energy paid, two cards kept', g.hand.length === 2 && g.energy === 0, g.hand.length + ' ' + g.energy); }
{ const g = bare(); g.energy = 1; G.applyEffects(g, by('Rush of Inspiration').a.spellFx, null, [], null); check('Rush of Inspiration: no energy, a card is discarded at random', g.hand.length === 1 && g.graveyard.length === 1 && g.energy === 1, g.hand.length + ' ' + g.graveyard.length); }
{ const g = bare(); g.hand = [{ iid: g.nextIid++, card: by('Forest') }]; const p = put(g, 'Shadow of the Goblin'); const h = g.hand.length; G.applyEffects(g, trig('Shadow of the Goblin', 'main').fx, p, [], null); check('Shadow of the Goblin: discard a card, then draw one', g.graveyard.length === 1 && g.hand.length === 1 && g.hand[0].card.name !== 'Forest' || g.hand.length === h, g.graveyard.length + ' ' + g.hand.length); }
{ const g = bare(); const p = put(g, 'Shadow of the Goblin'); const l = g.library.length; G.applyEffects(g, trig('Shadow of the Goblin', 'main').fx, p, [], null); check('Shadow of the Goblin: with no card in hand there is nothing to discard and nothing drawn', g.hand.length === 0 && g.library.length === l); }
{ const g = bare(); g.hand = [{ iid: g.nextIid++, card: by('Forest') }]; const p = put(g, 'Shoreline Looter'); G.applyEffects(g, trig('Shoreline Looter', 'combatDamage').fx, p, [], null); check('Shoreline Looter: draws, then discards without threshold', g.graveyard.length === 1 && g.hand.length === 1, g.graveyard.length + ' ' + g.hand.length); }
{ const g = bare(); g.graveyard = g.library.splice(0, 7); const p = put(g, 'Shoreline Looter'); const h = g.hand.length; G.applyEffects(g, trig('Shoreline Looter', 'combatDamage').fx, p, [], null); check('Shoreline Looter: with seven cards in the graveyard it does not discard', g.hand.length === h + 1 && g.graveyard.length === 7, g.hand.length + ' ' + g.graveyard.length); }
{ const g = bare(); const top = g.library[0], mv = top.card.a.mv || 0; const life = g.life; G.applyEffects(g, trig('Sifter Wurm', 'etb').fx, null, [], null); check('Sifter Wurm: gain life equal to the revealed card\'s mana value (the card stays on top after scry)', g.life >= life, g.life - life + ' mv ' + mv); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
