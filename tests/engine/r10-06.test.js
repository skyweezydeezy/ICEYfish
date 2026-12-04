// R10-06 (round 10, tool only): probe 'hand' scene (Baral's / Rishkar's Expertise, Torrential Gearhulk, Mizzix's Mastery stop reading NOOP),
// probe-slices.js takes title and column names, tools/matrix-check.js lists the modes a test file has no check for.
// Run: node tests/run.js r10-06
const assert = require('assert'), fs = require('fs'), path = require('path'), cp = require('child_process');
const P = require('../../tools/engine/oracle-probe.js'), L = require('../../tools/engine/lib.js');
P.G.setOracleLog(true);
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const verdicts = name => { const c = L.db().byName.get(name), r = P.probe(c); return r.lines.map(l => l.verdict + ' ' + l.line); };
ok(P.SCENES.includes('hand'), 'hand scene registered');
for (const [name, rx] of [["Baral's Expertise", /^EXECUTED\(scene\) You may cast a spell with mana value 4 or less/], ["Rishkar's Expertise", /^EXECUTED\(scene\) You may cast a spell with mana value 5 or less/], ['Torrential Gearhulk', /^EXECUTED\(scene\) When ~ enters, you may cast target instant/], ["Mizzix's Mastery", /^EXECUTED\(scene\) Exile target card that's an instant or sorcery/]]) {
  const v = verdicts(name); ok(v.some(x => rx.test(x)), name + ': ' + v.join(' / '));
  ok(!v.some(x => /^NOOP .*(cast a spell|cast target instant|Exile target card)/.test(x)), name + ' cast line is not NOOP');
}
// measured, not fixed (autopilot judgment, see docs/agents/R10-06.md): these four still need an engine answer
for (const name of ['Hydroelectric Specimen // Hydroelectric Laboratory', "Wyll's Reversal", 'Stifle', 'Deflecting Swat']) ok(verdicts(name).length > 0, name + ' probed');
// probe-slices: title and columns are arguments
const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'r1006-')), mk = (d, rows) => { fs.mkdirSync(path.join(tmp, d)); fs.writeFileSync(path.join(tmp, d, 's.jsonl'), rows.map(r => JSON.stringify(r)).join('\n') + '\n'); };
mk('a', [{ card: 'X', type: 'Instant', rows: [{ verdict: 'NOOP', line: 'Counter target spell.' }], counts: {} }]); mk('b', [{ card: 'X', type: 'Instant', rows: [{ verdict: 'EXECUTED', line: 'Counter target spell.' }], counts: {} }]);
const md = path.join(tmp, 'o.md');
cp.execFileSync('node', [path.join(__dirname, '../../tools/engine/probe-slices.js'), '--before', path.join(tmp, 'a'), '--after', path.join(tmp, 'b'), '--md', md, '--title', 'Probe round 10 (T)', '--cols', 'old,new'], { stdio: 'pipe' });
const out = fs.readFileSync(md, 'utf8'); ok(/^# Probe round 10 \(T\)/.test(out) && /\| old \| new \|/.test(out) && !/round 8/.test(out), 'slices title and columns');
// matrix-check: gaps printed, exit 1 on a gap, 0 with --soft
const tf = path.join(tmp, 'm.test.js'); fs.writeFileSync(tf, "check('Foo [Practice]: a'); check('Foo [Pod]: b'); check('Foo: Remote relay');\n");
const mc = (...a) => cp.spawnSync('node', [path.join(__dirname, '../../tools/matrix-check.js'), tf, '--static', ...a], { encoding: 'utf8' });
const r1 = mc(); ok(r1.status === 1 && /GAP: Goldfish, Duel auto, Duel seated/.test(r1.stdout), 'matrix-check lists the gaps: ' + r1.stdout);
ok(mc('--soft').status === 0, 'matrix-check --soft exits 0');
fs.rmSync(tmp, { recursive: true, force: true });
console.log('r10-06: ' + n + ' checks ok');
