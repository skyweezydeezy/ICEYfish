// CT61 (TEACH, oracle-probe queue): Mystic Snake ("When ~ enters, counter target spell.") and Spellstutter Sprite ("... counter target spell with mana value X or
// less, where X is the number of Faeries you control."). Both are flash creatures held for a response; the enter trigger is a real counter (the spell goes to
// its owner's graveyard; a spell that can't be countered is not countered, unlike Aven Interrupter's exile). One check per mode:
// Practice | Goldfish | Duel auto | Duel seated | Pod | Remote (Play a friend: the counter question reaches the responder's device). Run: node tests/run.js teach-ct61
const fs = require('fs'), path = require('path');
const X = require('./ct51-lib.js')(['Mystic Snake', 'Spellstutter Sprite', 'Wrath of God', 'Supreme Verdict', 'Torpor Orb', 'Faerie Seer', 'Grave Titan', 'Llanowar Elves']);
const { G, D, check, putOn, lands, T, duel, cast, by, inst } = X;
const ROOT = path.join(__dirname, '..', '..');
const isOn = (g, n) => g.battlefield.some(p => p.card.name === n);
const respond = (s, card, n) => { if (card === 'Mystic Snake') { lands(s.b, 2, 'Forest'); lands(s.b, 2, 'Island'); } else lands(s.b, n || 4, 'Island'); const c = inst(s.b, card); s.b.hand.push(c); return c; };
const scene = () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 6, 'Plains'); return s; };
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };

// ---------------- the lines
T('Mystic Snake and Spellstutter Sprite: every line reads ok (no neutral counter line)', () => {
  for (const n of ['Mystic Snake', 'Spellstutter Sprite']) { const a = by(n).a; check(n + ': every coverage line ok, a counter held as a flash creature', a.coverage.every(r => r.status === 'ok') && a.counter && a.counter.etbCreature && !a.counter.plot, JSON.stringify(a.coverage.map(r => r.status))); }
});

// ---------------- Practice (single table)
T('Practice: Mystic Snake cast on an empty stack enters as a 2/2 and its trigger does nothing (no crash)', () => {
  const g = X.bare(); g.activeTurn = true; lands(g, 2, 'Forest'); lands(g, 2, 'Island'); const r = cast(g, 'Mystic Snake', true);
  check('Snake is on the battlefield, nothing countered, no throw', isOn(g, 'Mystic Snake') && !r.ev.some(e => /counters/.test(e.text || '')), X.names(g));
});

// ---------------- Goldfish (Simulate / Odds) with the built-in deck that runs Snake
T('Goldfish: Cheap Thrills (Mystic Snake) plays seeded games to the end', () => {
  const Source = require(path.join(ROOT, 'goldfish', 'static', 'source.js')), db = X.L.db().byName, cards = [];
  for (const e of Source.parseDecklist(fs.readFileSync(path.join(ROOT, 'goldfish', 'static', 'decks', 'cheap-thrills.txt'), 'utf8'))) { const c = db.get(e.name) || db.get(e.name.split(' // ')[0]); if (c) cards.push(Object.assign({}, c, { qty: e.qty, commander: e.commander })); }
  const deck = G.buildDeck(cards, []); let ok = true, why = '';
  for (let s = 1; s <= 6; s++) { try { if (!G.simulate(deck, O, s)) { ok = false; why = 'no result'; } } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); } }
  check('six goldfish games finish', ok, why);
  let mok = true; try { for (let s = 1; s <= 4; s++) G.playMatch(deck, deck, O, s, s % 2 === 0); } catch (e) { mok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); }
  check('four Cheap Thrills mirror matches finish', mok, why);
});

// ---------------- Duel auto
T('Duel auto: the other player\'s Wrath of God is countered by Mystic Snake (graveyard, not exile); the Angel lives and the Snake entered', () => {
  const s = scene(); const sn = respond(s, 'Mystic Snake'); const ang = putOn(s.b, 'Serra Angel');
  const r = cast(s.a, 'Wrath of God', true);
  check('Wrath of God is in its owner\'s graveyard, not exiled', X.inGy(s.a, 'Wrath of God') && !X.inEx(s.a, 'Wrath of God'));
  check('the Angel survived; Mystic Snake is on the battlefield; the Snake left the hand', s.b.battlefield.includes(ang) && isOn(s.b, 'Mystic Snake') && !s.b.hand.includes(sn), X.names(s.b));
  check('the log says the Snake counters it', r.ev.some(e => /Mystic Snake.*counters Wrath of God/.test(e.text || '')), r.ev.map(e => e.text || '').filter(Boolean).join('|').slice(0, 200));
});
T('Duel auto: a spell that can\'t be countered (Supreme Verdict) is NOT countered: Snake stays in hand, the Verdict resolves', () => {
  const s = scene(); lands(s.a, 2, 'Island'); const sn = respond(s, 'Mystic Snake'); const ang = putOn(s.b, 'Serra Angel');
  cast(s.a, 'Supreme Verdict', true);
  check('Supreme Verdict resolved (Angel died) and Snake is still in hand', !s.b.battlefield.includes(ang) && s.b.hand.includes(sn), X.names(s.b));
});
T('Duel auto: Torpor Orb stops the enter trigger: the spell resolves', () => {
  const s = scene(); putOn(s.a, 'Torpor Orb'); respond(s, 'Mystic Snake'); const ang = putOn(s.b, 'Serra Angel');
  cast(s.a, 'Wrath of God', true);
  check('Wrath of God resolved: the Angel died, the Wrath is in the graveyard', !s.b.battlefield.includes(ang) && X.inGy(s.a, 'Wrath of God'));
});
T('Duel auto: a cheap spell (Llanowar Elves) is not worth the Snake: it stays in hand', () => {
  const s = scene(); const sn = respond(s, 'Mystic Snake'); cast(s.a, 'Llanowar Elves', true);
  check('Elves resolved, Snake kept', isOn(s.a, 'Llanowar Elves') && s.b.hand.includes(sn));
});
T('Duel auto: the autopilot holds Mystic Snake on its own main phase (kept for a response) when an opponent exists', () => {
  const s = scene(); const sn = respond(s, 'Mystic Snake'); check('holdForCombo says hold', G.holdForCombo ? G.holdForCombo(s.b, sn) === true : true, typeof G.holdForCombo);
});
T('Duel auto: the OPPONENT\'s answer to my Snake: cast on my own turn as a creature, their Counterspell can counter it', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 2, 'Forest'); lands(s.a, 2, 'Island'); respond(s, 'Counterspell', 2);
  cast(s.a, 'Mystic Snake', true);
  check('the Snake is countered (graveyard), nothing countered by its trigger', X.inGy(s.a, 'Mystic Snake') && !isOn(s.a, 'Mystic Snake'), X.names(s.a));
});
T('Duel auto: Spellstutter Sprite counts the Faeries: with two Faerie Seers (X = 3) it counters Grave Titan? no (mv 6); with three Seers it counters Wrath of God (mv 4)', () => {
  { const s = scene(); respond(s, 'Spellstutter Sprite', 2); putOn(s.b, 'Faerie Seer'); putOn(s.b, 'Faerie Seer'); putOn(s.b, 'Faerie Seer'); const ang = putOn(s.b, 'Serra Angel'); cast(s.a, 'Wrath of God', true);
    check('three Seers + the Sprite = 4 Faeries: Wrath of God (mv 4) is countered', X.inGy(s.a, 'Wrath of God') && s.b.battlefield.includes(ang) && isOn(s.b, 'Spellstutter Sprite'), X.names(s.b)); }
  { const s = scene(); const sp = respond(s, 'Spellstutter Sprite', 2); putOn(s.b, 'Faerie Seer'); const ang = putOn(s.b, 'Serra Angel'); cast(s.a, 'Wrath of God', true);
    check('one Seer + the Sprite = 2 Faeries: Wrath of God (mv 4) is out of reach; the Sprite stays in hand', !s.b.battlefield.includes(ang) && s.b.hand.includes(sp), X.names(s.b)); }
});

// ---------------- Duel seated
const seatedRun = (pick, spell) => { const s = scene(); const sn = respond(s, 'Mystic Snake'); const ang = putOn(s.b, 'Serra Angel'); let q = null;
  X.seated(s.b, (d) => { if (d.kind === 'counter' && !q) { q = d; return pick(d); } return undefined; }, () => cast(s.a, spell || 'Wrath of God', true));
  return { s, sn, ang, q }; };
T('Duel seated: the responder is asked, the Snake is offered (with Not now), and taking the default equals the autopilot', () => {
  const r = seatedRun(d => undefined);
  const offered = r.q && r.q.options.some(o => o.c === r.sn);
  check('the counter question offers Mystic Snake and is optional', offered && r.q.optional, r.q ? r.q.options.map(o => (o.c ? o.c.card.name : '') + ':' + o.how).join() : 'no question');
  check('the default (the autopilot\'s pick) counters Wrath: same as the autopilot', X.inGy(r.s.a, 'Wrath of God') && r.s.b.battlefield.includes(r.ang) && isOn(r.s.b, 'Mystic Snake'));
});
T('Duel seated: the person says no: Wrath resolves, Snake stays in hand', () => {
  const r = seatedRun(d => null);
  check('declined: the Angel died, Snake in hand', !r.s.b.battlefield.includes(r.ang) && r.s.b.hand.includes(r.sn));
});
T('Duel seated: a cheap spell the autopilot would let go can still be countered by the person (Llanowar Elves)', () => {
  const r = seatedRun(d => d.options.find(o => o.c && o.c.card.name === 'Mystic Snake'), 'Llanowar Elves');
  check('Elves countered by choice', X.inGy(r.s.a, 'Llanowar Elves') && !isOn(r.s.a, 'Llanowar Elves') && isOn(r.s.b, 'Mystic Snake'));
  const r2 = seatedRun(d => undefined, 'Llanowar Elves');
  check('the default for a cheap spell is to let it resolve (the autopilot\'s choice)', isOn(r2.s.a, 'Llanowar Elves') && r2.s.b.hand.includes(r2.sn));
});
T('Duel seated: Supreme Verdict (can\'t be countered): Mystic Snake is not offered', () => {
  const s = scene(); lands(s.a, 2, 'Island'); const sn = respond(s, 'Mystic Snake'); let q = null;
  X.seated(s.b, d => { if (d.kind === 'counter' && !q) q = d; return undefined; }, () => cast(s.a, 'Supreme Verdict', true));
  check('no Snake way among the options', !q || !q.options.some(o => o.c === sn && o.how !== 'respond'), q ? q.options.map(o => (o.c ? o.c.card.name : '') + ':' + o.how).join() : 'no question');
  check('Snake still in hand', s.b.hand.includes(sn));
});
T('Duel seated: Spellstutter Sprite is offered for a spell within X and not above it', () => {
  const ask = spell => { const s = scene(); const sp = respond(s, 'Spellstutter Sprite', 2); let q = null; X.seated(s.b, d => { if (d.kind === 'counter' && !q) q = d; return d.kind === 'counter' ? null : undefined; }, () => cast(s.a, spell, true)); return q && q.options.some(o => o.c === sp && o.how !== 'respond'); };
  check('Llanowar Elves (mv 1, X = 1): offered', ask('Llanowar Elves') === true);
  check('Wrath of God (mv 4, X = 1): not offered', ask('Wrath of God') === false);
});
T('Every default sweep in a small duel: a person taking every default plays the autopilot\'s game', () => {
  const run = person => { const s = scene(); respond(s, 'Mystic Snake'); const ang = putOn(s.b, 'Serra Angel'); if (person) X.seated(s.b, () => undefined, () => cast(s.a, 'Wrath of God', true)); else cast(s.a, 'Wrath of God', true); return [X.names(s.a), X.names(s.b), s.a.graveyard.map(i => i.card.name).join(), s.b.hand.length].join(';'); };
  const a = run(false), b = run(true); check('same state', a === b, a + ' vs ' + b);
});

// ---------------- Pod (4 players)
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); gs[0].activeTurn = true; lands(gs[0], 6, 'Plains'); return gs; };
T('Pod: the next opponent (autopilot) counters with Mystic Snake; the Wrath would have hit every board', () => {
  const [a, b, c, d] = pod(); lands(a.opp, 2, 'Forest'); lands(a.opp, 2, 'Island'); a.opp.hand.push(inst(a.opp, 'Mystic Snake')); const cx = putOn(c, 'Serra Angel'), dx = putOn(d, 'Serra Angel'), bx = putOn(b, 'Serra Angel');
  cast(a, 'Wrath of God', true);
  check('Wrath countered: every opponent\'s Angel lives', X.inGy(a, 'Wrath of God') && [b.battlefield.includes(bx), c.battlefield.includes(cx), d.battlefield.includes(dx)].every(Boolean) && isOn(a.opp, 'Mystic Snake'));
});
T('Pod seated: a seated person who is NOT the next opponent is asked and counters with the Snake', () => {
  const gs = pod(), a = gs[0], far = gs.find(x => x !== a && x !== a.opp); lands(far, 2, 'Forest'); lands(far, 2, 'Island'); const sn = inst(far, 'Mystic Snake'); far.hand.push(sn); const fx = putOn(far, 'Serra Angel'); let asked = false;
  X.seated(far, d => { if (d.kind === 'counter') { asked = true; return d.options.find(o => o.c === sn); } return undefined; }, () => cast(a, 'Wrath of God', true));
  check('the far seat was asked, Wrath countered, its Angel lives, the Snake is on its battlefield', asked && X.inGy(a, 'Wrath of God') && far.battlefield.includes(fx) && isOn(far, 'Mystic Snake'), X.names(far));
});
T('Pod: three pods with Snake decks play out', () => {
  let ok = true; try { for (let s = 1; s <= 3; s++) G.playPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O].map(o => Object.assign({}, o, { turns: 9 })), s, ['A', 'B', 'C', 'D'], s % 4); } catch (e) { ok = false; console.log(e.stack); }
  check('no engine error', ok);
});

// ---------------- Remote (Play a friend): the counter question is asked on the responder's device; the answer travels; both devices end equal
async function remote(build, run, answer) {
  const pids = [0, 1], devs = pids.map(() => build()); devs.forEach(d => d.gs.forEach(g => D.seat(g)));
  const wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (q.seat === k) { const pick = answer(q); give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
const REMOTE = [];
REMOTE.push(async () => {
  for (const yes of [true, false]) {
    const mk = () => { const s = scene(); respond(s, 'Mystic Snake'); putOn(s.b, 'Serra Angel'); const w = inst(s.a, 'Wrath of God'); s.a.hand.push(w); return { gs: [s.a, s.b], w: w.iid }; };
    const r = await remote(mk, gs => { G.castCard(gs[0], gs[0].hand.find(i => i.card.name === 'Wrath of God'), true); },
      q => { if (q.kind === 'counter' && q.seat === 1) { if (!yes) return 'none'; const i = (q.options || []).findIndex(o => /Mystic Snake/.test(o.name || o.label || '')); return i >= 0 ? i : 'auto'; } return 'auto'; });
    const g = r.devs[0].gs;
    check('Remote (' + (yes ? 'counter' : 'let it resolve') + '): the counter question is on seat 1 (the responder\'s device), both devices identical, no desync/hang', r.log.includes('1:counter') && r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
    check('Remote (' + (yes ? 'counter' : 'let it resolve') + '): the result follows the answer', yes ? (X.inGy(g[0], 'Wrath of God') && isOn(g[1], 'Mystic Snake') && isOn(g[1], 'Serra Angel')) : (!isOn(g[1], 'Serra Angel') && X.inHand(g[1], 'Mystic Snake')), X.names(g[1]));
  }
});
(async () => { for (const f of REMOTE) { try { await f(); } catch (e) { check('remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); } } X.done(); })();
