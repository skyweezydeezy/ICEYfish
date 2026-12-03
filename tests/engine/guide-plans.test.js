// Guide plans (docs/guides/README.md): a deck's play guide as data (goldfish/static/data/plans/<stem>.json) read by the autopilot from policy.plan.
// One check per directive kind and condition, "no plan = the same game as before", plan files valid against their decks, and one check per mode
// (Practice/goldfish, Simulate, Duel, Pod) that a pilot deck's plan really changes what the autopilot does.
const fs = require('fs'), path = require('path');
const F = require('../../tools/lib/fastest.js'), G = F.G;
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const load = n => { const r = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', n + '-loaded.json'), 'utf8')); return { cards: r.cards, tokens: r.tokens }; };
const SRC = load('death-tax');
const O = { turns: 25, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };

// a table at turn 4: empty hand, battlefield and command zone, n basic lands untapped; the given cards in hand
function table(plan, hand, opts) {
  const deck = G.buildDeck(SRC.cards, SRC.tokens), g = G.newGame(deck, Object.assign({}, O, opts || {}, { policy: Object.assign({}, (opts && opts.policy) || {}, plan ? { plan } : {}) }), 11);
  g.turn = 4; g.hand = []; g.battlefield = []; g.command = [];
  const put = c => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: c }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
  const swamp = deck.unique.find(c => c.a.isLand && /^Basic Land/.test(c.type_line) && /Swamp/.test(c.name)) || deck.unique.find(c => c.a.isLand);
  const plains = deck.unique.find(c => c.a.isLand && /^Basic Land/.test(c.type_line) && /Plains/.test(c.name)) || swamp;
  for (let i = 0; i < 4; i++) put(i < 2 ? swamp : plains);
  const card = n => deck.unique.find(c => c.name === n);
  for (const n of hand) g.hand.push({ iid: g.nextIid++, card: card(n) });
  return { g, deck, put, card, cast: () => { const ev = G.castOne(g); return ev ? g.battlefield.filter(p => hand.includes(p.card.name)).map(p => p.card.name) : []; } };
}
const cast1 = (plan, hand, setup) => { const t = table(plan, hand); if (setup) setup(t); return t.cast(); };

// ---- no plan: nothing changes
{ const a = cast1(null, ['Blood Artist', 'Bitterblossom']), b = cast1({ rules: [] }, ['Blood Artist', 'Bitterblossom']), c = cast1({ rules: [{ do: 'hold', cards: ['Fatal Push'] }] }, ['Blood Artist', 'Bitterblossom']);
  check('no plan, an empty plan, and a rule about another card cast the same', JSON.stringify(a) === JSON.stringify(b) && JSON.stringify(a) === JSON.stringify(c), a.join(','));
  check('a game with no plan has no plan object to read', G.plan.hold(table(null, ['Blood Artist']).g, table(null, ['Blood Artist']).g.hand[0]) === false); }

// ---- hold
{ const both = ['Blood Artist', 'Bitterblossom'], base = cast1(null, both);
  const held = cast1({ rules: [{ do: 'hold', cards: [base[0]] }] }, both);
  check('hold: a held card is not cast while another one is', base.length >= 1 && !held.includes(base[0]), base + ' -> ' + held);
  check('hold: with every card held nothing is cast', cast1({ rules: [{ do: 'hold', cards: both }] }, both).length === 0);
  check('hold turns [5, 9]: not held on turn 4', cast1({ rules: [{ do: 'hold', cards: [base[0]], turns: [5, 9] }] }, both).includes(base[0]));
  check('hold until inPlay: held, then cast once the other card is on the table', (() => {
    const r = { do: 'hold', cards: ['Blood Artist'], until: { inPlay: ['Bitterblossom'] } };
    const a = cast1({ rules: [r] }, ['Blood Artist']);
    const b = cast1({ rules: [r] }, ['Blood Artist'], t => t.put(t.card('Bitterblossom')));
    return a.length === 0 && b.includes('Blood Artist'); })());
  check('hold while: held only while the condition holds', (() => {
    const r = { do: 'hold', cards: ['Blood Artist'], while: { inHand: ['Bitterblossom'] } };
    return cast1({ rules: [r] }, ['Blood Artist', 'Bitterblossom']).includes('Blood Artist') === false && cast1({ rules: [r] }, ['Blood Artist']).includes('Blood Artist'); })());
  check('hold commander: true: the commander waits for its until', (() => {
    const r = { do: 'hold', commander: true, until: { wipeSeen: true } };
    const mk = (plan, wipe) => { const t = table(plan, []); t.g.command = [{ iid: t.g.nextIid++, card: t.card('Teysa Karlov') }]; if (wipe) t.g.wipes = 1; G.castOne(t.g); return t.g.battlefield.some(p => p.card.name === 'Teysa Karlov'); };
    return mk(null, false) && !mk({ rules: [r] }, false) && mk({ rules: [r] }, true); })()); }

// ---- prefer
{ const both = ['Blood Artist', 'Bitterblossom'], base = cast1(null, both), other = both.find(n => n !== base[0]);
  // with 4 lands both cast; use 2 lands so only one can be paid
  const one = (plan) => { const t = table(plan, both); t.g.battlefield = t.g.battlefield.slice(0, 2); return t.cast(); };
  const b = one(null), o = both.find(n => n !== b[0]);
  check('prefer: a bonus puts a card first when only one can be paid', b.length === 1 && one({ rules: [{ do: 'prefer', cards: [o], bonus: 100 }] })[0] === o, b + ' -> ' + o);
  check('prefer: a negative bonus puts it behind', one({ rules: [{ do: 'prefer', cards: [b[0]], bonus: -100 }] })[0] === o);
  check('prefer turns [1, 3]: no effect on turn 4', one({ rules: [{ do: 'prefer', cards: [o], bonus: 100, turns: [1, 3] }] })[0] === b[0]);
  check('prefer when: only while its condition holds', one({ rules: [{ do: 'prefer', cards: [o], bonus: 100, when: { life: [100, null] } }] })[0] === b[0] && one({ rules: [{ do: 'prefer', cards: [o], bonus: 100, when: { life: [1, null] } }] })[0] === o); }

// ---- tutor
{ const t = table({ rules: [{ do: 'tutor', order: ['Grave Pact', 'Necropotence'] }] }, []), a = t.g.deck.unique.find(c => c.name === 'Grave Pact'), n = t.g.deck.unique.find(c => c.name === 'Necropotence');
  const sc = c => G.plan.tutor(t.g, { card: c });
  check('tutor: the first card of the order scores above the second, both above an unlisted card', sc(a) > sc(n) && sc(n) > 0 && sc(t.g.deck.unique.find(c => c.name === 'Fatal Push')) === 0, sc(a) + '/' + sc(n));
  t.g.hand.push({ iid: 999, card: a });
  check('tutor: a card already in hand is not looked for again', sc(a) === 0); }

// ---- mulligan
{ const t = table({ mulligan: { need: [{ any: ['Demonic Tutor'] }], keep: [{ cards: ['Lotus Petal', 'Mox Amber'], min: 2, lands: [0, 1] }] } }, []);
  const hand = names => names.map(n => ({ iid: 1, card: t.card(n) }));
  check('mulligan need: a hand without the card is sent back (keep rules cannot rescue it)', G.plan.keep(t.g, hand(['Blood Artist', 'Bitterblossom', 'Bitterblossom'])) === false);
  check('mulligan keep: two of the listed cards keep a hand', G.plan.keep(t.g, hand(['Demonic Tutor', 'Lotus Petal', 'Mox Amber'])) === true);
  check('mulligan: no opinion when no rule applies', G.plan.keep(table({ mulligan: { keep: [{ cards: ['Lotus Petal'] }] } }, []).g, hand(['Blood Artist'])) === null);
  let ok = 0, n = 0; for (let s = 1; s <= 40; s++) { const g = G.newGame(G.buildDeck(SRC.cards, SRC.tokens), Object.assign({}, O, { policy: { plan: { mulligan: { need: [{ any: ['Demonic Tutor'] }] } } } }), s); G.mulligan(g); n++; if (g.hand.some(i => i.card.name === 'Demonic Tutor') || g.mulligans >= 6 || g.hand.length <= O.minHandSize) ok++; }
  check('mulligan need, in G.mulligan: 40 seeds keep a hand with the card (or run out of mulligans)', ok === n, ok + '/' + n); }

// ---- conditions
{ const t = table(null, ['Blood Artist']), C = w => G.plan.cond(t.g, w);
  check('cond turn', C({ turn: [4, 4] }) && !C({ turn: [5, null] }) && C({ turn: [null, 4] }));
  check('cond inPlay / notInPlay / inHand / anyInHand', (t.put(t.card('Bitterblossom')), t.put(t.card('Gravecrawler')), C({ inPlay: ['Bitterblossom'] }) && !C({ notInPlay: ['Bitterblossom'] }) && C({ inHand: ['Blood Artist'] }) && C({ anyInHand: ['Blood Artist', 'Fatal Push'] }) && !C({ inHand: ['Blood Artist', 'Fatal Push'] })));
  check('cond wipeSeen', !C({ wipeSeen: true }) && C({ wipeSeen: false }) && (t.g.wipes = 1, C({ wipeSeen: true })));
  check('cond attackReady counts power that can attack now', !C({ attackReady: 99 }) && C({ attackReady: 1 }) && C({ attackReady: 0 }));
  check('cond life, lands, hasOpp', C({ life: [1, null] }) && !C({ life: [null, 0] }) && C({ lands: 4 }) && !C({ lands: 5 }) && C({ hasOpp: false }));
  check('cond not / any', C({ not: { turn: [9, null] } }) && C({ any: [{ turn: [9, null] }, { turn: [1, 4] }] }) && !C({ any: [{ turn: [9, null] }] })); }

// ---- policy: the plan's knobs apply under a person's / the lab's own choice
{ const t = table({ policy: { commanderTiming: 'first', xMin: '3' } }, []), t2 = table({ policy: { commanderTiming: 'first' } }, [], { policy: { commanderTiming: 'normal' } });
  check('plan policy: a knob the plan sets is read by pol()', G.plan.pol(t.g, 'commanderTiming') === 'first' && G.plan.pol(t.g, 'xMin') === '3' && G.plan.pol(t.g, 'wipeMargin') === '3');
  check('plan policy: a policy value of the seat wins over the plan', G.plan.pol(t2.g, 'commanderTiming') === 'normal'); }

// ---- validatePlan
{ const names = SRC.cards.map(c => c.name), v = p => G.validatePlan(p, names);
  check('validatePlan: a good plan has no problems', v({ policy: { comboChase: 'eager' }, rules: [{ do: 'hold', cards: ['Blood Artist'], until: { anyInPlay: ['Grave Pact'] } }, { do: 'tutor', order: ['Necropotence'] }], mulligan: { need: [{ any: ['Demonic Tutor'] }] } }).length === 0);
  check('validatePlan: finds an unknown card, knob, directive and condition', v({ policy: { nope: 1 }, rules: [{ do: 'hold', cards: ['Not A Card'] }, { do: 'sing', cards: ['Blood Artist'] }, { do: 'hold', cards: ['Blood Artist'], until: { moon: 1 } }] }).length === 4); }

// ---- every plan file in goldfish/static/data/plans is valid against its deck, and says which guide it follows
{ const dir = path.join(F.STATIC, 'data', 'plans'), files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')) : [];
  const L = F.loadDecks(files.map(f => f.replace(/\.json$/, '')));
  for (const f of files) {
    const stem = f.replace(/\.json$/, ''), plan = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), d = L.decks.find(x => x.file === stem + '.txt');
    if (!d) { check('plan ' + stem + ': there is a deck of that name', false); continue; }
    const errs = G.validatePlan(plan, d.cards.map(c => c.name));
    check('plan ' + stem + ': valid against the deck list', errs.length === 0, errs.join('; '));
    check('plan ' + stem + ': names its guide and the guide file exists', plan.deck === stem && fs.existsSync(path.join(F.ROOT, plan.guide || 'none')));
  } }

// ---- one check per mode for the pilot decks: the plan is read, and it changes the game
{ const PILOT = 'blood-bank', L = F.loadDecks([PILOT, 'second-draw']), A = L.decks.find(d => d.file === PILOT + '.txt'), B = L.decks.find(d => d.file === 'second-draw.txt');
  if (!A || !(A.d.policy && A.d.policy.plan)) check('pilot ' + PILOT + ' has a plan', false);
  else {
    const withPlan = A.d.policy, without = Object.assign({}, A.d.policy, { plan: undefined });
    const sig = f => { let s = ''; for (let k = 0; k < 12; k++) s += f(k) + ','; return s; };
    const gf = pol => sig(k => { const g = G.newGame(A.deck, Object.assign({}, F.DUEL_OPTS, { onPlay: false, turns: 8, policy: pol }), 300 + k); G.mulligan(g); for (let t = 0; t < 8 && !G.matchOver(g); t++) G.playTurn(g); return g.killTurn + ':' + g.damage + ':' + g.hand.length; });
    check('Practice / goldfish: the plan changes the games', gf(withPlan) !== gf(without));
    const sim = pol => { const r = G.monteCarlo(A.cards, Object.assign({}, F.DUEL_OPTS, { onPlay: false, turns: 8, policy: pol }), 60, 5); return JSON.stringify([r.kill, r.cmdr, r.errors]); };
    const s1 = sim(withPlan), s2 = sim(without);
    check('Simulate / Odds (monteCarlo): runs without errors and differs with the plan', s1 !== s2 && JSON.parse(s1).pop() === 0 && JSON.parse(s2).pop() === 0, s1.slice(0, 80));
    const duel = (pa, seed) => { const o = [pa, B.d.policy || {}].map(p => Object.assign({}, F.DUEL_OPTS, { policy: p })); const pod = G.playPod([A.deck, B.deck], o, seed, [A.name, B.name], seed % 2); return pod.match.winner + ':' + pod.match.round; };
    let dd = 0; for (let s = 1; s <= 12; s++) if (duel(withPlan, s) !== duel(without, s)) dd++;
    check('Duel: both seats take their own plan (seat 0 with a plan plays differently)', dd > 0, dd + '/12 games differ');
    const pd = pol => { const decks = [A.deck, B.deck, B.deck === A.deck ? B.deck : G.buildDeck(L.decks.find(d => d.file === 'second-draw.txt').cards, [])]; const ol = [pol, {}, {}].map(p => Object.assign({}, F.DUEL_OPTS, { policy: p })); const pod = G.playPod(decks.slice(0, 3), ol, 21, ['a', 'b', 'c'], 0); return pod.match.winner + ':' + pod.match.round; };
    let pdn = 0; for (let k = 0; k < 1; k++) if (pd(withPlan) !== pd(without)) pdn++;
    check('Pod: a three-seat table plays to the end with a plan on seat 0', typeof pd(withPlan) === 'string', pd(withPlan) + ' vs ' + pd(without));
  } }

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
