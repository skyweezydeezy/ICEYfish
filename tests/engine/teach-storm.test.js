// Teach (Card teaching 20): the cards of the Drive deck "Samut Haz Samut Ty Mamacusa [B4]":
// Storm, Force of Nature; Samut, the Tested; Hazoret's Undying Fury; Splinter Twin (with Pestermite and Deceiver Exarch); Zealous Conscripts.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const TEACH = ['Storm, Force of Nature', 'Samut, the Tested', "Hazoret's Undying Fury", 'Splinter Twin', 'Zealous Conscripts', 'Pestermite', 'Deceiver Exarch'];
const NAMES = TEACH.concat(['Serra Angel', 'Shivan Dragon', 'Elvish Mystic', 'Llanowar Elves', 'Lightning Bolt', 'Brainstorm', 'Jace Beleren', 'Plains', 'Island', 'Mountain', 'Swamp', 'Forest']);
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(n => find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const lands = (g, n, name) => { const o = []; for (let i = 0; i < n; i++) o.push(putOn(g, name || 'Mountain')); return o; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const seated = (g, answer, play) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } return qs; };
const match2 = () => { const g = bare(3), b = bare(4); G.linkMatch(g, b); return [g, b]; };
const on = x => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); };
const hand = (g, n) => { const i = inst(g, n); g.hand.push(i); return i; };
const setLib = (g, names) => { g.library = names.map(n => inst(g, n)); };
const names = x => x.battlefield.map(q => q.card.name).join(',');
const rowsOf = n => by(n).a.coverage.concat(by(n).a.backCard ? by(n).a.backCard.a.coverage : []);

T('coverage: every line of the seven cards is ok or neutral', () => {
  const bad = [];
  for (const n of TEACH) { const rows = rowsOf(n).filter(r => r.status !== 'ok' && r.status !== 'neutral'); if (rows.length) bad.push(n + ': ' + rows.map(r => r.status + ' ' + r.text.slice(0, 40)).join(' | ')); }
  check('no ignored, partial or approximated line', bad.length === 0, bad.join(' ; '));
  const k = by('Storm, Force of Nature').a.coverage.find(r => /Ceaseless Tempest/.test(r.text)), s = by('Samut, the Tested').a.coverage.find(r => /^−7/.test(r.text));
  check('Ceaseless Tempest and the −7 are read ok (not neutral)', k && k.status === 'ok' && s && s.status === 'ok');
});

// ---- 1. Storm, Force of Nature
T('Storm: combat damage to a player grants storm to the next instant or sorcery cast this turn; storm counts the spells cast before it; copies are not cast', () => {
  const g = bare(); lands(g, 6, 'Mountain'); lands(g, 4, 'Island'); putOn(g, 'Storm, Force of Nature');
  G.castCard(g, hand(g, 'Brainstorm')); G.castCard(g, hand(g, 'Brainstorm'));
  const cast0 = g.spellsCast; g.combatDone = false; G.combat(g);
  check('the trigger set the grant for this turn', g.stormGrantTurn === g.turn, String(g.stormGrantTurn) + ' vs ' + g.turn);
  const d0 = g.damage || 0; G.castCard(g, hand(g, 'Lightning Bolt'));
  check('Bolt with storm after two spells: the Bolt and two copies hit (3 x 3 = 9)', (g.damage || 0) - d0 === 9, String((g.damage || 0) - d0));
  check('copies are not cast: the turn count rose by one for the Bolt only', g.spellsCast === cast0 + 1, g.spellsCast + ' vs ' + cast0);
  const d1 = g.damage || 0; G.castCard(g, hand(g, 'Lightning Bolt'));
  check('the grant was used up: the next Bolt is a single 3', (g.damage || 0) - d1 === 3, String((g.damage || 0) - d1));
});
T('Storm: the grant is only for this turn, and is not used on a creature spell; with no spell cast before it there are no copies', () => {
  const g = bare(); lands(g, 8, 'Mountain'); lands(g, 2, 'Forest'); putOn(g, 'Storm, Force of Nature'); g.combatDone = false; G.combat(g);
  G.castCard(g, hand(g, 'Elvish Mystic'));
  check('a creature spell does not take it', g.stormGrantTurn === g.turn);
  const d0 = g.damage || 0; G.castCard(g, hand(g, 'Lightning Bolt'));
  check('the next instant is the first spell after the creature: the creature spell counts, so one copy (3 + 3 = 6)', (g.damage || 0) - d0 === 6, String((g.damage || 0) - d0));
  const h = bare(); lands(h, 4, 'Mountain'); h.stormGrantTurn = h.turn - 1; const e0 = h.damage || 0; G.castCard(h, hand(h, 'Lightning Bolt'));
  check('a grant from an earlier turn does nothing', (h.damage || 0) - e0 === 3, String((h.damage || 0) - e0));
});

// ---- 2. Samut, the Tested
T('Samut, the Tested: −7 puts up to two creature and/or planeswalker cards from the library onto the battlefield and shuffles; the other lines are read', () => {
  const g = bare(); const sam = putOn(g, 'Samut, the Tested'); setLib(g, ['Island', 'Elvish Mystic', 'Mountain', 'Shivan Dragon', 'Jace Beleren', 'Serra Angel']);
  const ab = by('Samut, the Tested').a.pwAbilities.find(x => x.cost === -7), ev = [];
  check('the −7 has effects', !!ab && ab.fx.length >= 1);
  G.applyEffects(g, ab.fx, sam, ev, null);
  const got = g.battlefield.filter(q => q !== sam).map(q => q.card.name);
  check('two cards came onto the battlefield (creatures or planeswalkers only)', got.length === 2 && got.every(n => ['Elvish Mystic', 'Shivan Dragon', 'Jace Beleren', 'Serra Angel'].includes(n)), got.join(','));
  check('lands stay in the library, which has 4 cards left', g.library.length === 4 && g.library.some(i => i.card.name === 'Island') && g.library.some(i => i.card.name === 'Mountain'), String(g.library.length));
  const g2 = bare(); const s2 = putOn(g2, 'Samut, the Tested'); setLib(g2, ['Island', 'Mountain']); G.applyEffects(g2, ab.fx, s2, [], null);
  check('with no creature or planeswalker card, nothing enters (up to two)', g2.battlefield.length === 1 && g2.library.length === 2);
  check('+1 and −2 are read ok', ['+1', '−2'].every(s => by('Samut, the Tested').a.coverage.some(r => r.text.startsWith(s) && r.status === 'ok')));
});

// ---- 3. Hazoret's Undying Fury
T("Hazoret's Undying Fury: exile the top four, free spells of mana value 5 or less this turn, lands skip the next untap step", () => {
  const g = bare(); const ls = lands(g, 6, 'Mountain'); setLib(g, ['Island', 'Lightning Bolt', 'Shivan Dragon', 'Elvish Mystic', 'Brainstorm', 'Plains']);
  const lib0 = g.library.slice();
  G.castCard(g, hand(g, "Hazoret's Undying Fury"));
    check('four cards left the library', lib0.length - g.library.length === 4, String(g.library.length));
  const four = lib0.filter(i => !g.library.includes(i)).map(i => i.card.name);
  const freeNames = g.hand.filter(i => i.freeCast).map(i => i.card.name), exNames = g.exile.map(i => i.card.name);
  check('every exiled spell of mana value 5 or less is free this turn; lands and the 6-drop stay exiled', four.every(n => { const c = by(n); const isFree = freeNames.includes(n); return (c.a.isLand || (c.a.mv || 0) > 5) ? (!isFree && exNames.includes(n)) : isFree; }), 'free: ' + freeNames + ' exiled: ' + exNames);
  check('lands do not untap next untap step flag is set', g.noLandUntap === true);
  const mid = bare(); const lm = lands(mid, 3, 'Mountain'); mid.noLandUntap = true; lm.forEach(p => { p.tapped = true; }); const cr = putOn(mid, 'Elvish Mystic'); cr.tapped = true;
  G.beginTurn(mid);
  check('the next untap step: lands stay tapped, the creature untaps', lm.every(p => p.tapped) && !cr.tapped && mid.noLandUntap === false, lm.map(p => p.tapped).join(',') + ' ' + cr.tapped);
  G.beginTurn(mid);
  check('the step after: lands untap again', lm.every(p => !p.tapped));
});

// ---- 4. Splinter Twin, Pestermite, Deceiver Exarch
T("Splinter Twin: the enchanted creature's {T} makes a hasty token copy of itself (not the Aura), exiled at the next end step (CR 707.2)", () => {
  const g = bare(); lands(g, 6, 'Plains'); const ang = putOn(g, 'Serra Angel'); ang.counters = 2; const tw = putOn(g, 'Splinter Twin'); tw.attachedTo = ang.iid;
  g.combatDone = false; G.useAbilities(g);
  const tok = g.battlefield.find(q => q !== ang && q.card.name === 'Serra Angel');
  check('the Angel tapped and a Serra Angel token came in with haste', ang.tapped && !!tok && tok.token && !tok.sick, g.battlefield.map(q => q.card.name + (q.token ? '(t)' : '')).join(','));
  check('the token is a copy of the Angel, not of the Aura: no attachment, no counters', tok && tok.attachedTo == null && !tok.counters);
  check('it is marked to be exiled at the next end step', tok && tok.exileEnd === true);
  const exBefore = g.exile.length; g.hand = []; if (G.endTurn) { try { G.endTurn(g); } catch (e) { } }
  check('after the end step the token is gone and is not in the graveyard', !g.battlefield.some(q => q.token && q.card.name === 'Serra Angel') && !g.graveyard.some(i => i.card.name === 'Serra Angel'));
});
for (const n of ['Pestermite', 'Deceiver Exarch']) {
  T(`Splinter Twin + ${n}: the combo is found, legal, and shown with its steps`, () => {
    const g = bare(); lands(g, 4, 'Island'); const c = putOn(g, n), tw = putOn(g, 'Splinter Twin'); tw.attachedTo = c.iid;
    const ev = []; G.comboLines(g, ev);
    const steps = ev.find(e => e.type === 'note' && /^Combo steps:/.test(e.text || ''));
    check('the game ends by a combo', g.killTurn != null && g.winBy && g.winBy.kind === 'combo', JSON.stringify(g.winBy || null));
    check('the steps name Splinter Twin, the creature, the haste copy and the untap', steps && /Splinter Twin/.test(steps.text) && new RegExp(n).test(steps.text) && /haste/.test(steps.text) && /untaps/.test(steps.text), steps ? steps.text : 'no steps');
  });
  T(`Splinter Twin + ${n}: no combo while the creature is summoning sick, or tapped`, () => {
    for (const [lab, mut] of [['sick', p => { p.sick = true; p.enteredTurn = 6; }], ['tapped', p => { p.tapped = true; }]]) {
      const g = bare(); lands(g, 4, 'Island'); const c = putOn(g, n), tw = putOn(g, 'Splinter Twin'); tw.attachedTo = c.iid; mut(c);
      G.comboLines(g, []); check(`${lab}: no combo`, g.killTurn == null);
    }
  });
}
T('Splinter Twin on a creature that does not untap: no combo', () => {
  const g = bare(); lands(g, 4, 'Island'); const c = putOn(g, 'Serra Angel'), tw = putOn(g, 'Splinter Twin'); tw.attachedTo = c.iid; G.comboLines(g, []);
  check('no combo', g.killTurn == null);
});

// ---- 5. Zealous Conscripts
const scene = flag => { const [a, b] = match2(); on(a); on(b); if (flag === false) { a.opts.abilityTargets = false; b.opts.abilityTargets = false; } lands(a, 6, 'Mountain'); const best = putOn(b, 'Serra Angel'), other = putOn(b, 'Llanowar Elves'); best.tapped = true; hand(a, 'Zealous Conscripts'); return { a, b, best, other }; };
T('Zealous Conscripts: gain control of target permanent until end of turn, untap it, it gains haste; it goes home at the end of the turn', () => {
  const { a, b, best } = scene(true); G.castPhase(a);
  check('Conscripts resolved and took the best permanent (Serra Angel)', a.battlefield.some(q => q.card.name === 'Zealous Conscripts') && a.battlefield.includes(best) && !b.battlefield.includes(best), names(a) + ' / ' + names(b));
  check('it is untapped, with haste (can attack) and will go home', !best.tapped && !best.sick && best.eotKw && best.eotKw.has('haste') && best.returnEot === true);
  G.endTurn(a);
  check('at the end of the turn it is back with its owner', b.battlefield.includes(best) && !a.battlefield.includes(best), names(a) + ' / ' + names(b));
});
T('Zealous Conscripts: the target is locked on the stack; if it leaves in response, nothing else is taken', () => {
  const { a, b, best, other } = scene(true); b.hand.push(inst(b, 'Lightning Bolt')); lands(b, 3, 'Mountain');
  const leave = t => d => { if (d.kind === 'priority' && d.step === 'stack' && !t.gone) { t.gone = true; b.battlefield.splice(b.battlefield.indexOf(t), 1); b.graveyard.push({ iid: t.iid, card: t.card }); } return undefined; };
  seated(b, leave(best), () => { G.castPhase(a); });
  check('the response happened and Conscripts is on the table', !!best.gone && a.battlefield.some(q => q.card.name === 'Zealous Conscripts'));
  check('Llanowar Elves was not taken instead', b.battlefield.includes(other) && !a.battlefield.includes(other), names(a) + ' / ' + names(b));
});
T('Zealous Conscripts: a seated person picks the target before the stack step', () => {
  const [a, b] = match2(); on(a); on(b); lands(b, 6, 'Mountain'); hand(b, 'Zealous Conscripts'); const best = putOn(a, 'Serra Angel'), other = putOn(a, 'Llanowar Elves'), order = [];
  seated(b, (d, q) => { order.push(d.kind + (d.step ? ':' + d.step : '')); if (d.kind === 'target') return d.options.find(o => (o.card ? o.card.name : o.name) === 'Llanowar Elves') || undefined; return undefined; }, () => { G.castPhase(b); });
  check('the person chose the Elves: it is theirs, the Angel is not', b.battlefield.includes(other) && a.battlefield.includes(best), names(b) + ' / ' + names(a) + ' | ' + order.join(','));
});
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
