// R6-10: oracle-probe matches a modal trigger's coverage line to its mode text, case-insensitively (Plundering Barbarian's "Create a Treasure token" was a false SILENT)
const assert = require('assert');
const P = require('../../tools/engine/oracle-probe.js');
const t = "When ~ enters, Create a Treasure token.";
assert(P.modeMatch(P.norm("Create a Treasure token. (It's an artifact)", 'x'), t, 'x'), 'mode line matches');
assert(P.modeMatch(P.norm("CREATE A TREASURE TOKEN.", 'x'), t, 'x'), 'case-insensitive');
assert(!P.modeMatch(P.norm("Destroy target artifact.", 'x'), t, 'x'), 'other mode does not match');
P.G.setOracleLog(true);
const c = P.cardsList({}).map(x => x[1]).find(x => x.name === 'Plundering Barbarian');
const r = P.probe(c);
assert(!r.lines.some(l => l.verdict === 'SILENT'), 'no false SILENT: ' + JSON.stringify(r.lines.map(l => l.verdict)));
console.log('r6-10 ok');
