// T-150: visit counting. tools/google/ticket-endpoint.gs run in a sandbox with Google's services mocked: a 'visit' ping stores one row in the "Visits" tab
// with only the allowed fields, a bad or oversized src is dropped / cut, honeypot and rate limit hold, nothing else of the request is stored, the ticket
// flow is untouched, and weeklyVisits() writes the Summary tab (unique browsers per week on top, then visits per src per day). A visit refreshes the
// Summary by itself: every time while the Visits tab is small, once an hour when it is large, and a failed refresh never loses the visit row.
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'tools', 'google', 'ticket-endpoint.gs'), 'utf8');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
function world() {
  const tabs = {}, cache = {};
  const mkTab = name => { const t = { name, rows: [], appendRow(r) { t.rows.push(r); }, setFrozenRows() {}, getLastRow: () => t.rows.length, clear() { t.rows = []; },
    getDataRange: () => ({ getValues: () => t.rows.map(r => r.slice()) }),
    getRange: (row, col, n, m) => ({ setValues: v => v.forEach((r, i) => { t.rows[row - 1 + i] = t.rows[row - 1 + i] || []; r.forEach((x, j) => { t.rows[row - 1 + i][col - 1 + j] = x; }); }) }) }; return t; };
  const sb = { Date, JSON, Math, Number, String, Array, Object, encodeURIComponent,
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: n => tabs[n] || null, insertSheet: n => (tabs[n] = mkTab(n)), getUrl: () => 'u' }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => null }) },
    Utilities: { computeDigest: (a, s) => Buffer.from(s), DigestAlgorithm: { SHA_256: 1 }, base64EncodeWebSafe: b => Buffer.from(b).toString('base64') },
    ContentService: { createTextOutput: s => ({ s, setMimeType() { return this; } }), MimeType: { JSON: 1 } } };
  vm.createContext(sb); vm.runInContext(src, sb);
  const post = (b, extra) => JSON.parse(sb.doPost({ postData: { contents: typeof b === 'string' ? b : JSON.stringify(b) }, parameter: { ip: '1.2.3.4' }, ...extra }).s);
  return { sb, tabs, post, cache };
}
const V = o => Object.assign({ v: 1, kind: 'visit', src: 'flyer', vid: '123e4567-e89b-12d3-a456-426614174000', version: 'v258', device: 'phone', ref: 'www.reddit.com', first: true, hp: '' }, o);
let w = world();
let r = w.post(V());
const row = (w.tabs.Visits && w.tabs.Visits.rows[1]) || [];
check('a visit is answered ok and creates the Visits tab with a header row', r.ok === true && w.tabs.Visits && w.tabs.Visits.rows[0].join() === 'Date,Source,Browser,Version,Device,Referrer host,First visit', JSON.stringify(r));
check('one row: date, src, browser id, version, device, referrer host, first visit yes', row.length === 7 && row[0] instanceof Date && row.slice(1).join() === 'flyer,123e4567-e89b-12d3-a456-426614174000,v258,phone,www.reddit.com,yes', row.slice(1).join());
check('no Tickets row, nothing about cards or decks stored', !w.tabs.Tickets);
r = w.post(V({ cards: [{ name: 'Sol Ring', lines: ['x'] }], deck: { file: 'a.txt', text: 'secret deck' }, note: 'me@x.com', email: 'a@b.c', ip: '9.9.9.9', ref: 'a.com/path?q=1', src: 'bad src!', device: 'toaster', first: 'yes', vid: 'ok-id-12345' }));
const row2 = w.tabs.Visits.rows[2] || [];
check('extra fields (cards, deck, note, email, ip) are ignored: the row has only the 7 columns and none of their values', row2.length === 7 && !/secret|Sol Ring|me@x|a@b|9\.9\.9/.test(row2.join('|')), row2.join('|'));
check('bad src (spaces, !) is dropped to empty; unknown device and referrer with a path/query dropped; non-boolean first = no', row2[1] === '' && row2[4] === '' && row2[5] === '' && row2[6] === 'no', row2.slice(1).join('|'));
w.post(V({ src: 'x'.repeat(60), vid: 'y'.repeat(80), version: 'v'.repeat(40), ref: 'h'.repeat(200) + '.com' }));
const row3 = w.tabs.Visits.rows[3] || [];
check('oversized src is cut to 24 characters, browser id to 36, version to 16, referrer host to 80', row3[1] === 'x'.repeat(24) && row3[2] === 'y'.repeat(36) && row3[3].length <= 16 && row3[5].length <= 80, [row3[1].length, row3[2].length, row3[3].length, row3[5].length].join());
w.post(V({ src: '=HYPERLINK("x")' }));
check('a src starting with = is not stored as a formula (letters, digits, - and _ only)', !/[=("]/.test(w.tabs.Visits.rows[4][1]), w.tabs.Visits.rows[4][1]);
w = world(); const n0 = () => (w.tabs.Visits ? w.tabs.Visits.rows.length : 0);
r = w.post(V({ hp: 'http://spam' }));
check('honeypot filled: answered ok, nothing stored', r.ok === true && n0() === 0);
check('not JSON / wrong version / unknown kind-without-cards are refused', [w.post('nope'), w.post({ v: 2, kind: 'visit' }), w.post({ v: 1, kind: 'other' })].every(x => x.ok === false) && n0() === 0);
const oks = []; for (let i = 0; i < 5; i++) oks.push(w.post(V()).ok);
check('rate limit per browser: 3 a minute, the 4th and 5th get busy and store nothing', oks.join() === 'true,true,true,false,false' && n0() === 4, oks.join() + ' rows ' + n0());
w = world(); const oks2 = []; for (let i = 0; i < 24; i++) oks2.push(w.post(V({ vid: 'browser-' + i + '-abcdef' })).ok);
check('rate limit overall: 20 a minute', oks2.filter(Boolean).length === 20 && w.tabs.Visits.rows.length === 21, oks2.filter(Boolean).length);
// the ticket flow is unchanged
w = world(); r = w.post({ v: 1, kind: 'teach', version: 'v1', cid: 'a', cards: [{ name: 'Firestorm', lines: ['x'] }] });
check('the Teach ticket flow still writes its Tickets row and no Visits row', r.ok && /^T\d/.test(r.id) && w.tabs.Tickets.rows[1][2] === 'teach' && !w.tabs.Visits);
// weeklyVisits
w = world(); const D = (d, src, id, first) => [new Date(d + 'T12:00:00Z'), src, id, 'v258', 'phone', 'x.com', first ? 'yes' : 'no'];
w.sb.tab_('Visits', w.sb.VISIT_HEADERS);
[D('2026-11-23', 'flyer', 'A', true), D('2026-11-23', 'flyer', 'B', true), D('2026-11-23', 'flyer', 'A', false), D('2026-11-24', 'discord', 'C', true), D('2026-11-24', '', 'A', false),
 D('2026-11-30', 'flyer', 'A', false), D('2026-12-01', 'flyer', 'D', true)].forEach(x => w.tabs.Visits.rows.push(x));
const sum = w.sb.weeklyVisits(), S = w.tabs.Summary.rows.map(x => x.join('|'));
check('weeklyVisits makes the Summary tab, the weekly table on top and the newest week first', !!w.tabs.Summary && S[0] === 'Per week|||' && S[2] === '2026-11-30|2|2|1' && S[3] === '2026-11-23|5|3|3' && S.indexOf('Per day and source|||') > 3, S.slice(0, 6).join(' / '));
check('the days are newest first too', S.indexOf('2026-12-01|flyer|1|1') < S.indexOf('2026-11-23|flyer|3|2'));
check('visits and unique browsers per src per day', S.includes('2026-11-23|flyer|3|2') && S.includes('2026-11-24|discord|1|1') && S.includes('2026-11-24|(none)|1|1') && S.includes('2026-12-01|flyer|1|1'), S.join(' / '));
check('visits, unique browsers and new browsers per week (weeks start Monday)', S.includes('2026-11-23|5|3|3') && S.includes('2026-11-30|2|2|1'), S.join(' / '));
check('weeklyVisits is repeatable (clears the tab first)', (w.sb.weeklyVisits(), w.tabs.Summary.rows.filter(x => x[0] === 'Per week').length === 1));
check('the client files hold no secret and the script stores no IP (no getIp / remoteAddress / userAgent)', !/getIp|remoteAddress|userAgent|e\.parameter|e\.headers/i.test(src.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')));
// the Summary refreshes itself when a visit arrives
const weekRow = () => ((w.tabs.Summary && w.tabs.Summary.rows[2]) || []).slice(1).join();          // visits, unique browsers, new browsers of the newest week
w = world(); w.post(V({ vid: 'browser-one-abc' }));
check('one visit, no editor run: the Summary tab exists and shows 1 visit, 1 browser, 1 new', weekRow() === '1,1,1', weekRow());
w.post(V({ vid: 'browser-two-abc' })); w.post(V({ vid: 'browser-one-abc', first: false }));
check('every further visit refreshes it while the Visits tab is small: 3 visits, 2 browsers, 2 new', weekRow() === '3,2,2', weekRow());
w = world(); w.sb.SUMMARY_LIVE_ROWS = 1; w.post(V({ vid: 'browser-one-abc' })); w.post(V({ vid: 'browser-two-abc' }));
check('a large Visits tab: the second visit inside the hour is stored but the Summary waits', w.tabs.Visits.rows.length === 3 && weekRow() === '1,1,1', weekRow());
delete w.cache.summary; w.post(V({ vid: 'browser-3-abcdef' }));
check('...and the first visit after the hour brings it up to date', weekRow() === '3,3,3', weekRow());
w = world(); w.sb.tab_('Summary'); w.tabs.Summary.getRange = () => { throw new Error('quota'); };
r = w.post(V());
check('a failing Summary refresh never loses the visit: answered ok, the row is stored', r.ok === true && w.tabs.Visits.rows.length === 2, JSON.stringify(r));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
