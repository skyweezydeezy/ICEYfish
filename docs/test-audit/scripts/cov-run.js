// Runs each engine test file with NODE_V8_COVERAGE in its own dir, reduces the raw V8 output at once to covered byte intervals
// per goldfish/static script, and deletes the raw output. Usage: node cov-run.js <outdir> [jobs] [filter...]
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const REPO = '/home/user/iceyfish', TESTS = path.join(REPO, 'tests'), DIR = path.join(TESTS, 'engine');
const out = process.argv[2], jobs = +process.argv[3] || 4, only = process.argv.slice(4);
fs.mkdirSync(path.join(out, 'cov'), { recursive: true });
const raw = path.join(out, 'raw'); fs.mkdirSync(raw, { recursive: true });
const files = fs.readdirSync(DIR).filter(f => f.endsWith('.test.js') && (!only.length || only.some(o => f.includes(o)))).sort()
  .filter(f => !fs.existsSync(path.join(out, 'cov', f + '.json')));
const srcLen = {};
const lenOf = p => srcLen[p] || (srcLen[p] = fs.readFileSync(p, 'utf8').length);
function reduce(dir) {
  const per = {};   // script -> Uint8Array covered
  for (const jf of fs.readdirSync(dir)) {
    let j; try { j = JSON.parse(fs.readFileSync(path.join(dir, jf), 'utf8')); } catch (e) { continue; }
    for (const r of j.result || []) {
      const m = /goldfish\/static\/([^/]+\.js)$/.exec(r.url || '') || /tools\/engine\/([^/]+\.js)$/.exec(r.url || '');
      if (!m) continue;
      const key = (/tools\/engine/.test(r.url) ? 'tools-engine/' : '') + m[1];
      const fp = r.url.replace(/^file:\/\//, '');
      let L; try { L = lenOf(fp); } catch (e) { continue; }
      const arr = new Uint8Array(L);
      const ranges = [];
      for (const fn of r.functions) for (const rg of fn.ranges) ranges.push(rg);
      ranges.sort((a, b) => a.startOffset - b.startOffset || b.endOffset - a.endOffset);
      for (const rg of ranges) arr.fill(rg.count > 0 ? 1 : 0, rg.startOffset, Math.min(rg.endOffset, L));
      if (!per[key]) per[key] = arr; else { const p = per[key]; for (let i = 0; i < L; i++) if (arr[i]) p[i] = 1; }
    }
  }
  const res = {};
  for (const k in per) {
    const a = per[k], iv = []; let s = -1;
    for (let i = 0; i <= a.length; i++) { const c = i < a.length && a[i]; if (c && s < 0) s = i; else if (!c && s >= 0) { iv.push(s, i); s = -1; } }
    res[k] = iv;
  }
  return res;
}
let next = 0;
const runOne = f => new Promise(resolve => {
  const d = path.join(raw, f); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d);
  const t0 = Date.now();
  const p = spawn(process.execPath, [path.join(DIR, f)], { env: Object.assign({}, process.env, { NODE_USE_ENV_PROXY: '1', NODE_V8_COVERAGE: d }), cwd: TESTS });
  let o = '';
  p.stdout.on('data', x => { o += x; }); p.stderr.on('data', x => { o += x; });
  const timer = setTimeout(() => p.kill('SIGKILL'), 900000);
  p.on('close', code => {
    clearTimeout(timer);
    const secs = (Date.now() - t0) / 1000;
    let res = {}; try { res = reduce(d); } catch (e) { console.log('reduce error ' + f + ' ' + e.message); }
    const sum = (o.match(/(\d+) passed, (\d+) failed/g) || []).pop() || 'no result';
    fs.writeFileSync(path.join(out, 'cov', f + '.json'), JSON.stringify({ f, code, secs, sum, cov: res }));
    fs.writeFileSync(path.join(out, 'cov', f + '.out.txt'), o);
    fs.rmSync(d, { recursive: true, force: true });
    console.log((code ? 'FAIL ' : 'ok   ') + f + ' ' + sum + ' ' + secs.toFixed(1) + 's');
    resolve();
  });
});
const worker = async () => { while (next < files.length) await runOne(files[next++]); };
Promise.all(Array.from({ length: jobs }, worker)).then(() => console.log('done ' + files.length));
