// TOOL-REGRESS part 1: tools/every-default-sweep.js and tools/autopilot-fingerprint.js with --jobs. The output of N processes must be byte-identical to one process
// (same pair order, same totals, same per-kind counts, same hash and output file). Run on a slice (a 1/90 part of the pairs; fingerprint units 13-15) to stay quick;
// the whole-live proof (hash 06dacb4174aec21a5e6a0f0c71072072 and the full sweep line) is in the TOOL-REGRESS report. Modes: not applicable (repository tools, no card).
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const R = path.join(__dirname, '..', '..');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (!ok && d !== undefined ? '   [' + String(d).slice(0, 300) + ']' : '')); };
const run = (args) => { const r = cp.spawnSync(process.execPath, args, { cwd: R, encoding: 'utf8', maxBuffer: 1 << 26 }); return { out: r.stdout, err: r.stderr, code: r.status }; };
// sweep
const s1 = run(['tools/every-default-sweep.js', '0', '90', '--jobs=1']), s3 = run(['tools/every-default-sweep.js', '0', '90', '--jobs=3']), s4 = run(['tools/every-default-sweep.js', '--jobs=2', '1', '90']);
check('sweep part 0/90 prints a summary line with bad 0', /^part 0 turns \d+ questions \d+ \{.*\} bad 0\n$/.test(s1.out) && s1.code === 0, s1.out + s1.err);
check('sweep --jobs=3 output is byte-identical to --jobs=1', s1.out === s3.out && s3.code === 0, s3.out + s3.err);
check('sweep: a flag before the positional part numbers is read (part 1 of 90 with --jobs=2)', /^part 1 turns \d+ /.test(s4.out) && s4.code === 0 && s4.out !== s1.out, s4.out + s4.err);
const kinds = (/ (\{.*\}) bad/.exec(s1.out) || [])[1] || '{}';
check('sweep: the per-kind counts add up to the question total', Object.values(JSON.parse(kinds)).reduce((a, b) => a + b, 0) === +(/questions (\d+)/.exec(s1.out) || [])[1]);
check('sweep: the kind keys keep their first-seen order (same key order with 1 and 3 jobs)', Object.keys(JSON.parse(kinds)).join() === Object.keys(JSON.parse((/ (\{.*\}) bad/.exec(s3.out) || [])[1] || '{}')).join());
// fingerprint
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fpj-')), f1 = path.join(tmp, 'a.log'), f3 = path.join(tmp, 'b.log');
const p1 = run(['tools/autopilot-fingerprint.js', R, f1, '--units=13-15', '--jobs=1']), p3 = run(['tools/autopilot-fingerprint.js', R, f3, '--units=13-15', '--jobs=3', '--olog']);
check('fingerprint (units 13-15) prints the deck names and a 32-char hash', /^[\w,-]+\n[0-9a-f]{32}\n$/.test(p1.out) && p1.code === 0, p1.out + p1.err);
check('fingerprint --jobs=3 prints the same hash as --jobs=1 (and --olog does not change it)', p1.out === p3.out, p3.out + p3.err);
check('fingerprint --jobs=3 writes a byte-identical output file', fs.readFileSync(f1, 'utf8') === fs.readFileSync(f3, 'utf8') && fs.readFileSync(f1, 'utf8').split('\n').length === 3);
const bad = run(['tools/autopilot-fingerprint.js', 'relative', f1]);
check('fingerprint still refuses a relative root (exit 2)', bad.code === 2);
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
