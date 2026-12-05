// teach-comment: post the Teach probe verdicts on a GitHub issue, once; on an edit, update that comment instead of adding another.
// Used by .github/workflows/teach-probe.yml. Reads the issue from the event JSON ($GITHUB_EVENT_PATH), never from the shell command line
// (issue titles and bodies are written by anyone). Only GITHUB_TOKEN is used. fetchImpl is injectable so tests mock the API.
//   postComment({ repo:'owner/name', number, markdown, token, fetchImpl, apiBase }) -> { action:'created'|'updated', id }
const fs = require('fs');
const { MARKER } = require('./card-verdicts.js');
async function postComment(o) {
  const f = o.fetchImpl || fetch, base = o.apiBase || 'https://api.github.com';
  if (!/^[\w.-]+\/[\w.-]+$/.test(o.repo || '') || !(o.number > 0)) throw new Error('bad repo or issue number');
  const h = { Authorization: 'Bearer ' + o.token, Accept: 'application/vnd.github+json', 'User-Agent': 'ICEYfish-teach-probe', 'Content-Type': 'application/json' };
  const url = `${base}/repos/${o.repo}/issues/${o.number}/comments`;
  const list = await f(url + '?per_page=100', { headers: h });
  if (!list.ok) throw new Error('list comments: HTTP ' + list.status);
  const mine = (await list.json()).find(c => String(c.body || '').startsWith(MARKER));
  const body = JSON.stringify({ body: o.markdown });
  const r = mine ? await f(`${base}/repos/${o.repo}/issues/comments/${mine.id}`, { method: 'PATCH', headers: h, body }) : await f(url, { method: 'POST', headers: h, body });
  if (!r.ok) throw new Error('write comment: HTTP ' + r.status);
  return { action: mine ? 'updated' : 'created', id: (await r.json()).id || (mine && mine.id) };
}
async function main(env) {
  const ev = JSON.parse(fs.readFileSync(env.GITHUB_EVENT_PATH, 'utf8')), issue = ev.issue || {};
  if (!/^\s*teach:/i.test(issue.title || '')) { console.log('not a Teach issue: nothing to do'); return null; }
  const V = require('./card-verdicts.js'), r = V.run({ title: issue.title, body: issue.body });
  console.log(r.markdown);
  if (env.DRY_RUN) return r;
  return postComment({ repo: env.GITHUB_REPOSITORY, number: issue.number, markdown: r.markdown, token: env.GITHUB_TOKEN });
}
module.exports = { postComment, main };
if (require.main === module) main(process.env).then(x => { if (x && x.action) console.log(x.action + ' comment ' + x.id); }, e => { console.error(String(e && e.message || e)); process.exit(1); });
