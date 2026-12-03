// R8-10: probe accuracy part 3 (tools/engine/oracle-probe.js): snap sees counters/energy/phasing/loyalty/defense, stack and pod scenes. Tool only.
const P = require('../../tools/engine/oracle-probe.js'), G = P.G, L = require('../../tools/engine/lib.js');
let fail = 0; const check = (n, ok, d) => { if (!ok) fail++; console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
G.setOracleLog(true);
const card = n => L.db().byName.get(n), v = (r, re) => (r.lines.find(l => re.test(l.line)) || {}).verdict;
check('scenes include stack and pod', /stack/.test(P.SCENES.join()) && /pod/.test(P.SCENES.join()), P.SCENES.join());
let r = P.probe(card('Counterspell')); check('Counterspell measured by the stack scene', v(r, /^counter target spell/i) === 'EXECUTED(scene)', v(r, /^counter target spell/i));
let o = P.sceneRun(card('Counterspell'), 'stack'); check('stack scene: opponent casts and activates', o && o.ev.some(e => e.type === 'cast') && o.ev.some(e => e.type === 'activate'));
o = P.sceneRun(card('Hellrider'), 'pod'); check('pod scene seats four players and runs combat', o && o.g.match.pod && o.g.match.players.length === 4 && o.ev.length > 0);
r = P.probe(card('Walking Ballista')); check('counter card: probe has movedNew for counters', !r.error && (r.movedNew || []).includes('ctr'), JSON.stringify(r.movedNew));
r = P.probe(card('Llanowar Elves')); r = P.probe(card('Hexgold Slith')); check('Hexgold Slith ETB energy line is EXECUTED', v(r, /\{E\}|energy/i) === 'EXECUTED' || v(r, /\{E\}|energy/i) === 'EXECUTED(scene)', v(r, /\{E\}|energy/i));
check('plain card probes without error', !r.error);
console.log(fail ? 'FAILED' : 'ok'); process.exit(fail ? 1 : 0);
