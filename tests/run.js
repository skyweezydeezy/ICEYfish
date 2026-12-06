#!/usr/bin/env node
// Runs the engine scenario tests (no network, no browser):   node tests/run.js
// Also runs the browser tests (needs `playwright` and internet access to Scryfall):   node tests/run.js --ui
// Several test files run at the same time: one per processor core for the engine tests, 3 for the browser tests (they are sensitive to timing).
// Choose yourself with --jobs N (--jobs 1 = one after another, as before). Name files to run only those:   node tests/run.js --ui viewer cardview
// The slowest files start first (longest-first, from tests/timings.json), so a long file never starts late and stretches the tail.
// --shard i/N runs only shard i of N (1-based): the files are split by recorded time so the shards take about equally long (GitHub runs 4).
// --write-timings [file] saves this run's seconds per file (default tests/timings.json, merged with what is there; CI shards write their own file).
// --list prints the files this run would take, in order, with their recorded seconds, and exits.
// --merge-timings DIR merges every timings*.json found in DIR (downloaded CI artifacts) into tests/timings.json and exits.
// --changed [--base=<ref>] runs only the files the diff from base (default: the live branch; the merge-base is used) affects: changed test files, files that name a card whose parse / fx / data line changed,
//   files that name a changed tool, and a small smoke set. It prints the list with the reason for each. Works with --list, --jobs and --shard i/N. (tools/lib/changed-tests.js)
// An engine file over 60 s prints a SLOW warning (and a GitHub annotation): split it, or cut games that do not change what it proves.
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const args = process.argv.slice(2);
const ui = args.includes('--ui');
const ji = args.indexOf('--jobs');
const cores = (os.availableParallelism ? os.availableParallelism() : os.cpus().length) || 1;
const jobs = Math.max(1, ji >= 0 ? parseInt(args[ji + 1], 10) || 1 : (ui ? Math.min(3, cores) : cores));
const valueFlags = ['--jobs', '--shard', '--merge-timings'];
const bi = args.findIndex(a => a === '--base' || a.startsWith('--base='));
if (bi >= 0 && args[bi] === '--base') valueFlags.push('--base');
const skip = new Set();
args.forEach((a, i) => { if (valueFlags.includes(a)) skip.add(i + 1); });
const wi = args.indexOf('--write-timings');
if (wi >= 0 && args[wi + 1] && !args[wi + 1].startsWith('--')) skip.add(wi + 1);
const only = args.filter((a, i) => !a.startsWith('--') && !skip.has(i));
const kind = ui ? 'ui' : 'engine';
const SLOW_S = 60;
const defaultTimings = path.join(__dirname, 'timings.json');
const readJson = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return {}; } };
const saveTimings = (file, data) => {
  const sorted = {};
  for (const k of Object.keys(data).sort()) { sorted[k] = {}; for (const f of Object.keys(data[k]).sort()) sorted[k][f] = data[k][f]; }
  fs.writeFileSync(file, JSON.stringify(sorted, null, 1) + '\n');
};
const mi = args.indexOf('--merge-timings');
if (mi >= 0) {
  const from = args[mi + 1], merged = readJson(defaultTimings);
  const found = [];
  (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (/timings.*\.json$/.test(e.name)) found.push(f); } })(from);
  if (!found.length) { console.log('no timings*.json found in ' + from); process.exit(1); }
  for (const f of found) { const d = readJson(f); for (const k of Object.keys(d)) { merged[k] = merged[k] || {}; Object.assign(merged[k], d[k]); } }
  saveTimings(defaultTimings, merged);
  console.log(`merged ${found.length} timings file(s) into tests/timings.json`);
  process.exit(0);
}
const dir = path.join(__dirname, ui ? 'ui' : 'engine');
let files = fs.readdirSync(dir).filter(f => f.endsWith('.js') && (!only.length || only.some(o => f.includes(o)))).sort();
let changedNote = () => {};
if (args.includes('--changed')) {
  let sel;
  try { sel = require('../tools/lib/changed-tests.js').select({ root: path.join(__dirname, '..'), base: bi >= 0 ? (args[bi] === '--base' ? args[bi + 1] : args[bi].slice(7)) : undefined, dir: kind }); }
  catch (e) { console.log('--changed: ' + e.message); process.exit(2); }
  const keep = new Set(sel.files);
  files = files.filter(f => keep.has(f));
  changedNote = () => { console.log(`--changed from ${sel.base} (merge-base ${sel.mergeBase.slice(0, 9)}, ${sel.changed.length} changed path(s)): ${files.length} file(s) in this run`); for (const f of files) console.log('  ' + f.padEnd(34) + sel.reasons[f].join('; ')); };
}
// Recorded seconds per file; a file with no record counts as the average (so a new file is neither first nor last).
const recorded = readJson(defaultTimings)[kind] || {};
const known = files.filter(f => recorded[f] > 0).map(f => recorded[f]);
const avg = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 1;
const cost = f => recorded[f] > 0 ? recorded[f] : avg;
// Longest first, ties by name: the order is the same on every machine, so the shards agree.
const byCost = (a, b) => cost(b) - cost(a) || (a < b ? -1 : 1);
files.sort(byCost);
const si = args.indexOf('--shard');
let shardNote = '';
if (si >= 0) {
  const m = /^(\d+)\/(\d+)$/.exec(args[si + 1] || '');
  if (!m || +m[1] < 1 || +m[1] > +m[2]) { console.log('usage: --shard i/N  (1 <= i <= N)'); process.exit(2); }
  const idx = +m[1] - 1, n = +m[2], load = Array(n).fill(0), mine = [];
  // LPT: each file, longest first, goes to the shard with the least time so far.
  for (const f of files) { let b = 0; for (let k = 1; k < n; k++) if (load[k] < load[b]) b = k; load[b] += cost(f); if (b === idx) mine.push(f); }
  files = mine;
  shardNote = `shard ${m[1]}/${n}: ${files.length} files, about ${Math.round(load[idx])}s of work (shards: ${load.map(x => Math.round(x)).join(', ')} s)`;
  console.log(shardNote);
}
changedNote();
let server = null;
if (ui) server = spawn('python3', ['-m', 'http.server', '8800', '--bind', '127.0.0.1'], { cwd: path.join(__dirname, '..', 'goldfish', 'static'), stdio: 'ignore' });
const started = Date.now();
if (args.includes('--list')) { files.forEach(f => console.log(String(Math.round(cost(f))).padStart(5) + 's  ' + f)); process.exit(0); }
let failed = 0, next = 0;
const measured = {}, slow = [];
const runOne = f => new Promise(resolve => {
  const t0 = Date.now();
  const p = spawn(process.execPath, [path.join(dir, f)], { env: Object.assign({}, process.env, { NODE_USE_ENV_PROXY: '1' }, ui ? { NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ' --require ' + path.join(__dirname, 'ui-fetch-cache.js')).trim() } : {}), cwd: __dirname });
  let out = '', timedOut = false;
  p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; });
  const timer = setTimeout(() => { timedOut = true; p.kill('SIGKILL'); }, ui ? 600000 : 300000);
  p.on('close', code => {
    clearTimeout(timer);
    const summary = (out.match(/(\d+) passed, (\d+) failed/g) || []).pop() || (timedOut ? 'timed out' : 'no result');
    const bad = code !== 0;
    if (bad) { failed++; console.log(out.split('\n').filter(l => /FAIL|Error/.test(l)).join('\n')); }
    const secs = (Date.now() - t0) / 1000;
    if (!bad) measured[f] = Math.round(secs * 10) / 10;
    const isSlow = !ui && secs > SLOW_S;
    if (isSlow) slow.push(f + ' ' + Math.round(secs) + 's');
    console.log((bad ? 'FAIL ' : 'ok   ') + f.padEnd(34) + summary + `   (${Math.round(secs)}s)` + (isSlow ? `   SLOW: over ${SLOW_S}s` : ''));
    if (isSlow && process.env.GITHUB_ACTIONS) console.log(`::warning title=Slow test file::${f} took ${Math.round(secs)}s (budget ${SLOW_S}s): split it or cut games that do not change what it proves`);
    resolve();
  });
});
const worker = async () => { while (next < files.length) await runOne(files[next++]); };
(ui ? new Promise(r => setTimeout(r, 1500)) : Promise.resolve())
  .then(() => Promise.all(Array.from({ length: Math.min(jobs, files.length) }, worker)))
  .then(() => {
    if (server) server.kill();
    if (slow.length) console.log(`\nWARNING: ${slow.length} engine file(s) over ${SLOW_S}s (budget for a test file): ${slow.join(', ')}`);
    if (wi >= 0 && !failed) {
      const out = args[wi + 1] && !args[wi + 1].startsWith('--') ? path.resolve(args[wi + 1]) : defaultTimings;
      const data = readJson(out); data[kind] = Object.assign(data[kind] || {}, measured);
      saveTimings(out, data);
      console.log(`wrote timings for ${Object.keys(measured).length} file(s) to ${path.relative(process.cwd(), out) || out}`);
    }
    console.log((failed ? `\n${failed} test file(s) failed` : '\nall test files passed') + `   (${files.length} files, ${jobs} at a time, ${Math.round((Date.now() - started) / 1000)}s)`);
    process.exit(failed ? 1 : 0);
  });
