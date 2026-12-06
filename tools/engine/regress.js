#!/usr/bin/env node
// regress: one report that answers "did this branch change the game?"  (TOOL-REGRESS, 2026-12-06)
//   node tools/engine/regress.js [--base=<ref>] [--head=<ref>] [--cards="A;B"] [--tests=a.test.js,b.test.js] [--jobs=N] [--steps=sweep,fp,cards,matrix]
//                                [--sweep-args="0 4"] [--strict] [--no-cache] [--cache-dir=DIR] [--keep] [--json=FILE]
//   base  default: the live branch (tools/lib/live-ref.js); head default HEAD (committed work only: uncommitted changes are ignored, with a note).
//   cards separate names with ';' or '|' (names contain commas); tests default to the tests/engine/*.test.js files the diff base..head adds or changes.
// What it does: git worktrees for base and head (removed at the end); the HEAD tools are copied over the base worktree so both sides run the same tools ("like with like");
//   1. tools/every-default-sweep.js --jobs   bad count, turns, questions per kind (base vs head)
//   2. tools/autopilot-fingerprint.js --olog --jobs   the hash and the changed lines
//   3. (--cards) tools/engine/card-verdicts.js on both: verdict changes per Oracle line
//   4. (changed / given tests) tools/matrix-check.js --strict on head: gaps and warnings
// then prints ONE report and PASS or FAIL (exit 0 / 1; 2 = could not run).
//   FAIL: sweep bad > 0 on head, a step crashed, a matrix gap or warning, a card line that got worse.
//   NOTE only (FAIL with --strict): question counts changed, fingerprint lines changed, a card line that got better or is new.
// The base side is cached by (base sha, tools tree, step arguments) in <tmp>/iceyfish-regress-cache, so a second run on the same base only runs the head.
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const { git, liveRef } = require('../lib/live-ref.js');
const GAP = new Set(['SILENT', 'ERROR', 'PLAY-PERMISSION', 'IGNORED', 'UNREAD', 'PARTIAL', 'HANG', 'LEGAL-EARLY', 'LEGAL-NEVER', 'NOOP']);
const rank = v => /^(EXECUTED|STATIC|MANA)/.test(v) ? 0 : GAP.has(v) ? 2 : 1;

// ---- pure helpers (exported for tests) ----
function parseSweep(out, code) {
  const lines = out.split('\n').filter(Boolean), last = lines.filter(l => /^part \d+ turns /.test(l)).pop();
  const m = last && /^part (\d+) turns (\d+) questions (\d+) (\{.*\}) bad (\d+)$/.exec(last);
  if (!m) return { ok: false, error: 'no summary line (exit ' + code + '): ' + lines.slice(-3).join(' / ').slice(0, 300) };
  return { ok: true, turns: +m[2], questions: +m[3], kinds: JSON.parse(m[4]), bad: +m[5], diverge: lines.filter(l => /^(DIVERGE|ERR) /.test(l)).slice(0, 10) };
}
function diffKinds(a, b) {          // [{kind, base, head}] for every kind whose count differs
  const out = [];
  for (const k of [...new Set([...Object.keys(a), ...Object.keys(b)])]) if ((a[k] || 0) !== (b[k] || 0)) out.push({ kind: k, base: a[k] || 0, head: b[k] || 0 });
  return out;
}
function diffLines(a, b) {          // fingerprint output lines: [{i, label, base, head}] for every line that differs (positional)
  const out = [], n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) out.push({ i, label: String(b[i] !== undefined ? b[i] : a[i]).split(' ').slice(0, 2).join(' '), base: a[i], head: b[i] });
  return out;
}
function diffVerdicts(a, b) {       // per card line: worse / better / changed / new / gone. a, b = { cardName: { status, lines:[{line, verdict}] } }
  const out = [];
  for (const c of [...new Set([...Object.keys(a), ...Object.keys(b)])]) {
    const A = new Map(((a[c] || {}).lines || []).map(l => [l.line, l.verdict])), B = new Map(((b[c] || {}).lines || []).map(l => [l.line, l.verdict]));
    if (a[c] && !b[c]) { out.push({ card: c, line: '*', before: a[c].status, after: 'missing', kind: 'gone' }); continue; }
    for (const [line, v] of B) {
      if (!A.has(line)) out.push({ card: c, line, before: '-', after: v, kind: a[c] ? (rank(v) === 2 ? 'worse' : 'new') : 'new' });
      else if (A.get(line) !== v) out.push({ card: c, line, before: A.get(line), after: v, kind: rank(v) > rank(A.get(line)) ? 'worse' : rank(v) < rank(A.get(line)) ? 'better' : 'changed' });
    }
    for (const [line, v] of A) if (!B.has(line)) out.push({ card: c, line, before: v, after: '-', kind: 'gone' });
  }
  return out;
}
function parseMatrix(out, code) {   // matrix-check summary: '<N> cards, <g> gaps, <r> remote cells without a seat:kind entry, <w> warnings (...)'
  const m = /(\d+) cards, (\d+) gaps, (\d+) remote cells[^,]*, (\d+) warnings/.exec(out);
  if (!m) return { status: code === 2 ? 'skipped' : 'error', note: (out.trim().split('\n').pop() || '').slice(0, 200) };
  const bad = out.split('\n').filter(l => /GAP:|NOLOG|SEAT1:|WEAKP:|QNA:|VACRESP/.test(l) && !/^\d+ cards, /.test(l.trim())).map(l => l.trim().slice(0, 200));
  return { status: code === 0 ? 'ok' : 'fail', cards: +m[1], gaps: +m[2], nolog: +m[3], warnings: +m[4], rows: bad.slice(0, 12) };
}
function verdict(r, strict) {       // r: the assembled results -> { fail:[reasons], notes:[...] }
  const fail = [], notes = [];
  if (r.sweep) {
    if (!r.sweep.head.ok) fail.push('sweep: ' + r.sweep.head.error);
    else if (r.sweep.head.bad) fail.push('sweep: bad ' + r.sweep.head.bad + ' (a seated person who takes every default no longer plays the autopilot\'s game)');
    if (r.sweep.kindDiff.length) (strict ? fail : notes).push('questions per kind changed: ' + r.sweep.kindDiff.map(d => d.kind + ' ' + d.base + '->' + d.head).join(', '));
  }
  if (r.fp) {
    if (r.fp.error) fail.push('fingerprint: ' + r.fp.error);
    else if (r.fp.lines.length) (strict ? fail : notes).push('fingerprint changed: ' + r.fp.lines.length + ' line(s) (report them: base ' + r.fp.base + ' head ' + r.fp.head + ')');
  }
  if (r.cards) {
    if (r.cards.error) fail.push('cards: ' + r.cards.error);
    const w = r.cards.diff.filter(d => d.kind === 'worse' || d.kind === 'gone'); if (w.length) fail.push('cards: ' + w.length + ' line(s) got worse or went missing');
    const o = r.cards.diff.filter(d => d.kind !== 'worse' && d.kind !== 'gone'); if (o.length) (strict ? fail : notes).push('cards: ' + o.length + ' line(s) better / new / changed');
  }
  if (r.matrix) for (const m of r.matrix) { if (m.status === 'fail' || m.status === 'error') fail.push('matrix-check ' + m.file + ': ' + (m.status === 'fail' ? m.gaps + ' gaps, ' + m.nolog + ' NOLOG, ' + m.warnings + ' warnings' : m.note)); }
  return { fail, notes };
}

// ---- running ----
const sh = (cmd, args, o) => cp.spawnSync(cmd, args, Object.assign({ encoding: 'utf8', maxBuffer: 1 << 28 }, o));
function main(argv) {
  const flag = k => { const a = argv.find(x => x === k || x.startsWith(k + '=')); return a === undefined ? null : (a.includes('=') ? a.slice(k.length + 1) : true); };
  const root = git(process.cwd(), ['rev-parse', '--show-toplevel']) || path.join(__dirname, '..', '..');
  const baseRef = flag('--base') || liveRef(root), headRef = flag('--head') || 'HEAD';
  if (!baseRef) { console.error('regress: no live branch found; pass --base=<ref>'); return 2; }
  const rev = r => git(root, ['rev-parse', '--verify', '-q', r + '^{commit}']);
  const baseSha = rev(baseRef), headSha = rev(headRef);
  if (!baseSha || !headSha) { console.error('regress: cannot resolve ' + (!baseSha ? 'base ' + baseRef : 'head ' + headRef)); return 2; }
  const steps = new Set((flag('--steps') || 'sweep,fp,cards,matrix').split(','));
  const jobs = +(flag('--jobs') || (os.availableParallelism ? os.availableParallelism() : os.cpus().length) || 1);
  const sweepArgs = (flag('--sweep-args') || '').split(/\s+/).filter(Boolean), strict = !!flag('--strict'), nocache = !!flag('--no-cache');
  const cards = (flag('--cards') && flag('--cards') !== true ? String(flag('--cards')).split(/[;|\n]/).map(s => s.trim()).filter(Boolean) : []);
  let tests = flag('--tests') && flag('--tests') !== true ? String(flag('--tests')).split(',').map(s => s.trim()).filter(Boolean) : null;
  if (!cards.length) steps.delete('cards');
  const T0 = Date.now(), times = {};
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'regress-')), wt = { base: path.join(tmp, 'base'), head: path.join(tmp, 'head') };
  let cleaned = false;
  const clean = () => { if (cleaned) return; cleaned = true; if (flag('--keep')) { console.log('worktrees kept in ' + tmp); return; } for (const k of ['base', 'head']) sh('git', ['worktree', 'remove', '--force', wt[k]], { cwd: root }); sh('git', ['worktree', 'prune'], { cwd: root }); fs.rmSync(tmp, { recursive: true, force: true }); };
  process.on('SIGINT', () => { clean(); process.exit(130); });
  try {
    const dirty = (git(root, ['status', '--porcelain', '--untracked-files=no']) || '').trim();
    for (const k of ['base', 'head']) { const r = sh('git', ['worktree', 'add', '-q', '--detach', wt[k], k === 'base' ? baseSha : headSha], { cwd: root }); if (r.status) { console.error('regress: git worktree add failed: ' + r.stderr); return 2; } }
    // like with like: the head tools run on both trees
    fs.cpSync(path.join(wt.head, 'tools'), path.join(wt.base, 'tools'), { recursive: true });
    const toolsKey = (git(root, ['rev-parse', headSha + ':tools']) || 'x').slice(0, 10);
    const cacheDir = flag('--cache-dir') || process.env.REGRESS_CACHE || path.join(os.tmpdir(), 'iceyfish-regress-cache');
    fs.mkdirSync(cacheDir, { recursive: true });
    const cacheFile = path.join(cacheDir, baseSha.slice(0, 12) + '-' + toolsKey + '.json');
    let cache = {}; if (!nocache) { try { cache = JSON.parse(fs.readFileSync(cacheFile, 'utf8')); } catch (e) {} }
    cache.sweep = cache.sweep || {}; cache.cards = cache.cards || {};
    const saveCache = () => { if (!nocache) fs.writeFileSync(cacheFile, JSON.stringify(cache)); };
    const timed = (n, f) => { const t = Date.now(); const r = f(); times[n] = (times[n] || 0) + (Date.now() - t) / 1000; return r; };
    const R = {}, notes = [];
    if (dirty) notes.push('uncommitted changes in the working tree are NOT part of head (' + headRef + ' = ' + headSha.slice(0, 9) + ')');
    const cached = [];
    // 1. sweep
    if (steps.has('sweep')) {
      const key = sweepArgs.join(' ') || 'all', run = side => { const r = sh(process.execPath, [path.join(wt[side], 'tools/every-default-sweep.js'), ...sweepArgs, '--jobs=' + jobs], { cwd: wt[side] }); return parseSweep(r.stdout || '', r.status); };
      let base = cache.sweep[key]; if (base) cached.push('sweep'); else { base = timed('sweep base', () => run('base')); if (base.ok) { cache.sweep[key] = base; saveCache(); } }
      const head = timed('sweep head', () => run('head'));
      R.sweep = { base, head, kindDiff: base.ok && head.ok ? diffKinds(base.kinds, head.kinds) : [] };
    }
    // 2. fingerprint
    if (steps.has('fp')) {
      const run = side => { const out = path.join(tmp, 'fp-' + side + '.log'), r = sh(process.execPath, [path.join(wt[side], 'tools/autopilot-fingerprint.js'), wt[side], out, '--olog', '--jobs=' + jobs], { cwd: wt[side] }); const hash = (r.stdout || '').trim().split('\n').pop(); return r.status === 0 && fs.existsSync(out) ? { hash, lines: fs.readFileSync(out, 'utf8').split('\n') } : { error: 'exit ' + r.status + ' ' + (r.stderr || '').slice(0, 300) }; };
      let base = cache.fp; if (base) cached.push('fp'); else { base = timed('fingerprint base', () => run('base')); if (!base.error) { cache.fp = base; saveCache(); } }
      const head = timed('fingerprint head', () => run('head'));
      R.fp = base.error || head.error ? { error: base.error || head.error } : { base: base.hash.slice(0, 8), head: head.hash.slice(0, 8), same: base.hash === head.hash, lines: diffLines(base.lines, head.lines) };
    }
    // 3. cards
    if (steps.has('cards')) {
      const run = (side, names) => { const out = path.join(tmp, 'cv-' + side + '.json'), r = sh(process.execPath, [path.join(wt[side], 'tools/engine/card-verdicts.js'), ...names, '--json', out], { cwd: wt[side] }); if (r.status || !fs.existsSync(out)) return { error: 'card-verdicts ' + side + ' exit ' + r.status + ' ' + (r.stderr || '').slice(0, 300) }; const o = {}; for (const c of JSON.parse(fs.readFileSync(out, 'utf8')).cards) o[c.requested] = { status: c.status, lines: c.lines.map(l => ({ line: l.line, verdict: l.verdict })) }; return o; };
      const miss = cards.filter(c => !cache.cards[c]); if (cards.length - miss.length) cached.push('cards');
      let err = null;
      if (miss.length) { const b = timed('cards base', () => run('base', miss)); if (b.error) err = b.error; else { Object.assign(cache.cards, b); for (const c of miss) if (!cache.cards[c]) cache.cards[c] = { status: 'not-found', lines: [] }; saveCache(); } }
      const h = err ? { error: err } : timed('cards head', () => run('head', cards));
      if (h.error) R.cards = { error: h.error }; else { const a = {}; for (const c of cards) a[c] = cache.cards[c]; R.cards = { names: cards, diff: diffVerdicts(a, h) }; }
    }
    // 4. matrix-check on head
    if (steps.has('matrix')) {
      if (!tests) tests = (git(root, ['diff', '--name-only', '--diff-filter=AM', baseSha, headSha, '--', 'tests/engine']) || '').split('\n').filter(f => /\.test\.js$/.test(f)).map(f => path.basename(f));
      tests = tests.map(f => path.basename(f));
      R.matrix = [];
      const pend = tests.slice(), results = {};
      const t0 = Date.now(), runOne = f => new Promise(res => { const p = cp.spawn(process.execPath, [path.join(wt.head, 'tools/matrix-check.js'), path.join(wt.head, 'tests/engine', f), '--strict'], { cwd: wt.head }); let o = ''; p.stdout.on('data', d => o += d); p.stderr.on('data', d => o += d); p.on('close', c => { results[f] = Object.assign({ file: f }, parseMatrix(o, c)); res(); }); });
      return Promise.all(Array.from({ length: Math.min(jobs, tests.length) }, async () => { while (pend.length) await runOne(pend.shift()); })).then(() => {
        times.matrix = (Date.now() - t0) / 1000; R.matrix = tests.map(f => results[f]); return finishReport(R, notes, cached, times, T0, { baseRef, baseSha, headRef, headSha, strict, jobs, sweepArgs }, flag('--json'), clean);
      });
    }
    return finishReport(R, notes, cached, times, T0, { baseRef, baseSha, headRef, headSha, strict, jobs, sweepArgs }, flag('--json'), clean);
  } catch (e) { clean(); console.error('regress: ' + (e.stack || e)); return 2; }
}
function finishReport(R, notes, cached, times, T0, o, jsonFile, clean) {
  const out = [], P = s => out.push(s), v = verdict(R, o.strict);
  P('REGRESS  base ' + o.baseRef + ' @' + o.baseSha.slice(0, 9) + '   head ' + o.headRef + ' @' + o.headSha.slice(0, 9) + '   (' + o.jobs + ' jobs' + (o.sweepArgs.length ? ', sweep args "' + o.sweepArgs.join(' ') + '"' : '') + (o.strict ? ', strict' : '') + ')');
  notes.forEach(n => P('note: ' + n));
  if (R.sweep) {
    const s = R.sweep;
    P('\nSWEEP' + (cached.includes('sweep') ? ' (base cached)' : '') + (s.head.ok ? '   bad ' + s.head.bad + '   turns ' + s.base.turns + ' -> ' + s.head.turns + '   questions ' + s.base.questions + ' -> ' + s.head.questions : '   ' + s.head.error));
    if (s.head.ok) { P(s.kindDiff.length ? '  questions per kind changed: ' + s.kindDiff.map(d => d.kind + ' ' + d.base + '->' + d.head + ' (' + (d.head - d.base > 0 ? '+' : '') + (d.head - d.base) + ')').join(', ') : '  questions per kind: identical'); s.head.diverge.forEach(l => P('  ' + l.slice(0, 220))); }
  }
  if (R.fp) {
    const f = R.fp; P('\nFINGERPRINT' + (cached.includes('fp') ? ' (base cached)' : '') + (f.error ? '   ' + f.error : '   base ' + f.base + '   head ' + f.head + (f.same ? '   identical' : '   CHANGED ' + f.lines.length + ' line(s)')));
    if (!f.error) f.lines.slice(0, 12).forEach(d => P('  line ' + d.i + ' [' + d.label + ']\n    base: ' + String(d.base).slice(0, 150) + '\n    head: ' + String(d.head).slice(0, 150)));
    if (!f.error && f.lines.length > 12) P('  ... and ' + (f.lines.length - 12) + ' more');
  }
  if (R.cards) {
    P('\nCARDS' + (cached.includes('cards') ? ' (base cached)' : '') + '   ' + (R.cards.error ? R.cards.error : R.cards.names.length + ' card(s), ' + R.cards.diff.length + ' line verdict change(s)'));
    if (!R.cards.error) { R.cards.diff.slice(0, 25).forEach(d => P('  ' + d.kind.toUpperCase().padEnd(7) + d.card + ': ' + String(d.line).slice(0, 70) + '   ' + d.before + ' -> ' + d.after)); if (R.cards.diff.length > 25) P('  ... and ' + (R.cards.diff.length - 25) + ' more'); }
  }
  if (R.matrix) {
    P('\nMATRIX-CHECK --strict   ' + (R.matrix.length ? R.matrix.length + ' file(s)' : 'no changed engine test files (pass --tests= to check some)'));
    for (const m of R.matrix) { P('  ' + m.file.padEnd(30) + (m.status === 'ok' ? m.cards + ' cards, 0 gaps, 0 warnings' : m.status === 'fail' ? 'FAIL ' + m.gaps + ' gaps, ' + m.nolog + ' NOLOG, ' + m.warnings + ' warnings' : m.status + ': ' + (m.note || ''))); (m.rows || []).forEach(r => P('      ' + r)); }
  }
  P('\ntimes: ' + (Object.entries(times).map(([k, t]) => k + ' ' + t.toFixed(1) + 's').join(', ') || '-') + ', total ' + ((Date.now() - T0) / 1000).toFixed(1) + 's');
  v.notes.forEach(n => P('NOTE  ' + n)); v.fail.forEach(n => P('FAIL  ' + n));
  P(v.fail.length ? 'FAIL' : 'PASS');
  console.log(out.join('\n'));
  if (jsonFile && jsonFile !== true) fs.writeFileSync(jsonFile, JSON.stringify({ results: R, verdict: v }, null, 1));
  clean();
  return v.fail.length ? 1 : 0;
}
module.exports = { parseSweep, diffKinds, diffLines, diffVerdicts, parseMatrix, verdict, rank };
if (require.main === module) Promise.resolve(main(process.argv.slice(2))).then(c => process.exit(c), e => { console.error(e); process.exit(2); });
