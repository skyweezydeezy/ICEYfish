/**
 * ICEYfish ticket endpoint (T-120). A Google Apps Script web app, deployed by the owner as
 *   Execute as: Me        Who has access: Anyone
 * so a visitor needs NO Google or GitHub sign-in: the script runs with the owner's own permissions.
 * Steps: docs/briefs/ticket-endpoint-setup.md.
 *
 * Each POST (Content-Type text/plain, a JSON body built by goldfish/static/ticket.js) is:
 *   1. checked: size caps, honeypot field "hp", per-minute throttle (CacheService);
 *   2. appended as a row to the Sheet this script is attached to (tab "Tickets");
 *   3. 'deck' tickets: the deck .txt is saved into the owner's ManaBox Drive folder (Script Property DRIVE_FOLDER_ID, optional);
 *   4. 'teach' tickets: a GitHub issue "Teach: ..." with label "unlearned" is opened for the hourly check (Script Properties GITHUB_TOKEN +
 *      GITHUB_REPO, optional; the token never leaves Google);
 *   5. an email goes to Script Property NOTIFY_EMAIL (optional).
 * T-150: a 'visit' kind (one anonymous ping per browser per day, goldfish/static/app.js) is appended to the tab "Visits" instead (date, src, random
 * browser id, app version, device class, referrer host, first visit). Nothing else from the request is stored. The tab "Summary" (visits per week,
 * then per day and source) refreshes itself when a visit arrives; weeklyVisits() does the same from the editor.
 * Only step 2 is required: every other step is skipped if its property is empty, and a failure there never loses the Sheet row.
 */
var LIMITS = { body: 60000, cards: 40, lines: 4, line: 240, name: 120, deckText: 20000, file: 160, note: 500, version: 16, cid: 24,
               perMinute: 20, perClientMinute: 3, dupSeconds: 6 * 3600 };
var HEADERS = ['Received', 'Status', 'Kind', 'Version', 'Source', 'Client', 'Cards', 'Unread lines', 'Deck file', 'Deck text', 'Note', 'GitHub issue', 'Drive file'];

function doGet() { return json_({ ok: true, service: 'ICEYfish tickets' }); }

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) || '';
    if (!raw || raw.length > LIMITS.body) return json_({ ok: false, error: 'size' });
    var t = clean_(JSON.parse(raw));
    if (!t) return json_({ ok: false, error: 'invalid' });
    if (t.hp) return json_({ ok: true, id: 'ok' });                       // honeypot filled: a bot. Pretend success, store nothing.
    if (!allow_(t.cid)) return json_({ ok: false, error: 'busy' });
    if (t.kind === 'visit') { visit_(t); return json_({ ok: true, id: 'V' }); }
    var row = record_(t);
    var res = { sheet: row, issue: '', file: '' };
    try { if (t.kind === 'deck') res.file = saveDeck_(t); } catch (err) { res.file = 'ERROR ' + err; }
    try { if (t.kind === 'teach' || t.cards.length) res.issue = openIssue_(t); } catch (err) { res.issue = 'ERROR ' + err; }
    try { notify_(t, res); } catch (err) { /* email is best effort */ }
    update_(row, res);
    return json_({ ok: true, id: 'T' + row });
  } catch (err) {
    return json_({ ok: false, error: 'server' });
  }
}

// ---- validation: rebuild the ticket from known fields only, cut to the caps. Returns null if it is not a ticket.
function clean_(o) {
  if (!o || typeof o !== 'object' || o.v !== 1) return null;
  var s = function (x, n) { return String(x == null ? '' : x).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, n); };
  var cards = (Array.isArray(o.cards) ? o.cards : []).slice(0, LIMITS.cards).filter(function (c) { return c && c.name; }).map(function (c) {
    return { name: s(c.name, LIMITS.name), lines: (Array.isArray(c.lines) ? c.lines : []).slice(0, LIMITS.lines).map(function (l) { return s(l, LIMITS.line); }) };
  });
  if (o.kind === 'visit') {                                                // T-150: only these fields, each cut to a short safe form
    var tag = function (x, n) { x = String(x == null ? '' : x).slice(0, n); return /^[A-Za-z0-9_-]*$/.test(x) ? x : ''; };
    var host = String(o.ref == null ? '' : o.ref).slice(0, 80).toLowerCase();
    var vid = tag(o.vid, 36);
    return { kind: 'visit', src: tag(o.src, 24), vid: vid, version: tag(o.version, LIMITS.version), cid: vid.slice(0, LIMITS.cid),
             device: ['phone', 'tablet', 'desktop'].indexOf(o.device) >= 0 ? o.device : '', ref: /^[a-z0-9.-]*$/.test(host) ? host : '',
             first: o.first === true, hp: s(o.hp, 8), cards: [] };
  }
  var kind = o.kind === 'deck' ? 'deck' : 'teach';
  var deck = kind === 'deck' && o.deck && o.deck.text ? { file: s(o.deck.file, LIMITS.file), text: s(o.deck.text, LIMITS.deckText) } : null;
  if (kind === 'teach' && !cards.length) return null;
  if (kind === 'deck' && !deck) return null;
  return { kind: kind, version: s(o.version, LIMITS.version), source: s(o.source, 24), cid: s(o.cid, LIMITS.cid), cards: cards, deck: deck,
           note: s(o.note, LIMITS.note), mode: s(o.mode, 16), hp: s(o.hp, 8) };
}

// ---- throttle: a global and a per-client count per minute in CacheService (a page load picks a random client id; there is no IP in Apps Script)
function allow_(cid) {
  var cache = CacheService.getScriptCache(), lock = LockService.getScriptLock(), ok = true;
  lock.waitLock(5000);
  try {
    var m = Math.floor(Date.now() / 60000), keys = ['all' + m, 'cid' + m + (cid || '-')], caps = [LIMITS.perMinute, LIMITS.perClientMinute];
    var n = keys.map(function (k) { return Number(cache.get(k) || 0); });
    for (var i = 0; i < 2; i++) if (n[i] >= caps[i]) ok = false;
    if (ok) for (var j = 0; j < 2; j++) cache.put(keys[j], String(n[j] + 1), 120);
  } finally { lock.releaseLock(); }
  return ok;
}

function dupKey_(t) {
  var src = (t.source === 'report' ? 'report:' : '') + t.cards.map(function (c) { return c.name; }).sort().join('|');          // a user report has its own identity: an ordinary Teach request for the same card must not swallow it
  var h = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, src);
  return 'dup' + Utilities.base64EncodeWebSafe(h).slice(0, 40);
}

// ---- sheet
function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName('Tickets');
  if (!sh) { sh = ss.insertSheet('Tickets'); sh.appendRow(HEADERS); sh.setFrozenRows(1); }
  return sh;
}
var cell_ = function (x) { x = String(x); return /^[=+\-@]/.test(x) ? "'" + x : x; };          // a visitor's text never becomes a formula
function record_(t) {
  var sh = sheet_();
  var dup = CacheService.getScriptCache().get(dupKey_(t)) ? 'duplicate' : 'new';
  var lines = t.cards.map(function (c) { return c.name + ': ' + c.lines.join(' / '); }).join('\n');
  sh.appendRow([new Date(), dup, t.kind, t.version, t.source, t.cid, t.cards.map(function (c) { return c.name; }).join(', '), lines,
                t.deck ? t.deck.file : '', t.deck ? t.deck.text : '', t.note, '', ''].map(cell_));
  return sh.getLastRow();
}
// ---- T-150: visits. One row per ping in the tab "Visits". The tab "Summary" refreshes itself when a visit arrives: every time while "Visits" is
// small, at most once an hour (SUMMARY_EVERY seconds) once it holds more than SUMMARY_LIVE_ROWS rows. weeklyVisits() refreshes it from the editor.
var VISIT_HEADERS = ['Date', 'Source', 'Browser', 'Version', 'Device', 'Referrer host', 'First visit'];
var SUMMARY_LIVE_ROWS = 5000, SUMMARY_EVERY = 3600;
function tab_(name, headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); if (headers) { sh.appendRow(headers); sh.setFrozenRows(1); } }
  return sh;
}
function visit_(t) {
  var sh = tab_('Visits', VISIT_HEADERS);
  sh.appendRow([new Date()].concat([t.src, t.vid, t.version, t.device, t.ref, t.first ? 'yes' : 'no'].map(cell_)));
  try {                                                                    // the row is stored first: a failed summary never loses a visit
    var cache = CacheService.getScriptCache();
    if (sh.getLastRow() - 1 > SUMMARY_LIVE_ROWS && cache.get('summary')) return;
    cache.put('summary', '1', SUMMARY_EVERY);
    var lock = LockService.getScriptLock();
    lock.waitLock(5000);                                                   // one refresh at a time, so two visits in the same second can't mix their tables
    try { weeklyVisits(); } finally { lock.releaseLock(); }
  } catch (err) { /* the next visit refreshes it */ }
}
function summarize_(rows) {                                                // rows: Visits rows without the header. Newest first.
  var day = function (d) { return new Date(d).toISOString().slice(0, 10); };
  var monday = function (d) { var x = new Date(day(d) + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7)); return x.toISOString().slice(0, 10); };
  var perDay = {}, perWeek = {};
  rows.forEach(function (r) {
    if (!r[0]) return;
    var d = day(r[0]), src = r[1] || '(none)', k = d + '\t' + src, w = monday(r[0]);
    var a = perDay[k] = perDay[k] || { day: d, src: src, visits: 0, ids: {} };
    a.visits++; a.ids[r[2]] = 1;
    var b = perWeek[w] = perWeek[w] || { week: w, visits: 0, ids: {}, fresh: 0 };
    b.visits++; b.ids[r[2]] = 1; if (r[6] === 'yes') b.fresh++;
  });
  var n = function (o) { return Object.keys(o).length; };
  return {
    weeks: Object.keys(perWeek).sort().reverse().map(function (k) { var b = perWeek[k]; return [b.week, b.visits, n(b.ids), b.fresh]; }),
    days: Object.keys(perDay).sort().reverse().map(function (k) { var a = perDay[k]; return [a.day, a.src, a.visits, n(a.ids)]; })
  };
}
/** Writes the "Summary" tab: visits / unique browsers / new browsers per week on top, then visits per day and source. Newest first, days in UTC.
 *  A visit refreshes it by itself (visit_); Run ▶ weeklyVisits in the editor does it by hand. */
function weeklyVisits() {
  var v = tab_('Visits', VISIT_HEADERS).getDataRange().getValues().slice(1), r = summarize_(v), out = tab_('Summary');
  out.clear();
  var rows = [['Per week'], ['Week starting (Monday)', 'Visits', 'Unique browsers', 'New browsers']].concat(r.weeks, [[''], ['Per day and source'], ['Day', 'Source', 'Visits', 'Unique browsers']], r.days);
  var width = 4;
  out.getRange(1, 1, rows.length, width).setValues(rows.map(function (x) { var y = x.slice(); while (y.length < width) y.push(''); return y; }));
  return r;
}
function update_(row, res) {
  var sh = sheet_();
  sh.getRange(row, 12, 1, 2).setValues([[cell_(res.issue), cell_(res.file)]]);
}

// ---- deck .txt into the ManaBox folder (owner's Drive; the file name carries no path characters)
function saveDeck_(t) {
  var id = prop_('DRIVE_FOLDER_ID'); if (!id) return '';
  var name = (t.deck.file || 'Imported deck.txt').replace(/[\\/\u0000-\u001f]+/g, ' ').trim() || 'Imported deck.txt';
  var f = DriveApp.getFolderById(id).createFile(name, t.deck.text, MimeType.PLAIN_TEXT);
  return f.getUrl();
}

// ---- GitHub issue, in the shape the "Teach a card" issue form produces, so the hourly "Teach:" check reads it the same way.
function openIssue_(t) {
  var token = prop_('GITHUB_TOKEN'), repo = prop_('GITHUB_REPO'); if (!token || !repo) return '';
  var cache = CacheService.getScriptCache(), k = dupKey_(t);
  if (cache.get(k)) return 'duplicate';                                                        // the same cards were already sent in the last 6 hours
  var list = t.cards.slice(0, 8), more = t.cards.length - list.length;
  var title = 'Teach: ' + list.map(function (c) { return c.name; }).join(', ').slice(0, 120) + (more > 0 ? ' and ' + more + ' more' : '');
  var block = function (c) { return c.name + '\nhttps://scryfall.com/search?q=' + encodeURIComponent('!"' + c.name + '"') + '\n' + c.lines.map(function (l) { return '- ' + l; }).join('\n'); };
  var rep = t.source === 'report';                                                             // "Not working as intended" in the card viewer: a user REPORT of one card
  if (rep) block = function (c) { return c.name + '\nhttps://scryfall.com/search?q=' + encodeURIComponent('!"' + c.name + '"') + '\n' + (c.lines.map(function (l) { return '- ' + l; }).join('\n') || '- (the engine reads every line of this card)') + '\nMode: ' + (t.mode || 'unknown') + (t.note ? '\nNote: ' + t.note : ''); };
  var lead = rep ? 'USER REPORT (this card is not working as intended): re-test it in every mode first (Practice, Goldfish, Duel auto, Duel seated, Pod, Remote, per CLAUDE.md). If it works as printed, close this issue with a short note; otherwise fix it.\n\n' : '';
  var body = '### Cards and the lines the simulator does not understand yet\n\n' + lead + list.map(block).join('\n\n') +
             '\n\n### App version\n\n' + t.version + '\n\n_Sent from the app (' + t.kind + (t.deck ? ', deck: ' + t.deck.file : '') + ')._';
  var r = UrlFetchApp.fetch('https://api.github.com/repos/' + repo + '/issues', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
    payload: JSON.stringify({ title: title, body: body, labels: rep ? ['unlearned', 'reported'] : ['unlearned'] }) });
  if (r.getResponseCode() !== 201) return 'ERROR ' + r.getResponseCode();
  cache.put(k, '1', LIMITS.dupSeconds);
  return JSON.parse(r.getContentText()).html_url;
}

function notify_(t, res) {
  var to = prop_('NOTIFY_EMAIL'); if (!to) return;
  var names = t.cards.map(function (c) { return c.name; }).join(', ');
  MailApp.sendEmail(to, 'ICEYfish ticket (' + t.kind + '): ' + names.slice(0, 80),
    'Kind: ' + t.kind + '\nVersion: ' + t.version + '\nCards: ' + names + '\n' + (t.deck ? 'Deck: ' + t.deck.file + '\n' : '') +
    (res.issue ? 'GitHub: ' + res.issue + '\n' : '') + (res.file ? 'Drive: ' + res.file + '\n' : '') + '\nAll tickets: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl());
}

function prop_(k) { return PropertiesService.getScriptProperties().getProperty(k) || ''; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// ---- keep the Status column in step with GitHub (the owner, 2026-12-05). Run ▶ syncTicketStatus in the editor; installStatusSync() runs it hourly.
// A row marked "new" whose linked issue (column L) is closed as completed becomes "fixed". The test rows the ticket screen's own UI test filed
// (issue #392: made-up cards Ixtlan Glimmerstone, Quelmorph Tidebinder, Zzyrix Gloamweaver) become "test". Rows of other statuses are left alone.
var TEST_ISSUES = [392], TEST_CARDS = /Ixtlan Glimmerstone|Quelmorph Tidebinder|Zzyrix Gloamweaver/;
function syncTicketStatus() {
  var sh = sheet_(), data = sh.getDataRange().getValues(), token = prop_('GITHUB_TOKEN'), seen = {}, out = { fixed: 0, test: 0, open: 0, checked: 0, errors: 0 };
  for (var i = 1; i < data.length; i++) {
    var status = String(data[i][1]).trim(), cards = String(data[i][6]), link = String(data[i][11]);
    var m = /github\.com\/([^\/\s]+\/[^\/\s]+)\/issues\/(\d+)/.exec(link), num = m ? +m[2] : 0;
    if (status !== 'test' && (TEST_ISSUES.indexOf(num) >= 0 || TEST_CARDS.test(cards))) { sh.getRange(i + 1, 2).setValue('test'); out.test++; continue; }
    if (status !== 'new' || !m) continue;
    var key = m[1] + '#' + num;
    if (!(key in seen)) {
      var h = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }; if (token) h.Authorization = 'Bearer ' + token;
      try {
        var r = UrlFetchApp.fetch('https://api.github.com/repos/' + m[1] + '/issues/' + num, { headers: h, muteHttpExceptions: true });
        if (r.getResponseCode() !== 200) { out.errors++; seen[key] = null; } else { var j = JSON.parse(r.getContentText()); seen[key] = j.state === 'closed' && j.state_reason === 'completed'; out.checked++; }
      } catch (e) { out.errors++; seen[key] = null; }
    }
    if (seen[key] === true) { sh.getRange(i + 1, 2).setValue('fixed'); out.fixed++; } else if (seen[key] === false) out.open++;
  }
  return out;
}
/** Run once (Run ▶ installStatusSync) to keep the Sheet in step every hour. Running it again does not add a second trigger. */
function installStatusSync() {
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'syncTicketStatus'; });
  if (!has) ScriptApp.newTrigger('syncTicketStatus').timeBased().everyHours(1).create();
  return syncTicketStatus();
}

/** Run once from the editor (Run ▶ setup) to grant permissions and create the "Tickets" tab. */
function setup() {
  sheet_(); tab_('Visits', VISIT_HEADERS);
  prop_('DRIVE_FOLDER_ID') && DriveApp.getFolderById(prop_('DRIVE_FOLDER_ID')).getName();
  if (prop_('NOTIFY_EMAIL')) MailApp.getRemainingDailyQuota();
  UrlFetchApp.fetch('https://api.github.com/zen', { muteHttpExceptions: true });
}
