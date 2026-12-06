#!/usr/bin/env node
// merge-batch: try a batch of branches in a scratch worktree, the way a compile session merges them by hand (TOOL-REGRESS, 2026-12-06).
//   node tools/merge-batch.js <branch@sha> [<branch@sha> ...] [--base=<ref>] [--dir=<worktree dir>] [--clean] [--branch=<name>] [--no-tests] [--jobs=N] [--label="batch 3"] [--out=note.md]
// Each argument names a branch AND the commit to merge ("claude/r22-03@2a70fd71"): the commit is merged, never the branch's later tip (if the branch has moved on, the note says by how much).
// What it does, in order (it never pushes):
//   1. a detached worktree from --base (default HEAD: the branch you stand on)
//   2. hot spots, before merging: the functions (top-level declarations of goldfish/static/sim.js and decide.js, found at each commit) that two or more branches changed, and base-line ranges that overlap
//   3. git merge --no-ff of each commit in the order given; a conflict stops the batch, prints the files and the conflict hunks, aborts that merge (the worktree stays at the last clean merge) and exits 1
//   4. node --check on every .js file the batch changed (sim.js and decide.js always)
//   5. each branch's own new / changed tests/engine/*.test.js, run in the merged tree (--jobs at a time; --no-tests skips)
//   6. a draft batch-note block (Markdown) for the compile session's note: printed, and written to --out
// --branch=NAME also leaves the merged commit on a local branch (so `node tools/engine/regress.js --head=NAME` can test it); --clean removes the worktree at the end (the merged commit stays, unreferenced unless --branch).
// Exit: 0 merged and every check passed; 1 conflict or a failed check; 2 could not start (bad argument, unknown commit).
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const { git } = require('./lib/live-ref.js');
const HOT_FILES = ['goldfish/static/sim.js', 'goldfish/static/decide.js'];
const GIT_ID = ['-c', 'user.name=merge-batch', '-c', 'user.email=merge-batch@localhost', '-c', 'commit.gpgsign=false'];
const sh = (cwd, args) => cp.spawnSync('git', GIT_ID.concat(args), { cwd, encoding: 'utf8', maxBuffer: 1 << 28 });

// ---- pure helpers (exported for tests) ----
function parseSpec(s) { const i = s.lastIndexOf('@'); if (i <= 0 || i === s.length - 1) return null; const sha = s.slice(i + 1); return /^[0-9a-f]{7,40}$/i.test(sha) ? { branch: s.slice(0, i), sha } : null; }
function parseHunks(diff) {                 // git diff -U0 -> [{ oldStart, oldLen, newStart, newLen }]
  const out = []; for (const m of diff.matchAll(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm)) out.push({ oldStart: +m[1], oldLen: m[2] === undefined ? 1 : +m[2], newStart: +m[3], newLen: m[4] === undefined ? 1 : +m[4] });
  return out;
}
function declTable(src) {                   // [{ line, name }] for declarations at indent 0-2 (sim.js lives inside one IIFE)
  const out = []; const lines = src.split('\n');
  for (let i = 0; i < lines.length; i++) { const m = /^ {0,2}(?:async\s+)?function\s*\*?\s*([A-Za-z0-9_$]+)|^ {0,2}(?:const|let|var)\s+([A-Za-z0-9_$]+)\s*=/.exec(lines[i]); if (m) out.push({ line: i + 1, name: m[1] || m[2] }); }
  return out;
}
function nameAt(table, line) { let n = '(top of file)'; for (const d of table) { if (d.line <= line) n = d.name; else break; } return n; }
function hotSpots(per) {                    // per: [{ label, base (mb sha), files:{ file:{ hunks, table } } }] -> { functions:[{file,name,who:[{label,ranges}]}], lines:[{file,a,b,range}] }
  const fns = new Map(), lines = [];
  for (const b of per) for (const [file, f] of Object.entries(b.files)) for (const h of f.hunks) {
    const end = h.newStart + Math.max(h.newLen, 1) - 1, names = new Set([nameAt(f.table, Math.max(h.newStart, 1))]);
    for (const d of f.table) if (d.line > h.newStart && d.line <= end) names.add(d.name);         // a hunk that spans several declarations touches each
    for (const name of names) { const k = file + '\0' + name; if (!fns.has(k)) fns.set(k, { file, name, who: new Map() }); const w = fns.get(k).who; if (!w.has(b.label)) w.set(b.label, []); w.get(b.label).push(h.newStart + (h.newLen > 1 ? '-' + end : '')); }
  }
  const functions = [...fns.values()].filter(x => x.who.size >= 2).map(x => ({ file: x.file, name: x.name, who: [...x.who].map(([label, ranges]) => ({ label, ranges })) }));
  for (let i = 0; i < per.length; i++) for (let j = i + 1; j < per.length; j++) if (per[i].base === per[j].base) for (const file of Object.keys(per[i].files)) {
    if (!per[j].files[file]) continue;
    for (const a of per[i].files[file].hunks) for (const b of per[j].files[file].hunks) {
      const a0 = a.oldStart, a1 = a.oldStart + Math.max(a.oldLen, 1) - 1, b0 = b.oldStart, b1 = b.oldStart + Math.max(b.oldLen, 1) - 1;
      if (a0 <= b1 && b0 <= a1) lines.push({ file, a: per[i].label, b: per[j].label, range: Math.max(a0, b0) + '-' + Math.min(a1, b1) });
    }
  }
  return { functions, lines };
}
function conflictHunks(text, max) {         // the <<<<<<< ... >>>>>>> blocks of one file, capped
  const out = []; const L = text.split('\n'); let inb = false, n = 0;
  for (let i = 0; i < L.length; i++) { if (/^<<<<<<< /.test(L[i])) inb = true; if (inb) { if (n++ < max) out.push((i + 1) + ': ' + L[i].slice(0, 160)); } if (/^>>>>>>> /.test(L[i])) { inb = false; out.push('---'); } }
  return out;
}

// ---- running ----
async function main(argv) {
  const flag = k => { const a = argv.find(x => x === k || x.startsWith(k + '=')); return a === undefined ? null : (a.includes('=') ? a.slice(k.length + 1) : true); };
  const valueFlags = ['--base', '--dir', '--branch', '--jobs', '--label', '--out'];
  const specs = argv.filter(a => !a.startsWith('--')).map(a => ({ raw: a, p: parseSpec(a) }));
  if (!specs.length || specs.some(s => !s.p)) { console.error('usage: node tools/merge-batch.js <branch@sha> [...] [--base=REF] [--dir=DIR] [--clean] [--branch=NAME] [--no-tests] [--jobs=N] [--label=TEXT] [--out=FILE]\n  every argument needs the commit: ' + JSON.stringify((specs.find(s => !s.p) || {}).raw || '')); return 2; }
  const root = git(process.cwd(), ['rev-parse', '--show-toplevel']) || path.join(__dirname, '..');
  const baseRef = flag('--base') && flag('--base') !== true ? flag('--base') : 'HEAD', jobs = +(flag('--jobs') || (os.availableParallelism ? os.availableParallelism() : os.cpus().length) || 1);
  const rev = r => git(root, ['rev-parse', '--verify', '-q', r + '^{commit}']);
  const baseSha = rev(baseRef); if (!baseSha) { console.error('merge-batch: cannot resolve --base ' + baseRef); return 2; }
  const items = [];
  for (const s of specs) {
    let full = rev(s.p.sha); if (!full) { cp.spawnSync('git', ['fetch', '-q', 'origin', s.p.branch], { cwd: root }); full = rev(s.p.sha); }
    if (!full) { console.error('merge-batch: commit ' + s.p.sha + ' of ' + s.p.branch + ' is not in this repository (fetched origin ' + s.p.branch + ' too)'); return 2; }
    const tip = rev('origin/' + s.p.branch) || rev(s.p.branch), ahead = tip && tip !== full ? +(git(root, ['rev-list', '--count', full + '..' + tip]) || 0) : 0;
    const mb = git(root, ['merge-base', baseSha, full]) || baseSha;
    items.push({ label: s.p.branch.replace(/^claude\//, '') + '@' + full.slice(0, 8), branch: s.p.branch, sha: full, mb, ahead, commits: +(git(root, ['rev-list', '--count', mb + '..' + full]) || 0) });
  }
  // 2. hot spots from the branches' own diffs
  const per = items.map(it => {
    const files = {};
    for (const f of HOT_FILES) {
      const d = git(root, ['diff', '-U0', '--no-color', it.mb, it.sha, '--', f]); if (!d) continue;
      const hunks = parseHunks(d); if (!hunks.length) continue;
      files[f] = { hunks, table: declTable(git(root, ['show', it.sha + ':' + f]) || '') };
    }
    return { label: it.label, base: it.mb, files };
  });
  const hs = hotSpots(per);
  const touched = new Map();            // other shared files (not sim.js / decide.js)
  items.forEach(it => (git(root, ['diff', '--name-only', it.mb, it.sha]) || '').split('\n').filter(Boolean).forEach(f => { if (!HOT_FILES.includes(f)) { if (!touched.has(f)) touched.set(f, []); touched.get(f).push(it.label); } }));
  const shared = [...touched].filter(([, w]) => w.length > 1).filter(([f]) => !/^docs\/agents\/|^PROJECT_STATE|^tests\/timings/.test(f));
  // 1/3. worktree and merges
  const dir = flag('--dir') && flag('--dir') !== true ? path.resolve(flag('--dir')) : fs.mkdtempSync(path.join(os.tmpdir(), 'merge-batch-')) + '/wt';
  const w = sh(root, ['worktree', 'add', '-q', '--detach', dir, baseSha]); if (w.status) { console.error('merge-batch: worktree failed: ' + w.stderr); return 2; }
  const merged = [], stopped = [];
  let conflict = null;
  for (const it of items) {
    const m = sh(dir, ['merge', '--no-ff', '--no-edit', '-m', 'Merge ' + it.branch + ' at ' + it.sha.slice(0, 8) + ' (merge-batch)', it.sha]);
    if (m.status) {
      const files = (sh(dir, ['diff', '--name-only', '--diff-filter=U']).stdout || '').split('\n').filter(Boolean);
      conflict = { it, files: files.map(f => ({ f, hunks: conflictHunks(fs.readFileSync(path.join(dir, f), 'utf8'), 40) })), msg: (m.stdout + m.stderr).trim().split('\n').slice(0, 4).join(' | ') };
      sh(dir, ['merge', '--abort']);
      break;
    }
    merged.push(it);
  }
  items.slice(merged.length + (conflict ? 1 : 0)).forEach(i => stopped.push(i));
  const headSha = (sh(dir, ['rev-parse', 'HEAD']).stdout || '').trim();
  // 4. node --check
  const checks = [];
  const changedJs = (git(dir, ['diff', '--name-only', baseSha, 'HEAD']) || '').split('\n').filter(f => /\.js$/.test(f) && fs.existsSync(path.join(dir, f)));
  for (const f of [...new Set(HOT_FILES.concat(changedJs))]) { if (!fs.existsSync(path.join(dir, f))) continue; const r = cp.spawnSync(process.execPath, ['--check', path.join(dir, f)], { encoding: 'utf8' }); checks.push({ f, ok: r.status === 0, err: (r.stderr || '').split('\n').slice(0, 3).join(' | ') }); }
  // 5. tests
  const tests = new Map();
  if (!flag('--no-tests')) for (const it of merged) for (const f of (git(root, ['diff', '--name-only', '--diff-filter=AM', it.mb, it.sha, '--', 'tests/engine']) || '').split('\n').filter(f => /\.test\.js$/.test(f))) { if (fs.existsSync(path.join(dir, f))) { if (!tests.has(f)) tests.set(f, { f, who: [] }); tests.get(f).who.push(it.label.split('@')[0]); } }
  const queue = [...tests.values()];
  await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, async () => { while (queue.length) { const t = queue.shift(); await new Promise(res => { const t0 = Date.now(); const p = cp.spawn(process.execPath, [path.join(dir, t.f)], { cwd: path.join(dir, 'tests') }); let o = ''; const to = setTimeout(() => p.kill('SIGKILL'), 300000); p.stdout.on('data', d => o += d); p.stderr.on('data', d => o += d); p.on('close', c => { clearTimeout(to); t.ok = c === 0; t.secs = Math.round((Date.now() - t0) / 100) / 10; t.fail = c === 0 ? [] : o.split('\n').filter(l => /FAIL|Error/.test(l)).slice(0, 3); res(); }); }); } }));
  // 6. note
  const L = [], z = new Date().toISOString().slice(11, 16) + 'Z', P = s => L.push(s);
  const failedTests = [...tests.values()].filter(t => !t.ok), badChecks = checks.filter(c => !c.ok);
  P('- ' + z + ' ' + (flag('--label') && flag('--label') !== true ? flag('--label') + ' ' : '') + 'merge-batch on base ' + baseRef + '@' + baseSha.slice(0, 8) + ' -> ' + (conflict ? 'STOPPED at ' + conflict.it.label + ', last clean head ' : 'head ') + headSha.slice(0, 8) + ' (worktree ' + dir + '): merged in order ' + (merged.map(i => i.label + ' (' + i.commits + ' commit' + (i.commits === 1 ? '' : 's') + ')').join(', ') || 'nothing') + '.');
  const moved = items.filter(i => i.ahead); if (moved.length) P('  - branch tip is ahead of the reported commit (merged at the reported commit only): ' + moved.map(i => i.label + ' +' + i.ahead).join(', ') + '.');
  if (conflict) { P('  - CONFLICT merging ' + conflict.it.label + ' (' + conflict.msg.slice(0, 200) + '): ' + conflict.files.map(c => c.f).join(', ') + '.' + (stopped.length ? ' Not merged: ' + stopped.map(i => i.label).join(', ') + '.' : '')); }
  P('  - hot spots to check by hand: ' + (hs.functions.length ? hs.functions.map(x => '`' + x.name + '` (' + path.basename(x.file) + ': ' + x.who.map(v => v.label.split('@')[0] + ' ' + v.ranges.slice(0, 3).join(',')).join(' / ') + ')').join('; ') : 'none (no function of sim.js / decide.js changed by two branches)') + '.' + (hs.lines.length ? ' Base lines changed by both: ' + hs.lines.slice(0, 8).map(x => path.basename(x.file) + ' ' + x.range + ' (' + x.a.split('@')[0] + ' / ' + x.b.split('@')[0] + ')').join('; ') + (hs.lines.length > 8 ? ' +' + (hs.lines.length - 8) : '') + '.' : ''));
  if (shared.length) P('  - other files changed by two or more branches: ' + shared.slice(0, 10).map(([f, ws]) => f + ' (' + ws.map(x => x.split('@')[0]).join(', ') + ')').join('; ') + (shared.length > 10 ? ' +' + (shared.length - 10) : '') + '.');
  P('  - node --check: ' + (badChecks.length ? 'FAILED ' + badChecks.map(c => c.f + ' ' + c.err).join('; ') : checks.length + ' file(s) ok (sim.js, decide.js and every .js the batch changed)') + '.');
  P('  - branch tests in the merged tree: ' + (flag('--no-tests') ? 'skipped (--no-tests)' : tests.size ? (tests.size - failedTests.length) + ' of ' + tests.size + ' pass' + (failedTests.length ? '; FAILED ' + failedTests.map(t => t.f + ' [' + t.fail.join(' / ').slice(0, 160) + ']').join('; ') : '') + ' (' + [...tests.values()].map(t => t.f.replace(/^tests\/engine\/|\.test\.js$/g, '') + ' ' + t.secs + 's').join(', ') + ')' : 'none of the branches added or changed a test file') + '.');
  P('  - still to do: `node tools/engine/regress.js --base=' + baseRef + ' --head=' + headSha.slice(0, 12) + '` (sweep, fingerprint, matrix-check --strict, probe), GitHub "engine" on the pushed head.');
  const note = L.join('\n');
  if (conflict) { console.log('CONFLICT merging ' + conflict.it.label + ': ' + conflict.msg); conflict.files.forEach(c => { console.log('  ' + c.f); c.hunks.forEach(h => console.log('    ' + h)); }); console.log(''); }
  console.log(note);
  if (flag('--out') && flag('--out') !== true) fs.writeFileSync(flag('--out'), note + '\n');
  if (flag('--branch') && flag('--branch') !== true) { sh(root, ['branch', '-f', flag('--branch'), headSha]); console.log('merged head left on local branch ' + flag('--branch')); }
  if (flag('--clean')) { sh(root, ['worktree', 'remove', '--force', dir]); sh(root, ['worktree', 'prune']); try { fs.rmSync(path.dirname(dir), { recursive: true, force: true }); } catch (e) {} }
  else console.log('worktree kept: ' + dir + '   (git worktree remove --force ' + dir + ')');
  return conflict || failedTests.length || badChecks.length ? 1 : 0;
}
module.exports = { parseSpec, parseHunks, declTable, nameAt, hotSpots, conflictHunks };
if (require.main === module) main(process.argv.slice(2)).then(c => process.exit(c), e => { console.error(e); process.exit(2); });
