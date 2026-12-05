// R16-01: Teach pipeline part 2 (tools/engine/card-verdicts.js, teach-comment.js, teach-group.js, .github/workflows/teach-probe.yml). Tool test: no card matrix.
//  1. the workflow path end to end with mock events: the event file the workflow reads -> main() -> the comment, for #405 #411 #422 #423 and an unknown card; the edit path (one comment, updated)
//  2. the workflow file read against what the scripts accept  3. comment hardening (paging, a spoofed marker, the size limit)  4. grouping by mechanic  5. the skeleton from verdicts.
// No request may leave this test: global fetch throws, every API call goes to a mock that aborts anything unmatched.
const fs = require('fs'), path = require('path'), os = require('os');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); if (process.env.VERBOSE || !ok) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const stray = []; global.fetch = async u => { stray.push(String(u)); throw new Error('network is blocked in this test: ' + u); };
const V = require('../../tools/engine/card-verdicts.js'), C = require('../../tools/engine/teach-comment.js'), Gp = require('../../tools/engine/teach-group.js');
const issue = n => Object.assign({ number: n }, JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'teach-issues', n + '.json'), 'utf8')));
const UNKNOWN = { number: 900, title: 'Teach: Zzzzqx Nonexistent Wombat', body: '### Cards and the lines the simulator does not understand yet\n\nZzzzqx Nonexistent Wombat\n- Flying\n\n### App version\n\nv374\n\n_Sent from the app (teach)._' };
const GITROG = { number: 901, title: 'Teach: The Gitrog, Ravenous Ride', body: '### Cards and the lines the simulator does not understand yet\n\nThe Gitrog, Ravenous Ride\n- Saddle 1\n' };
const tmp = path.join(os.tmpdir(), 'r16-01-' + process.pid); fs.mkdirSync(tmp, { recursive: true });
const ok = j => ({ ok: true, status: 200, json: async () => j });
// a mock of the issue-comments API: GET lists `existing` (paged by 100), POST/PATCH record the body; anything else is aborted
function mockApi(existing) {
  const calls = [];
  const f = async (url, init) => {
    init = init || {}; const u = String(url), m = init.method || 'GET'; calls.push({ url: u, method: m, body: init.body, auth: init.headers && init.headers.Authorization });
    if (!u.startsWith('https://api.github.com/repos/o/r/issues')) throw new Error('unmatched request aborted: ' + u);
    if (m === 'GET') { const pg = +(u.match(/[?&]page=(\d+)/) || [0, 1])[1]; return ok(existing.slice((pg - 1) * 100, pg * 100)); }
    return ok({ id: m === 'PATCH' ? +u.split('/').pop() : 777 });
  };
  return { f, calls };
}
const asBot = body => ({ id: 42, body, user: { type: 'Bot', login: 'github-actions[bot]' } });
// the workflow's step: GITHUB_EVENT_PATH + GITHUB_REPOSITORY + GITHUB_TOKEN in env, `node tools/engine/teach-comment.js`; main() is that script's entry, fetch is global in Node 22
async function viaWorkflow(is, existing, action) {
  const ev = path.join(tmp, 'event-' + is.number + '.json'); fs.writeFileSync(ev, JSON.stringify({ action: action || 'opened', issue: is, repository: { full_name: 'o/r' } }));
  const api = mockApi(existing || []); const realFetch = global.fetch; global.fetch = api.f;
  const logs = []; const log = console.log; console.log = (...a) => logs.push(a.join(' '));
  try { const r = await C.main({ GITHUB_EVENT_PATH: ev, GITHUB_REPOSITORY: 'o/r', GITHUB_TOKEN: 'T' }); return { r, api, logs: logs.join('\n') }; } finally { console.log = log; global.fetch = realFetch; }
}
const posted = api => { const w = api.calls.find(c => c.method !== 'GET'); return w ? JSON.parse(w.body).body : null; };

(async () => {
  // ---- 1. the workflow path, past bodies + an unknown card
  for (const [n, re] of [[405, /Bladewing the Risen/], [411, /Glava, Five-Advents Mage[\s\S]*Mask of the Jadecrafter|Mask of the Jadecrafter/], [422, /Kami War/], [423, /Esika/]]) {
    const w = await viaWorkflow(issue(n)), body = posted(w.api);
    check(`workflow #${n}: event file -> one POST of the probe comment (marker first, cards named, Bearer token, only api.github.com)`, w.r && w.r.action === 'created' && body && body.startsWith(V.MARKER) && re.test(body) && w.api.calls.filter(c => c.method === 'POST').length === 1 && w.api.calls.every(c => c.auth === 'Bearer T'), (body || '').slice(0, 80));
  }
  { const w = await viaWorkflow(issue(411)), b = posted(w.api); check('workflow #411: summary counts add up to the eight cards and the probe finishes in the step (no hang)', /Summary: 6 ok, 2 unmeasured/.test(b) && (b.match(/^- \*\*/gm) || []).length === 8, (b.match(/Summary: [^\n]*/) || [])[0]); }          // R22-09: Waker of the Wilds and Silklash Spider ({X}{G}{G} abilities) now run on the asked scene (it adds coloured lands): 4 ok -> 6 ok
  { const w = await viaWorkflow(UNKNOWN), b = posted(w.api); check('workflow unknown card: card not found, ask for the exact name / set, no skeleton command for a card the data lacks', /card not found/.test(b) && /Cards not found need their set imported/.test(b) && !/new-card-test/.test(b), b.split('\n').slice(2, 6).join(' | ')); }
  { const w = await viaWorkflow(GITROG), b = posted(w.api); check('workflow gap card: the comment lists the real gap and the Teach-session start line with the issue number', /real gaps/.test(b) && /\*\*IGNORED\*\*/.test(b) && /How to start a Teach session/.test(b) && /node tools\/new-card-test\.js "The Gitrog, Ravenous Ride" --task teach-901/.test(b), (b.match(/node tools[^\n]*/) || [])[0]); }
  { const w = await viaWorkflow(Object.assign({}, issue(405), { title: 'Bug: not a teach issue' })); check('workflow: a non-Teach title does nothing and posts nothing', w.r === null && w.api.calls.length === 0); }
  { const w = await viaWorkflow({ number: 7, title: 'Teach: Lightning Bolt', body: null }); check('workflow: a null body falls back to the title names', w.r && w.r.action === 'created' && /Lightning Bolt/.test(posted(w.api))); }
  { const first = await viaWorkflow(issue(405)), prior = posted(first.api);
    const edited = await viaWorkflow(Object.assign({}, issue(405), { body: issue(405).body.replace('### App version', 'Extra card\n\n### App version') }), [{ id: 5, body: 'unrelated', user: { type: 'User' } }, asBot(prior)], 'edited');
    check('workflow edit path: an "edited" event PATCHes the one earlier probe comment (id 42), no second POST, body is the new probe', edited.r.action === 'updated' && edited.r.id === 42 && edited.api.calls.some(c => c.method === 'PATCH' && /comments\/42$/.test(c.url)) && !edited.api.calls.some(c => c.method === 'POST') && /Extra card/.test(posted(edited.api))); }

  // ---- 2. the workflow file against the scripts
  const wf = fs.readFileSync(path.join(__dirname, '..', '..', '.github', 'workflows', 'teach-probe.yml'), 'utf8');
  const runLine = (wf.match(/run:\s*(node [^\n]+)/) || [])[1] || '';
  check('workflow file: the run step is exactly the script that exists, with no ${{ }} in it (issue text is read from the event file)', runLine.trim() === 'node tools/engine/teach-comment.js' && fs.existsSync(path.join(__dirname, '..', '..', runLine.trim().split(' ')[1])) && !/\$\{\{/.test(runLine), runLine);
  check('workflow file: Node 22 (global fetch), GITHUB_TOKEN passed, contents read + issues write only, concurrency per issue number', /node-version:\s*22/.test(wf) && /GITHUB_TOKEN:\s*\$\{\{ secrets\.GITHUB_TOKEN \}\}/.test(wf) && /contents: read/.test(wf) && /issues: write/.test(wf) && /group: teach-probe-\$\{\{ github\.event\.issue\.number \}\}/.test(wf) && /types: \[opened, edited\]/.test(wf));
  check('workflow file: script reads only env the runner sets (GITHUB_EVENT_PATH, GITHUB_REPOSITORY) plus the token', (() => { const src = fs.readFileSync(path.join(__dirname, '..', '..', 'tools', 'engine', 'teach-comment.js'), 'utf8'); const used = [...new Set((src.match(/env\.([A-Z_]+)/g) || []).map(x => x.slice(4)))].sort().join(); return used === 'DRY_RUN,GITHUB_EVENT_PATH,GITHUB_REPOSITORY,GITHUB_TOKEN'; })());

  // ---- 3. hardening
  { const many = Array.from({ length: 130 }, (_, i) => ({ id: 1000 + i, body: 'c' + i, user: { type: 'User' } })); many.push(asBot(V.MARKER + '\nold')); // the probe comment is number 131: second page
    const api = mockApi(many); const r = await C.postComment({ repo: 'o/r', number: 5, markdown: V.MARKER + '\nv2', token: 'T', fetchImpl: api.f });
    check('post: the earlier probe comment past the first 100 is found (page 2), so it is updated, not duplicated', r.action === 'updated' && r.id === 42 && api.calls.filter(c => c.method === 'GET').length === 2 && !api.calls.some(c => c.method === 'POST')); }
  { const api = mockApi([{ id: 9, body: V.MARKER + '\nforged', user: { type: 'User', login: 'someone' } }]); const r = await C.postComment({ repo: 'o/r', number: 5, markdown: V.MARKER + '\nreal', token: 'T', fetchImpl: api.f });
    check('post: a person\'s comment that merely starts with the marker is never edited (a new comment is posted)', r.action === 'created' && !api.calls.some(c => c.method === 'PATCH')); }
  { const long = V.MARKER + '\n' + Array.from({ length: 4000 }, (_, i) => '- line ' + i + ' ' + 'x'.repeat(30)).join('\n'); const c = C.clip(long);
    check('post: a comment over the GitHub limit is cut at a line end with a note (under 65536 chars), a short one is untouched', long.length > 65536 && c.length < 65536 && /comment cut/.test(c) && c.startsWith(V.MARKER) && C.clip('short') === 'short', long.length + ' -> ' + c.length);
    const api = mockApi([]); await C.postComment({ repo: 'o/r', number: 5, markdown: long, token: 'T', fetchImpl: api.f });
    check('post: the clipped text is what is sent', JSON.parse(api.calls.find(c => c.method === 'POST').body).body.length < 65536); }
  { let e = null; try { await C.postComment({ repo: 'o/r', number: 5, markdown: 'x', token: 'T', fetchImpl: async () => ({ ok: false, status: 500 }) }); } catch (x) { e = x.message; } check('post: a failing list call fails the step (HTTP 500 named)', /HTTP 500/.test(e || ''), e); }

  // ---- 4. grouping
  check('mechanicOf: gap lines win over watch lines; keyword reads from the line', Gp.mechanicOf([{ line: 'Saddle 1', verdict: 'IGNORED' }, { line: '{X}{G}: Monstrosity X.', verdict: 'PROBE-LIMIT' }]).key === 'saddle-crew' && Gp.mechanicOf([{ line: '{X}{G}{G}: Put X counters', verdict: 'PROBE-LIMIT' }]).key === 'x-cost' && Gp.mechanicOf([{ line: 'I — Exile target nonland permanent', verdict: 'WAIT' }]).key === 'saga');
  check('mechanicOf: copy / cast from exile / library / counters / tokens / modal / targeted / static', ['Copy target instant spell.|copy', 'You may cast it without paying its mana cost.|cast-from-elsewhere', 'Search your library for a land card.|tutor-library', 'Put a +1/+1 counter on it.|counters', 'Create a 1/1 Soldier creature token.|tokens', 'Choose one — Draw a card; or scry 2.|modal-choice', 'Destroy target creature.|targeted-spell', 'Creatures you control get +1/+1.|continuous-static'].every(s => { const [l, k] = s.split('|'); const r = Gp.mechanicOf([{ line: l, verdict: 'IGNORED' }]).key; if (r !== k) console.log('   mechanic ' + l + ' -> ' + r + ' expected ' + k); return r === k; }));
  check('mechanicOf: no problem line is "none"; a line with no keyword names its verdict', Gp.mechanicOf([{ line: 'Flying', verdict: 'STATIC' }]).key === 'none' && /^other-/.test(Gp.mechanicOf([{ line: '???', verdict: 'SILENT' }]).key));
  const issues = [issue(405), issue(411), issue(422), issue(423), UNKNOWN, GITROG, { number: 902, title: 'Teach: Lightning Bolt', body: '' }, { number: 903, title: 'Teach: The Gitrog, Ravenous Ride', body: '### Cards and the lines the simulator does not understand yet\n\nThe Gitrog, Ravenous Ride\n' }];
  const gr = Gp.groupCards(issues), md = Gp.toMarkdown(gr), all = gr.groups.flatMap(g => g.cards);
  check('group: Bolt and the all-ok #411 cards are "skip"; the unknown wombat is "ask"; neither joins a group', gr.skip.some(c => c.name === 'Lightning Bolt') && gr.skip.some(c => c.name === 'Snake Basket') && gr.ask.length === 1 && /Wombat/.test(gr.ask[0].name) && !all.some(c => c.name === 'Lightning Bolt' || /Wombat/.test(c.name)), gr.skip.map(c => c.name).join());
  check('group: a card requested in two issues appears once, naming both issue numbers', all.filter(c => c.name === 'The Gitrog, Ravenous Ride').length === 1 && all.find(c => c.name === 'The Gitrog, Ravenous Ride').issues.join() === '901,903');
  check('group: every card sits in exactly one group, groups are ordered biggest first, sessions cover every card', new Set(all.map(c => c.name)).size === all.length && gr.groups.every((g, i) => i === 0 || gr.groups[i - 1].cards.length >= g.cards.length) && gr.groups.every(g => g.sessions.flat().length === g.cards.length));
  check('group: Gitrog (Saddle) lands in the saddle group; X-cost cards (#411) group together', gr.groups.find(g => g.key === 'saddle-crew').cards.some(c => c.name === 'The Gitrog, Ravenous Ride') && gr.groups.find(g => g.key === 'x-cost').cards.length >= 2, gr.groups.map(g => g.key + ':' + g.cards.length).join(' '));
  check('group: maxCards splits a group into several suggested sessions', Gp.groupCards(issues, { maxCards: 1 }).groups.every(g => g.sessions.length === g.cards.length) && Gp.groupCards(issues, { maxCards: 1 }).counts.sessions === all.length);
  check('markdown: one section per group with a start command, skip and ask lists, issue refs, no raw @ ping', /^# Teach requests grouped by mechanic/.test(md) && /## 1\. /.test(md) && /node tools\/new-card-test\.js "The Gitrog, Ravenous Ride" --task teach-saddle-crew/.test(md) && /## Skip/.test(md) && /## Ask the requester/.test(md) && /#901 #903/.test(md) && !/@(?!​)/.test(Gp.toMarkdown(Gp.groupCards([{ number: 1, title: 'Teach: @someone', body: '' }]))));
  { const rows = [{ number: 1, title: 'Teach: A', body: 'b', pull_request: undefined }, { number: 2, title: 'Teach: PR', pull_request: {} }, { number: 3, title: 'Bug: no' }]; const calls = [];
    const got = await Gp.fetchOpenTeachIssues({ repo: 'o/r', token: 'T', fetchImpl: async u => { calls.push(String(u)); if (!/^https:\/\/api\.github\.com\/repos\/o\/r\/issues\?state=open/.test(String(u))) throw new Error('unmatched request aborted: ' + u); return ok(rows); } });
    check('fetchOpenTeachIssues (mocked): Teach titles only, pull requests and other issues skipped', got.length === 1 && got[0].number === 1 && calls.length === 1);
    let e = null; try { await Gp.fetchOpenTeachIssues({ repo: '../x', fetchImpl: async () => ok([]) }); } catch (x) { e = x.message; } check('fetchOpenTeachIssues: a malformed repo is refused before any request', /bad repo/.test(e || '')); }

  // ---- 5. the skeleton from verdicts (tools/new-card-test.js is run through its CLI)
  { const t = Gp.skeletonFor(['The Gitrog, Ravenous Ride'], { task: 'teach-901' });
    check('skeleton: the generated file has the card\'s six-mode blocks and its labels', /\/\/ ---- The Gitrog, Ravenous Ride:/.test(t) && /\[Practice\]/.test(t) && /\[Duel seated\]/.test(t) && /\[Remote/.test(t) && /matrix-check\.js tests\/engine\/teach-901\.test\.js/.test(t));
    check('skeleton: the verdict\'s gap lines (IGNORED Saddle 1, PARTIAL ...) are written as comments under the card header', /\/\/ verdict IGNORED: Saddle 1/.test(t) && /\/\/ verdict PARTIAL: /.test(t)); }
  { let e = null; try { Gp.skeletonFor(['Zzzzqx Nonexistent Wombat'], { task: 'x', verdicts: { cards: [] } }); } catch (x) { e = x.message; } check('skeleton: a card the data lacks stops with new-card-test\'s error', /new-card-test\.js failed/.test(e || ''), e); }
  check('startCommand: quotes a name safely (a double quote, $ and backtick are escaped)', V.startCommand(['A "b" $c `d`'], 't') === 'node tools/new-card-test.js "A \\"b\\" \\$c \\`d\\`" --task t');
  check('no real request left the test', stray.length === 0, stray.join(','));
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`\nr16-01: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
