// T-145 CT34 (cards G-J), batch 3: Inkshield, Hate Mirage, Into the Flood Maw, Gyrus, Infernal Offering (real Duel opponent).
const fs = require('fs'), path = require('path');
const G = require('../../goldfish/static/sim.js');
const D = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const CARDS = ['Inkshield', 'Hate Mirage', 'Into the Flood Maw', 'Gyrus, Waker of Corpses', 'Infernal Offering'];
const NAMES = CARDS.concat(['Serra Angel', 'Forest', 'Sol Ring', 'Elvish Mystic']);
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 40).concat(NAMES.map(n => base.cards.find(c => c.name === n) || find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const put = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const duel = () => { const pod = G.newPod([deck, deck], [O, O], 5, ['you', 'them'], 0); pod.games.forEach(x => { x.turn = 6; x.hand = []; x.battlefield = []; x.graveyard = []; x.exile = []; x.command = []; x.library = x.library.slice(0, 40); }); return pod.games; };
for (const n of CARDS) { const bad = by(n).a.coverage.filter(r => r.status === 'partial' && r.unread); check(n + ': no line with an unread sentence', !bad.length, bad.map(r => (r.unread || []).join('|')).join(' ## ')); }
// Inkshield: the opponent's combat damage is prevented and makes Inklings; other damage is not
{ const [a, b] = duel(); G.applyEffects(a, by('Inkshield').a.spellFx, null, [], null); const l0 = a.life;
  G.damageOpp(b, 5, [], null, true); check('Inkshield: 5 combat damage to you is prevented (life unchanged)', a.life === l0, l0 + ' -> ' + a.life);
  const ink = a.battlefield.filter(p => p.card.name === 'Inkling'); check('...and you get five 2/1 flying Inklings', ink.length === 5 && ink[0].card.a.power === 2 && ink[0].card.a.toughness === 1, ink.length);
  G.damageOpp(b, 3, [], null, false); check('...but noncombat damage is not prevented and makes no Inklings', a.life === l0 - 3 && a.battlefield.filter(p => p.card.name === 'Inkling').length === 5, a.life); }
{ const [a, b] = duel(); const l0 = a.life; G.damageOpp(b, 4, [], null, true); check('without Inkshield, combat damage goes through (control)', a.life === l0 - 4 && !a.battlefield.some(p => p.card.name === 'Inkling')); }
// Hate Mirage
{ const [a, b] = duel(); const e1 = put(b, 'Serra Angel'); const e2 = put(b, 'Elvish Mystic'); put(b, 'Forest'); G.applyEffects(a, by('Hate Mirage').a.spellFx, null, [], null);
  const t = a.battlefield.filter(p => p.token); check('Hate Mirage: a token copy of each of their two creatures, under your control, with haste', t.length === 2 && t.some(p => p.card.name === 'Serra Angel') && t.some(p => p.card.name === 'Elvish Mystic') && t.every(p => !p.sick) && b.battlefield.includes(e1) && b.battlefield.includes(e2), t.map(p => p.card.name).join(','));
  G.endTurn(a); check('...exiled at the beginning of the next end step', !a.battlefield.some(p => p.token), a.battlefield.length); }
{ const [a] = duel(); G.applyEffects(a, by('Hate Mirage').a.spellFx, null, [], null); check('Hate Mirage with nothing to copy: nothing happens', !a.battlefield.length); }
// Into the Flood Maw
{ const [a, b] = duel(); const e = put(b, 'Serra Angel'); G.applyEffects(a, by('Into the Flood Maw').a.spellFx, null, [], null);
  check('Into the Flood Maw, only a creature worth taking: no gift, the creature goes to their hand, no Fish', !b.battlefield.includes(e) && b.hand.some(i => i.card.name === 'Serra Angel') && !b.battlefield.some(p => p.card.name === 'Fish')); }
{ const [a, b] = duel(); const sr = put(b, 'Sol Ring'); sr.tapped = false; G.applyEffects(a, by('Into the Flood Maw').a.spellFx, null, [], null);
  check('Into the Flood Maw, only a Sol Ring (below the autopilot\'s bar): no gift is promised, nothing is bounced', !b.battlefield.some(p => p.card.name === 'Fish') && b.battlefield.includes(sr), b.battlefield.map(p => p.card.name).join(',') + ' / ' + b.hand.map(i => i.card.name).join(',')); }
{ const [a, b] = duel(); const sr = put(b, 'Sol Ring'); sr.tapped = false; const qs = []; a.ask = (gg, d) => { qs.push(d.kind + ':' + (d.options && d.options[0] && d.options[0].card ? 'perm' : d.options && d.options[0])); return d.kind === 'target' ? d.options[0] : d.options[0]; };
  G.applyEffects(a, by('Into the Flood Maw').a.spellFx, null, [], null);
  check('Into the Flood Maw, a seated person promises the gift: they get a tapped Fish and the nonland permanent (Sol Ring) returns to hand', b.battlefield.some(p => p.card.name === 'Fish' && p.tapped) && b.hand.some(i => i.card.name === 'Sol Ring') && !b.battlefield.includes(sr), qs.join(' | ') + ' // ' + b.battlefield.map(p => p.card.name).join(',')); }
// Gyrus
{ const t = by('Gyrus, Waker of Corpses').a.triggers.find(t => t.kinds.includes('attack')); check('Gyrus: reads as one effect (gyrusCopy)', t.fx.length === 1 && t.fx[0].type === 'gyrusCopy');
  const g = duel()[0]; const gy = put(g, 'Gyrus, Waker of Corpses'); gy.counters = 5; const eg = inst(g, 'Elvish Mystic'), sa = inst(g, 'Serra Angel'); g.graveyard.push(eg, sa);
  G.applyEffects(g, t.fx, gy, [], null); const tok = g.battlefield.find(p => p.token && p.card.name === 'Elvish Mystic' || p.token && p.card.name === 'Serra Angel');
  check('Gyrus (power as counters): a creature card of lesser power is exiled from the graveyard and a token copy enters tapped and attacking', tok && tok.tapped && tok.attacking && tok.exileEoc && g.exile.length === 1, tok && tok.card.name);
  check('...the Serra Angel (power 4, lesser than Gyrus) is preferred over the Mystic', tok && tok.card.name === 'Serra Angel', (tok && tok.card.name) + ' gyrus power ' + (G.powerOf ? G.powerOf(g, gy) : '?'));
  const h = duel()[0]; const gy2 = put(h, 'Gyrus, Waker of Corpses'); h.graveyard.push(inst(h, 'Serra Angel')); const pw = G.powerOf ? G.powerOf(h, gy2) : 0; G.applyEffects(h, t.fx, gy2, [], null);
  check('Gyrus: a card with power not lower than Gyrus\'s is not taken (' + pw + ' vs 4)', pw > 4 ? h.battlefield.some(p => p.token) : !h.battlefield.some(p => p.token), pw); }
// Infernal Offering
{ const sp = by('Infernal Offering').a.spellFx; check('Infernal Offering: sacrifice paragraph then return paragraph (before: just "draw two")', sp.length === 2 && sp[0].type === 'infernalSac' && sp[1].type === 'infernalReturn');
  const [a, b] = duel(); const mine = put(a, 'Elvish Mystic'); const theirs = put(b, 'Serra Angel'); const la = a.library.length, lb = b.library.length; G.applyEffects(a, [sp[0]], null, [], null);
  check('each sacrifices a creature and each who did draws two', !a.battlefield.includes(mine) && !b.battlefield.includes(theirs) && a.library.length === la - 2 && b.library.length === lb - 2 && a.graveyard.some(i => i.card.name === 'Elvish Mystic') && b.graveyard.some(i => i.card.name === 'Serra Angel'));
  G.applyEffects(a, [sp[1]], null, [], null); check('the second paragraph: you return your creature, then they return theirs', a.battlefield.some(p => p.card.name === 'Elvish Mystic') && b.battlefield.some(p => p.card.name === 'Serra Angel'));
  const [c, d] = duel(); put(d, 'Serra Angel'); const lc = c.library.length, ld = d.library.length; G.applyEffects(c, [sp[0]], null, [], null);
  check('you have no creature: only they sacrifice and draw (you draw nothing)', c.library.length === lc && d.library.length === ld - 2 && !d.battlefield.some(p => p.card.name === 'Serra Angel')); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
