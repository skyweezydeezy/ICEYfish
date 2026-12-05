// R15-06: tools/preview-set.js (import a set's preview cards from Scryfall, probe them, write docs/coverage/PREVIEW-<SET>.md).
// Scryfall is MOCKED: global fetch is replaced by a router that serves tests/fixtures/preview-set-scryfall.json (7 real Nauctis cards + 3 invented ones)
// and aborts (throws, and is recorded) any request to another URL. Nothing is written outside a scratch folder.
const fs = require('fs'), os = require('os'), path = require('path');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); if (process.env.VERBOSE || !ok) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'preview-set-scryfall.json'), 'utf8'));
const stray = [], seen = [];
const respond = (j, status) => ({ status: status || 200, ok: (status || 200) < 300, json: async () => j });
const mkFetch = cards => async (url, o) => {
  const u = String(url); seen.push({ u, ua: o && o.headers && o.headers['User-Agent'] });
  if (u === 'https://api.scryfall.com/sets/nau') return respond(FX.set);
  if (u === 'https://api.scryfall.com/sets/zzz') return respond({}, 404);
  if (u.startsWith('https://api.scryfall.com/cards/search?') && decodeURIComponent(u).includes('e:nau')) return respond({ object: 'list', has_more: false, data: cards });
  stray.push(u); throw new Error('request blocked in this test: ' + u);
};
global.fetch = async u => { stray.push(String(u)); throw new Error('unmocked fetch: ' + u); };           // nothing passes except through opts.fetch below
const P = require('../../tools/preview-set.js');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'r15-06-')); const setDir = path.join(tmp, 'sets'); fs.mkdirSync(setDir);
{ const ix = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets', 'index.json'), 'utf8')); ix.sets = ix.sets.filter(s => s.code !== 'nau'); fs.writeFileSync(path.join(setDir, 'index.json'), JSON.stringify(ix)); }          // the repo now holds the real Nauctis preview (v375): the scratch copy starts without it
const mapi = require('../../tools/engine/lib.js');
// the fixture uses the real Nauctis cards; hide the repo's own nau records so the run sees them as new, as on the day before they were committed
const libNoNau = Object.assign({}, mapi, { db() { const d = mapi.db(); return { byName: new Map([...d.byName].filter(([, c]) => c.set !== 'nau')), all: d.all.filter(c => c.set !== 'nau') }; } });
const repoSet = path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets', 'nau.json'), repoSetBefore = fs.existsSync(repoSet) ? fs.readFileSync(repoSet, 'utf8') : null;

(async () => {
  // fixture: a Lightning Bolt reprint (already in the app) and two cards with preview dates
  const cards = JSON.parse(JSON.stringify(FX.cards));
  { const tc = cards.find(c => /^Tecton/.test(c.name)); if (tc) { tc.oracle_text = tc.oracle_text.replace(/Whenever you sacrifice another permanent, draw a card\./, 'Whenever you sacrifice another permanent, draw three cards and then chant.'); } }          // TEACH-454: the real Tecton is taught now; the fixture Tecton gets a sacrifice line the engine will never read, so this check stays independent of what is taught
  const bolt = { object: 'card', id: '00000000-0000-4000-8000-000000000999', name: 'Lightning Bolt', layout: 'normal', rarity: 'common', mana_cost: '{R}', cmc: 1, type_line: 'Instant', oracle_text: 'Lightning Bolt deals 3 damage to any target.', colors: ['R'], color_identity: ['R'], keywords: [], legalities: { commander: 'legal' }, set: 'nau', collector_number: '950', reprint: false, released_at: '2027-02-05' };
  cards.push(bolt); cards.find(c => c.name === 'Preview Bolt').preview = { previewed_at: '2026-11-01' }; cards.find(c => c.name === 'Preview Sage').preview = { previewed_at: '2026-12-01' };
  const opts = { fetch: mkFetch(cards), wait: 0, date: '2026-12-05', lib: libNoNau };

  // ---- fetch + --since
  const all = await P.fetchPreview('nau', null, opts);
  check('fetch: all 11 cards, set meta read', all.cards.length === 11 && all.meta.name === FX.set.name, all.cards.length);
  const since = await P.fetchPreview('nau', '2026-11-15', opts);
  check('--since drops a card previewed before the day, keeps later and undated cards', since.cards.length === 10 && !since.cards.some(c => c.name === 'Preview Bolt') && since.cards.some(c => c.name === 'Preview Sage'), since.cards.length);
  check('fetch: tokens, emblems and art cards are skipped', (await P.fetchPreview('nau', null, { fetch: mkFetch(cards.concat([{ name: 'Fish', layout: 'token' }, { name: 'Emblem', layout: 'emblem' }, { name: 'Art', layout: 'art_series' }])), wait: 0 })).cards.length === 11);
  check('fetch: unknown set code throws', await P.fetchPreview('zzz', null, opts).then(() => false, e => /unknown set code/.test(e.message)));
  check('requests: only api.scryfall.com, every one with the ICEYfish User-Agent', seen.length > 0 && seen.every(s => /^https:\/\/api\.scryfall\.com\//.test(s.u) && s.ua === 'ICEYfish-tools/1.0'), JSON.stringify(seen[0]));

  // ---- the whole run, into a scratch folder
  const rp = path.join(tmp, 'PREVIEW-NAU.md'), jp = path.join(tmp, 'v.json');
  const r = await P.main(['nau', '--out', setDir, '--report', rp, '--json', jp], opts);
  const by = n => r.result.cards.find(c => c.name === n);
  check('run: 11 imported, 10 new to the app (the Bolt reprint is already known)', r.imported === 11 && r.fresh === 10, r.imported + '/' + r.fresh);
  check('verdict: Preview Bolt ok', by('Preview Bolt') && by('Preview Bolt').status === 'ok', by('Preview Bolt') && by('Preview Bolt').status);
  check('verdict: Preview Bear (vanilla) ok', by('Preview Bear') && by('Preview Bear').status === 'ok');
  check('verdict: Lightning Bolt verdicted from the app\'s own record, ok', by('Lightning Bolt') && by('Lightning Bolt').status === 'ok');
  check('verdict: Tecton, a gap with an IGNORED sacrifice-draw line', r.result.cards.some(c => /^Tecton/.test(c.name || '') && c.status === 'gap' && c.lines.some(l => l.verdict === 'IGNORED' && /sacrifice/.test(l.line))));
  check('verdict: counts add up to the cards probed', Object.values(r.result.counts).reduce((a, b) => a + b, 0) === r.result.cards.length && r.result.counts.gap >= 3, JSON.stringify(r.result.counts));
  const md = fs.readFileSync(rp, 'utf8');
  check('report: written at --report, headed with the set', /^# Preview probe: Nauctis/.test(md) && /\(NAU\)/.test(md));
  check('report: a "By mechanic" section grouping cards, gap cards marked REAL GAPS', /## By mechanic/.test(md) && /### Descend/.test(md) && /REAL GAPS/.test(md));
  check('report: ok cards listed as every line ok, existing card tagged', /\*\*Preview Bolt\*\* \(common\): every line ok/.test(md) && /Lightning Bolt\*\* \(common\): every line ok \[already in the app\]/.test(md));
  check('report: proposed round areas list the gap cards, process paragraph present', /## Proposed round areas/.test(md) && /\*\*Area 1\*\*/.test(md) && /## Process \(for MAIN\)/.test(md) && /weekly|once a week/.test(md));
  check('report: no raw @ or pipe from card text, report-only flag says so', !/@\w/.test(md) && /Report only: no set data was written/.test(md));
  check('--json written with counts and per-card lines', (() => { const j = JSON.parse(fs.readFileSync(jp, 'utf8')); return j.code === 'nau' && j.cards.length === r.result.cards.length && j.counts.gap === r.result.counts.gap; })());

  // ---- what was written
  const set = JSON.parse(fs.readFileSync(path.join(setDir, 'nau.json'), 'utf8')), idx = JSON.parse(fs.readFileSync(path.join(setDir, 'index.json'), 'utf8'));
  check('set file: preview and partial flags, future release date, the 10 new cards only', set.preview === true && set.partial === true && set.released_at === FX.set.released_at && set.cards.length === 10 && !set.cards.some(c => c.name === 'Lightning Bolt'), set.cards.length);
  check('set file: each record has the engine coverage report (cov.status)', set.cards.every(c => c.cov && ['full', 'approx', 'partial', 'none'].includes(c.cov.status)));
  check('set file: records are fetch-sets.js format (no images, rarity kept, set + cn)', set.cards.every(c => !c.images && c.rarity && c.set === 'nau' && c.cn));
  const ie = idx.sets.find(s => s.code === 'nau');
  check('index.json: entry with preview:true and the card count; other sets untouched', ie && ie.preview === true && ie.cards === 10 && idx.sets.length === JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'sets', 'index.json'), 'utf8')).sets.filter(s => s.code !== 'nau').length + 1);
  check('the repo\'s own nau.json is untouched by a run with --out', (fs.existsSync(repoSet) ? fs.readFileSync(repoSet, 'utf8') : null) === repoSetBefore);
  check('a second run replaces the entries (no duplicates)', (await P.main(['nau', '--out', setDir, '--report', rp], opts), JSON.parse(fs.readFileSync(path.join(setDir, 'nau.json'), 'utf8')).cards.length === 10));

  // ---- helpers
  check('mechanicOf: keyword, type, text pattern, fallback', P.mechanicOf({ keywords: ['Descend'] }) === 'Descend' && P.mechanicOf({ keywords: ['Flying'], type_line: 'Legendary Artifact — Vehicle' }) === 'Vehicle' && P.mechanicOf({ keywords: [], oracle_text: 'Scry 2.' }) === 'Scry' && P.mechanicOf({ keywords: [], oracle_text: '', type_line: 'Creature' }) === 'Other');
  check('usage: no set code is an error', await P.main([], opts).then(() => false, e => /usage/.test(e.message)));
  check('no request left the mocked router', stray.length === 0, stray.join(' '));
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`r15-06: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL  crashed: ' + (e && e.stack || e)); process.exit(1); });
