// ship-logic: the pure parts of tools/ship.sh (no network, no git), so a test can run them against fixtures.
//   parseVersion(text)              "self.ISF_VERSION = N;" -> N
//   addEntry(text, v, lines)        text of whatsnew.json -> text with {"v":v,"lines":[...]} inserted at entries[0]; throws code 'DUP' if v exists
//   pickEngine(checkRunsJson)       -> { state, url }  state: success | failure | cancelled | skipped | pending | missing   (the check named exactly "engine")
//   pickDeployRun(runsJson, sha)    -> { id, status, conclusion, url } | null   the Pages deploy run for the merge commit sha
//   pickVersionCommit(commits, sha) -> N | null     commits = GitHub's list (newest first); the "Version N" commit closest after sha
//   get(json, path)                 dotted path into parsed JSON ("a.b.0.c"), '' when absent
// CLI (used by ship.sh):  node ship-logic.js version | engine | deploy-run SHA | version-commit SHA | get PATH   (JSON or text on stdin)
//                         node ship-logic.js add-entry FILE V LINE...   (edits FILE in place; exit 3 = entry V exists)
const fs = require('fs');

function parseVersion(text) {
  const m = /ISF_VERSION\s*=\s*(\d+)/.exec(String(text));
  if (!m) throw new Error('no ISF_VERSION in the text');
  return +m[1];
}

function addEntry(text, v, lines) {
  v = Number(v);
  if (!Number.isInteger(v) || v < 1) throw new Error('bad version ' + v);
  if (!Array.isArray(lines) || !lines.length || lines.some(l => !String(l).trim())) throw new Error('an entry needs at least one non-empty line');
  const data = JSON.parse(text);
  if (!Array.isArray(data.entries)) throw new Error('whatsnew.json has no entries array');
  if (data.entries.some(e => e && e.v === v)) { const e = new Error('an entry with v=' + v + ' already exists'); e.code = 'DUP'; throw e; }
  const m = /("entries"\s*:\s*\[[ \t]*\r?\n)/.exec(text);
  if (!m) throw new Error('cannot find the start of "entries" (expected "entries": [ then a new line)');
  const at = m.index + m[0].length, nl = /\r\n/.test(text) ? '\r\n' : '\n';
  const empty = /^\s*\]/.test(text.slice(at));
  const out = text.slice(0, at) + '    ' + JSON.stringify({ v, lines: lines.map(String) }) + (empty ? '' : ',') + nl + text.slice(at);
  const back = JSON.parse(out);
  if (!back.entries[0] || back.entries[0].v !== v || back.entries.length !== data.entries.length + 1) throw new Error('the edit did not produce the expected entries');
  return out;
}

function pickEngine(cr) {
  const runs = ((cr && cr.check_runs) || []).filter(r => r && r.name === 'engine');
  if (!runs.length) return { state: 'missing', url: '' };
  const byId = (a, b) => b.id - a.id, url = r => r.html_url || r.details_url || '';
  const pending = runs.filter(r => r.status !== 'completed').sort(byId);
  if (pending.length) return { state: 'pending', url: url(pending[0]) };
  const done = runs.filter(r => r.conclusion !== 'cancelled' && r.conclusion !== 'skipped').sort(byId);     // a cancelled or skipped run proves nothing; a later real run decides
  if (done.length) { const r = done[0]; return { state: r.conclusion === 'success' ? 'success' : 'failure', url: url(r) }; }
  const r = runs.sort(byId)[0];
  return { state: r.conclusion === 'skipped' ? 'skipped' : 'cancelled', url: url(r) };
}

function pickDeployRun(runsJson, sha) {
  const r = ((runsJson && runsJson.workflow_runs) || []).filter(x => x.head_sha === sha).sort((a, b) => b.id - a.id)[0];
  return r ? { id: r.id, status: r.status, conclusion: r.conclusion || '', url: r.html_url || '' } : null;
}

function pickVersionCommit(commits, sha) {
  let found = null;
  for (const c of commits || []) {
    if (c.sha === sha) return found;                                       // commits above this one are newer; the last "Version N" seen is the closest after the merge
    const m = /^Version (\d+)\s*$/.exec(String((c.commit && c.commit.message) || '').split('\n')[0]);
    if (m) found = +m[1];
  }
  return null;                                                              // the merge commit is not on this page
}

function get(json, path) {
  let x = json;
  for (const k of String(path).split('.').filter(Boolean)) { if (x == null) return ''; x = x[k]; }
  return x == null ? '' : typeof x === 'object' ? JSON.stringify(x) : String(x);
}

module.exports = { parseVersion, addEntry, pickEngine, pickDeployRun, pickVersionCommit, get };

if (require.main === module) {
  const [cmd, ...a] = process.argv.slice(2);
  const stdin = () => fs.readFileSync(0, 'utf8');
  try {
    if (cmd === 'version') console.log(parseVersion(stdin()));
    else if (cmd === 'engine') { const r = pickEngine(JSON.parse(stdin())); console.log(r.state + (r.url ? ' ' + r.url : '')); }
    else if (cmd === 'deploy-run') { const r = pickDeployRun(JSON.parse(stdin()), a[0]); if (r) console.log([r.id, r.status, r.conclusion || '-', r.url].join(' ')); }
    else if (cmd === 'version-commit') { const n = pickVersionCommit(JSON.parse(stdin()), a[0]); if (n) console.log(n); }
    else if (cmd === 'get') console.log(get(JSON.parse(stdin()), a[0]));
    else if (cmd === 'add-entry') { const [file, v, ...lines] = a; fs.writeFileSync(file, addEntry(fs.readFileSync(file, 'utf8'), v, lines)); }
    else { console.error('usage: ship-logic.js version|engine|deploy-run SHA|version-commit SHA|get PATH|add-entry FILE V LINE...'); process.exit(64); }
  } catch (e) { console.error('ship-logic: ' + e.message); process.exit(e.code === 'DUP' ? 3 : 1); }
}
