// T-145 part C, go2 batch D (Card teaching 19): Mirkwood Elk (life = the card's power), Nasty End (legendary: draw three), Ob Nixilis the Fallen (life lost, then counters), Malevolent Rumble (one permanent to hand, the rest to the graveyard).
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Mirkwood Elk', 'Nasty End', 'Ob Nixilis, the Fallen', 'Malevolent Rumble', 'Serra Angel', 'Forest', 'Sol Ring', 'Elvish Mystic', 'Masked Vandal', "Liliana's Triumph", 'Liliana, the Last Hope'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 40).concat(NAMES.map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const bare = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const put = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
for (const n of NAMES.slice(0, 4).concat(['Masked Vandal', "Liliana's Triumph"])) { const bad = by(n).a.coverage.filter(r => r.status === 'partial' && r.unread); check(n + ': no line with an unread sentence', !bad.length); }
{ const g = bare(); g.life = 20; const e = put(g, 'Mirkwood Elk'); const t = by('Mirkwood Elk').a.triggers[0]; G.applyEffects(g, t.fx, e, [], null);
  check('Mirkwood Elk with no Elf in the graveyard: no life', g.life === 20);
  const elf = by('Elvish Mystic'); check('(Elvish Mystic is an Elf with power ' + elf.a.power + ')', /Elf/.test(elf.type_line || '') && elf.a.power === 1);
  g.graveyard.push(inst(g, 'Elvish Mystic')); G.applyEffects(g, t.fx, e, [], null);
  check('Mirkwood Elk returns the Elf and gains life equal to its power (1)', g.life === 21 && g.hand.some(i => i.card.name === 'Elvish Mystic'), g.life); }
{ const g = bare(); const spell = by('Nasty End'); const fx = spell.a.spellFx.filter(f => f.type === 'draw'); const lib = () => g.library.length;
  g._sacStats = { p: 1, t: 1, mv: 1, leg: false }; const l0 = lib(); G.applyEffects(g, spell.a.spellFx, null, [], null);
  check('Nasty End, plain creature sacrificed: draw two', l0 - lib() === 2, l0 - lib());
  g._sacStats = { p: 1, t: 1, mv: 1, leg: true }; const l1 = lib(); G.applyEffects(g, spell.a.spellFx, null, [], null);
  check('Nasty End, legendary creature sacrificed: draw three', l1 - lib() === 3, l1 - lib()); }
{ const g = bare(); const o = put(g, 'Ob Nixilis, the Fallen'); const d0 = g.damage || 0; G.applyEffects(g, by('Ob Nixilis, the Fallen').a.triggers[0].fx, o, [], null);
  check('Ob Nixilis the Fallen: the opponent loses 3 life and he gets three +1/+1 counters', (g.damage || 0) - d0 === 3 && o.counters === 3, ((g.damage || 0) - d0) + ' ' + o.counters); }
{ const g = bare(); g.library = [inst(g, 'Sol Ring'), inst(g, 'Serra Angel'), inst(g, 'Forest'), inst(g, 'Forest')].concat(g.library); const n0 = g.library.length; G.applyEffects(g, by('Malevolent Rumble').a.spellFx, null, [], null);
  check('Malevolent Rumble: four revealed, one permanent to hand, three to the graveyard, a Spawn made', n0 - g.library.length === 4 && g.hand.length === 1 && g.graveyard.length === 3 && g.battlefield.some(p => p.card.name === 'Eldrazi Spawn'), g.hand.length + ' ' + g.graveyard.length); }
{ const g = bare(); g.library = [inst(g, 'Nasty End')].concat(g.library); g.library.length = 1; const c0 = g.hand.length; G.applyEffects(g, by('Malevolent Rumble').a.spellFx.filter(f => f.type === 'wrennReveal'), null, [], null);
  check('Malevolent Rumble: an instant or sorcery is not a permanent card (to the graveyard)', g.hand.length === c0 && g.graveyard.length === 1); }
{ const g = bare(); const v = put(g, 'Masked Vandal'); const t = by('Masked Vandal').a.triggers.find(t => t.fx.some(f => f.type === 'removal'));
  check('Masked Vandal: its removal is marked as needing a creature card from your graveyard', t.fx.some(f => f.yardCost));
  g.opp = null; const e0 = g.exile.length; G.applyEffects(g, t.fx, v, [], null); check('Masked Vandal with nothing to exile and no graveyard creature: nothing is exiled', g.exile.length === e0); }
{ const g = bare(); const t = by("Liliana's Triumph").a.spellFx; check("Liliana's Triumph: the discard is conditional on a Liliana planeswalker", t.some(f => f.type === 'edict') && t.some(f => f.type === 'oppDiscard' && f.lilCond));
  const f = t.find(f => f.type === 'oppDiscard'); const ev = []; G.applyEffects(g, [f], null, ev, null); check("Liliana's Triumph without a Liliana: no discard event", !ev.some(e => /discard/i.test(e.text || ''))); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
