// T-145 part C, batch A (Card teaching 18): follow-up sentences built into the effect before them
// (haste, "sacrifice it at the next end step", "attacks this combat if able", "Untap it", keywords with a counter, life from a wrath / a return, ten tokens from a graveyard).
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Helm of the Host', 'Mask of Memory', "Gaea's Gift", 'Insurrection', 'Magic Damper', 'Octopus Form', 'Ovika, Enigma Goliath', 'Howlsquad Heavy', 'Lagomos, Hand of Hatred', 'Increasing Devotion', 'Healing Technique', "Karn's Temporal Sundering", 'Origin of Metalbending', "Kaya's Wrath", 'Serra Angel', 'Forest', 'Island'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 40).concat(NAMES.map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const bare = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const trig = (n, type) => by(n).a.triggers.find(t => t.fx.some(f => f.type === type));

for (const n of NAMES.slice(0, 14)) { const bad = by(n).a.coverage.filter(r => r.status === 'partial' && r.unread); check(n + ': no line with an unread sentence' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 60)).join(' | ') : ''), !bad.length); }

{ const g = bare(); const angel = put(g, 'Serra Angel'); const helm = put(g, 'Helm of the Host'); helm.attachedTo = angel.iid;
  G.applyEffects(g, trig('Helm of the Host', 'copyToken').fx, helm, [], null);
  const tok = g.battlefield.find(q => q.token && q.card.name === 'Serra Angel');
  check('Helm of the Host: a token copy of the equipped creature, with haste', !!tok && tok.sick === false, tok ? 'sick ' + tok.sick : 'none'); }
{ const g = bare(); const helm = put(g, 'Helm of the Host'); const n0 = g.battlefield.length; G.applyEffects(g, trig('Helm of the Host', 'copyToken').fx, helm, [], null);
  check('Helm of the Host: nothing equipped, no token', g.battlefield.length === n0); }
check('Ovika: the Goblin tokens have haste', trig('Ovika, Enigma Goliath', 'token').fx.every(f => f.type !== 'token' || f.keywords.includes('haste')));
{ const g = bare(); const h = put(g, 'Howlsquad Heavy'); G.applyEffects(g, trig('Howlsquad Heavy', 'token').fx, h, [], null);
  const tok = g.battlefield.find(q => q.token); check('Howlsquad Heavy: the Goblin token must attack this turn (and not on later turns)', !!tok && tok.mustAtkTurn === g.turn && tok.mustAtkTurn !== g.turn + 1); }
{ const g = bare(); const l = put(g, 'Lagomos, Hand of Hatred'); G.applyEffects(g, trig('Lagomos, Hand of Hatred', 'token').fx, l, [], null);
  const tok = g.battlefield.find(q => q.token); check('Lagomos: the Elemental token is sacrificed at the next end step', !!tok && tok.sacEnd === true); }
for (const n of ['Magic Damper', 'Octopus Form']) { const g = bare(); const p = put(g, 'Serra Angel'); p.tapped = true; G.applyEffects(g, by(n).a.spellFx, null, [], null);
  check(n + ': the creature gets +1/+1 and hexproof, and is untapped', p.tapped === false && p.eotKw && p.eotKw.has('hexproof') && p.eotP === 1, p.tapped + ' ' + p.eotP); }
for (const n of ["Gaea's Gift", 'Origin of Metalbending']) { const g = bare(); const p = put(g, 'Serra Angel'); const fx = by(n).a.spellFx[0].type === 'modal' ? by(n).a.spellFx[0].modes[1] : by(n).a.spellFx; G.applyEffects(g, fx, null, [], null);
  check(n + ': a +1/+1 counter and the keywords until end of turn', p.counters === 1 && p.eotKw && p.eotKw.has('indestructible') && (n !== "Gaea's Gift" || ['reach', 'trample', 'hexproof'].every(k => p.eotKw.has(k))), p.eotKw && [...p.eotKw].join(',')); }
{ const g = bare(); g._spellInst = { castYardNow: false }; G.applyEffects(g, by('Increasing Devotion').a.spellFx, null, [], null); const five = g.battlefield.filter(q => q.token).length;
  const g2 = bare(); g2._spellInst = { castYardNow: true }; G.applyEffects(g2, by('Increasing Devotion').a.spellFx, null, [], null); const ten = g2.battlefield.filter(q => q.token).length;
  check('Increasing Devotion: five Humans from the hand, ten from a graveyard', five === 5 && ten === 10, five + ' ' + ten); }
{ const g = bare(); g.life = 20; g.hand = [{ iid: g.nextIid++, card: by('Forest') }]; g.graveyard = [{ iid: g.nextIid++, card: by('Howlsquad Heavy') }]; G.applyEffects(g, by('Healing Technique').a.spellFx, null, [], null);
  check('Healing Technique: the card returns to hand and you gain its mana value (3)', g.hand.length === 2 && g.life === 23 && by('Healing Technique').a.selfExile === true, g.life + ' hand ' + g.hand.length); }
{ const g = bare(); g.life = 20; put(g, 'Serra Angel'); put(g, 'Serra Angel'); put(g, 'Serra Angel'); G.applyEffects(g, by("Kaya's Wrath").a.spellFx, null, [], null);
  check("Kaya's Wrath: three creatures die and you gain 3", g.battlefield.filter(q => q.card.name === 'Serra Angel').length === 0 && g.life === 23, g.life); }
check("Karn's Temporal Sundering: an extra turn, a bounce, and it is exiled", by("Karn's Temporal Sundering").a.spellFx.some(f => f.type === 'extraTurn') && by("Karn's Temporal Sundering").a.spellFx.some(f => f.type === 'bounce') && by("Karn's Temporal Sundering").a.selfExile === true);
{ const g = bare(); g.hand = [{ iid: g.nextIid++, card: by('Forest') }]; const n0 = g.hand.length; const m = put(g, 'Serra Angel'); G.applyEffects(g, trig('Mask of Memory', 'mayDo').fx, m, [], null);
  check('Mask of Memory: draw two, then discard one (a net card)', g.hand.length === n0 + 1 && g.graveyard.length === 1, g.hand.length + ' ' + g.graveyard.length); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
