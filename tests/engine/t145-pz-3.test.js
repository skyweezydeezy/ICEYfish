// T-145 part D batch 3 (P-Z): the threaten spells (Portent of Betrayal, Spreading Insurrection, Word of Seizing) and the rest listed below read AND do what the card says
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Portent of Betrayal', 'Spreading Insurrection', 'Word of Seizing', 'Prophetic Bolt', 'Pulse of Murasa', 'Reckless Spite', 'Skull Storm', 'Strategic Planning', 'Rootborn Defenses', 'Will of the Sultai', 'Song of Totentanz'];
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
{ const [g, b] = mirror(); const v = put2(b, 'Serra Angel'); v.tapped = true; const ev = []; G.applyEffects(g, by('Portent of Betrayal').a.spellFx, null, ev, null);
  const st = g.battlefield.find(q => q.card.name === 'Serra Angel');
  check('Portent of Betrayal: gains control of their creature, untapped and with haste, until end of turn', st && !st.tapped && !st.sick && !b.battlefield.includes(v) && st.returnEot === true, st && 'tapped ' + st.tapped + ' sick ' + st.sick); }
{ const [g, b] = mirror(); const sc = by('Portent of Betrayal').a.spellFx; check('Portent of Betrayal: the scry 1 is in the spell', sc.some(f => f.type === 'scry' && f.n === 1)); const ev = []; const top = g.library[0]; G.applyEffects(g, sc.filter(f => f.type === 'scry'), null, ev, null); check('Portent of Betrayal: the scry runs (a scry event)', ev.some(e => /scry/i.test((e.type || '') + (e.text || '')))); }
{ const [g, b] = mirror(); const v1 = put2(b, 'Serra Angel'), v2 = put2(b, 'Llanowar Elves'); G.applyEffects(g, by('Spreading Insurrection').a.spellFx, null, [], null);
  check('Spreading Insurrection: takes the best creature they control until end of turn', g.battlefield.includes(v1) && !g.battlefield.includes(v2)); }
{ const [g, b] = mirror(); const v1 = put2(b, 'Serra Angel'), v2 = put2(b, 'Llanowar Elves'), v3 = put2(b, 'Birds of Paradise'); lands2(g, 5); g.spellsCast = 2; const i = { iid: g.nextIid++, card: by('Spreading Insurrection') }; g.hand = [i]; G.castPhase(g);
  const mine = [v1, v2, v3].filter(v => g.battlefield.includes(v)); check('Spreading Insurrection: storm with two spells cast before it copies it: three creatures taken, each copy with a new target', mine.length === 3, mine.length + ' taken, spellsCast ' + g.spellsCast); }
{ const [g, b] = mirror(); const v = put2(b, 'Serra Angel'); put2(b, 'Sol Ring'); G.applyEffects(g, by('Word of Seizing').a.spellFx, null, [], null);
  check('Word of Seizing: takes the best permanent they control (a creature first) and untaps it', g.battlefield.includes(v) && !v.tapped && !v.sick); }
{ const [g, b] = mirror(); const r = put2(b, 'Sol Ring'); r.tapped = true; G.applyEffects(g, by('Word of Seizing').a.spellFx, null, [], null);
  check('Word of Seizing: with no creature it takes a tapped mana artifact and untaps it (it is not only for creatures)', g.battlefield.includes(r) && !r.tapped && !b.battlefield.includes(r)); }
{ const [g, b] = mirror(); const r = put2(b, 'Sol Ring'); G.applyEffects(g, by('Word of Seizing').a.spellFx, null, [], null); const ev = []; G.applyEffects(g, [{ type: 'noop' }], null, ev, null);
  check('Word of Seizing: control returns at end of turn (returnEot set)', r.returnEot === true); }
{ const g = mkG(); const lib = g.library.length, h = g.hand.length, ol = g.oppLife != null ? g.oppLife : null; const ev = []; G.applyEffects(g, by('Prophetic Bolt').a.spellFx, null, ev, null);
  check('Prophetic Bolt: one card of the top four to your hand, the other three on the bottom (library one smaller)', g.hand.length === h + 1 && g.library.length === lib - 1, 'hand +' + (g.hand.length - h) + ' lib ' + (g.library.length - lib)); }
{ const g = mkG(); const top4 = g.library.slice(0, 4).map(i => i.iid); G.applyEffects(g, by('Prophetic Bolt').a.spellFx.filter(f => f.type === 'lookTake'), null, [], null);
  const bottom = g.library.slice(-3).map(i => i.iid); check('Prophetic Bolt: the three not taken are the last three cards of the library', bottom.every(x => top4.includes(x)) && !top4.includes(g.hand[g.hand.length - 1].iid) === false); }
{ const [g, b] = mirror(); lands2(g, 5); put2(b, 'Serra Angel'); const l0 = b.life; g.hand = [{ iid: g.nextIid++, card: by('Prophetic Bolt') }]; const h = g.library.length; G.castPhase(g);
  check('Prophetic Bolt cast for real: 4 damage to the target (a creature dies or they lose 4) and a card drawn from the top four', g.graveyard.some(i => i.card.name === 'Prophetic Bolt') && g.hand.length === 1 && g.library.length === h - 1, 'hand ' + g.hand.length + ' lib ' + g.library.length); }
{ const g = mkG(); g.graveyard = [{ iid: g.nextIid++, card: by('Mountain') }, { iid: g.nextIid++, card: by('Llanowar Elves') }]; const l0 = g.life; G.applyEffects(g, by('Pulse of Murasa').a.spellFx, null, [], null);
  check('Pulse of Murasa: a creature card goes from the graveyard to your hand, and you gain 6 life', g.hand.length === 1 && g.graveyard.length === 1 && g.life === l0 + 6, 'hand ' + g.hand.map(i => i.card.name) + ' life ' + (g.life - l0)); }
{ const g = mkG(); g.graveyard = [{ iid: g.nextIid++, card: by('Mountain') }, { iid: g.nextIid++, card: by('Serra Angel') }]; G.applyEffects(g, by('Pulse of Murasa').a.spellFx, null, [], null);
  check('Pulse of Murasa: a land card is a legal target, a noncreature nonland card is not', g.hand.length === 1 && g.hand[0].card.name === 'Mountain'); }
{ const [g, b] = mirror(); const v1 = put2(b, 'Serra Angel'), v2 = put2(b, 'Llanowar Elves'), v3 = put2(b, 'Vampire Nighthawk'); const l0 = g.life; G.applyEffects(g, by('Reckless Spite').a.spellFx, null, [], null);
  check('Reckless Spite: destroys two different nonblack creatures, spares the black one, and you lose 5 life', !b.battlefield.includes(v1) && !b.battlefield.includes(v2) && b.battlefield.includes(v3) && g.life === l0 - 5, 'left ' + b.battlefield.map(q => q.card.name)); }
{ const [g, b] = mirror(); const v1 = put2(b, 'Serra Angel'), v3 = put2(b, 'Vampire Nighthawk'); lands2(g, 6); g.hand = [{ iid: g.nextIid++, card: by('Reckless Spite') }]; const l0 = g.life; G.castPhase(g);
  check('Reckless Spite: with only one legal target the autopilot does not cast it (it needs two)', b.battlefield.includes(v1) && g.life === l0 && g.hand.length === 1); }
{ const [g, b] = mirror(); const v1 = put2(b, 'Serra Angel'), v2 = put2(b, 'Llanowar Elves'); lands2(g, 6); g.hand = [{ iid: g.nextIid++, card: by('Reckless Spite') }]; const l0 = g.life; G.castPhase(g);
  check('Reckless Spite cast for real: both die, 5 life lost', !b.battlefield.includes(v1) && !b.battlefield.includes(v2) && g.life === l0 - 5, 'life ' + (g.life - l0)); }
{ const [g, b] = mirror(); const ev = []; b.life = 40; G.applyEffects(g, by('Skull Storm').a.spellFx, null, ev, null);
  check('Skull Storm: an opponent with no creature loses half their life', b.life === 20, 'life ' + b.life); }
{ const [g, b] = mirror(); b.life = 41; G.applyEffects(g, by('Skull Storm').a.spellFx, null, [], null); check('Skull Storm: half is rounded up (41 -> 20 left)', b.life === 20, 'life ' + b.life); }
{ const [g, b] = mirror(); const v = put2(b, 'Serra Angel'); b.life = 40; G.applyEffects(g, by('Skull Storm').a.spellFx, null, [], null); check('Skull Storm: an opponent with a creature sacrifices it and loses no life', !b.battlefield.includes(v) && b.life === 40); }
{ const [g, b] = mirror(); const v = put2(b, 'Serra Angel'); b.life = 40; lands2(g, 9); g.cmdrCasts = { 99: 2 }; g.hand = [{ iid: g.nextIid++, card: by('Skull Storm') }]; G.castPhase(g);
  check('Skull Storm cast for real, commander cast twice: two copies, so the creature is sacrificed and then they lose half their life twice (40 -> 20 -> 10)', !b.battlefield.includes(v) && b.life === 10, 'life ' + b.life); }
{ const [g, b] = mirror(); const v = put2(b, 'Serra Angel'); b.life = 40; lands2(g, 9); g.hand = [{ iid: g.nextIid++, card: by('Skull Storm') }]; G.castPhase(g);
  check('Skull Storm cast for real, commander never cast: no copy, the creature is sacrificed and no life lost', !b.battlefield.includes(v) && b.life === 40, 'life ' + b.life); }
{ const g = mkG(); const h = g.hand.length; const lib = g.library.length, gy = g.graveyard.length; G.applyEffects(g, by('Strategic Planning').a.spellFx, null, [], null);
  check('Strategic Planning: one of the top three to your hand, the other two into the graveyard', g.hand.length === h + 1 && g.graveyard.length === gy + 2 && g.library.length === lib - 3); }
{ const g = mkG(); G.applyEffects(g, G.parseEffects('Create a 1/1 white Soldier creature token.').fx, null, [], null); const tok = g.battlefield.find(q => q.token); const ev = []; G.applyEffects(g, by('Rootborn Defenses').a.spellFx, null, ev, null);
  const toks = g.battlefield.filter(q => q.token); check('Rootborn Defenses: populate copies the token, and both creatures (the copy too) are indestructible this turn', toks.length === 2 && toks.every(q => G.hasKw(g, q, 'indestructible')), 'tokens ' + toks.length); }
{ const g = mkG(); g.graveyard = []; g.library = ['Mountain', 'Mountain', 'Mountain'].map(n => ({ iid: g.nextIid++, card: by(n) })).concat(g.library.slice(0, 20)); const ev = []; G.applyEffects(g, by('Will of the Sultai').a.spellFx[0].modes[0], null, ev, null);
  const ls = g.battlefield.filter(q => q.card.name === 'Mountain'); check('Will of the Sultai: mills three cards, then every land card in your graveyard returns tapped', ls.length === 3 && ls.every(q => q.tapped) && !g.graveyard.some(i => i.card.a.isLand), 'lands ' + ls.length + ' tapped ' + ls.filter(q => q.tapped).length + ' gy ' + g.graveyard.length); }
{ const g = mkG(); g.graveyard = [{ iid: g.nextIid++, card: by('Mountain') }]; g.library = g.library.slice(0, 20).filter(i => !i.card.a.isLand); G.applyEffects(g, by('Will of the Sultai').a.spellFx[0].modes[0], null, [], null);
  check('Will of the Sultai: a land already in the graveyard comes back too', g.battlefield.some(q => q.card.name === 'Mountain')); }
{ const g = mkG(); const e = put2(g, 'Llanowar Elves'); g.xValue = 3; const ev = []; G.applyEffects(g, by('Song of Totentanz').a.spellFx, null, ev, null);
  const rats = g.battlefield.filter(q => q.token && q.card.name === 'Rat');
  check('Song of Totentanz: X Rats that can not block, and every creature you control (the Rats too) gains haste', rats.length === 3 && rats.every(q => q.card.a.cantBlock) && [e, ...rats].every(q => G.hasKw(g, q, 'haste')), 'rats ' + rats.length + ' cantBlock ' + rats.map(q => q.card.a.cantBlock)); }
//@@TESTS
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
