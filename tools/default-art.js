// Default art table (ART-PRICE, owner 2026-12-06: "change default art for cards to most expensive non foil in the past 15 years";
// "if card is older use orignal art"). Builds goldfish/static/data/default-art.json: for every card NAME, the printing a decklist line
// with no "(SET) number" shows.
//   rule 1: the paper printing released in the last 15 years (released_at >= build date minus 15 years) with the highest non-foil
//           USD price (prices.usd); ties go to the newest printing, then the lowest collector number.
//   rule 2: a card with no such printing (all its paper printings are older than the window, or none in the window has a USD price)
//           uses its ORIGINAL printing: the earliest paper printing by released_at, ties to the lowest collector number.
//   a card with no paper printing at all is left out, so the old name lookup (Scryfall's own default) still answers for it.
// Skipped printings: digital-only, oversized, art series / token / emblem layouts, non-English, and printings that are not tournament-legal
// paper cards (set_type memorabilia: 30th Anniversary, Collectors' Edition, World Championship decks...; gold or silver borders).
// Secret Lair, The List and promos stay (the owner asked for the most expensive).
//
//   node tools/default-art.js                       download Scryfall's "default_cards" bulk file and rebuild the table
//   node tools/default-art.js --in file.jsonl[.gz]  build from a local bulk file (tests, offline)
//   node tools/default-art.js --today 2026-12-06    the build date (the 15-year window ends here); default: today
//   node tools/default-art.js --out path.json       write somewhere else
// A two-faced card is listed under its full name only; source.js also answers to its front name (built when the table loads).
// File shape: {"v":1,"built":"2026-12-06","since":"2011-12-06","n":<cards>,"c":{"<lowercase name>":"<set>/<collector number>", ...}}.
const fs = require('fs'), path = require('path'), zlib = require('zlib'), readline = require('readline'), { Readable } = require('stream');
const { HEADERS } = require('./ua.js');
const OUT = path.join(__dirname, '..', 'goldfish', 'static', 'data', 'default-art.json');
const SKIP_LAYOUT = new Set(['art_series', 'token', 'double_faced_token', 'emblem']);

const norm = s => String(s || '').trim().toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, ' ');
const cnNum = cn => { const m = /\d+/.exec(String(cn)); return m ? +m[0] : 1e9; };
const sinceOf = today => { const d = new Date(today + 'T00:00:00Z'); d.setUTCFullYear(d.getUTCFullYear() - 15); return d.toISOString().slice(0, 10); };

function eligible(c) {
  return c && c.object === 'card' && c.lang === 'en' && !c.digital && !c.oversized && !SKIP_LAYOUT.has(c.layout) && c.set_type !== 'memorabilia' && c.border_color !== 'gold' && c.border_color !== 'silver' &&
    Array.isArray(c.games) && c.games.includes('paper') && c.released_at && c.set && c.collector_number;
}
const usd = c => { const p = parseFloat(c.prices && c.prices.usd); return Number.isFinite(p) ? p : null; };
// a before b? (the order inside one rule)
const newer = (a, b) => a.released_at !== b.released_at ? a.released_at > b.released_at : cnNum(a.collector_number) < cnNum(b.collector_number);
const older = (a, b) => a.released_at !== b.released_at ? a.released_at < b.released_at : cnNum(a.collector_number) < cnNum(b.collector_number);

// cards: iterable of Scryfall card objects. Returns the table object.
function build(cards, today) {
  const since = sinceOf(today), best = new Map(), orig = new Map();
  for (const c of cards) {
    if (!eligible(c)) continue;
    const k = norm(c.name), rec = { released_at: c.released_at, collector_number: String(c.collector_number), set: c.set, p: usd(c) };
    const o = orig.get(k); if (!o || older(rec, o)) orig.set(k, rec);
    if (rec.released_at >= since && rec.released_at <= today && rec.p != null) {
      const b = best.get(k);
      if (!b || rec.p > b.p || (rec.p === b.p && newer(rec, b))) best.set(k, rec);
    }
  }
  const c = {};
  for (const [k, o] of [...orig].sort((x, y) => x[0] < y[0] ? -1 : 1)) { const r = best.get(k) || o; c[k] = r.set + '/' + r.collector_number; }
  return { v: 1, built: today, since, n: Object.keys(c).length, c };
}

async function* linesOf(file) {
  let s = file === '-' ? process.stdin : fs.createReadStream(file);
  if (/\.gz$/.test(file)) s = s.pipe(zlib.createGunzip());
  for await (const l of readline.createInterface({ input: s, crlfDelay: Infinity })) if (l.trim()) yield l;
}
async function* cardsOf(file) {
  const first = await (async () => { for await (const l of linesOf(file)) return l; })();
  if (first && first.trim()[0] === '[') {                       // one big JSON array instead of JSON lines
    const buf = /\.gz$/.test(file) ? zlib.gunzipSync(fs.readFileSync(file)) : fs.readFileSync(file);
    yield* JSON.parse(buf.toString('utf8')); return;
  }
  for await (const l of linesOf(file)) yield JSON.parse(l);
}
async function download(tmp) {
  const list = await (await fetch('https://api.scryfall.com/bulk-data', { headers: HEADERS })).json();
  const e = list.data.find(d => d.type === 'default_cards'); if (!e) throw new Error('no default_cards in the bulk-data list');
  const url = e.jsonl_download_uri || e.download_uri; console.log('downloading ' + url);
  const r = await fetch(url, { headers: HEADERS }); if (!r.ok) throw new Error('bulk download failed: HTTP ' + r.status);
  await new Promise((res, rej) => Readable.fromWeb(r.body).pipe(fs.createWriteStream(tmp)).on('finish', res).on('error', rej));
  return url;
}

async function main() {
  const a = process.argv.slice(2), opt = n => { const i = a.indexOf(n); return i < 0 ? null : a[i + 1]; };
  const today = opt('--today') || new Date().toISOString().slice(0, 10), out = opt('--out') || OUT;
  let file = opt('--in'), tmp = null;
  if (!file) { tmp = path.join(require('os').tmpdir(), 'iceyfish-default-cards.jsonl.gz'); await download(tmp); file = tmp; }
  const all = []; for await (const c of cardsOf(file)) if (eligible(c)) all.push({ object: c.object, lang: c.lang, name: c.name, layout: c.layout, set_type: c.set_type, border_color: c.border_color, games: c.games, released_at: c.released_at, set: c.set, collector_number: c.collector_number, prices: { usd: c.prices && c.prices.usd } });
  const t = build(all, today);
  if (t.n < 20000 && !opt('--in')) throw new Error('only ' + t.n + ' cards: the bulk file looks wrong, table not written');
  const text = JSON.stringify(t).replace(/,"/g, ',\n"');                  // one card per line: a weekly rebuild diffs line by line
  fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, text + '\n');
  console.log(`wrote ${out}: ${t.n} names, ${(text.length / 1024).toFixed(0)} KB, window ${t.since}..${t.built}`);
  if (tmp) fs.unlinkSync(tmp);
}
if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
module.exports = { build, sinceOf, eligible };
