// TOOL-REGRESS part 2: tools/engine/regress.js. Helpers on made-up results (the verdict, the diffs), then a real run on a slice (base = head = HEAD, a 1/60 part of the sweep pairs, two cards,
// one test file) to prove the worktrees are made and removed, the report has every section, the second run takes the base from the cache, and a missing test file FAILs (exit 1).
// The full-live proof (sweep line, fingerprint 06dacb41 on both sides) is in the TOOL-REGRESS report. Modes: not applicable (repository tool, no card).
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const T = require('../../tools/engine/regress.js'), TOOL = path.join(__dirname, '..', '..', 'tools', 'engine', 'regress.js'), ROOT = path.join(__dirname, '..', '..');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (!ok && d !== undefined ? '   [' + String(d).slice(0, 500) + ']' : '')); };
// helpers
const sw = 'x\npart 0 turns 3213 questions 10739 {"counter":2081,"may":590} bad 0\n';
const ps = T.parseSweep(sw, 0);
check('parseSweep reads turns, questions, kinds and bad', ps.ok && ps.turns === 3213 && ps.questions === 10739 && ps.kinds.may === 590 && ps.bad === 0, JSON.stringify(ps));
check('parseSweep keeps the DIVERGE lines and flags a missing summary', T.parseSweep('DIVERGE a v b seed 11\npart 0 turns 1 questions 2 {} bad 1', 1).diverge.length === 1 && T.parseSweep('boom', 1).ok === false);
check('diffKinds lists only the kinds whose count changed (and a new kind)', JSON.stringify(T.diffKinds({ a: 1, b: 2 }, { a: 1, b: 3, c: 4 })) === '[{"kind":"b","base":2,"head":3},{"kind":"c","base":0,"head":4}]');
const dl = T.diffLines(['pod 0 a', 'match 1 b', 'gf x'], ['pod 0 a', 'match 1 B', 'gf x', 'log 0 q']);
check('diffLines names the changed lines (and an added one)', dl.length === 2 && dl[0].i === 1 && dl[0].label === 'match 1' && dl[1].i === 3 && dl[1].base === undefined, JSON.stringify(dl));
const cv = (st, ...l) => ({ status: st, lines: l.map(([line, verdict]) => ({ line, verdict })) });
const dv = T.diffVerdicts({ A: cv('ok', ['x', 'EXECUTED'], ['y', 'SILENT'], ['z', 'WAIT']), B: cv('ok', ['p', 'STATIC']) }, { A: cv('gap', ['x', 'SILENT'], ['y', 'EXECUTED'], ['z', 'COND'], ['n', 'EXECUTED']), B: cv('ok', ['p', 'STATIC']) });
const kinds = Object.fromEntries(dv.map(d => [d.line, d.kind]));
check('diffVerdicts: worse, better, changed, new; an unchanged card prints nothing', kinds.x === 'worse' && kinds.y === 'better' && kinds.z === 'changed' && kinds.n === 'new' && dv.length === 4, JSON.stringify(dv));
check('diffVerdicts: a card gone from head is flagged', T.diffVerdicts({ A: cv('ok', ['x', 'EXECUTED']) }, {})[0].kind === 'gone');
const mt = T.parseMatrix('9 labels read from the run\nCard A   ok ok ok ok ok ok\nCard B   ok -- ok ok ok ok  GAP: Goldfish\nPractice | ...\n2 cards, 1 gaps, 0 remote cells without a seat:kind entry, 1 warnings (SEAT1 / WEAKP / VACRESP / QNA, --strict: they fail the run)\n', 1);
check('parseMatrix reads the totals and keeps the gap rows', mt.status === 'fail' && mt.cards === 2 && mt.gaps === 1 && mt.warnings === 1 && mt.rows.length === 1 && /GAP/.test(mt.rows[0]), JSON.stringify(mt));
check('parseMatrix: exit 2 (no labels) is skipped, not a failure', T.parseMatrix('no PASS/FAIL/N/A labels printed', 2).status === 'skipped');
const okR = { sweep: { head: { ok: true, bad: 0 }, kindDiff: [] }, fp: { lines: [], base: 'a', head: 'a' }, cards: { diff: [] }, matrix: [{ file: 'x', status: 'ok' }] };
check('verdict: all clean is PASS', T.verdict(okR, false).fail.length === 0);
check('verdict: sweep bad > 0 fails', T.verdict(Object.assign({}, okR, { sweep: { head: { ok: true, bad: 2 }, kindDiff: [] } }), false).fail.length === 1);
const chg = Object.assign({}, okR, { sweep: { head: { ok: true, bad: 0 }, kindDiff: [{ kind: 'may', base: 1, head: 2 }] }, fp: { lines: [{ i: 1 }], base: 'a', head: 'b' } });
check('verdict: changed questions / fingerprint lines are notes, and fail only with --strict', T.verdict(chg, false).fail.length === 0 && T.verdict(chg, false).notes.length === 2 && T.verdict(chg, true).fail.length === 2);
check('verdict: a worse card line or a matrix gap fails', T.verdict(Object.assign({}, okR, { cards: { diff: [{ kind: 'worse' }] } }), false).fail.length === 1 && T.verdict(Object.assign({}, okR, { matrix: [{ file: 'f', status: 'fail', gaps: 1, nolog: 0, warnings: 0 }] }), false).fail.length === 1);
// a real run
const cache = fs.mkdtempSync(path.join(os.tmpdir(), 'rg-cache-'));
const reg = args => { const t = Date.now(), r = cp.spawnSync(process.execPath, [TOOL, '--base=HEAD', '--cache-dir=' + cache, '--sweep-args=0 60', ...args], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }); return { out: r.stdout, err: r.stderr, code: r.status, s: (Date.now() - t) / 1000 }; };
const a = reg(['--steps=sweep,cards,matrix', '--cards=Sol Ring;Counterspell', '--tests=r22-04.test.js']);
check('regress on head = base: PASS, exit 0, every section printed', a.code === 0 && /\nSWEEP   bad 0 /.test(a.out) && /CARDS   2 card\(s\), 0 line verdict change/.test(a.out) && /r22-04\.test\.js +\d+ cards, 0 gaps, 0 warnings/.test(a.out) && /\nPASS\n$/.test(a.out), a.out + a.err);
check('identical sides: questions per kind identical', /questions per kind: identical/.test(a.out));
const b = reg(['--steps=sweep,cards,matrix', '--cards=Sol Ring;Counterspell', '--tests=no-such-file.test.js']);
check('second run takes the base from the cache (sweep and cards)', /SWEEP \(base cached\)/.test(b.out) && /CARDS \(base cached\)/.test(b.out) && !/sweep base/.test(b.out), b.out + b.err);
check('a missing test file FAILs the run (exit 1, last line FAIL)', b.code === 1 && /\nFAIL\n$/.test(b.out), b.out + b.err);
const d = cp.spawnSync(process.execPath, [TOOL, '--base=not-a-ref'], { cwd: ROOT, encoding: 'utf8' });
check('an unknown base is refused (exit 2)', d.status === 2 && /cannot resolve base/.test(d.stderr), d.stderr);
check('the worktrees were removed', !/regress-/.test(cp.execFileSync('git', ['worktree', 'list'], { cwd: ROOT, encoding: 'utf8' })));
fs.rmSync(cache, { recursive: true, force: true });
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
