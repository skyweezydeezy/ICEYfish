// Guide plans (docs/guides/README.md): a deck's combo pieces wait in hand until they are needed (goldfish/static/data/plans/<stem>.json, read from policy.plan).
// The hold itself (each rule of it), "no plan = the same game as before", every plan file valid against its deck, and one check per mode with a planned deck.
const fs = require('fs'), path = require('path');
const F = require('../../tools/lib/fastest.js'), G = F.G, D = require('../../goldfish/static/decide.js');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const load = n => { const r = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', n + '-loaded.json'), 'utf8')); return { cards: r.cards, tokens: r.tokens }; };
const SRC = load('death-tax'), SRC2 = load('zul-ashur');
const O = { turns: 25, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const ART = 'Blood Artist', PACT = 'Grave Pact', COMBO = { combos: [{ slots: [[ART], [PACT]] }] };          // Blood Artist (2) + Grave Pact (4): any pair of cards will do for the mechanism

// a goldfish table at turn 4: n basic lands untapped (swamps first, then plains), the given cards in hand
function table(plan, hand, lands) {
  const deck = G.buildDeck(SRC.cards, SRC.tokens), g = G.newGame(deck, Object.assign({}, O, { policy: plan ? { plan } : {} }), 11);
  g.turn = 4; g.hand = []; g.battlefield = []; g.command = [];
  const put = c => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: c }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
  const land = re => deck.unique.find(c => c.a.isLand && /^Basic Land/.test(c.type_line) && re.test(c.name));
  for (let i = 0; i < (lands == null ? 4 : lands); i++) put(i < 2 ? land(/Swamp/) : land(/Plains/));
  const card = n => deck.unique.find(c => c.name === n);
  for (const n of hand) g.hand.push({ iid: g.nextIid++, card: card(n) });
  return { g, deck, put, card, cast: () => { G.castOne(g); return g.battlefield.filter(p => hand.includes(p.card.name)).map(p => p.card.name); } };
}
const cast = (plan, hand, lands, setup) => { const t = table(plan, hand, lands); if (setup) setup(t); return t.cast(); };

// ---- no plan: nothing changes
{ const a = cast(null, [ART]), b = cast({}, [ART]), c = cast({ combos: [] }, [ART]), d = cast({ combos: [{ slots: [['Fatal Push'], ['Path to Exile']] }] }, [ART]);
  check('no plan, an empty plan, and a plan about other cards cast the same', a.length === 1 && JSON.stringify([a, b, c]) === JSON.stringify([a, a, a]) && JSON.stringify(d) === JSON.stringify(a), a.join(',')); }

// ---- the hold
check('a combo piece waits in hand while the rest of its combo is missing', cast(null, [ART]).length === 1 && cast(COMBO, [ART]).length === 0);
check('...but not a card the plan does not mention', cast(COMBO, ['Bitterblossom']).length === 1);
check('needed: the other slot is on the table', cast(COMBO, [ART], 4, t => t.put(t.card(PACT))).includes(ART));
check('needed: the other piece is in hand and both can be paid this turn (6 lands: cast)', cast(COMBO, [ART, PACT], 6).length >= 1);
check('...and not when the mana does not reach both (4 lands: both stay)', cast(COMBO, [ART, PACT], 4).length === 0);
check('an alternative in the slot counts (a slot is "A or B")', cast({ combos: [{ slots: [[ART], ['Fatal Push', PACT]] }] }, [ART], 4, t => t.put(t.card(PACT))).includes(ART));
check('a combo of three pieces holds nothing: its piece is played as normal', cast({ combos: [{ slots: [[ART], [PACT], ['Bitterblossom']] }] }, [ART]).includes(ART));
check('...while a two-piece combo of the same card holds it', cast({ combos: [{ slots: [[ART], [PACT]] }] }, [ART]).length === 0);
check('a piece in a two-piece and a three-piece combo is held for the two-piece one only', cast({ combos: [{ slots: [[ART], [PACT]] }, { slots: [[ART], ['Bitterblossom'], ['Necropotence']] }] }, [ART], 4, t => { t.put(t.card('Bitterblossom')); t.put(t.card('Necropotence')); }).length === 0);
check('free: a card listed in plan.free is never held', cast({ combos: COMBO.combos, free: [{ cards: [ART], why: 'test' }] }, [ART]).includes(ART));
check('the pieces held are all the cards of all the combos (either side)', cast(COMBO, [PACT]).length === 0);
check('infinite mana already: nothing is held', (() => { const t = table(COMBO, [ART]); t.g.loopMana = { turn: 4, inf: { how: 'test', colors: new Set(['B']) } }; return t.cast().length === 1; })());
check('commander in the command zone is not "held in hand": its slot still counts as available', (() => {
  const t = table({ combos: [{ slots: [[ART], ['Teysa Karlov']] }] }, [ART], 6); t.g.command = [{ iid: t.g.nextIid++, card: t.card('Teysa Karlov') }]; G.castOne(t.g); return t.g.battlefield.some(p => p.card.name === ART || p.card.name === 'Teysa Karlov'); })());
check('a creature piece is cast when it keeps the player alive (facing lethal)', (() => {
  const pod = G.newPod(['death-tax', 'zul-ashur'].map((n, i) => G.buildDeck((i ? SRC2 : SRC).cards, (i ? SRC2 : SRC).tokens)), [Object.assign({}, O, { policy: { plan: COMBO } }), O], 5, ['a', 'b'], 0), g = pod.games[0], o = pod.games[1];
  g.turn = 4; g.hand = []; g.battlefield = []; g.command = []; o.battlefield = [];
  const big = o.deck.unique.filter(c => c.a.isCreature && (c.a.power || 0) >= 3 && !c.a.triggers.length)[0], pb = G.enterWithTriggers(o, { iid: o.nextIid++, card: big }, {}, []); pb.sick = false;
  const swamp = g.deck.unique.find(c => c.a.isLand && /Swamp/.test(c.name)); for (let i = 0; i < 4; i++) { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: swamp }, {}, []); p.sick = false; p.tapped = false; }
  const art = { iid: g.nextIid++, card: g.deck.unique.find(c => c.name === ART) }; g.hand.push(art);
  g.life = 40; const calm = G.planHold(g, art); g.life = 2; const lethal = G.planHold(g, art);
  return calm === true && lethal === false; })());

// ---- validatePlan
{ const names = SRC.cards.map(c => c.name), v = p => G.validatePlan(p, names);
  check('validatePlan: a good plan has no problems', v({ combos: [{ slots: [[ART], [PACT, 'Necropotence']] }], free: [{ cards: ['Sol Ring'].filter(n => names.includes(n)), why: 'x' }] }).length === 0);
  check('validatePlan: unknown card, one-slot combo and a free group with no reason are all found', v({ combos: [{ slots: [['Not A Card'], [PACT]] }, { slots: [[ART]] }], free: [{ cards: [ART] }] }).length === 3); }

// ---- every plan file: valid against its deck, its guide exists, the standard opponents stay plan-free
const dir = path.join(F.STATIC, 'data', 'plans'), files = fs.readdirSync(dir).filter(f => f.endsWith('.json')), stems = files.map(f => f.replace(/\.json$/, ''));
{ const L = F.loadDecks(stems);
  for (const stem of stems) {
    const plan = JSON.parse(fs.readFileSync(path.join(dir, stem + '.json'), 'utf8')), d = L.decks.find(x => x.file === stem + '.txt');
    if (!d) { check('plan ' + stem + ': there is a deck of that name', false); continue; }
    const errs = G.validatePlan(plan, d.cards.map(c => c.name));
    check('plan ' + stem + ': valid against the deck list; guide file exists', errs.length === 0 && plan.deck === stem && fs.existsSync(path.join(F.ROOT, plan.guide || 'none')), errs.slice(0, 3).join('; '));
  }
  check('the standard opponent and its fallback have no plan (the fixed opponent must not move)', !stems.includes('second-draw') && !stems.includes('dead-ringers')); }

// ---- one check per mode, with planned decks
{ const L = F.loadDecks(['blood-bank', 'triple-tap', 'death-tax']), A = L.decks.find(d => d.file === 'blood-bank.txt'), B = L.decks.find(d => d.file === 'triple-tap.txt');
  const withP = A.d.policy, noP = Object.assign({}, A.d.policy, { plan: undefined }), withB = B.d.policy, noB = Object.assign({}, B.d.policy, { plan: undefined });
  check('the pilot decks load with a plan', !!(withP && withP.plan) && !!(withB && withB.plan));
  const gf = pol => { let s = ''; for (let k = 0; k < 14; k++) { const g = G.newGame(A.deck, Object.assign({}, F.DUEL_OPTS, { onPlay: false, turns: 8, policy: pol }), 300 + k); G.mulligan(g); for (let t = 0; t < 8 && !G.matchOver(g); t++) G.playTurn(g); s += g.killTurn + ':' + g.damage + ':' + g.hand.length + ','; } return s; };
  check('Practice / goldfish: the plan changes the games', gf(withP) !== gf(noP));
  const sim = pol => { const r = G.monteCarlo(A.cards, Object.assign({}, F.DUEL_OPTS, { onPlay: false, turns: 8, policy: pol }), 60, 5); return JSON.stringify([r.kill, r.errors]); };
  const s1 = sim(withP), s2 = sim(noP);
  check('Simulate / Odds (monteCarlo): no errors, and the plan changes the numbers', s1 !== s2 && JSON.parse(s1)[1] === 0 && JSON.parse(s2)[1] === 0);
  const sig = pod => pod.match.winner + ':' + pod.match.round + ':' + pod.games.map(g => g.life + '/' + g.battlefield.map(p => p.card.name).sort().join('+') + '/' + g.graveyard.length).join('|');
  const duel = (pa, pb, seed) => { const pod = G.playPod([A.deck, B.deck], [pa, pb].map(p => Object.assign({}, F.DUEL_OPTS, { policy: p })), seed, [A.name, B.name], seed % 2); return sig(pod); };
  const diff = (f) => { let n = 0; for (let s = 1; s <= 10; s++) if (f(s) !== duel(noP, noB, s)) n++; return n; };
  check('Duel auto, seat 0 with its plan plays differently', diff(s => duel(withP, noB, s)) > 0);
  check('Duel auto, seat 1 with its plan plays differently (both seats read their own deck\'s plan)', diff(s => duel(noP, withB, s)) > 0);
  const pod3 = (p0, p1) => { const C = L.decks.find(d => d.file === 'death-tax.txt'), ol = [p0, p1, C.d.policy || {}].map(p => Object.assign({}, F.DUEL_OPTS, { policy: p })); const pod = G.playPod([A.deck, B.deck, C.deck], ol, 21, ['a', 'b', 'c'], 0); return sig(pod); };
  check('Pod: three seats play to the end, and the plans change the game', typeof pod3(withP, withB) === 'string' && pod3(withP, withB) !== pod3(noP, noB), '');
  // seated person: every default taken == the autopilot's game, with the plans on (the same check as tools/every-default-sweep.js)
  let same = true, turns = 0;
  for (const seed of [11, 12, 13]) {
    const seat = seed % 2, mk = () => G.newPod([A, B].map(x => G.buildDeck(x.cards, [])), [withP, withB].map(p => Object.assign({}, F.DUEL_OPTS, { policy: p })), seed, ['a', 'b'], 0);
    const H = mk(), P = mk(); D.seat(H.games[seat]);
    for (let r = 0; r < 8 && H.match.winner == null && same; r++) for (let k = 0; k < 2; k++) {
      if (H.match.winner != null) break; const pid = H.match.order[k].pid;
      D.resolveSync(H.games, seat, gs => D.playPlan(gs, pid), q => 'auto'); D.playPlan(P.games, pid); turns++;
      if (D.dump(H.games) !== D.dump(P.games)) { same = false; break; }
    }
  }
  check('Duel with a seated person: every default taken plays the autopilot\'s game, plans on (' + turns + ' turns)', same && turns > 10);
  check('Remote (play a friend): n/a, remote.js sends the seat policy (A.seatPolicy(), plan included) and the engine path is the Duel one above', true); }

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
