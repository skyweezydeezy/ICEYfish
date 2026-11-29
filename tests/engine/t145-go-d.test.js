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
const duel = () => { const pod = G.newPod([deck, deck], [O, O], 5, ['you', 'them'], 0); pod.games.forEach(x => { x.turn = 6; x.hand = []; x.battlefield = []; x.graveyard = []; x.exile = []; x.command = []; x.library = x.library.slice(0, 40); }); return pod.games; };
{ const t = by('Masked Vandal').a.triggers.find(t => t.fx.some(f => f.type === 'removal'));
  check('Masked Vandal: its removal is marked as needing a creature card from your graveyard', t.fx.some(f => f.yardCost));
  { const [a, b] = duel(); const v = put(a, 'Masked Vandal'); put(b, 'Sol Ring'); const ev = []; G.applyEffects(a, t.fx, v, ev, null);
    check('Masked Vandal, no creature card in your graveyard: the opponent\'s Sol Ring stays', b.battlefield.some(q => q.card.name === 'Sol Ring') && !a.exile.length); }
  { const [a, b] = duel(); const v = put(a, 'Masked Vandal'); put(b, 'Sol Ring'); const sa = inst(a, 'Serra Angel'); a.graveyard.push(sa); const ev = []; G.applyEffects(a, t.fx, v, ev, null);
    check('Masked Vandal with a creature card in your graveyard: it is exiled and the opponent\'s Sol Ring is exiled', a.exile.includes(sa) && !a.graveyard.includes(sa) && !b.battlefield.some(q => q.card.name === 'Sol Ring'), a.exile.length + ' ' + b.battlefield.length); }
  { const [a, b] = duel(); const v = put(a, 'Masked Vandal'); const sa = inst(a, 'Serra Angel'); a.graveyard.push(sa); G.applyEffects(a, t.fx, v, [], null);
    check('Masked Vandal with no artifact or enchantment to exile: the graveyard card is kept', a.graveyard.includes(sa)); } }
{ const sp = by("Liliana's Triumph").a.spellFx; check("Liliana's Triumph: edict plus a conditional discard", sp.some(f => f.type === 'edict') && sp.some(f => f.type === 'oppDiscard' && f.lilCond));
  const run = lil => { const [a, b] = duel(); if (lil) put(a, 'Liliana, the Last Hope'); put(b, 'Serra Angel'); b.hand = [inst(b, 'Forest'), inst(b, 'Sol Ring')]; const c = inst(a, "Liliana's Triumph"); a.hand = [c]; G.applyEffects(a, sp, null, [], null); return b; };
  const w = run(true), wo = run(false);
  check("Liliana's Triumph with a Liliana planeswalker: the opponent sacrifices their creature and discards a card", !w.battlefield.some(q => q.card.name === 'Serra Angel') && w.hand.length === 1 && w.graveyard.length >= 1, w.hand.length);
  check("Liliana's Triumph without one: the creature is sacrificed, no discard", !wo.battlefield.some(q => q.card.name === 'Serra Angel') && wo.hand.length === 2, wo.hand.length); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
