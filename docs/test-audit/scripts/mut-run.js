// For each reverse-applicable fix hunk: revert it in the worktree, find the test files whose coverage touches the changed lines of sim.js,
// run them (4 at a time) and record which fail. usage: node mut-run.js <S> [maxFilesPerMutant]
const { execSync, spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const S = process.argv[2], MAXS = +process.argv[3] || 10, ONLY = process.argv.slice(4);
const WT = path.join(S, 'wt'), SIM = 'goldfish/static/sim.js';
const head = fs.readFileSync(path.join(WT, SIM), 'utf8');
const lineStarts = [0]; for (let k = 0; k < head.length; k++) if (head.charCodeAt(k) === 10) lineStarts.push(k + 1);
const cov = {};
for (const f of fs.readdirSync(path.join(S, 'cov', 'cov')).filter(f => f.endsWith('.test.js.json'))) { const d = JSON.parse(fs.readFileSync(path.join(S, 'cov', 'cov', f), 'utf8')); cov[d.f] = d.cov['sim.js'] || []; }
const base = JSON.parse(fs.readFileSync(path.join(S, 'local_base.json'), 'utf8'));   // file -> seconds
const touches = (iv, a, b) => { for (let k = 0; k < iv.length; k += 2) if (iv[k] < b && iv[k + 1] > a) return true; return false; };
const runFile = f => new Promise(res => {
  const p = spawn(process.execPath, [path.join(WT, 'tests', 'engine', f)], { cwd: path.join(WT, 'tests'), stdio: ['ignore', 'pipe', 'pipe'] });
  let o = ''; p.stdout.on('data', x => { o += x; }); p.stderr.on('data', x => { o += x; });
  const t = setTimeout(() => p.kill('SIGKILL'), 300000);
  p.on('close', code => { clearTimeout(t); res({ f, code, fails: o.split('\n').filter(l => /^FAIL/.test(l)).slice(0, 2).map(l => l.slice(0, 140)) }); });
});
(async () => {
  const patches = fs.readdirSync(path.join(S, 'mut')).filter(f => f.endsWith('.patch') && (!ONLY.length || ONLY.some(o => f.includes(o)))).sort();
  const results = [];
  for (const p of patches) {
    try { execSync(`git apply -R ${path.join(S, 'mut', p)}`, { cwd: WT, stdio: 'ignore' }); } catch (e) { results.push({ p, skipped: 'does not revert' }); continue; }
    const d = execSync(`git diff -U0 -- ${SIM}`, { cwd: WT, encoding: 'utf8' });
    const ranges = []; for (const m of d.matchAll(/^@@ -(\d+)(?:,(\d+))? \+/gm)) { const s = +m[1], n = m[2] === undefined ? 1 : +m[2]; const a = lineStarts[Math.max(0, s - 1)], b = lineStarts[Math.min(lineStarts.length - 1, s - 1 + Math.max(1, n))]; ranges.push([a, b]); }
    let sel = Object.keys(cov).filter(f => ranges.some(([a, b]) => touches(cov[f], a, b)));
    sel.sort((x, y) => (base[x] || 1) - (base[y] || 1)); const all = sel.length; sel = sel.filter(f => (base[f] || 1) < MAXS);
    const t0 = Date.now(), out = []; let next = 0;
    await Promise.all([0, 1, 2, 3].map(async () => { while (next < sel.length) out.push(await runFile(sel[next++])); }));
    const killers = out.filter(r => r.code !== 0);
    results.push({ p, lines: ranges.length, covering: all, ran: sel.length, killers: killers.map(k => k.f), sample: killers.slice(0, 3).map(k => k.f + ': ' + k.fails.join(' | ')), secs: Math.round((Date.now() - t0) / 1000) });
    console.log(p, 'covering', all, 'ran', sel.length, 'killed by', killers.length, killers.slice(0, 6).map(k => k.f).join(' '), Math.round((Date.now() - t0) / 1000) + 's');
    execSync(`git checkout -- ${SIM}`, { cwd: WT });
    fs.writeFileSync(path.join(S, 'mut-results.json'), JSON.stringify(results, null, 1));
  }
})();
