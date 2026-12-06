// Which engine test files does a diff affect?  select({ root, base, dir:'engine' }) -> { files:[name], reasons:{name:[why]}, base, changed:[paths] }
//   1. changed test files themselves (tests/<dir>/*.js, committed since the merge-base, staged, unstaged or untracked)
//   2. test files that mention (quoted) a card name whose parse / fx / data line changed: the added and removed lines of goldfish/static/sim.js and decide.js,
//      and of the set data under goldfish/static/data/sets/, are read for quoted strings (and "name" fields) that are card names in the set database
//   3. test files that name a changed tool: a changed tools/** (or tests/*.js helper) file's basename, also through tools that require it (one level)
//   4. a small fixed smoke set
const fs = require('fs'), path = require('path');
const { git, liveRef } = require('./live-ref.js');
const SMOKE = ['builtin-rules.test.js', 'r21-02.test.js', 'r20-03.test.js', 'r18-01.test.js', 'version.test.js'];
const ENGINE_SRC = ['goldfish/static/sim.js', 'goldfish/static/decide.js'];
function changedPaths(root, base) {
  const mb = git(root, ['merge-base', 'HEAD', base]) || base;
  const set = new Set();
  const add = out => (out || '').split('\n').filter(Boolean).forEach(f => set.add(f));
  add(git(root, ['diff', '--name-only', mb]));                     // committed since the merge-base + working tree
  add(git(root, ['ls-files', '--others', '--exclude-standard']));  // new, not yet added
  return { mb, paths: [...set].sort() };
}
function changedLines(root, mb, file) {
  const d = git(root, ['diff', '-U0', mb, '--', file]) || '';
  return d.split('\n').filter(l => /^[+-]/.test(l) && !/^(\+\+\+|---)/.test(l)).map(l => l.slice(1));
}
function cardNames(root) {
  const set = new Set(), dir = path.join(root, 'goldfish/static/data/sets');
  let idx; try { idx = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')); } catch (e) { return set; }
  for (const s of idx.sets || []) {
    const f = path.join(dir, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json');
    try { for (const c of JSON.parse(fs.readFileSync(f, 'utf8')).cards || []) if (!c.ref) { set.add(c.name); set.add(String(c.name).split(' // ')[0]); } } catch (e) {}
  }
  return set;
}
function select(o) {
  const root = o.root, kind = o.dir || 'engine', base = o.base || liveRef(root);
  if (!base) throw new Error('no base ref: pass --base=<ref>');
  const { mb, paths } = changedPaths(root, base);
  const tdir = path.join(root, 'tests', kind), reasons = {};
  const why = (f, r) => { (reasons[f] = reasons[f] || []).push(r); };
  const all = fs.existsSync(tdir) ? fs.readdirSync(tdir).filter(f => f.endsWith('.js')).sort() : [];
  const have = new Set(all);
  const isTest = f => /\.test\.js$/.test(f);
  // 1
  for (const p of paths) { const m = /^tests\/([^/]+)\/([^/]+\.js)$/.exec(p); if (m && m[1] === kind && have.has(m[2]) && isTest(m[2])) why(m[2], 'changed'); }
  if (kind === 'engine') {
    const src = {}; const text = f => src[f] = src[f] !== undefined ? src[f] : fs.readFileSync(path.join(tdir, f), 'utf8');
    // 2
    const cand = new Map();     // candidate string -> where it came from
    for (const p of paths) {
      const isEngine = ENGINE_SRC.includes(p), isData = /^goldfish\/static\/data\/sets\/[^/]+\.json$/.test(p);
      if (!isEngine && !isData) continue;
      for (const l of changedLines(root, mb, p)) {
        for (const m of l.matchAll(/(['"`])((?:\\.|(?!\1)[^\\\n]){2,80})\1/g)) cand.set(m[2].replace(/\\(['"`])/g, '$1'), p);
        const n = /"name"\s*:\s*"((?:\\.|[^"\\])+)"/.exec(l); if (n) cand.set(n[1].replace(/\\"/g, '"'), p);
      }
    }
    if (cand.size) {
      const names = cardNames(root), hit = [...cand.keys()].filter(c => names.has(c));
      if (hit.length) for (const f of all) { if (!isTest(f)) continue; const t = text(f); const m = hit.filter(n => t.includes("'" + n + "'") || t.includes('"' + n + '"') || t.includes('`' + n + '`')); if (m.length) why(f, 'card: ' + m.slice(0, 3).join(', ') + (m.length > 3 ? ' +' + (m.length - 3) : '')); }
    }
    // 3
    const tools = paths.filter(p => /^tools\//.test(p) || /^tests\/[^/]+\.js$/.test(p) || (new RegExp('^tests/' + kind + '/[^/]+\\.js$').test(p) && !isTest(path.basename(p)))).map(p => ({ p, b: path.basename(p).replace(/\.[^.]+$/, '') })).filter(x => x.b.length >= 3);
    if (tools.length) {
      const needles = new Map(tools.map(x => [x.b, x.p]));
      // one level: a tool that requires a changed tool counts as changed too
      const walk = d => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []) : [];
      for (const f of walk(path.join(root, 'tools'))) {
        const rel = path.relative(root, f).split(path.sep).join('/'), b = path.basename(f).replace(/\.[^.]+$/, '');
        if (needles.has(b)) continue;
        const t = fs.readFileSync(f, 'utf8');
        for (const x of tools) if (new RegExp("require\\([^)]*" + x.b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "[^)]*\\)").test(t)) { needles.set(b, needles.get(x.b) + ' -> ' + rel); break; }
      }
      const esc = b => b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const res = [...needles].map(([b, via]) => [new RegExp('[/\'"`]' + esc(b) + '(?:\\.(?:js|sh))?[\'"`]|\\b' + esc(b) + '\\.(?:js|sh)\\b'), via]);
      for (const f of all) { if (!isTest(f)) continue; const t = text(f).split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n'); for (const [re, via] of res) if (re.test(t)) { why(f, 'tool: ' + via); break; } }
    }
    // 4
    for (const f of SMOKE) if (have.has(f)) why(f, 'smoke');
    for (const f of Object.keys(reasons)) if (!isTest(f)) delete reasons[f];
  }
  return { files: Object.keys(reasons).sort(), reasons, base, mergeBase: mb, changed: paths };
}
module.exports = { select, SMOKE, cardNames, changedLines };
