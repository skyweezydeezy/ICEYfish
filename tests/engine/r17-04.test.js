// R17-04: tools/matrix-check.js VACRESP (an answer callback that changes game state is not a response) and the hardened r13-r15 files.
// Labels print under VERBOSE=1. No engine, no network: the tool is run on small synthetic test files in the OS temp folder.
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), TOOL = path.join(ROOT, 'tools', 'matrix-check.js');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); (ok && !process.env.VERBOSE) || console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r1704-'));
// a minimal test file: prints one PASS label per mode for one card, then whatever `body` adds (source only: never run for --static)
const mk = (name, body) => { const f = path.join(dir, name + '.test.js'); fs.writeFileSync(f, body); return f; };
const run = (f, ...flags) => cp.spawnSync(process.execPath, [TOOL, f, ...flags, '--static'], { encoding: 'utf8' });
const vac = r => ((r.stdout.match(/^VACRESP: lines? ([\d, ]+?) change/m) || [])[1]);

const OLD_COMET = "D.resolveSync(games, 0, run, q => { if (q.kind === 'resolve') { t.foes[0].battlefield = t.foes[0].battlefield.filter(x => x.card.name !== 'Llanowar Elves'); return 'none'; } return 'auto'; });\n";
const OLD_HOST = "D.resolveSync(games, 0, run, q => { if (q.kind === 'player') { t.foes[0].protAll = true; return 0; } return 'auto'; });\n";
const HOOK = "const goH = (t, answer, hook) => { t.a.ask = (g, d) => { if (g.choices.probe === false) hook(g); }; D.resolveSync(games, 0, run, q => answer(q)); };\ngoH(t, q => (q.kind === 'player' ? 1 : 'auto'), () => { t.foes[1].protAll = true; });\n";
const CLEAN = "D.resolveSync(games, 0, run, q => { if (q.kind === 'resolve') { const i = q.options.findIndex(o => o.card.name === 'Lightning Bolt'); return i >= 0 ? i : 'none'; } return q.kind === 'x' ? 8 : 'auto'; });\nconst ok = a.life === 40 && b.battlefield.length === 3;\n";

let r = run(mk('old-comet', OLD_COMET));
check('matrix-check VACRESP: the old Comet Storm pattern (a "resolve" answer that filters the foe\'s battlefield) is flagged on line 1', vac(r) === '1', r.stdout);
r = run(mk('old-host', OLD_HOST));
check('matrix-check VACRESP: the old Grey Host pattern (a "player" answer that sets protAll) is flagged on line 1', vac(r) === '1', r.stdout);
r = run(mk('two', OLD_COMET + CLEAN + OLD_HOST));
check('matrix-check VACRESP: two bad callbacks around a clean one: lines 1 and 4 only', vac(r) === '1, 4', r.stdout);
r = run(mk('hook', HOOK));
check('matrix-check VACRESP: a hook on the live game\'s own ask (r16-05 goH, `() => {...}` when probe === false) is not flagged', vac(r) === undefined, r.stdout);
r = run(mk('clean', CLEAN));
check('matrix-check VACRESP: a callback that answers with an index (casts Lightning Bolt through the resolve sheet) and asserts afterwards is not flagged', vac(r) === undefined, r.stdout);
r = run(mk('eq', "D.resolveSync(games, 0, run, q => { if (q.kind === 'resolve' && t.a.life === 40) return 'none'; return 'auto'; });\n"));
check('matrix-check VACRESP: a comparison (===) after the question test is not an assignment', vac(r) === undefined, r.stdout);

// --strict fails on it, the plain run only counts it
const plain = cp.spawnSync(process.execPath, [TOOL, mk('s1', OLD_COMET), '--static', '--soft'], { encoding: 'utf8' });
check('matrix-check: the VACRESP warning is counted in the summary line', /1 warnings \(SEAT1 \/ WEAKP \/ VACRESP/.test(plain.stdout), plain.stdout);
const strict = cp.spawnSync(process.execPath, [TOOL, mk('s2', OLD_COMET), '--static', '--strict'], { encoding: 'utf8' });
const nonStrict = cp.spawnSync(process.execPath, [TOOL, mk('s3', OLD_COMET + "// 'Card Practice' 'Card [goldfish]' 'Card Duel auto' 'Card Duel seated' 'Card Pod' 'Card Remote 0:target'\n"), '--static'], { encoding: 'utf8' });
check('matrix-check --strict: exits 1 when VACRESP is present (the non-strict run of a file with every mode label exits 0)', strict.status === 1 && nonStrict.status === 0, strict.status + ' / ' + nonStrict.status);

// the round-13..16 test files: none still has the pattern (the r15-08 Comet Storm / Grey Host checks were rewritten in R17-04)
const files = fs.readdirSync(__dirname).filter(f => /^r1[3-7]-\d+\.test\.js$/.test(f) && f !== 'r17-04.test.js');          // this file holds the bad patterns as text
const dirty = files.filter(f => vac(run(path.join(__dirname, f))));
check('r13-r17 test files: no answer callback changes the game state (VACRESP clean on ' + files.length + ' files)', files.length >= 25 && !dirty.length, dirty.join(','));
// the cards R16-06 flagged: the seat-1 / state checks are in the files (label text; the run itself is each file's own test)
const has = (f, re) => re.test(fs.readFileSync(path.join(__dirname, f), 'utf8'));
for (const [f, re, what] of [['r13-02.test.js', /Cunning Sparkmage|SPARK\} Remote s1/, 'Cunning Sparkmage Remote s1'], ['r13-05.test.js', /seat 1 seated attacks/, 'Skysovereign seat 1'], ['r13-05.test.js', /seat 1 seated exiles/, 'Intellect Devourer seat 1'], ['r14-04.test.js', /seat 1 names/, 'Clone Legion / Garth seat 1'], ['r14-04.test.js', /\(seat 1 imprints|\$\{MV\} \(seat 1/, 'Mimic Vat seat 1'], ['r14-04.test.js', /\(seat 1 aims/, 'Storm King\'s Thunder / Increasing Vengeance seat 1'], ['r14-08.test.js', /Remote s1/, 'Sakura-Tribe Scout seat 1'], ['r14-09.test.js', /Lux Cannon \(seat 1\)/, 'Lux Cannon seat 1']]) check('hardened: ' + what + ' check present in ' + f, has(f, re));
fs.rmSync(dir, { recursive: true, force: true });
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
