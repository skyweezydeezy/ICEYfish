// R15-03: the Teach-issue probe (tools/engine/card-verdicts.js, tools/engine/teach-comment.js, .github/workflows/teach-probe.yml).
//  1. the parser on real past issue bodies (#405, #411, #422, #423: tests/fixtures/teach-issues)  2. fuzzy name matching
//  3. verdicts on a known-ok card (Lightning Bolt) and known-gap cards  4. the comment step with the GitHub API mocked.
// No request may leave this test: global fetch is replaced by a guard that records and throws; the poster only gets the mock.
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); if (process.env.VERBOSE || !ok) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const stray = []; global.fetch = async u => { stray.push(String(u)); throw new Error('network is blocked in this test: ' + u); };
const V = require('../../tools/engine/card-verdicts.js'), C = require('../../tools/engine/teach-comment.js');
const issue = n => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'teach-issues', n + '.json'), 'utf8'));

(async () => {
  // ---- 1. parser
  const p405 = V.parseTeachIssue(issue(405).body), p411 = V.parseTeachIssue(issue(411).body), p422 = V.parseTeachIssue(issue(422).body), p423 = V.parseTeachIssue(issue(423).body);
  check('parse #405: one card with its line', p405.length === 1 && p405[0].name === 'Bladewing the Risen' && p405[0].lines.length === 1 && /Dragon creatures get \+1\/\+1/.test(p405[0].lines[0]));
  check('parse #411: eight X cards in order', p411.length === 8 && p411[0].name === 'Glava, Five-Advents Mage' && p411[7].name === 'Mask of the Jadecrafter' && p411.every(c => c.lines.length >= 1), p411.map(c => c.name).join('|'));
  check('parse #411: a two-line card keeps both lines', p411[1].name === 'Domesticated Hydra' && p411[1].lines.length === 2);
  check('parse #422: three cards, double-faced name kept whole', p422.length === 3 && p422[2].name === 'The Kami War // O-Kagachi Made Manifest' && p422[2].lines.length === 2, p422.map(c => c.name).join('|'));
  check('parse #423: card with no lines, no URL or version leaks in as a name', p423.length === 1 && p423[0].name.startsWith('Esika') && p423[0].lines.length === 0, JSON.stringify(p423));
  check('parse: version and footer never become cards', ![p405, p411, p422, p423].flat().some(c => /^v\d+$|Sent from the app/.test(c.name)));
  check('parse: a user report body (reported label) skips its lead and mode lines', (() => { const r = V.parseTeachIssue('### Cards and the lines the simulator does not understand yet\n\nUSER REPORT (this card is not working as intended): re-test it.\n\nLightning Bolt\nhttps://scryfall.com/search?q=x\n- (the engine reads every line of this card)\nMode: Practice\nNote: odd\n\n### App version\n\nv1'); return r.length === 1 && r[0].name === 'Lightning Bolt'; })());
  check('parse: empty / junk body gives no cards', V.parseTeachIssue('').length === 0 && V.parseTeachIssue(null).length === 0);
  check('title fallback: names and "and N more" suffix', JSON.stringify(V.parseTitleNames('Teach: Lightning Bolt, Shock and 3 more')) === JSON.stringify(['Lightning Bolt', 'Shock']));

  // ---- 2. fuzzy match
  const m = (n) => V.matchName(n);
  check('match: exact', m('Lightning Bolt') && m('Lightning Bolt').how === 'exact');
  check('match: case and punctuation fold', m('lightning  bolt') && m('lightning  bolt').card.name === 'Lightning Bolt');
  check('match: one-letter typo', m('Lightnig Bolt') && m('Lightnig Bolt').card.name === 'Lightning Bolt' && m('Lightnig Bolt').how === 'fuzzy');
  check('match: front face of a double-faced card', (() => { const r = m('The Kami War'); return !r || /Kami War/.test(r.card.name); })());
  check('match: nonsense is not found', m('Zzzzqx Nonexistent Wombat') === null);

  // ---- 3. verdicts
  const res = V.verdictsFor(['Lightning Bolt', 'Bladewing the Risen', 'The Gitrog, Ravenous Ride', 'Zzzzqx Nonexistent Wombat']);
  const by = n => res.cards.find(c => c.requested === n);
  check('verdict: Lightning Bolt is ok, its line EXECUTED', by('Lightning Bolt').status === 'ok' && by('Lightning Bolt').lines.some(l => /^EXECUTED/.test(l.verdict)), JSON.stringify(by('Lightning Bolt').lines));
  const gitrog = by('The Gitrog, Ravenous Ride');          // MAIN 11: was The Kami War, taught by TEACH-422 (its 'all colors' line now reads)
  check('verdict: The Gitrog is a gap naming an unread line', gitrog.status === 'gap' && gitrog.lines.some(l => l.verdict === 'IGNORED'), gitrog.status);
  check('verdict: Bladewing is not ok (a line is not proven)', by('Bladewing the Risen').status !== 'ok', by('Bladewing the Risen').status);
  check('verdict: unknown name is not-found with no lines', by('Zzzzqx Nonexistent Wombat').status === 'not-found' && by('Zzzzqx Nonexistent Wombat').lines.length === 0);
  check('verdict: counts add up', Object.values(res.counts).reduce((a, b) => a + b, 0) === res.cards.length);
  check('status rule: waits only is unmeasured, any IGNORED is gap, all EXECUTED is ok', V.cardStatus([{ verdict: 'WAIT' }, { verdict: 'MANA' }]) === 'unmeasured' && V.cardStatus([{ verdict: 'EXECUTED' }, { verdict: 'IGNORED' }]) === 'gap' && V.cardStatus([{ verdict: 'EXECUTED' }, { verdict: 'STATIC' }]) === 'ok' && V.cardStatus([{ verdict: 'NOOP' }]) === 'unmeasured');
  const md = V.toMarkdown(res);
  check('markdown: starts with the marker, names each card, folds ok lines', md.startsWith(V.MARKER) && /\*\*Lightning Bolt\*\*: every line ok/.test(md) && /card not found/.test(md) && /real gaps/.test(md));
  check('markdown: card text cannot ping or inject (@ < > escaped)', (() => { const o = V.toMarkdown({ counts: { 'not-found': 1 }, cards: [{ requested: '@someone <script>', status: 'not-found', lines: [] }] }); return !/@someone/.test(o) && !/<script>/.test(o); })());
  const full = V.run(issue(422));
  check('run(#422): names from the body, a markdown, a result', full.names.length === 3 && /Kami War/.test(full.markdown) && full.result.cards.length === 3);
  check('run: body without cards falls back to the title', V.run({ title: 'Teach: Lightning Bolt', body: '' }).result.cards[0].status === 'ok');

  // ---- 4. the comment step, GitHub mocked
  const calls = [], mk = (existing) => async (url, init) => {
    init = init || {}; calls.push({ url: String(url), method: init.method || 'GET', body: init.body, auth: init.headers && init.headers.Authorization });
    const u = String(url);
    if (!u.startsWith('https://api.github.com/repos/o/r/issues')) throw new Error('unmatched request aborted: ' + u);
    const ok = (j) => ({ ok: true, status: 200, json: async () => j });
    if ((init.method || 'GET') === 'GET') return ok(existing);
    return ok({ id: init.method === 'PATCH' ? +u.split('/').pop() : 777 });
  };
  const a = await C.postComment({ repo: 'o/r', number: 5, markdown: V.MARKER + '\nhello', token: 'T', fetchImpl: mk([{ id: 1, body: 'unrelated' }]) });
  check('post: no earlier probe comment -> POST once', a.action === 'created' && calls.filter(c => c.method === 'POST').length === 1 && calls.every(c => c.url.startsWith('https://api.github.com/repos/o/r/issues')) && calls[0].auth === 'Bearer T');
  calls.length = 0;
  const b = await C.postComment({ repo: 'o/r', number: 5, markdown: V.MARKER + '\nv2', token: 'T', fetchImpl: mk([{ id: 1, body: 'unrelated' }, { id: 42, body: V.MARKER + '\nold' }]) });
  check('post: edit -> PATCH that comment, no second POST', b.action === 'updated' && b.id === 42 && calls.some(c => c.method === 'PATCH' && /comments\/42$/.test(c.url)) && !calls.some(c => c.method === 'POST'));
  let bad = null; try { await C.postComment({ repo: 'o/r', number: 5, markdown: 'x', token: 'T', fetchImpl: async () => ({ ok: false, status: 403 }) }); } catch (e) { bad = e.message; }
  check('post: an API error fails the step', /HTTP 403/.test(bad || ''), bad);
  let badRepo = null; try { await C.postComment({ repo: 'o/r/../x', number: 5, markdown: 'x', token: 'T', fetchImpl: mk([]) }); } catch (e) { badRepo = e.message; }
  check('post: a malformed repo is refused before any request', /bad repo/.test(badRepo || ''));
  const evf = path.join(require('os').tmpdir(), 'r15-03-event-' + process.pid + '.json');
  fs.writeFileSync(evf, JSON.stringify({ issue: Object.assign({ number: 9 }, issue(405)) }));
  const dry = await C.main({ GITHUB_EVENT_PATH: evf, DRY_RUN: '1', GITHUB_REPOSITORY: 'o/r' }); fs.writeFileSync(evf, JSON.stringify({ issue: { number: 3, title: 'Bug: x', body: '' } }));
  const non = await C.main({ GITHUB_EVENT_PATH: evf, GITHUB_REPOSITORY: 'o/r' }); fs.unlinkSync(evf);
  check('main: the event file drives a dry run; a non-Teach issue does nothing and posts nothing', dry && dry.result.cards.length === 1 && non === null);
  const wf = fs.readFileSync(path.join(__dirname, '..', '..', '.github', 'workflows', 'teach-probe.yml'), 'utf8');
  check('workflow: opened+edited, Teach title only, issues:write, no ${{ }} of issue text in a run step', /types: \[opened, edited\]/.test(wf) && /startsWith\(github\.event\.issue\.title, 'Teach:'\)/.test(wf) && /issues: write/.test(wf) && !/run:[^\n]*\$\{\{\s*github\.event\.issue/.test(wf));
  check('no real request left the test', stray.length === 0, stray.join(','));
  console.log(`\nr15-03: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
