// R7-10: the Oracle probe's extra scenes (tools/engine/oracle-probe.js): attack, opp-spell, x, yard. Tool only: sim.js is untouched.
const P = require('../../tools/engine/oracle-probe.js'), G = P.G, L = require('../../tools/engine/lib.js');
let fail = 0; const check = (n, ok, d) => { if (!ok) fail++; console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
G.setOracleLog(true);
const probe = n => P.probe(L.db().byName.get(n));
const v = (r, re) => (r.lines.find(l => re.test(l.line)) || {}).verdict;
check('scenes exported', P.SCENES.join().startsWith('attack,opp-spell,x,yard'));
let r = probe('Hellrider'); check('Hellrider attack trigger measured by the attack scene', v(r, /attacks/) === 'EXECUTED(scene)', v(r, /attacks/));
r = probe('Hexgold Slith'); check('Hexgold Slith: a line upgraded by a scene', r.lines.some(l => l.verdict === 'EXECUTED(scene)'), JSON.stringify(r.scenes));
r = probe('Walking Ballista'); check('a vanilla card still probes without error', !r.error);
r = P.probe(L.db().byName.get('Walking Ballista')); check('X scene runs for an X card without error', !r.error && r.cast === 'resolved');
const out = P.sceneRun(L.db().byName.get('Hellrider'), 'attack'); check('sceneRun returns events', out && out.ev.length > 0);
console.log(fail ? 'FAILED' : 'ok'); process.exit(fail ? 1 : 0);
