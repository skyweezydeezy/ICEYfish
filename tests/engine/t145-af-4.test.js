// T-145 part B (cards A-F), batch 4: Fanged Flames, Calibrated Blast, Flow State, Blue Sun's Twilight, Deadly Brew, Flay Essence, Entrapment Maneuver, Enter the Infinite, Bridgeworks Battle,
// Fiery Encore, Brudiclad, Ancient Bronze Dragon, Ardbert read ok, and do what they say.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const DIR = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DIR, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DIR, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => (x.name === n || x.name.split(' // ')[0] === n) && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const load = n => JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', n + '-loaded.json'), 'utf8'));
const FR = load('frodo'), ZA = load('zul-ashur');
const O = { turns: 25, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const NAMES = ['Fanged Flames', 'Calibrated Blast', 'Flow State', "Blue Sun's Twilight", 'Deadly Brew', 'Flay Essence', 'Entrapment Maneuver', 'Enter the Infinite', 'Bridgeworks Battle', 'Fiery Encore', 'Brudiclad, Telchor Engineer', 'Ancient Bronze Dragon', 'Ardbert, Warrior of Darkness', 'Plains'];
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
function duel() {
  const mine = FR.cards.concat(NAMES.filter(n => !FR.cards.some(c => c.name === n)).map(find));
  const decks = [{ cards: mine, tokens: FR.tokens }, { cards: ZA.cards.concat(['Plains'].map(find)), tokens: ZA.tokens }];
  const p = G.newPod(decks.map(d => G.buildDeck(d.cards, d.tokens)), decks.map(() => O), 5, ['you', 'them'], 0);
  const a = p.games[0], b = p.games[1]; a.opp = b; b.opp = a;
  for (const g of [a, b]) { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.floating = []; g.command = []; g.library = g.library.slice(0, 40); }
  return { a, b };
}
const by = (g, n) => g.deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n);
const inst = (g, card) => ({ iid: g.nextIid++, card: typeof card === 'string' ? by(g, card) : card });
const put = (g, card, o) => { const q = G.enterWithTriggers(g, inst(g, card), {}, []); q.sick = false; q.tapped = false; return Object.assign(q, o || {}); };
const lands = (g, n) => { const l = g.deck.unique.find(x => /Basic Land/.test(x.type_line || '')); for (let i = 0; i < n; i++) put(g, l); };
const cre = (g, ok) => { const c = g.deck.unique.find(x => x.a.isCreature && !x.commander && !x.a.triggers.length && ok(x)) || g.deck.unique.find(x => x.a.isCreature && !x.commander && ok(x)); return c; };
const trig = (g, n, kind) => by(g, n).a.triggers.find(t => t.kinds.includes(kind));
const run = (g, fx, src) => G.applyEffects(g, fx, src || null, [], null);


{ const { a } = duel(); for (const n of NAMES) { const bad = by(a, n).a.coverage.filter(r => r.status === 'partial'); check(n + ': no partial line' + (bad.length ? ' ' + bad.map(r => r.text.slice(0, 60)).join(' | ') : ''), !bad.length); } }

{ const { a } = duel(); const f = by(a, 'Fanged Flames').a.spellFx.find(x => x.type === 'burnCreature'); check('Fanged Flames: 4 damage that exiles instead of dying', !!f && f.n === 4 && f.exileDies === true); }
{ const { a, b } = duel(); const land = a.deck.unique.find(x => x.a.isLand), sp = a.deck.unique.find(x => !x.a.isLand && (x.a.mv || 0) >= 3); const o0 = b.life;
  a.library = [inst(a, land), inst(a, land), inst(a, sp)].concat(a.library); const n0 = a.library.length; run(a, by(a, 'Calibrated Blast').a.spellFx);
  check('Calibrated Blast: the revealed cards go to the bottom, damage equal to the nonland card\'s mana value', a.library.length === n0 && a.library.slice(-3).filter(i => i.card === sp).length === 1 && o0 - b.life === (sp.a.mv || 0), (o0 - b.life) + ' ' + sp.a.mv); }
{ const { a } = duel(); const sp = a.deck.unique.filter(x => !x.a.isLand).slice(0, 8); a.library = sp.slice(0, 3).map(c => inst(a, c)).concat(a.library); const ins = a.deck.unique.find(x => /\bInstant\b/.test(x.type_line || '')), sor = a.deck.unique.find(x => /\bSorcery\b/.test(x.type_line || ''));
  run(a, by(a, 'Flow State').a.spellFx); check('Flow State: one card to the hand without an instant and a sorcery in the graveyard', a.hand.length === 1, a.hand.length);
  a.hand = []; a.graveyard = [inst(a, ins), inst(a, sor)]; a.library = sp.slice(0, 3).map(c => inst(a, c)).concat(a.library); run(a, by(a, 'Flow State').a.spellFx); check('Flow State: two cards with an instant and a sorcery in the graveyard', a.hand.length === 2, a.hand.length); }
{ const { a, b } = duel(); const two = cre(b, x => (x.a.mv || 0) === 2), five = cre(b, x => (x.a.mv || 0) >= 5); const v2 = put(b, two), v5 = put(b, five); a.lastCast = { iid: 99, card: by(a, "Blue Sun's Twilight"), xValue: 3, x: 3 }; a.xValue = 3;
  const fx = by(a, "Blue Sun's Twilight").a.spellFx; check("Blue Sun's Twilight: the fx is a steal with mana value X or less and a copy at X 5+", fx[0].type === 'stealOne' && fx[0].mvMaxX && fx[0].copyIf5); }
{ const { a, b } = duel(); const mine = put(a, cre(a, x => (x.a.mv || 0) >= 1)), theirs = put(b, cre(b, x => true)); const gy = a.deck.unique.find(x => x.a.isCreature && !x.commander && x !== mine.card); a.graveyard = [inst(a, gy)]; run(a, by(a, 'Deadly Brew').a.spellFx);
  check('Deadly Brew: each player sacrificed one, and you get another permanent card back from your graveyard', !a.battlefield.includes(mine) && !b.battlefield.includes(theirs) && a.hand.length === 1 && a.hand[0].card === gy, [!a.battlefield.includes(mine), !b.battlefield.includes(theirs), a.hand.length, a.graveyard.map(i => i.card.name)].join(' ')); }
{ const { a, b } = duel(); const v = put(b, cre(b, x => true)); v.counters = 3; const l0 = a.life; run(a, by(a, 'Flay Essence').a.spellFx); check('Flay Essence: exiled, 3 life for the 3 counters on it', !b.battlefield.includes(v) && a.life - l0 === 3, a.life - l0); }
{ const { a, b } = duel(); const v = put(b, cre(b, x => +x.a.toughness >= 3)); v.attacking = true; const tg = Math.max(0, +v.card.a.toughness); const n0 = a.battlefield.length; run(a, by(a, 'Entrapment Maneuver').a.spellFx);
  check('Entrapment Maneuver: their attacker is sacrificed, a Soldier for each point of its toughness', !b.battlefield.includes(v) && a.battlefield.length - n0 === tg, (a.battlefield.length - n0) + ' ' + tg); }
{ const { a } = duel(); a.library = a.library.slice(0, 12); const n = a.library.length; run(a, by(a, 'Enter the Infinite').a.spellFx); check('Enter the Infinite: the library is drawn, a card goes back on top, no maximum hand size this turn', a.library.length === 1 && a.hand.length === n - 1 && a.noMaxHandTurn === a.turn, a.library.length + ' ' + a.hand.length); }
{ const { a } = duel(); const c = put(a, cre(a, x => true)); const e0 = c.eotP || 0; run(a, by(a, 'Bridgeworks Battle').a.spellFx); check('Bridgeworks Battle: with nothing to fight, your creature still gets +2/+2', (c.eotP || 0) === e0 + 2 && (c.eotT || 0) >= 2, c.eotP);
  const fx = by(a, 'Bridgeworks Battle').a.spellFx[0]; check('Bridgeworks Battle: a fight that pumps first', fx.type === 'fight' && fx.pump.p === 2 && fx.pump.t === 2); }
{ const { a, b } = duel(); const cheap = cre(b, x => +x.a.toughness <= 2), spell = a.deck.unique.find(x => !x.a.isLand && (x.a.mv || 0) >= 2); const v = put(b, cheap); const tg = +cheap.a.toughness; a.hand = [inst(a, spell)]; run(a, by(a, 'Fiery Encore').a.spellFx);
  check('Fiery Encore: discards the nonland card, draws one, and damage equal to its mana value kills their small creature', a.graveyard.length === 1 && a.hand.length === 1 && ((spell.a.mv || 0) < tg || !b.battlefield.includes(v)), (spell.a.mv || 0) + ' ' + tg); }
{ const { a } = duel(); const br = put(a, 'Brudiclad, Telchor Engineer'); const mk = (n, p, t) => ({ type: 'token', n: 1, tapped: false, creature: true, p, t, colors: ['G'], subtypes: [n], keywords: [], artifact: false, name: n });
  G.applyEffects(a, [mk('Wolf', 4, 4)], null, [], null); G.applyEffects(a, [mk('Mouse', 1, 1)], null, [], null); G.applyEffects(a, [mk('Mouse', 1, 1)], null, [], null); run(a, trig(a, 'Brudiclad, Telchor Engineer', 'combat').fx, br);
  const toks = a.battlefield.filter(q => q.token); check('Brudiclad: every token becomes a copy of the best one (all Wolves)', toks.length >= 4 && toks.every(q => q.card.name === toks[0].card.name), toks.map(q => q.card.name).join(',')); }
{ const { a } = duel(); const c1 = put(a, cre(a, x => true)), c2 = put(a, cre(a, x => (x.a.mv || 0) >= 3)); const fx = trig(a, 'Ancient Bronze Dragon', 'combatDamage').fx; run(a, fx, null); const total = (c1.counters || 0) + (c2.counters || 0);
  check('Ancient Bronze Dragon: the d20 roll in counters on up to two creatures', total >= 1 && total <= 40, total); }
{ const { a } = duel(); const leg = a.deck.unique.find(x => x.a.isCreature && x.a.isLegendary && !x.commander) || a.deck.unique.find(x => x.a.isCreature); const lg = put(a, leg); lg.card.a.isLegendary || (lg.card = Object.assign({}, lg.card, { type_line: 'Legendary ' + lg.card.type_line })); const c0 = lg.counters || 0;
  const w = by(a, 'Ardbert, Warrior of Darkness').a.triggers.filter(t => t.kinds.includes('cast')).map(t => t.fx[0]); check('Ardbert: a counter on each legendary creature and the keyword until end of turn, for white and for black', w.length === 2 && w[0].eotKw[0] === 'vigilance' && w[1].eotKw[0] === 'menace'); run(a, [w[0]]);
  check('Ardbert: a legendary creature of yours gets the counter and vigilance', (lg.counters || 0) === c0 + 1 && lg.eotKw && lg.eotKw.has('vigilance'), lg.counters); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
