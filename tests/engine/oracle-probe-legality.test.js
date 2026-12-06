// R23-05 legality scene of tools/engine/oracle-probe.js (tools only; no sim.js change). Matrix: n/a (no card or engine change).
// Every check reads the engine's OWN gate (instantSpeedFor, abilityMenu, loyaltyState, castBlockWhy) for a card whose Oracle text decides the answer.
// Gap detection is proven on a stub engine (so a later engine fix of a real gap never breaks this file); "no false gap" is proven on the real engine.
const L = require('../../tools/engine/lib.js'), P = require('../../tools/engine/oracle-probe.js'), LS = require('../../tools/engine/legality-scene.js'), G = P.G;
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined && !ok ? '   [' + d + ']' : '')); };
G.setOracleLog(true);
const card = n => L.db().byName.get(n);
const probe = n => P.probe(card(n));
const gaps = r => (r.legality || []).map(x => x.verdict + ' ' + x.kind);

// 1. a sorcery-speed creature, an instant and a Flash creature: the engine agrees with the type line / Flash keyword (no gap, and the check was made)
{ const s = probe('Serra Angel'), i = probe('Lightning Bolt'), f = probe('Ambush Viper');
  check('sorcery-speed creature (Serra Angel): measured, no gap', s.legalityN >= 1 && s.legalityStats['spell:sorcery'] === 1 && !gaps(s).length, JSON.stringify([s.legalityN, s.legalityStats, gaps(s)]));
  check('instant (Lightning Bolt): measured as instant, no gap', i.legalityN >= 1 && i.legalityStats['spell:instant'] === 1 && !gaps(i).length, JSON.stringify([i.legalityStats, gaps(i)]));
  check('Flash creature (Ambush Viper): measured as instant speed, no gap', f.legalityStats && f.legalityStats['spell:instant'] === 1 && !gaps(f).length, JSON.stringify([f.legalityStats, gaps(f)]));
  check('expectedSpeed reads the Oracle text, not the engine (Flash line, Instant type, plain creature)', LS.expectedSpeed(card('Ambush Viper')) === 'instant' && LS.expectedSpeed(card('Lightning Bolt')) === 'instant' && LS.expectedSpeed(card('Serra Angel')) === 'sorcery'); }

// 2. "Activate only as a sorcery" on a real permanent: the engine refuses it in a response window, off turn and in combat (measured, no gap)
{ const r = probe('Sequence Engine');
  check('Sequence Engine ({X},{T} ... activate only as a sorcery): the sorcery ability was measured, no gap', r.legalityStats && r.legalityStats['ability:sorcery'] >= 1 && !gaps(r).length, JSON.stringify([r.legalityStats, gaps(r)])); }

// 3. a planeswalker: loyalty abilities refused on the opponent's turn (measured); Teferi, Master of Time's own "any player's turn" clause is exempt
{ const j = probe('Jace, the Mind Sculptor'), t = probe('Teferi, Master of Time');
  check('Jace, the Mind Sculptor: loyalty measured off turn, no gap', j.legalityStats && j.legalityStats.loyalty === 1 && !gaps(j).length, JSON.stringify([j.legalityStats, gaps(j)]));
  check('Teferi, Master of Time: the "any player\'s turn" text exempts it (no LEGAL-EARLY)', !gaps(t).length, JSON.stringify(gaps(t))); }

// 4. a combat-only spell and an opponent's-turn-only spell: the restriction is READ from the text and measured (the engine has no step check today, so a row is allowed; none is wrongly invented for Lightning Bolt)
{ const sb = LS.castRestriction(card('Savage Beating')), ig = LS.castRestriction(card("Illusionist's Gambit")), lb = LS.castRestriction(card('Lightning Bolt'));
  check('castRestriction: Savage Beating = combat, Illusionist\'s Gambit = opp-turn, Lightning Bolt = none', sb.kind === 'combat' && ig.kind === 'opp-turn' && lb.kind === 'none', JSON.stringify([sb.kind, ig.kind, lb.kind]));
  const r = probe('Savage Beating');
  check('Savage Beating: the restriction was measured on a fresh board', r.legalityStats && r.legalityStats['restrict:combat'] === 1, JSON.stringify(r.legalityStats)); }

// 5. a restriction with a turn clause: "activate only during your turn"
{ check('clauseOf: sorcery / turn / combat / step / other / none', LS.clauseOf('Draw a card. Activate only as a sorcery.') === 'sorcery' && LS.clauseOf('Draw a card. Activate only during your turn.') === 'turn' && LS.clauseOf('Untap it. Activate only during combat.') === 'combat' && LS.clauseOf('Do it. Activate only during your upkeep.') === 'step' && LS.clauseOf('Do it. Activate only if you control a Forest.') === 'other' && LS.clauseOf('Do it. Activate only once each turn.') === 'other' && LS.clauseOf('Draw a card.') === 'none'); }

// 6. gap detection on a stub engine that allows everything: every wrong moment becomes a LEGAL-EARLY row, a refusal of an unrestricted ability a LEGAL-NEVER row
{ const stub = (ok, why) => ({ abilityMenu: (g, p) => [{ label: p.lab, cost: p.cost, ok: ok(g), why: ok(g) ? null : why }], loyaltyState: () => ({ list: [] }) });
  const perm = (cost, lab) => ({ lab, cost, card: { a: {} } }), g = () => ({ activeTurn: true });
  const mk = (oracle) => ({ name: 'Test', oracle_text: oracle, type_line: 'Artifact', a: {} });
  const rows1 = []; LS.abilityRows(stub(() => true), g(), perm('{1}, {T}', 'Draw'), mk('{1}, {T}: Draw a card. Activate only as a sorcery.'), rows1);
  check('stub: a sorcery-only ability that is ok everywhere gives 3 LEGAL-EARLY rows (window, off turn, combat)', rows1.length === 3 && rows1.every(x => x.verdict === 'LEGAL-EARLY'), JSON.stringify(rows1.map(x => x.kind)));
  const rows2 = []; LS.abilityRows(stub(() => true), g(), perm('{2}', 'Pump'), mk('{2}: Pump. Activate only during your turn.'), rows2);
  check('stub: an "only during your turn" ability ok off turn gives LEGAL-EARLY', rows2.length === 1 && /your turn/.test(rows2[0].kind) && rows2[0].verdict === 'LEGAL-EARLY', JSON.stringify(rows2));
  const rows3 = []; LS.abilityRows(stub(() => true), g(), perm('{2}', 'Pump'), mk('{2}: Pump. Activate only during combat.'), rows3);
  check('stub: a combat-only ability ok in the main phase gives LEGAL-EARLY', rows3.length === 1 && rows3[0].basis === 'combat', JSON.stringify(rows3));
  let first = true; const rows4 = []; LS.abilityRows({ abilityMenu: (g) => { const w = g.inWindow || g.activeTurn === false || g._inCombat; return [{ label: 'x', cost: '{2}', ok: !w, why: w ? 'only as a sorcery (the stack is not empty)' : null }]; }, loyaltyState: () => ({ list: [] }) }, g(), perm('{2}', 'x'), mk('{2}: Do it.'), rows4);
  check('stub: an unrestricted ability the engine refuses in a window / off turn / in combat gives 3 LEGAL-NEVER rows', rows4.length === 3 && rows4.every(x => x.verdict === 'LEGAL-NEVER'), JSON.stringify(rows4.map(x => x.kind)));
  const rows5 = []; LS.spellRows({ instantSpeedFor: () => true }, card('Serra Angel'), card('Serra Angel'), rows5); LS.spellRows({ instantSpeedFor: () => false }, card('Lightning Bolt'), card('Lightning Bolt'), rows5);
  check('stub: a sorcery card offered at instant speed = LEGAL-EARLY; an instant refused = LEGAL-NEVER', rows5.length === 2 && rows5[0].verdict === 'LEGAL-EARLY' && rows5[1].verdict === 'LEGAL-NEVER', JSON.stringify(rows5)); }

// 7. the scene is part of classify() and the JSONL record, and --no-legality leaves every other row exactly as it was (like with like)
{ const r = probe('Sequence Engine'); r.legality = [{ kind: 'k', verdict: 'LEGAL-EARLY', line: 'l', why: 'w', basis: 'b' }];
  const rows = P.classify(r), lg = rows.filter(x => x.verdict === 'LEGAL-EARLY');
  check('classify turns a legality row into a LEGAL-EARLY row with its kind, and no other row changes', lg.length === 1 && lg[0].kind === 'k' && rows.filter(x => !/^LEGAL/.test(x.verdict)).length === P.classify(Object.assign({}, r, { legality: [] })).length);
  process.argv.push('--no-legality'); const nl = probe('Sequence Engine'); process.argv.pop();
  check('--no-legality: no legality field, same lines as with the scene', nl.legality === undefined && JSON.stringify(nl.lines.map(l => l.verdict)) === JSON.stringify(probe('Sequence Engine').lines.map(l => l.verdict))); }

// 8. sharding is unchanged: shards 0/4..3/4 partition the database (the total the briefs quote), no card in two shards
{ const total = L.db().all.length, ids = [0, 1, 2, 3].map(k => P.cardsList({ shard: [k, 4] }).map(([i]) => i)), all = [].concat(...ids);
  check('shards 0/4..3/4 cover all ' + total + ' cards exactly once', all.length === total && new Set(all).size === total, all.length + ' / ' + new Set(all).size);
  check('the probe still exports its scenes (turn, asked, counters) and the legality helper is a separate file', ['turn', 'asked', 'counters'].every(s => P.SCENES.includes(s)) && typeof LS.run === 'function'); }

// 9. determinism
{ const a = JSON.stringify(probe('Licia, Sanguine Tribune').legality), b = JSON.stringify(probe('Licia, Sanguine Tribune').legality); check('same card twice = same legality rows', a === b); }

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
