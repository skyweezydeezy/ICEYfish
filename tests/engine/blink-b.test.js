// BLINK-B: "exile ... until ~ leaves the battlefield" and linked exile-and-return cards (Oblivion Ring, Banishing Light, Fiend Hunter, Leonin Relic-Warder,
// Skyclave Apparition, Angel of Serenity, Hostage Taker, Kitesail Freebooter ...), checked against the Oracle text in every mode:
//   Practice (one player) | Goldfish (G.simulate) | Duel auto (both seats) | Duel seated (legal options only, every default == autopilot) | Pod (4 players, seat 0 and 3,
//   a seated person) | Remote (two devices: the question goes to the casting seat only, both devices end identical).
// Rules pinned: the exiled card comes back under its OWNER's control (never the source controller's, never the nearest opponent's), a token is gone for good,
// a commander goes to the command zone, the card sits in its OWNER's exile, a source that left before the one-ability wording resolves exiles nothing,
// a blinked source returns the first card and exiles a new one, Skyclave Apparition's leave trigger gives the owner an X/X Illusion.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const dbn = L.db().byName, find = n => { const c = dbn.get(n) || dbn.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
let pass = 0, fail = 0;
const check = (n, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); return ok; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };

const SUPPORT = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Serra Angel', 'Llanowar Elves', 'Sol Ring', 'Phyrexian Arena', 'Memnite', 'Wurmcoil Engine', 'Rhystic Study', 'Mind Stone', 'Ornithopter', 'Lightning Bolt', 'Swords to Plowshares', 'Counterspell'];
const CARDS = ['Oblivion Ring', 'Banishing Light', 'Banisher Priest', 'Grasp of Fate', 'Stasis Snare', 'Seal Away', 'Cast Out', 'Angel of Sanctions', 'Static Prison', 'Banishment', 'White Auracite',
  'Bronzebeak Foragers', 'Touch the Spirit Realm', 'Leonin Relic-Warder', 'Fiend Hunter', 'Skyclave Apparition', 'Angel of Serenity', 'Hostage Taker', 'Kitesail Freebooter',
  'Faith Unbroken', 'Sheltered by Ghosts', 'Ossification', 'Felidar Guardian', 'Disenchant'];
const deck = G.buildDeck([...new Set(SUPPORT.concat(CARDS))].map(find), []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('not in the test deck: ' + n); return c; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const put = (g, n, o) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = !!(o && o.tapped); p.enteredTurn = (o && o.turn) || 1; return p; };
const clear = g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.command = []; g.library = g.library.slice(0, 40); g.life = 40; };
const lands = (g, k) => { for (const b of ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest']) for (let i = 0; i < (k || 3); i++) put(g, b); };
const nm = g => g.battlefield.map(p => p.card.name + (p.token ? '(t)' : '')).sort().join(',');
const has = (g, n) => g.battlefield.some(p => p.card.name === n);
const exn = g => g.exile.map(i => i.card.name).sort().join(',');
const foe = g => { put(g, 'Serra Angel'); put(g, 'Llanowar Elves'); put(g, 'Sol Ring'); put(g, 'Phyrexian Arena'); };
const nonLand = g => g.battlefield.filter(p => !p.asLand);

// the scene: practice | auto (caster seat 0 or 1) | seat | pod (caster seat 0 or 3) | podseat
function scene(mode, seed, seat) {
  const g0 = n => { const g = G.newGame(deck, O, n); clear(g); return g; };
  if (mode === 'practice') { const g = g0(seed); lands(g); return { g, os: [], all: [g] }; }
  if (mode === 'pod' || mode === 'podseat') {
    const P = G.newPod([deck, deck, deck, deck], [O, O, O, O], seed, ['You', 'B', 'C', 'D'], 0); P.games.forEach(clear); P.games.forEach(x => { x.activeTurn = false; });
    const s = seat || 0, g = P.games[s], os = P.games.filter((x, i) => i !== s); g.activeTurn = true; lands(g); os.forEach(o => { lands(o); foe(o); }); return { g, os, all: P.games };
  }
  const a = g0(seed), b = g0(seed + 1);
  if (seat === 1) { G.linkMatch(b, a); b.activeTurn = false; a.activeTurn = true; } else { G.linkMatch(a, b); a.activeTurn = true; b.activeTurn = false; }
  lands(a); lands(b); foe(b); return { g: a, os: [b], all: [a, b] };
}
function cast(g, name, seated, pick) {
  const i = inst(g, name); g.hand.push(i); const qs = [];
  if (seated) g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return pick ? pick(d, q) : undefined; };
  let ev; try { ev = G.castCard(g, g.hand.find(x => x.iid === i.iid)) || []; G.flushLeaves(g, ev); } finally { g.ask = null; }
  return { ev, qs, i, src: g.battlefield.find(p => p.card.name === name) };
}
const goes = (g, p) => { const ev = []; G.leavePerm(g, p, ev, 'graveyard'); G.flushLeaves(g, ev); return ev; };
const texts = ev => (ev || []).map(e => e.text).filter(Boolean).join(' | ');
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || d.kind === 'protect');

// spec: n, legal(p): which permanents the card may exile (Oracle), pre(g, os): board
const isC = p => /Creature/.test(p.card.type_line || ''), isA = p => /Artifact/.test(p.card.type_line || ''), isE = p => /Enchantment/.test(p.card.type_line || ''), nl = p => !p.asLand && !/Land/.test(p.card.type_line || '');
const SPECS = [
  { n: 'Oblivion Ring', legal: nl },
  { n: 'Banishing Light', legal: nl, opp: true },
  { n: 'Banisher Priest', legal: isC, opp: true },
  { n: 'Grasp of Fate', legal: nl, opp: true },
  { n: 'Stasis Snare', legal: isC, opp: true },
  { n: 'Seal Away', legal: p => isC(p) && p.tapped, opp: true, pre: (g, os) => os.forEach(o => { o.battlefield.find(p => p.card.name === 'Serra Angel').tapped = true; }) },
  { n: 'Cast Out', legal: nl, opp: true },
  { n: 'Angel of Sanctions', legal: nl, opp: true },
  { n: 'Static Prison', legal: nl, opp: true },
  { n: 'Banishment', legal: nl, opp: true },
  { n: 'White Auracite', legal: nl, opp: true },
  { n: 'Bronzebeak Foragers', legal: nl, opp: true },
  { n: 'Touch the Spirit Realm', legal: p => isA(p) || isC(p) },
  { n: 'Leonin Relic-Warder', legal: p => isA(p) || isE(p) },
  { n: 'Fiend Hunter', legal: isC },
  { n: 'Skyclave Apparition', legal: p => nl(p) && !p.token && (p.card.cmc || 0) <= 4, opp: true, pre: (g, os) => os.forEach(o => put(o, 'Rhystic Study')) },
  { n: 'Hostage Taker', legal: p => isC(p) || isA(p) },
];
const MODES = ['practice', 'auto', 'seat', 'pod'];
const matrix = {}; const mark = (c, m, v) => { (matrix[c] = matrix[c] || {})[m] = v; };

for (const sp of SPECS) {
  const n = sp.n;
  // ---- Practice: no opponent: no throw, and what the source exiled is back when it leaves
  T(n + ' practice', () => {
    const { g } = scene('practice', 7); if (sp.pre) sp.pre(g, []); put(g, 'Memnite'); const before = nm(g);
    const r = cast(g, n, false); const ok1 = !!r.src; let ok2 = true;
    if (r.src) { goes(g, r.src); ok2 = nm(g) === before || exn(g) === ''; }
    check(`${n} [practice]: no crash, the card enters, and whatever it exiled returns when it leaves`, ok1 && ok2, nm(g) + ' | ex ' + exn(g)); mark(n, 'practice', ok1 && ok2 ? 'ok' : 'FAIL');
  });
  // ---- Duel auto, both seats: exiled card in its OWNER's exile, returns to its OWNER's battlefield
  for (const seat of [0, 1]) T(n + ' auto ' + seat, () => {
    const { g, os } = scene('auto', 11, seat); if (sp.pre) sp.pre(g, os); const b = os[0]; const r = cast(g, n, false);
    const gone = b.exile.length + g.exile.length;
    check(`${n} [duel auto, seat ${seat}]: it enters and exiles a legal permanent (foe ${nm(b)} / ex ${exn(b)} ${exn(g)})`, !!r.src && gone >= 1, texts(r.ev));
    if (!r.src || !gone) return;
    const picked = b.exile.concat(g.exile)[0];
    if (!/Hostage|Fiend/.test(n)) check(`${n} [duel auto, seat ${seat}]: the card sits in its owner's exile`, b.exile.length === 1 && g.exile.length === 0, `b ${exn(b)} / a ${exn(g)}`);
    goes(g, r.src);
    if (n === 'Skyclave Apparition') { check(`${n} [duel auto, seat ${seat}]: when it leaves, its OWNER gets an X/X Illusion (X = mana value) and the card stays exiled`, b.exile.length === 1 && b.battlefield.some(p => p.token && p.card.name === 'Illusion' && +p.card.power === (picked.card.a.mv || 0)) && !g.battlefield.some(p => p.token), nm(b)); mark(n, 'auto', 'ok'); return; }
    check(`${n} [duel auto, seat ${seat}]: when it leaves, the exiled card is back on its owner's battlefield, not the caster's`, [...b.exile, ...g.exile].length === 0 && nonLand(b).length === 4 && nonLand(g).length === 0 && b.battlefield.some(p => p.card.name === picked.card.name), nm(b) + ' / ' + nm(g));
    mark(n, 'auto', 'ok');
  });
}

const ownerOf = (os, g, nameOrInst) => [g, ...os].find(x => x.exile.concat(x.battlefield.map(p => p.inst).filter(Boolean)).some(i => i === nameOrInst));
for (const sp of SPECS) {
  const n = sp.n;
  // ---- Duel seated: only legal options, only the opponent's side where the card says so, every default == the autopilot
  T(n + ' seat', () => {
    const A = scene('auto', 11, 0); if (sp.pre) sp.pre(A.g, A.os); cast(A.g, n, false);
    const S = scene('seat', 11, 0); if (sp.pre) sp.pre(S.g, S.os); const oppSet = new Set(S.os[0].battlefield); const r = cast(S.g, n, true);
    const tq = r.qs.filter(x => x.d.kind === 'target' && x.d.options && x.d.options.length);
    const snap = x => [x.g, ...x.os].map(y => nm(y) + '|' + exn(y) + '|' + y.graveyard.length).join(' // ');
    check(`${n} [duel seated]: taking every default plays the autopilot's game`, snap(A) === snap(S), snap(A) + ' vs ' + snap(S));
    check(`${n} [duel seated]: the target sheet is asked and lists only legal permanents${sp.opp ? ' of the opponent' : ''}`, tq.length >= 1 && tq.every(x => x.d.options.every(o => o && o.card && sp.legal(o) && (!sp.opp || oppSet.has(o)) && o !== r.src)), tq.map(x => (x.d.options || []).map(o => o.card ? o.card.name : String(o)).join('/')).join(' ; '));
    // pick the LAST legal option: the person's choice is honoured
    const S2 = scene('seat', 11, 0); if (sp.pre) sp.pre(S2.g, S2.os); let last = null;
    cast(S2.g, n, true, (d) => { if (d.kind === 'target' && d.options && d.options.length) { last = d.options[d.options.length - 1]; return last; } });
    check(`${n} [duel seated]: the person's pick (${last && last.card ? last.card.name : '-'}) is the card exiled`, last && last.card && S2.os[0].exile.concat(S2.g.exile).some(i => i === last.inst), exn(S2.os[0]) + ' / ' + exn(S2.g));
    mark(n, 'seat', 'ok');
  });
  // ---- Pod: every opponent's permanents can be hit; the card goes home to ITS OWNER, from seat 0 and seat 3, auto and seated
  for (const [mode, seat] of [['pod', 0], ['pod', 3], ['podseat', 0]]) T(n + ' ' + mode + seat, () => {
    const { g, os } = scene(mode, 21, seat); if (sp.pre) sp.pre(g, os);
    for (const o of os.slice(0, 2)) for (const p of nonLand(o)) G.leavePerm(o, p, [], 'graveyard');          // only the farthest opponent has anything to take
    const far = os[2]; const gy0 = os.map(o => o.graveyard.length); os.forEach(o => { o.graveyard = []; });
    const r = cast(g, n, mode === 'podseat'); const tag = `${n} [${mode}, seat ${seat}]`;
    const inFar = far.exile.length + (n === 'Hostage Taker' || n === 'Fiend Hunter' ? g.exile.length : 0);
    check(`${tag}: the farthest opponent's permanent is taken (it is the only legal one)`, !!r.src && inFar === 1 && os[0].exile.length === 0 && os[1].exile.length === 0 && nonLand(far).length === (n === 'Skyclave Apparition' ? 4 : 3), `exile ${os.map(exn).join(' / ')} | caster ${exn(g)} | far ${nm(far)}`);
    if (r.src) { const ev = goes(g, r.src); const back = nonLand(far).length === (n === 'Skyclave Apparition' ? 5 : 4) && [g, ...os].every(x => x.exile.length === 0 || n === 'Skyclave Apparition');
      if (n === 'Skyclave Apparition') check(`${tag}: its owner gets the Illusion`, far.battlefield.some(p => p.token && p.card.name === 'Illusion') && !os[0].battlefield.some(p => p.token) && !g.battlefield.some(p => p.token), nm(far));
      else check(`${tag}: the card returns to its OWNER (the third opponent), not the nearest one or the caster`, back && nonLand(os[0]).length === 0 && nonLand(g).length === 0, `far ${nm(far)} | o0 ${nm(os[0])} | caster ${nm(g)} | ex ${[g, ...os].map(exn).join('/')}`); }
    mark(n, 'pod', 'ok');
  });
}

// ---- rules shared by the group (Duel auto unless said)
const lone = (g, os, n, f) => { const b = os[0]; for (const q of nonLand(b)) G.leavePerm(b, q, [], 'graveyard'); b.graveyard = []; return f ? f(b) : put(b, n); };
T('token exiled: gone for good', () => {
  for (const n of ['Oblivion Ring', 'Banishing Light', 'Fiend Hunter']) { const { g, os } = scene('auto', 31, 0); const b = os[0]; const w = lone(g, os, 'Wurmcoil Engine'); w.token = true; const r = cast(g, n, false); goes(g, r.src);
    check(`${n} [duel auto]: a token it exiled does not come back (it ceased to exist)`, nonLand(b).length === 0 && b.exile.length === 0 && g.exile.length === 0, nm(b) + ' ex ' + exn(b) + exn(g)); mark(n, 'auto+', 'ok'); } });
T('commander exiled: command zone, nothing returns', () => {
  for (const n of ['Oblivion Ring', 'Banishing Light']) { const { g, os } = scene('auto', 32, 0); const b = os[0]; const w = lone(g, os, 'Wurmcoil Engine'); w.card = Object.assign({}, w.card, { commander: true }); const r = cast(g, n, false);
    const inCmd = b.command.length === 1; goes(g, r.src);
    check(`${n} [duel auto]: an exiled commander goes to the command zone and nothing returns when it leaves`, inCmd && b.command.length === 1 && nonLand(b).length === 0 && b.exile.length === 0, nm(b) + ' cmd ' + b.command.length); } });
T('source gone before the ability resolves (CR 610.3c)', () => {
  const dead = n => { const { g, os } = scene('auto', 33, 0); const p = G.enterWithTriggers(g, inst(g, n), {}, []); goes(g, p); const b = os[0]; const before = nonLand(b).length + b.exile.length + g.exile.length; const ev = []; G.applyEffects(g, by(n).a.triggers[0].fx, p, ev, null); G.flushLeaves(g, ev); return { g, b, ev }; };
  { const { b, g } = dead('Banishing Light'); check('Banishing Light (one ability) gone before it resolves: nothing is exiled', nonLand(b).length === 4 && b.exile.length === 0 && g.exile.length === 0, nm(b) + exn(b)); }
  { const { b, g } = dead('Oblivion Ring'); check('Oblivion Ring (two triggers) gone before the first resolves: the permanent is exiled for good', nonLand(b).length === 3 && b.exile.length === 1, nm(b) + exn(b)); }
  { const { b, g } = dead('Fiend Hunter'); check('Fiend Hunter (two triggers) gone before the first resolves: the creature is exiled for good', nonLand(b).length === 3 && [...b.exile, ...g.exile].length === 1 && g.exile.every(i => i.heldBy == null), nm(b) + exn(g)); }
  { const { b, g } = dead('Hostage Taker'); check('Hostage Taker (one ability) gone before it resolves: nothing is exiled', nonLand(b).length === 4 && g.exile.length === 0, nm(b) + exn(g)); } });
T('the opponent removes your Oblivion Ring (autopilot in the other seat)', () => {
  for (const seat of [0, 1]) { const { g, os } = scene('auto', 34, seat); const b = os[0]; const r = cast(g, 'Oblivion Ring', false); const took = b.exile[0] && b.exile[0].card.name;
    for (let i = 0; i < 3; i++) put(b, 'Plains'); b.activeTurn = true; g.activeTurn = false; const d = cast(b, 'Disenchant', false);
    check(`Oblivion Ring [duel auto, seat ${seat}]: the OPPONENT's Disenchant destroys it and your ${took} comes back under its owner's control`, !has(g, 'Oblivion Ring') && g.graveyard.some(i => i.card.name === 'Oblivion Ring') && nonLand(b).length === 4 && b.exile.length === 0, nm(b) + ' / ' + nm(g)); } mark('Oblivion Ring', 'auto+', 'ok'); });
T('blinking Oblivion Ring: the first card returns, a new one is exiled', () => {
  const { g, os } = scene('auto', 35, 0); const b = os[0]; const r = cast(g, 'Oblivion Ring', false); const first = b.exile[0].card.name; lands(g, 1);
  const fk = cast(g, 'Felidar Guardian', true, (d) => (d.kind === 'target' ? d.options.find(o => o.card.name === 'Oblivion Ring') || undefined : undefined));
  const ring = g.battlefield.find(p => p.card.name === 'Oblivion Ring');
  check(`Oblivion Ring blinked by Felidar Guardian: Oblivion Ring is back, ${first} returned, and a NEW permanent is exiled`, !!ring && b.exile.length === 1 && b.battlefield.some(p => p.card.name === first) === (b.exile[0].card.name !== first) && nonLand(b).length === 3, nm(b) + ' ex ' + exn(b) + ' | ' + texts(fk.ev).slice(0, 200));
  goes(g, ring); check('...and when the blinked Ring leaves, that second card returns too', b.exile.length === 0 && nonLand(b).length === 4, nm(b)); mark('Oblivion Ring', 'blink', 'ok'); });
T('Kitesail Freebooter: any opponent\'s hand, the card goes back to that hand', () => {
  for (const [mode, seat] of [['auto', 0], ['auto', 1], ['pod', 0], ['pod', 3], ['podseat', 0]]) { const { g, os } = scene(mode, 36, seat); const far = os[os.length - 1];
    far.hand.push(inst(g, 'Lightning Bolt')); const r = cast(g, 'Kitesail Freebooter', mode === 'podseat');
    check(`Kitesail Freebooter [${mode}, seat ${seat}]: takes the noncreature card from that opponent's hand`, !!r.src && far.hand.length === 0 && g.exile.some(i => i.card.name === 'Lightning Bolt'), exn(g)); goes(g, r.src);
    check(`Kitesail Freebooter [${mode}, seat ${seat}]: when it leaves, the card returns to its owner's hand`, far.hand.some(i => i.card.name === 'Lightning Bolt') && g.exile.length === 0, far.hand.map(i => i.card.name).join()); } mark('Kitesail Freebooter', 'auto', 'ok'); mark('Kitesail Freebooter', 'pod', 'ok'); });
T('Angel of Serenity: three slots, cards back to their owners\' hands', () => {
  for (const [mode, seat] of [['auto', 0], ['pod', 0], ['pod', 3]]) { const { g, os } = scene(mode, 37, seat); for (const o of os) { put(o, 'Wurmcoil Engine'); put(o, 'Memnite'); }
    const r = cast(g, 'Angel of Serenity', false); const n0 = os.reduce((t, o) => t + o.exile.length, 0);
    check(`Angel of Serenity [${mode}, seat ${seat}]: exiles up to three creatures`, !!r.src && n0 === 3 && g.exile.length === 0, os.map(exn).join(' / ')); goes(g, r.src);
    check(`Angel of Serenity [${mode}, seat ${seat}]: they return to their OWNERS' hands (not the battlefield, not the caster's hand)`, os.reduce((t, o) => t + o.exile.length, 0) === 0 && os.reduce((t, o) => t + o.hand.length, 0) === 3 && g.hand.length === 0, os.map(o => o.hand.length).join()); } mark('Angel of Serenity', 'auto', 'ok'); mark('Angel of Serenity', 'pod', 'ok'); });
T('Auras that exile: the aura leaving returns the card', () => {
  for (const n of ['Faith Unbroken', 'Sheltered by Ghosts', 'Ossification']) { const { g, os } = scene('auto', 38, 0); put(g, 'Memnite'); const b = os[0]; const r = cast(g, n, false);
    const took = b.exile.length === 1; if (r.src) goes(g, r.src);
    check(`${n} [duel auto]: the Aura exiles a permanent and returns it when the Aura leaves`, !!r.src && took && b.exile.length === 0 && nonLand(b).length === 4, nm(b) + ' ' + texts(r.ev).slice(0, 100)); mark(n, 'auto+', 'ok'); } });

// ---- Goldfish (G.simulate, one player, no opponent): no throw; Remote (two devices): the question goes to seat 0 only, both devices end identical
const OPTS = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
for (const n of CARDS.filter(x => x !== 'Felidar Guardian')) T(n + ' goldfish', () => {
  const cards = [...new Set(['Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Ornithopter', 'Sol Ring', n])].map(x => { const c = find(x); c.qty = /^(Plains|Island|Swamp|Mountain|Forest)$/.test(x) ? 8 : x === n ? 4 : 2; return c; });
  const d = G.buildDeck(cards, []); let threw = 0, seen = 0, err = '';
  for (let i = 0; i < 20; i++) { try { const g = G.simulate(d, OPTS, 900 + i); const c = d.unique.find(x => x.name === n); if (g.castTurn && g.castTurn[c.uid] != null) seen++; } catch (e) { threw++; err = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); } }
  check(`${n} [goldfish]: 20 Simulate games, none throws (cast in ${seen}; with no opponent it exiles nothing of the other side)`, threw === 0, err); mark(n, 'goldfish', threw ? 'FAIL' : 'ok');
});
for (const sp of SPECS.concat([{ n: 'Kitesail Freebooter', hand: true }, { n: 'Angel of Serenity' }])) T(sp.n + ' remote', () => {
  const dev = () => { const P = G.newPod([deck, deck], [O, O], 21, ['Alex', 'Sam'], 0, [0, 1]); P.games.forEach(g => { G.keepOpening(g, []); D.seat(g); }); D.turn.begin(P.games[0]); P.games.forEach(clear);
    const g = P.games[0], o = P.games[1]; lands(g); lands(o); foe(o); put(o, 'Memnite'); if (sp.pre) sp.pre(g, [o]); if (sp.hand) o.hand.push(inst(o, 'Lightning Bolt')); const i = inst(g, sp.n); g.hand.push(i); return { P, iid: i.iid }; };
  const A = dev(), B = dev(), sent = [], asked = [];
  const run = d => gs => { const g = gs[0]; return G.castCard(g, g.hand.find(x => x.iid === d.iid)); };
  D.resolveSync(A.P.games, 0, run(A), q => { asked.push(q.seat + ':' + q.kind); const pk = q.def && q.def.length ? q.def[0] : 'auto'; sent.push(pk); return pk; });
  D.resolveSync(B.P.games, 0, run(B), () => sent.shift());
  const same = D.dump(A.P.games) === D.dump(B.P.games), seat0 = asked.every(a => /^0:/.test(a)), moved = D.dump(A.P.games) !== D.dump(dev().P.games);
  check(`${sp.n} [remote]: questions to seat 0 only (${asked.join(' ') || 'none asked'}), both devices identical, and the card did something`, same && seat0 && moved, asked.join(' ')); mark(sp.n, 'remote', same && seat0 && moved ? 'ok' : 'FAIL');
});
T('Auras that exile: seated (legal options, defaults == autopilot) and Pod (any opponent, back to its owner)', () => {
  const AURA = { 'Faith Unbroken': isC, 'Sheltered by Ghosts': nl, 'Ossification': p => isC(p) || /Planeswalker/.test(p.card.type_line || '') };
  for (const n of Object.keys(AURA)) {
    const A = scene('auto', 38, 0); put(A.g, 'Memnite'); cast(A.g, n, false);
    const S = scene('seat', 38, 0); put(S.g, 'Memnite'); const opp = new Set(S.os[0].battlefield); const r = cast(S.g, n, true);
    const snap = x => [x.g, ...x.os].map(y => nm(y) + '|' + exn(y)).join(' // ');
    const tq = r.qs.filter(x => x.d.kind === 'target' && x.d.options && x.d.options.length && x.d.options.some(o => o && o.card && opp.has(o)));
    check(`${n} [duel seated]: the target sheet lists only the opponent's legal permanents, and every default == the autopilot`, tq.length >= 1 && tq.every(x => x.d.options.every(o => o && o.card && opp.has(o) && AURA[n](o))) && snap(A) === snap(S), snap(A) + ' vs ' + snap(S));
    for (const [mode, seat] of [['pod', 0], ['pod', 3], ['podseat', 0]]) { const { g, os } = scene(mode, 41, seat); put(g, 'Memnite');
      for (const o of os.slice(0, 2)) for (const q of nonLand(o)) G.leavePerm(o, q, [], 'graveyard'); const far = os[2]; const rr = cast(g, n, mode === 'podseat');
      const took = far.exile.length === 1 && os[0].exile.length === 0 && os[1].exile.length === 0; if (rr.src) goes(g, rr.src);
      check(`${n} [${mode}, seat ${seat}]: exiles the far opponent's permanent and returns it to its OWNER when the Aura leaves`, !!rr.src && took && far.exile.length === 0 && nonLand(far).length === 4 && nonLand(os[0]).length === 0 && nonLand(g).length === 1, nm(far) + ' / ' + exn(far)); }
    mark(n, 'seat', 'ok'); mark(n, 'pod', 'ok'); } });
const pad = s => (s + '                      ').slice(0, 24);
if (process.env.MATRIX) for (const c in matrix) console.log(pad(c) + MODES.map(m => (matrix[c][m] || 'not tested')).join(' | '));
console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
