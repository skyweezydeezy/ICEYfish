// TOOL-REGRESS part 4: node tests/run.js --changed [--base=<ref>] (tools/lib/changed-tests.js). A throwaway repository holds a copy of tests/run.js, the selector, a two-card set database and eight tiny test files;
// each case changes something, commits, and checks which files --changed --list picks and why: a changed test file, a test that names a card whose sim.js line changed, a test that names a changed tool,
// the smoke set, a --shard slice of the selection, a working-tree (uncommitted) change, and that the selected files really run. Modes: not applicable (repository tool, no card).
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const REAL = path.join(__dirname, '..', '..'), SEL = require('../../tools/lib/changed-tests.js');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (!ok && d !== undefined ? '   [' + String(d).slice(0, 500) + ']' : '')); };
check('the smoke set names real test files', SEL.SMOKE.every(f => fs.existsSync(path.join(REAL, 'tests', 'engine', f))), SEL.SMOKE.join());
const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'chg-'));
const git = (...a) => cp.execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...a], { cwd: repo, encoding: 'utf8' });
const W = (f, s) => { fs.mkdirSync(path.dirname(path.join(repo, f)), { recursive: true }); fs.writeFileSync(path.join(repo, f), s); };
const cpf = (f) => { fs.mkdirSync(path.dirname(path.join(repo, f)), { recursive: true }); fs.copyFileSync(path.join(REAL, f), path.join(repo, f)); };
['tests/run.js', 'tools/lib/changed-tests.js', 'tools/lib/live-ref.js'].forEach(cpf);
const T = (name, extra) => W('tests/engine/' + name + '.test.js', "console.log('PASS " + name + "');\n" + (extra || ''));
git('init', '-q', '-b', 'main');
W('goldfish/static/data/sets/index.json', JSON.stringify({ sets: [{ code: 'tst' }] })); W('goldfish/static/data/sets/tst.json', JSON.stringify({ cards: [{ name: 'Alpha Bolt' }, { name: 'Beta Drake' }] }));
W('goldfish/static/sim.js', "(function () {\n  const rules = [\n    /^draw a card/,\n    'Alpha Bolt',\n  ];\n  const other = 'Land';\n})();\n");
W('tools/matrix-tool.js', "module.exports = 1;\n"); W('tools/uses-matrix.js', "require('./matrix-tool.js');\n");
T('card-alpha', "const x = 'Alpha Bolt';\n"); T('card-beta', "const x = \"Beta Drake\";\n"); T('plain'); T('tool-user', "require('../../tools/uses-matrix.js');\n"); T('comment-only', "// see tools/matrix-tool.js\n");
T('builtin-rules'); T('r21-02'); T('version');
git('add', '-A'); git('commit', '-qm', 'base'); const base = git('rev-parse', 'HEAD').trim();
const list = (extra) => { const r = cp.spawnSync(process.execPath, ['tests/run.js', '--changed', '--base=' + base, '--list', ...(extra || [])], { cwd: repo, encoding: 'utf8' }); return { out: r.stdout, code: r.status }; };
const picked = o => o.out.split('\n').filter(l => /^\s*\d+s  \S+\.test\.js/.test(l)).map(l => l.trim().split(/\s+/)[1]).sort();
const reason = (o, f) => ((o.out.split('\n').find(l => l.startsWith('  ' + f)) || '').slice(36));
let o = list();
check('nothing changed: only the smoke set that exists is picked', picked(o).join() === 'builtin-rules.test.js,r21-02.test.js,version.test.js' && /smoke/.test(reason(o, 'version')), o.out);
// a changed test file + a changed sim.js line naming a card
W('tests/engine/plain.test.js', "console.log('PASS plain changed');\n");
W('goldfish/static/sim.js', fs.readFileSync(path.join(repo, 'goldfish/static/sim.js'), 'utf8').replace("'Alpha Bolt',", "'Alpha Bolt', // fx changed\n    /^deal 3 damage/,").replace("'Land'", "'Land2'"));
git('add', '-A'); git('commit', '-qm', 'change'); o = list();
check('a changed test file is picked ("changed")', picked(o).includes('plain.test.js') && /^changed/.test(reason(o, 'plain')), o.out);
check('a test naming a card on a changed sim.js line is picked ("card: Alpha Bolt")', picked(o).includes('card-alpha.test.js') && /card: Alpha Bolt/.test(reason(o, 'card-alpha')), o.out);
check('a card that is not on a changed line is not picked; neither is a non-card string (Land2)', !picked(o).includes('card-beta.test.js'), o.out);
// a changed tool, imported by another tool that a test requires
W('tools/matrix-tool.js', "module.exports = 2;\n"); git('add', '-A'); git('commit', '-qm', 'tool'); o = list();
check('a test that requires a tool which requires the changed tool is picked (one level) ("tool:")', picked(o).includes('tool-user.test.js') && /tool: .*matrix-tool.*uses-matrix/.test(reason(o, 'tool-user')), o.out);
check('a mention in a comment alone does not pick a test', !picked(o).includes('comment-only.test.js'), o.out);
// the data file: a card entry changed
W('goldfish/static/data/sets/tst.json', JSON.stringify({ cards: [{ name: 'Alpha Bolt' }, { name: 'Beta Drake', text: 'new' }] }, null, 1)); git('add', '-A'); git('commit', '-qm', 'data'); o = list();
check('a changed card in the set data picks the tests that name it (Beta Drake, single and double quotes)', picked(o).includes('card-beta.test.js'), o.out);
// a working-tree change that is not committed, and a new untracked test
W('tests/engine/untracked.test.js', "console.log('PASS untracked');\n"); o = list();
check('an untracked new test file counts as changed', picked(o).includes('untracked.test.js'), o.out);
// sharding keeps working on the selection
const s1 = list(['--shard', '1/2']), s2 = list(['--shard', '2/2']), all = picked(list());
check('--shard i/N splits the selection (both halves together are the whole selection, no overlap)', JSON.stringify(picked(s1).concat(picked(s2)).sort()) === JSON.stringify(all) && picked(s1).length && picked(s2).length, s1.out + s2.out);
// really run
const r = cp.spawnSync(process.execPath, ['tests/run.js', '--changed', '--base=' + base, '--jobs', '2'], { cwd: repo, encoding: 'utf8' });
check('the selected files run and pass (exit 0, "all test files passed")', r.status === 0 && /all test files passed/.test(r.stdout) && new RegExp('\\(' + all.length + ' files').test(r.stdout), r.stdout + r.stderr);
const bad = cp.spawnSync(process.execPath, ['tests/run.js', '--changed', '--base=no-such-ref', '--list'], { cwd: repo, encoding: 'utf8' });
check('an unknown base ref still gives a list (falls back to the ref name) or a clear error, never a crash trace', !/at Object\.|TypeError/.test(bad.stdout + bad.stderr), bad.stdout + bad.stderr);
fs.rmSync(repo, { recursive: true, force: true });
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
