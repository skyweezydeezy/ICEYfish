// preview-set: import a new set's preview cards from Scryfall BEFORE release and probe them, so Teach work can be briefed in advance.
//
//   node tools/preview-set.js <SET> [--since YYYY-MM-DD] [--out DIR] [--no-write] [--report FILE] [--json FILE]
//
//   SET        Scryfall set code (next: nau, Nauctis, 5 Feb 2027)
//   --since    only cards Scryfall dates as previewed on/after this day (cards with no preview date are kept: Scryfall does not always set it)
//   --out      where the set file goes (default goldfish/static/data/sets); a dry run points it at a scratch folder
//   --no-write do not write the set file or index entry at all (report only)
//   --report   the Markdown report (default docs/coverage/PREVIEW-<SET>.md)
//
// What it writes (cards NOT yet in the app's data only; a card already filed under an earlier set is verdicted from that record and listed as "already in the app"):
//   <out>/<code>.json   { code, name, released_at, set_type, partial:true, preview:true, cards:[...] }, the same record format fetch-sets.js writes (Source.slim + cov)
//   <out>/index.json    an entry with preview:true. Nothing in the app (goldfish/static) reads data/sets, so a preview set never shows in deck search; tools read it via tools/engine/lib.js.
//   When the set releases, run `node tools/fetch-sets.js <code>` as usual: it rewrites the file with the whole set and drops the preview flag. docs/SETS.md is not touched here.
// Scryfall rules: User-Agent from tools/ua.js (ICEYfish-tools/1.0), Accept header, >= 100 ms between requests, back off on 429/5xx. (fetch-sets.js runs on require, so its helper is mirrored here.)
const fs = require('fs'), path = require('path');
const Source = require('../goldfish/static/source.js');
const { HEADERS: H } = require('./ua.js');
const ROOT = path.join(__dirname, '..');
const SETDIR = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const API = 'https://api.scryfall.com';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fileOf = code => (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(code) ? code + '_' : code) + '.json';

async function get(url, opts) {
  const f = (opts && opts.fetch) || fetch, wait = opts && opts.wait != null ? opts.wait : 110;
  for (let k = 0; k < 6; k++) {
    try {
      const r = await f(url, { headers: H });
      if (r.status === 429 || r.status >= 500) { await sleep(wait * 18 * (k + 1)); continue; }
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(url + ' -> ' + r.status);
      const j = await r.json(); await sleep(wait); return j;
    } catch (e) { if (/-> \d+$/.test(e.message)) throw e; await sleep(wait * 14 * (k + 1)); }
  }
  throw new Error('rate limited: ' + url);
}
// Scryfall cards of the set, tokens / art cards / emblems left out. since: keep cards previewed on or after that day.
async function fetchPreview(code, since, opts) {
  const meta = await get(`${API}/sets/${code}`, opts);
  if (!meta) throw new Error('unknown set code ' + code);
  const cards = []; let url = `${API}/cards/search?q=${encodeURIComponent(`e:${code} -t:token -t:emblem`)}&unique=cards&order=set&include_extras=true`;
  while (url) {
    const page = await get(url, opts); if (!page) break;
    for (const c of page.data) {
      if (['token', 'emblem', 'art_series'].includes(c.layout)) continue;
      const d = c.preview && c.preview.previewed_at;
      if (since && d && d < since) continue;
      cards.push(c);
    }
    url = page.has_more ? page.next_page : null;
  }
  return { meta, cards };
}
function coverage(G, card) {                                   // mirrors fetch-sets.js coverage()
  if (G.setTribe) G.setTribe('Merfolk');
  const lines = (G.analyze(card, ['W', 'U', 'B', 'R', 'G']).coverage || []);
  const unsupported = lines.filter(l => l.status === 'ignored').map(l => l.text), approx = lines.filter(l => l.status === 'partial').map(l => l.text);
  const opp = lines.filter(l => l.status === 'neutral' && l.tag === 'opp').length, solo = lines.filter(l => l.status === 'neutral' && l.tag !== 'opp').length;
  const status = !lines.length ? 'full' : unsupported.length ? (unsupported.length === lines.length ? 'none' : 'partial') : approx.length ? 'approx' : 'full';
  return { status, lines: lines.length, unsupported, approx, opp, solo };
}
function slimCard(c) { const s = Source.slim(c); delete s.images; s.rarity = c.rarity; return s; }

// mechanic key for grouping: the card's first keyword, else a type or a text pattern
const PATTERNS = [[/\bSaga\b/, 'Saga'], [/\bVehicle\b/, 'Vehicle'], [/\bEquipment\b/, 'Equipment'], [/\bPlaneswalker\b/, 'Planeswalker'], [/\bBattle\b/, 'Battle'], [/\bAura\b/, 'Aura'], [/\bClass\b/, 'Class'], [/\bRoom\b/, 'Room']];
function mechanicOf(card) {
  const kw = (card.keywords || []).filter(k => !/^(Flying|Trample|Haste|Vigilance|Lifelink|Deathtouch|Reach|Menace|First strike|Double strike|Flash|Defender|Hexproof|Indestructible|Ward)$/.test(k));
  if (kw.length) return kw[0];
  const tl = card.full_type_line || card.type_line || '';
  for (const [re, n] of PATTERNS) if (re.test(tl)) return n;
  const t = (card.oracle_text || '').toLowerCase();
  for (const [re, n] of [[/\bsurveil\b/, 'Surveil'], [/\bscry\b/, 'Scry'], [/\bcounter target\b/, 'Counterspell'], [/\bcreate\b.*\btoken\b/, 'Token maker'], [/\bsearch your library\b/, 'Tutor / fetch'], [/\bdraw\b/, 'Card draw'], [/\bdamage\b/, 'Damage'], [/\bdestroy\b|\bexile target\b/, 'Removal'], [/\bwhenever\b|\bat the beginning\b/, 'Triggers'], [/\{t\}: add\b/i, 'Mana']]) if (re.test(t)) return n;
  return 'Other';
}
const slug = s => String(s).replace(/[|`*_<>\[\]\n]/g, ' ').replace(/\s+/g, ' ').trim();
// report: per card ok / real gaps, grouped by mechanic, then proposed round areas (about 10 cards each, gap cards first)
function toReport(code, meta, res, info, opts) {
  opts = opts || {}; const by = new Map(res.cards.map(c => [c.name, c]));
  const rows = info.map(i => Object.assign({}, i, { v: by.get(i.name) || null, mech: mechanicOf(i.card) }));
  const c = res.counts, o = [`# Preview probe: ${meta.name} (${code.toUpperCase()})`, '',
    `Released ${meta.released_at || 'unknown'}; Scryfall lists ${meta.card_count == null ? '?' : meta.card_count} cards, ${rows.length} imported${opts.since ? ` (previewed since ${opts.since})` : ''}. ${opts.dry ? '**Report only: no set data was written.** ' : ''}Generated by \`node tools/preview-set.js ${code}\` on ${opts.date || new Date().toISOString().slice(0, 10)}.`, '',
    `Verdicts (tools/engine/card-verdicts.js: each card cast and played once on the probe board): ${['ok', 'gap', 'unmeasured', 'not-found'].filter(k => c[k]).map(k => c[k] + ' ' + k).join(', ') || 'none'}.`, '',
    '"ok" means each line applied once, not that every mode was verified: every card Teach later makes still goes through the every-mode card check.', ''];
  const groups = new Map(); rows.forEach(r => { if (!groups.has(r.mech)) groups.set(r.mech, []); groups.get(r.mech).push(r); });
  const order = [...groups.keys()].sort((a, b) => groups.get(b).filter(r => r.v && r.v.status === 'gap').length - groups.get(a).filter(r => r.v && r.v.status === 'gap').length || groups.get(b).length - groups.get(a).length || a.localeCompare(b));
  o.push('## By mechanic', '');
  for (const g of order) {
    o.push(`### ${slug(g)} (${groups.get(g).length})`, '');
    for (const r of groups.get(g)) {
      const st = r.v ? r.v.status : 'not-found', tag = r.existing ? ' [already in the app]' : '';
      o.push(`- **${slug(r.name)}** (${r.card.rarity || '?'}): ${{ ok: 'every line ok', gap: 'REAL GAPS', unmeasured: 'no line failed, some not exercised', 'not-found': 'not found' }[st]}${tag}`);
      if (r.v && st !== 'ok') for (const l of r.v.lines) if (st === 'gap' ? ['SILENT', 'ERROR', 'PLAY-PERMISSION', 'IGNORED', 'UNREAD', 'PARTIAL', 'HANG'].includes(l.verdict) : !/^(EXECUTED|STATIC|MANA)/.test(l.verdict)) o.push(`  - ${l.verdict}: ${String(l.line).replace(/[|\n]/g, ' ').slice(0, 160)}${l.why ? ` (${String(l.why).replace(/[|\n]/g, ' ').slice(0, 100)})` : ''}`);
    }
    o.push('');
  }
  const todo = rows.filter(r => r.v && (r.v.status === 'gap' || r.v.status === 'unmeasured')).sort((a, b) => (a.v.status === 'gap' ? 0 : 1) - (b.v.status === 'gap' ? 0 : 1) || a.mech.localeCompare(b.mech) || a.name.localeCompare(b.name));
  o.push('## Proposed round areas', '');
  if (!todo.length) o.push('No card needs work from this probe: re-test the "ok" cards in the app once and ship.', '');
  else {
    const gap = todo.filter(r => r.v.status === 'gap'), um = todo.filter(r => r.v.status === 'unmeasured');
    for (let i = 0; i < gap.length; i += 10) o.push(`- **Area ${i / 10 + 1}** (real gaps, one Sonnet session, every-mode check): ${gap.slice(i, i + 10).map(r => slug(r.name) + ' [' + r.mech + ']').join('; ')}`);
    if (um.length) o.push(`- **Re-test list** (not exercised, no session unless the re-test shows a wrong result): ${um.map(r => slug(r.name)).join('; ')}`);
    o.push('');
  }
  o.push('## Process (for MAIN)', '',
    'Cadence: once a week during preview season (spoilers start about 4 weeks before release; weekly runs pick up new cards with `--since <last run>`), and once more the day before release. Who runs it: MAIN starts one Haiku session (low effort) that runs `node tools/preview-set.js <SET> --since <last run>`, commits the set file and this report on its own branch and reports; real gaps go to the next round as areas (this file\'s "Proposed round areas"). Review the report before briefing: spoiled cards can change at release, and a card Scryfall later errata\'d is re-probed by the next run. At release, `node tools/fetch-sets.js <code>` replaces the preview file with the whole set.', '');
  return o.join('\n');
}

async function main(argv, opts) {
  opts = opts || {}; const a = argv.slice(), arg = k => { const i = a.indexOf(k); return i < 0 ? null : a[i + 1]; };
  const skip = new Set(['--since', '--out', '--report', '--json']), code = (a.find((x, i) => !x.startsWith('--') && !skip.has(a[i - 1])) || '').toLowerCase();
  if (!code) throw new Error('usage: node tools/preview-set.js <SET> [--since YYYY-MM-DD] [--out DIR] [--no-write] [--report FILE] [--json FILE]');
  const since = arg('--since'), out = arg('--out') || SETDIR, dry = a.includes('--no-write') || !!arg('--out') && path.resolve(out) !== path.resolve(SETDIR);
  const { meta, cards } = await fetchPreview(code, since, opts);
  const L = opts.lib || require('./engine/lib.js'), P = opts.probe || require('./engine/oracle-probe.js'), V = require('./engine/card-verdicts.js'), G = P.G;
  const known = L.db().byName, info = [], fresh = [];
  for (const sc of cards) {
    const rec = slimCard(sc), existing = known.has(sc.name) || known.has(String(sc.name).split(' // ')[0]);
    if (!existing) { rec.cov = coverage(G, rec); fresh.push(rec); }
    info.push({ name: sc.name, card: existing ? (known.get(sc.name) || known.get(sc.name.split(' // ')[0])) : rec, existing });
  }
  // verdicts: the new records join the database the probe reads (in memory only)
  const byName = new Map(known), all = L.db().all.slice();
  fresh.forEach(c => { byName.set(c.name, c); byName.set(c.name.split(' // ')[0], c); all.push(c); });
  const result = V.verdictsFor(info.map(i => i.name), Object.assign({}, opts, { lib: Object.assign({}, L, { db: () => ({ byName, all }) }) }));
  const date = opts.date || new Date().toISOString().slice(0, 10);
  const md = toReport(code, meta, result, info, { since, dry, date });
  if (!a.includes('--no-write')) {
    fs.mkdirSync(out, { recursive: true });
    const file = path.join(out, fileOf(code)); let prev = null; try { prev = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { /* new */ }
    const merged = (prev && prev.cards ? prev.cards.filter(c => !fresh.some(f => f.name === c.name)) : []).concat(fresh);
    merged.sort((x, y) => String(x.cn).localeCompare(String(y.cn), undefined, { numeric: true }));
    const set = { code, name: meta.name, released_at: meta.released_at, set_type: meta.set_type, icon: meta.icon_svg_uri || null, scryfall_card_count: meta.card_count, partial: true, preview: true, cards: merged };
    fs.writeFileSync(file, JSON.stringify(set));
    const ip = path.join(out, 'index.json');
    if (fs.existsSync(ip)) {
      const idx = JSON.parse(fs.readFileSync(ip, 'utf8')), e = { code, name: meta.name, released_at: meta.released_at, set_type: meta.set_type, icon: meta.icon_svg_uri || null, partial: true, preview: true, cards: merged.length, originals: merged.length, reprints: 0, missing: 0, coverage: { full: 0, approx: 0, partial: 0, none: 0 } };
      merged.forEach(c => { e.coverage[c.cov.status]++; });
      const i = idx.sets.findIndex(s => s.code === code); if (i >= 0) idx.sets[i] = e; else idx.sets.push(e);
      idx.sets.sort((x, y) => x.name.localeCompare(y.name)); fs.writeFileSync(ip, JSON.stringify(idx, null, 1));
    }
  }
  const rp = arg('--report') || path.join(ROOT, 'docs', 'coverage', `PREVIEW-${code.toUpperCase()}.md`);
  fs.mkdirSync(path.dirname(rp), { recursive: true }); fs.writeFileSync(rp, md);
  if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify({ set: meta.name, code, counts: result.counts, cards: result.cards }, null, 1));
  return { code, meta, imported: cards.length, fresh: fresh.length, result, md, report: rp };
}
module.exports = { fetchPreview, mechanicOf, toReport, main, get };
if (require.main === module) {
  if (!process.env.NODE_USE_ENV_PROXY && process.env.HTTPS_PROXY) process.env.NODE_USE_ENV_PROXY = '1';
  main(process.argv.slice(2)).then(r => console.log(`${r.code}: ${r.imported} cards (${r.fresh} new to the app); ${JSON.stringify(r.result.counts)}; report ${r.report}`)).catch(e => { console.error(e.message); process.exit(1); });
}
