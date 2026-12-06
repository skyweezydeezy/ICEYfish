// SHIP: tools/ship.sh (PR to live) and its logic helper tools/lib/ship-logic.js, offline. The logic is checked on fixtures; the script's steps a to e
// run against a fake `gh` (tests/fixtures/ship/fake-gh.js), so no network and nothing is merged. Modes: not applicable (a repository tool, no card).
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const L = require('../../tools/lib/ship-logic.js');
const FX = path.join(__dirname, '..', 'fixtures', 'ship'), SHIP = path.join(__dirname, '..', '..', 'tools', 'ship.sh');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined && !ok ? '   [' + d + ']' : '')); };
const WN = fs.readFileSync(path.join(FX, 'whatsnew.json'), 'utf8');

// logic
check('parseVersion reads self.ISF_VERSION', L.parseVersion(fs.readFileSync(path.join(FX, 'version.js'), 'utf8')) === 412);
let e; try { L.parseVersion('nothing'); } catch (x) { e = x; } check('parseVersion throws with no version', !!e);
const out = L.addEntry(WN, 413, ['New line one.', 'Line "two".']), j = JSON.parse(out);
check('addEntry puts the entry first with the live+1 version', j.entries[0].v === 413 && j.entries[1].v === 412 && j.entries.length === 3);
check('addEntry keeps the lines and the file layout', j.entries[0].lines[1] === 'Line "two".' && out.startsWith('{\n  "about"') && out.includes('\n    {"v":413,"lines":["New line one.","Line \\"two\\"."]},\n    {"v":412'));
e = null; try { L.addEntry(WN, 412, ['x']); } catch (x) { e = x; } check('addEntry refuses a v that exists (DUP)', e && e.code === 'DUP');
e = null; try { L.addEntry(WN, 413, ['  ']); } catch (x) { e = x; } check('addEntry refuses an empty line', !!e);
check('addEntry on an empty entries list stays valid JSON', JSON.parse(L.addEntry('{"entries": [\n]}', 5, ['a'])).entries[0].v === 5);
const run = (id, status, conclusion) => ({ id, name: 'engine', status, conclusion });
check('pickEngine: no engine run is missing', L.pickEngine({ check_runs: [{ id: 1, name: 'engine shard 1/4', status: 'completed', conclusion: 'success' }] }).state === 'missing');
check('pickEngine: a shard is not engine, only the exact name counts', L.pickEngine({ check_runs: [{ id: 1, name: 'engine shard 1/4', status: 'completed', conclusion: 'failure' }, run(2, 'completed', 'success')] }).state === 'success');
check('pickEngine: in progress is pending', L.pickEngine({ check_runs: [run(1, 'in_progress', null)] }).state === 'pending');
check('pickEngine: cancelled alone is cancelled, not green', L.pickEngine({ check_runs: [run(1, 'completed', 'cancelled')] }).state === 'cancelled');
check('pickEngine: skipped alone is skipped, not green', L.pickEngine({ check_runs: [run(1, 'completed', 'skipped')] }).state === 'skipped');
check('pickEngine: a later real run beats an earlier cancelled one', L.pickEngine({ check_runs: [run(1, 'completed', 'cancelled'), run(2, 'completed', 'success')] }).state === 'success');
check('pickEngine: a re-run in progress is pending even after a success', L.pickEngine({ check_runs: [run(1, 'completed', 'success'), run(2, 'queued', null)] }).state === 'pending');
check('pickEngine: failure is failure', L.pickEngine({ check_runs: [run(3, 'completed', 'failure')] }).state === 'failure');
const cm = (sha, msg) => ({ sha, commit: { message: msg } });
check('pickVersionCommit: the Version commit after the merge', L.pickVersionCommit([cm('v413', 'Version 413'), cm('M', 'Merge pull request #1'), cm('v412', 'Version 412')], 'M') === 413);
check('pickVersionCommit: two after it picks the closest', L.pickVersionCommit([cm('v414', 'Version 414'), cm('M2', 'Merge #2'), cm('v413', 'Version 413'), cm('M', 'Merge #1')], 'M') === 413);
check('pickVersionCommit: none yet is null', L.pickVersionCommit([cm('x', 'Other'), cm('M', 'Merge')], 'M') === null);
check('pickVersionCommit: merge not on the page is null', L.pickVersionCommit([cm('v9', 'Version 9')], 'M') === null);
check('pickDeployRun matches the merge sha', L.pickDeployRun({ workflow_runs: [{ id: 1, head_sha: 'a', status: 'completed' }, { id: 2, head_sha: 'M', status: 'in_progress', html_url: 'u' }] }, 'M').id === 2);

// the script, against the fake gh
const bin = fs.mkdtempSync(path.join(os.tmpdir(), 'ship-')); fs.writeFileSync(path.join(bin, 'gh'), '#!/bin/sh\nexec node "' + path.join(FX, 'fake-gh.js') + '" "$@"\n', { mode: 0o755 });
const prObj = (o) => Object.assign({ state: 'open', draft: true, head: { ref: 'claude/x', sha: 'H1', repo: { full_name: 'skyweezydeezy/ICEYfish' } }, base: { ref: 'main', repo: { full_name: 'skyweezydeezy/ICEYfish' } } }, o);
const eng = (c, st) => [{ id: 1, name: 'engine', status: st || 'completed', conclusion: c }];
function ship(scn, args) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'shipst-')), f = path.join(d, 'scn.json');
  fs.writeFileSync(f, JSON.stringify(Object.assign({ live: 'main', liveVersion: 412, behind: 0, pr: [prObj()], engine: [eng('success')], mergeSha: 'M', deploy: [[]], commits: [[]] }, scn)));
  const r = cp.spawnSync('bash', [SHIP, '7'].concat(args || []), { encoding: 'utf8', input: '', env: Object.assign({}, process.env, { PATH: bin + ':' + process.env.PATH, FAKE_SCENARIO: f, FAKE_STATE: d, SHIP_POLL: '0', SHIP_GRACE: '0', SHIP_TIMEOUT: '30' }) });
  return { code: r.status, out: r.stdout + r.stderr, calls: fs.readFileSync(path.join(d, 'calls.log'), 'utf8') };
}
const writes = c => c.split('\n').filter(l => /^(POST|PUT) /.test(l));
let r = ship({}, ['--dry-run', '--whatsnew', 'Fixture line.']);
check('dry-run: exit 0, shows the entry for live+1 and changes nothing', r.code === 0 && /{"v":413,"lines":\["Fixture line\."\]}/.test(r.out) && /DRY RUN: would merge/.test(r.out) && !writes(r.calls).length, r.out);
r = ship({ behind: 3 }, []);
check('live not an ancestor: exit 2 with the merge command', r.code === 2 && /git merge origin\/main/.test(r.out) && !writes(r.calls).length, r.out);
r = ship({ pr: [prObj({ head: { ref: 'f', sha: 'H1', repo: { full_name: 'someone/fork' } } })] }, []);
check('a fork PR is refused (exit 2)', r.code === 2, r.out);
r = ship({ pr: [prObj({ base: { ref: 'other', repo: { full_name: 'skyweezydeezy/ICEYfish' } } })] }, []);
check('a PR into another branch is refused (exit 2)', r.code === 2 && /not the live branch/.test(r.out), r.out);
r = ship({ pr: [prObj({ state: 'closed' })] }, []);
check('a closed PR is refused (exit 2)', r.code === 2, r.out);
r = ship({ liveVersion: 411 }, ['--dry-run', '--whatsnew', 'x']);
check('an entry with v=live+1 already there is refused (exit 2)', r.code === 2 && /already has an entry with v=412/.test(r.out) && !writes(r.calls).length, r.out);
r = ship({ engine: [eng('failure')] }, []);
check('engine failure: exit 1, nothing merged', r.code === 1 && /engine failed/.test(r.out) && !writes(r.calls).length, r.out);
r = ship({ engine: [eng('cancelled')] }, []);
check('a cancelled engine run is not green: exit 1 after the grace, nothing merged', r.code === 1 && /cancelled/.test(r.out) && !writes(r.calls).length, r.out);
r = ship({ engine: [[], eng(null, 'in_progress'), eng('success')], pr: [prObj()], deploy: [[{ id: 5, head_sha: 'M', status: 'in_progress', conclusion: null, html_url: 'http://run/5' }], [{ id: 5, head_sha: 'M', status: 'completed', conclusion: 'success', html_url: 'http://run/5' }]],
  commits: [[{ sha: 'M', commit: { message: 'Merge pull request #7' } }], [{ sha: 'V', commit: { message: 'Version 413' } }, { sha: 'M', commit: { message: 'Merge pull request #7' } }]] }, []);
check('full ship: waits for engine, readies the draft, merges with the head sha, prints Version 413, exit 0', r.code === 0 && /^Version 413$/m.test(r.out) && /POST .*ccr\/ready_for_review/.test(r.calls) && /PUT .*pulls\/7\/merge \{"sha":"H1","merge_method":"merge"\}/.test(r.calls), r.out + r.calls);
r = ship({ pr: [prObj({ draft: false })], deploy: [[{ id: 5, head_sha: 'M', status: 'completed', conclusion: 'failure', html_url: 'http://run/5' }]] }, []);
check('deploy failed: exit 1, FAILED with the run URL, no Version line, no ready call for a non-draft', r.code === 1 && /FAILED: .*http:\/\/run\/5/.test(r.out) && !/^Version /m.test(r.out) && !/ready_for_review/.test(r.calls), r.out);
r = ship({ pr: [prObj({ draft: false })], mergeError: 'gh: Pull Request is not mergeable (HTTP 405)' }, []);
check('merge never accepted: exit 1', r.code === 1 && /merge/.test(r.out), r.out);
// step b for real: a bare "origin", a clone holding a copy of the tools, the entry pushed to the PR's head branch
{
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'shipgit-')), git = (cwd, ...a) => cp.execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  git(T, 'init', '-q', '--bare', 'origin.git'); git(T, 'clone', '-q', 'origin.git', 'work'); const W = path.join(T, 'work');
  fs.mkdirSync(path.join(W, 'goldfish', 'static'), { recursive: true }); fs.mkdirSync(path.join(W, 'tools', 'lib'), { recursive: true });
  fs.copyFileSync(path.join(FX, 'whatsnew.json'), path.join(W, 'goldfish', 'static', 'whatsnew.json'));
  fs.copyFileSync(SHIP, path.join(W, 'tools', 'ship.sh')); fs.copyFileSync(path.join(__dirname, '..', '..', 'tools', 'lib', 'ship-logic.js'), path.join(W, 'tools', 'lib', 'ship-logic.js'));
  git(W, 'checkout', '-q', '-b', 'claude/x'); git(W, 'add', '-A'); git(W, 'commit', '-q', '-m', 'base'); git(W, 'push', '-q', 'origin', 'claude/x');
  const sha = git(W, 'rev-parse', 'HEAD'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'shipst-')), f = path.join(d, 'scn.json');
  fs.writeFileSync(f, JSON.stringify({ headRemote: path.join(T, 'origin.git'), live: 'main', liveVersion: 412, behind: 0, pr: [prObj({ draft: false, head: { ref: 'claude/x', sha, repo: { full_name: 'skyweezydeezy/ICEYfish' } } })], engine: [eng('success')], mergeSha: 'M',
    deploy: [[{ id: 5, head_sha: 'M', status: 'completed', conclusion: 'success', html_url: 'u' }]], commits: [[{ sha: 'V', commit: { message: 'Version 413' } }, { sha: 'M', commit: { message: 'Merge' } }]] }));
  const rr = cp.spawnSync('bash', [path.join(W, 'tools', 'ship.sh'), '7', '--whatsnew', 'Pushed line.'], { encoding: 'utf8', input: '', cwd: W, env: Object.assign({}, process.env, { PATH: bin + ':' + process.env.PATH, FAKE_SCENARIO: f, FAKE_STATE: d, SHIP_POLL: '0', SHIP_GRACE: '0', SHIP_TIMEOUT: '30' }) });
  const remote = JSON.parse(git(T, '--git-dir=origin.git', 'show', 'claude/x:goldfish/static/whatsnew.json')), newSha = git(T, '--git-dir=origin.git', 'rev-parse', 'claude/x');
  check('--whatsnew: pushes one commit with the v=413 entry to the head branch, then ships', rr.status === 0 && remote.entries[0].v === 413 && remote.entries[0].lines[0] === 'Pushed line.' && newSha !== sha && git(T, '--git-dir=origin.git', 'rev-list', '--count', sha + '..claude/x') === '1' && /^Version 413$/m.test(rr.stdout), rr.stdout + rr.stderr);
  check('--whatsnew: the merge uses the NEW head sha, not the old one', fs.readFileSync(path.join(d, 'calls.log'), 'utf8').includes('"sha":"' + newSha + '"'));
  check('--whatsnew: the worktree is cleaned up', !/worktree/.test(git(W, 'worktree', 'list').split('\n').slice(1).join('')));
}
check('ship.sh with no PR number: exit 2', cp.spawnSync('bash', [SHIP], { encoding: 'utf8', input: '' }).status === 2);

console.log(`\n${pass} passed, ${fail} failed`); if (fail) process.exit(1);
