// TEACH-397 (issue #397): Sakura-Tribe Elder ("Sacrifice this creature: Search your library for a basic land card, put that card onto the battlefield tapped, then shuffle.").
// The one line already read 'ok' (a.sacRamp), but only as "sacrificed after your own combat": the Oracle text is an instant-speed ability, so the card is also the classic chump blocker.
// Taught: in a match the Elder blocks (a free chump), is sacrificed once blockers are declared and before damage (the attacker stays blocked, no damage to the defender, the land comes in tapped);
// it stays home after its owner's combat while an opponent has a creature (one opposing turn), else it is sacrificed after combat as before; a seated person is asked for each sacrifice (default: yes, the autopilot's pick).
// One check per mode: [Practice] [Goldfish] [Duel auto] [Duel seated] [Pod] [Remote]. Labels print under VERBOSE=1.
const STE = 'Sakura-Tribe Elder';
const X = require('./ct51-lib.js')([STE, 'Wurmcoil Engine', 'Serra Angel']);
const { G, D, check, putOn, lands, T, duel, by, names } = X;
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const nLands = g => g.battlefield.filter(p => p.card.a.isLand).length;
const fresh = g => { g.battlefield.forEach(p => { p.sick = false; p.enteredTurn = 1; }); };
const attackInto = (a, b, atkName, withElder) => {          // a attacks with atkName into b's board (b has the Elder untapped)
  const at = putOn(a, atkName); const el = withElder ? putOn(b, STE) : null; fresh(a); fresh(b); a.activeTurn = true; b.activeTurn = false; a.life = 40; b.life = 40;
  const ev = G.combat(a) || []; G.flushLeaves(a, ev || []); G.flushLeaves(b, ev || []); return { at, el, ev };
};
const log = ev => (ev || []).map(e => e.text || '').join(' | ');

T('Sakura-Tribe Elder [coverage]: every line reads ok', () => {
  const rows = by(STE).a.coverage;
  check('Sakura-Tribe Elder [coverage]: every line ok ' + JSON.stringify(rows.map(r => r.status)), rows.length === 1 && rows.every(r => r.status === 'ok') && by(STE).a.coverageLevel === 'ok');
});
T('Sakura-Tribe Elder [Practice]: the ability menu offers the sacrifice at any time; it puts a basic land tapped and shuffles', () => {
  const g = X.bare(); const p = putOn(g, STE); lands(g, 2, 'Forest'); const before = nLands(g);
  const m = G.abilityMenu(g, p), i = m.findIndex(x => /Sacrifice it/i.test(x.label));
  check('Sakura-Tribe Elder [Practice]: the menu has "Sacrifice it: put a basic land onto the battlefield tapped", usable now', i >= 0 && m[i].ok !== false, JSON.stringify(m.map(x => x.label)));
  const ev = G.useAbility(g, p, i) || []; G.flushLeaves(g, ev);
  const nl = g.battlefield.filter(q => q.card.a.isLand).slice(-1)[0];
  check('Sakura-Tribe Elder [Practice]: sacrificed (in the graveyard), a basic land arrived TAPPED, one more land', g.graveyard.some(x => x.card.name === STE) && !g.battlefield.includes(p) && nLands(g) === before + 1 && nl.tapped && /Basic/.test(nl.card.type_line), log(ev));
});
T('Sakura-Tribe Elder [Goldfish]: no opponent: sacrificed after combat for a land; seeded goldfish games with it run clean', () => {
  const g = X.bare(); const p = putOn(g, STE); lands(g, 2, 'Forest'); g.activeTurn = true; const before = nLands(g); const ev = G.postCombat(g) || []; G.flushLeaves(g, ev);
  check('Sakura-Tribe Elder [Goldfish]: goldfish (no opponent): after combat it is sacrificed for a tapped basic land', !g.battlefield.includes(p) && nLands(g) === before + 1, names(g));
  const deck = G.buildDeck([Object.assign({}, X.L.db().byName.get(STE), { qty: 12 }), Object.assign({}, X.L.db().byName.get('Forest'), { qty: 40 })], []);
  let err = null; try { for (let s = 1; s <= 12; s++) G.simulate(deck, O, s); } catch (e) { err = e; }
  check('Sakura-Tribe Elder [Goldfish]: 12 seeded goldfish games with 12 copies run clean', !err, err && String(err.stack).slice(0, 200));
});
T('Sakura-Tribe Elder [Duel auto]: seat B blocks Wurmcoil Engine with the Elder and sacrifices it before damage: no damage, the Wurmcoil stays blocked, B gets a tapped basic; seat A does the same', () => {
  const { a, b } = duel(); const before = nLands(b); const r = attackInto(a, b, 'Wurmcoil Engine', true);
  check('Sakura-Tribe Elder [Duel auto]: B blocked with the Elder and sacrificed it before damage (log says blocking)', /Sakura-Tribe Elder blocks Wurmcoil Engine/.test(log(r.ev)) && /sacrificed for a basic land \(blocking Wurmcoil Engine/.test(log(r.ev)), log(r.ev).slice(0, 300));
  check('Sakura-Tribe Elder [Duel auto]: B took no damage (40 life), the Elder is in B\'s graveyard, one more B land, tapped', b.life === 40 && b.graveyard.some(i => i.card.name === STE) && nLands(b) === before + 1 && b.battlefield.filter(p => p.card.a.isLand).slice(-1)[0].tapped, 'life ' + b.life);
  const { a: c, b: d } = duel(); attackInto(d, c, 'Wurmcoil Engine', true);
  check('Sakura-Tribe Elder [Duel auto]: the same with the seats swapped (A\'s Elder chumps B\'s Wurmcoil Engine)', c.life === 40 && c.graveyard.some(i => i.card.name === STE));
  const { a: e, b: f } = duel(); putOn(f, STE); putOn(e, 'Memnite'); e.activeTurn = false; f.activeTurn = true; fresh(f); const ev = G.postCombat(f) || []; G.flushLeaves(f, ev);
  check('Sakura-Tribe Elder [Duel auto]: owner\'s turn, the opponent has a creature: the Elder stays home as a blocker (held, not sacrificed)', f.battlefield.some(p => p.card.name === STE), names(f));
  const el = f.battlefield.find(p => p.card.name === STE); f.turn += 1; e.battlefield.length = 0; const ev2 = G.postCombat(f) || []; G.flushLeaves(f, ev2);
  check('Sakura-Tribe Elder [Duel auto]: no opposing creature left: sacrificed after combat as before', !f.battlefield.includes(el), names(f));
});
T('Sakura-Tribe Elder [Duel seated]: a seated defender is asked "Sacrifice" (protect sheet, default yes = the autopilot); declining keeps the Elder and it dies in combat for no land; a seated owner is asked after combat', () => {
  const { a, b } = duel(); let q = null; const before = nLands(b);
  X.seated(b, (d) => { if (d.kind === 'protect' && /Sakura/.test((d.options || [])[0] || '') && !q) { q = d; return undefined; } }, () => { attackInto(a, b, 'Wurmcoil Engine', true); });
  check('Sakura-Tribe Elder [Duel seated]: the sheet is a single optional "Sacrifice Sakura-Tribe Elder: a basic land..." (legal option only)', !!q && q.options.length === 1 && q.optional && /basic land/.test(q.options[0]), q && q.options.join('|'));
  check('Sakura-Tribe Elder [Duel seated]: taking the default plays the autopilot\'s game: sacrificed, land +1, no damage', b.life === 40 && b.graveyard.some(i => i.card.name === STE) && nLands(b) === before + 1);
  const { a: c, b: d } = duel(); const bl = nLands(d); X.seated(d, (dd) => (dd.kind === 'protect' && /Sakura/.test((dd.options || [])[0] || '') ? null : undefined), () => { attackInto(c, d, 'Wurmcoil Engine', true); });
  check('Sakura-Tribe Elder [Duel seated]: declining (Cancel/no): the Elder is NOT sacrificed, dies to the Wurmcoil, no land', nLands(d) === bl && d.graveyard.some(i => i.card.name === STE), 'lands ' + nLands(d));
  const { a: e, b: f } = duel(); let own = null; e.activeTurn = true; f.activeTurn = false; const el = putOn(e, STE); e.battlefield.forEach(p => { p.sick = false; });
  X.seated(e, (dd) => { if (dd.kind === 'protect' && !own) own = dd; return undefined; }, () => { const ev = G.postCombat(e) || []; G.flushLeaves(e, ev); });
  check('Sakura-Tribe Elder [Duel seated]: the owner after combat (no opposing creature) is asked once and the default sacrifices it', !!own && !e.battlefield.includes(el), own && own.options.join('|'));
});
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O], 11, ['You', 'B', 'C', 'D'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); }); return p.games; };
T('Sakura-Tribe Elder [Pod]: an Elder at ANY seat chumps the attacker aimed at it (not only the nearest); a seated pod person is asked', () => {
  const gs = pod(); const at = putOn(gs[0], 'Wurmcoil Engine'); const el = putOn(gs[2], STE); gs.forEach(fresh); gs[0].activeTurn = true;
  if (G.podFocus) G.podFocus(gs[0], gs[2]);
  const before = nLands(gs[2]); const ev = G.combat(gs[0]) || []; gs.forEach(g => G.flushLeaves(g, ev));
  check('Sakura-Tribe Elder [Pod]: seat 2 (not the next seat) blocked and sacrificed its Elder: a tapped basic, no damage', !gs[2].battlefield.includes(el) && nLands(gs[2]) === before + 1 && gs[2].life >= 40, log(ev).slice(0, 250));
  const hs = pod(); const at2 = putOn(hs[0], 'Wurmcoil Engine'); const el2 = putOn(hs[3], STE); hs.forEach(fresh); hs[0].activeTurn = true; if (G.podFocus) G.podFocus(hs[0], hs[3]); let q = null;
  X.seated(hs[3], (d) => { if (d.kind === 'protect' && /Sakura/.test((d.options || [])[0] || '') && !q) q = d; return undefined; }, () => { const ev2 = G.combat(hs[0]) || []; hs.forEach(g => G.flushLeaves(g, ev2)); });
  check('Sakura-Tribe Elder [Pod]: a seated person at seat 3 is asked (protect, one option) and the default sacrifices', !!q && q.options.length === 1 && !hs[3].battlefield.includes(el2), q && q.options.join('|'));
});
const remoteDev = (setup) => { const P = G.newPod([X.deck, X.deck], [O, O], 21, ['Alex', 'Sam'], 0, [0, 1]); P.games.forEach(g => { G.keepOpening(g, []); D.seat(g); }); D.turn.begin(P.games[0]);
  P.games.forEach(g => { g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.command = []; g.library = g.library.slice(0, 40); g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); });
  const g = P.games[0], o = P.games[1]; setup(g, o); return { P, g, o }; };
T('Sakura-Tribe Elder [Remote]: the sacrifice question goes to the DEFENDING seat (0:protect) and both devices end identical', () => {
  const mk = () => { const P = G.newPod([X.deck, X.deck], [O, O], 21, ['Alex', 'Sam'], 0, [0, 1]); P.games.forEach(g => { G.keepOpening(g, []); D.seat(g); });
    P.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.command = []; g.library = g.library.slice(0, 40); g.opts = Object.assign({}, g.opts, { priority: true, abilityTargets: true }); });
    const [a, b] = P.games; putOn(a, STE); putOn(b, 'Wurmcoil Engine'); fresh(a); fresh(b); b.forceAttackers = [b.battlefield.find(p => p.card.name === 'Wurmcoil Engine').iid]; return P; };
  const run = gs => { const ev = G.combat(gs[1]) || []; gs.forEach(g => G.flushLeaves(g, ev)); };
  const A = mk(), B = mk(), sent = [], asked = [];
  D.resolveSync(A.games, 0, run, q => { asked.push(q.seat + ':' + q.kind); sent.push(q.kind === 'protect' ? 'auto' : 'auto'); return 'auto'; });
  D.resolveSync(B.games, 0, run, () => sent.shift());
  const same = D.dump(A.games) === D.dump(B.games), moved = D.dump(A.games) !== D.dump(mk().games);
  check('Sakura-Tribe Elder [Remote]: the question reached seat 0 as 0:protect (log ' + asked.join(' ') + '), both devices identical, the Elder gone', same && moved && asked.includes('0:protect') && !A.games[0].battlefield.some(p => p.card.name === STE), asked.join(' '));
});
X.done();
