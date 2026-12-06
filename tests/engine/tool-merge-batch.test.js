// TOOL-REGRESS part 3: tools/merge-batch.js on a throwaway git repository (a small sim.js with eight functions, three branches). Checks: the pure helpers, a clean merge at the REPORTED commit
// (a later commit on the branch is not merged), the hot-spot list, node --check, the branches' own tests run in the merged tree, a conflict stops the batch (exit 1, hunks printed, worktree left clean),
// a failing branch test fails the run, and nothing is pushed. Modes: not applicable (repository tool, no card).
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const T = require('../../tools/merge-batch.js'), TOOL = path.join(__dirname, '..', '..', 'tools', 'merge-batch.js');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (!ok && d !== undefined ? '   [' + String(d).slice(0, 400) + ']' : '')); };
// helpers
check('parseSpec reads branch@sha', JSON.stringify(T.parseSpec('claude/r22-03@2a70fd71')) === '{"branch":"claude/r22-03","sha":"2a70fd71"}');
check('parseSpec refuses a bare branch and a non-hex commit', T.parseSpec('claude/x') === null && T.parseSpec('claude/x@main') === null && T.parseSpec('x@') === null);
const hk = T.parseHunks('@@ -10,2 +10,3 @@ x\n+a\n@@ -40 +41 @@\n@@ -50,0 +52,2 @@');
check('parseHunks reads counts, a missing count is 1, ,0 is an insertion', hk.length === 3 && hk[0].oldLen === 2 && hk[0].newLen === 3 && hk[1].oldLen === 1 && hk[1].newLen === 1 && hk[2].oldLen === 0 && hk[2].newStart === 52, JSON.stringify(hk));
const tab = T.declTable('(function () {\n  function a() {\n  }\n  const B = {\n  };\n    function inner() {}\n  async function c() {}\n  let d = 1;\n})();');
check('declTable lists declarations at indent 0-2 only', tab.map(x => x.name).join() === 'a,B,c,d', JSON.stringify(tab));
check('nameAt gives the declaration at or before a line', T.nameAt(tab, 3) === 'a' && T.nameAt(tab, 5) === 'B' && T.nameAt(tab, 1) === '(top of file)');
const hsx = T.hotSpots([{ label: 'A@1', base: 'x', files: { 'f.js': { hunks: [{ oldStart: 3, oldLen: 1, newStart: 3, newLen: 1 }], table: tab } } }, { label: 'B@2', base: 'x', files: { 'f.js': { hunks: [{ oldStart: 3, oldLen: 2, newStart: 3, newLen: 2 }, { oldStart: 7, oldLen: 1, newStart: 7, newLen: 1 }], table: tab } } }]);
check('hotSpots: a function two branches changed is listed with both, a line both changed too', hsx.functions.length >= 1 && hsx.functions[0].name === 'a' && hsx.functions[0].who.length === 2 && hsx.lines.length === 1 && hsx.lines[0].range === '3-3', JSON.stringify(hsx));
const ch = T.conflictHunks('x\n<<<<<<< HEAD\nours\n=======\ntheirs\n>>>>>>> abc\ny', 40);
check('conflictHunks keeps the marked block with line numbers', ch.length === 6 && /^2: <<<<<<< HEAD/.test(ch[0]) && ch[5] === '---', JSON.stringify(ch));
// a repository
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mb-')), repo = path.join(tmp, 'r');
const git = (...a) => cp.execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...a], { cwd: repo, encoding: 'utf8' });
fs.mkdirSync(path.join(repo, 'goldfish/static'), { recursive: true }); fs.mkdirSync(path.join(repo, 'tests/engine'), { recursive: true });
git('init', '-q', '-b', 'main');
const body = [...Array(8).keys()].map(i => `  function f${i + 1}(x) {\n    return x + ${i + 1};\n  }\n`).join('');
const W = (f, s) => { fs.mkdirSync(path.dirname(path.join(repo, f)), { recursive: true }); fs.writeFileSync(path.join(repo, f), s); }, SIM = 'goldfish/static/sim.js';
const edit = (f, a, b) => W(f, fs.readFileSync(path.join(repo, f), 'utf8').replace(a, b));
W(SIM, '(function (root) {\n' + body + '})(this);\n'); W('goldfish/static/decide.js', '(function () {\n  const q = 1;\n})();\n'); git('add', '-A'); git('commit', '-qm', 'base');
const base = git('rev-parse', 'HEAD').trim();
const branch = (n, f) => { git('checkout', '-q', '-b', n, base); f(); git('add', '-A'); git('commit', '-qm', n); return git('rev-parse', 'HEAD').trim(); };
const A = branch('a', () => { edit(SIM, 'return x + 2;', 'return x + 20;'); edit(SIM, 'return x + 6;', 'return x + 60;'); W('tests/engine/a.test.js', "console.log('PASS a');\n"); });
edit(SIM, 'return x + 8;', 'return x + 80;'); git('add', '-A'); git('commit', '-qm', 'a later');       // a LATER commit on branch a: must not be merged
const Bc = branch('b', () => { edit(SIM, 'return x + 3;', 'return x + 30;'); edit(SIM, 'return x + 7;', 'return x + 70;'); W('tests/engine/b.test.js', "console.log('PASS b');\n"); });
const Cc = branch('c', () => { edit(SIM, 'return x + 6;', 'return x + 66;'); W('tests/engine/c.test.js', "console.log('FAIL c');process.exit(1);\n"); });
const Dd = branch('d', () => { edit(SIM, 'return x + 5;', 'return x + 5 +'); });            // a syntax error
git('checkout', '-q', 'main');
const mb = (args) => { const r = cp.spawnSync(process.execPath, [TOOL, ...args], { cwd: repo, encoding: 'utf8' }); return { out: r.stdout, err: r.stderr, code: r.status }; };
let r = mb(['a@' + A, 'b@' + Bc, '--clean', '--label=batch 1', '--branch=merged', '--out=' + path.join(tmp, 'note.md')]);
check('clean merge of a and b: exit 0, both merged in order', r.code === 0 && /merged in order a@[0-9a-f]{8} \(1 commit\), b@[0-9a-f]{8} \(1 commit\)/.test(r.out), r.out + r.err);
check('the branch moved on: the note says a is 1 ahead and the later commit is not in the merged head', /a@[0-9a-f]{8} \+1/.test(r.out) && !/x \+ 80/.test(git('show', 'merged:' + SIM)) && /x \+ 20/.test(git('show', 'merged:' + SIM)) && /x \+ 30/.test(git('show', 'merged:' + SIM)));
check('no hot spot when the two branches change different functions', /hot spots to check by hand: none/.test(r.out), r.out);
check('node --check and the branches\' own tests ran (2 of 2 pass)', /node --check: \d+ file\(s\) ok/.test(r.out) && /2 of 2 pass/.test(r.out), r.out);
check('--out wrote the note block and --branch left the head on a local branch', /merge-batch on base/.test(fs.readFileSync(path.join(tmp, 'note.md'), 'utf8')) && git('rev-parse', 'merged').trim().length === 40);
check('--clean removed the worktree and nothing was pushed (no remote)', !/worktree kept/.test(r.out) && !git('worktree', 'list').includes('merge-batch-') && git('remote').trim() === '');
r = mb(['a@' + A, 'c@' + Cc, '--clean']);
check('a and c change the same line of f6: the batch STOPS with a conflict and exit 1', r.code === 1 && /CONFLICT merging c@/.test(r.out) && /<<<<<<< HEAD/.test(r.out) && /goldfish\/static\/sim\.js/.test(r.out), r.out + r.err);
check('the conflict run lists f6 as a hot spot and the overlapping base line', /`f6`/.test(r.out) && /Base lines changed by both: sim\.js \d+-\d+ \(a \/ c\)/.test(r.out), r.out);
r = mb(['c@' + Cc, '--clean']);
check('a failing branch test fails the run (exit 1) and the note names it', r.code === 1 && /FAILED tests\/engine\/c\.test\.js/.test(r.out), r.out + r.err);
r = mb(['d@' + Dd, '--clean']);
check('a syntax error in sim.js fails node --check (exit 1)', r.code === 1 && /node --check: FAILED goldfish\/static\/sim\.js/.test(r.out), r.out + r.err);
r = mb(['a@deadbeef0', '--clean']);
check('an unknown commit is refused (exit 2)', r.code === 2 && /not in this repository/.test(r.err), r.out + r.err);
r = mb(['a', '--clean']);
check('an argument without @sha is refused (exit 2)', r.code === 2 && /usage/.test(r.err));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
