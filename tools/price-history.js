#!/usr/bin/env node
// Price history for the app: one entry a day of the cheapest Mana Pool price (any printing) for every card in the built-in decks and the
// EDHREC top 5000 (goldfish/static/data/top-cards.json). Written only by the deploy (docs/agents/PRICE-HIST.md).
//
// Files in <history-dir> (the data branch "price-history", copied into the published prices/ folder):
//   history-meta.json   {v:1, shards:16, dates:["2026-12-05", ...]}      the recorded days, oldest first (one entry per day)
//   history-0.json ... history-f.json   {v:1, cards:{"sol ring":[c0, gap, delta, gap, delta, ...], ...}}
//     a card is the price in cents on dates[0] (0 = not for sale), then one (gap, delta) pair per CHANGE: the price moves by
//     delta cents gap days (recorded days, not calendar days) after the previous change. Unchanged days cost nothing.
//     Cards are keyed by lower-case front-face name and sit in shard fnv1a(name) % 16, so the app loads only the shards its deck needs.
// Prices over $10 are kept to three significant digits ($123.45 is stored as $123.00), which keeps day-to-day noise out of the file.
// A second run on the same date replaces that day; days older than KEEP_DAYS before the newest day are dropped.
// Usage: node tools/price-history.js <manapool-names.json> <history-dir> [--date YYYY-MM-DD]
const fs = require('fs'), path = require('path');

const SHARDS = 16, KEEP_DAYS = 366;          // 366 days = today plus 365 before it
const fnv = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; };
const shardOf = name => fnv(name) % SHARDS;
const frontFace = n => String(n).toLowerCase().split(' // ')[0].trim();
// three significant digits above $10
const quant = c => { if (!(c > 0)) return 0; c = Math.round(c); if (c < 1000) return c; const p = Math.pow(10, String(c).length - 3); return Math.round(c / p) * p; };

// the cards worth tracking: the built-in decks (decks/*.txt, "1 Sol Ring (C21) 263" lines) and the top-cards list
function trackedNames(staticDir) {
  const set = new Set();
  const dd = path.join(staticDir, 'decks');
  for (const f of fs.existsSync(dd) ? fs.readdirSync(dd) : []) {
    if (!f.endsWith('.txt')) continue;
    for (const line of fs.readFileSync(path.join(dd, f), 'utf8').split(/\r?\n/)) {
      const m = /^\s*\d+x?\s+(.+?)(?:\s+\([A-Za-z0-9]+\)\s*\S*)?\s*$/.exec(line);
      if (m && !/^\/\//.test(line)) set.add(frontFace(m[1]));
    }
  }
  try { for (const c of JSON.parse(fs.readFileSync(path.join(staticDir, 'data', 'top-cards.json'), 'utf8')).cards || []) if (c && c.name) set.add(frontFace(c.name)); } catch (e) { /* no list: the decks alone */ }
  return set;
}

// ---- reading and writing the files ----
function readHistory(dir) {
  const h = { dates: [], cards: new Map() };          // cards: name -> dense array of cents, one per date
  let meta; try { meta = JSON.parse(fs.readFileSync(path.join(dir, 'history-meta.json'), 'utf8')); } catch (e) { return h; }
  if (!meta || meta.v !== 1 || !Array.isArray(meta.dates)) return h;
  h.dates = meta.dates.slice();
  const n = h.dates.length;
  for (let s = 0; s < SHARDS; s++) {
    let doc; try { doc = JSON.parse(fs.readFileSync(path.join(dir, 'history-' + s.toString(16) + '.json'), 'utf8')); } catch (e) { continue; }
    for (const [name, enc] of Object.entries(doc.cards || {})) h.cards.set(name, decode(enc, n));
  }
  return h;
}
function decode(enc, n) {
  const v = new Array(n); let cur = enc[0] || 0, pos = 0;
  for (let i = 1; i < enc.length; i += 2) { const at = pos + enc[i]; for (; pos < at && pos < n; pos++) v[pos] = cur; cur += enc[i + 1]; }
  for (; pos < n; pos++) v[pos] = cur;
  return v;
}
function encode(v) {
  const enc = [v[0] || 0]; let last = 0;
  for (let i = 1; i < v.length; i++) if (v[i] !== v[i - 1]) { enc.push(i - last, v[i] - v[i - 1]); last = i; }
  return enc;
}
function writeHistory(dir, h) {
  fs.mkdirSync(dir, { recursive: true });
  const shards = Array.from({ length: SHARDS }, () => ({}));
  for (const [name, v] of [...h.cards].sort((a, b) => (a[0] < b[0] ? -1 : 1))) if (v.some(x => x > 0)) shards[shardOf(name)][name] = encode(v);
  shards.forEach((cards, s) => fs.writeFileSync(path.join(dir, 'history-' + s.toString(16) + '.json'), JSON.stringify({ v: 1, cards })));
  fs.writeFileSync(path.join(dir, 'history-meta.json'), JSON.stringify({ v: 1, shards: SHARDS, dates: h.dates }));
}

// ---- one day's entry ----
// today: {name: cents} for the tracked cards (already cut down to front-face names); date: 'YYYY-MM-DD'
function addDay(h, date, today, tracked) {
  let i = h.dates.indexOf(date);
  if (i < 0) {
    if (h.dates.length && date < h.dates[h.dates.length - 1]) throw new Error('date ' + date + ' is older than the newest entry ' + h.dates[h.dates.length - 1]);
    h.dates.push(date); i = h.dates.length - 1; for (const v of h.cards.values()) v.push(0);
  }                                                 // (the same day again falls through and replaces that entry)
  const n = h.dates.length;
  for (const name of tracked) {
    const c = quant(today[name]);
    if (!h.cards.has(name)) { if (!c) continue; h.cards.set(name, new Array(n).fill(0)); }
    h.cards.get(name)[i] = c;
  }
  for (const [name, v] of h.cards) if (!tracked.has(name)) v[i] = 0;          // no longer tracked: no price today (the app shows "no history")
  // trim: keep the newest KEEP_DAYS calendar days
  const newest = Date.parse(h.dates[h.dates.length - 1] + 'T00:00:00Z');
  let cut = 0; while (cut < h.dates.length - 1 && (newest - Date.parse(h.dates[cut] + 'T00:00:00Z')) / 864e5 >= KEEP_DAYS) cut++;
  if (cut) { h.dates = h.dates.slice(cut); for (const [name, v] of h.cards) { const w = v.slice(cut); if (w.some(x => x > 0)) h.cards.set(name, w); else h.cards.delete(name); } }
  return h;
}

function run(namesFile, histDir, staticDir, date) {
  const doc = JSON.parse(fs.readFileSync(namesFile, 'utf8'));
  const cents = doc && doc.cents;
  if (!cents || Object.keys(cents).length < 10000) throw new Error('prices file has too few cards; history not changed');
  const tracked = trackedNames(staticDir);
  const today = {};
  for (const name of tracked) { const c = cents[name]; if (c > 0) today[name] = c; }
  const h = readHistory(histDir);
  addDay(h, date, today, tracked);
  writeHistory(histDir, h);
  return { dates: h.dates.length, cards: h.cards.size, tracked: tracked.size, priced: Object.keys(today).length };
}

module.exports = { SHARDS, KEEP_DAYS, fnv, shardOf, frontFace, quant, trackedNames, readHistory, writeHistory, addDay, encode, decode, run };

if (require.main === module) {
  const a = process.argv.slice(2), di = a.indexOf('--date');
  const date = di >= 0 ? a[di + 1] : new Date().toISOString().slice(0, 10);
  const pos = a.filter((x, i) => !x.startsWith('--') && (di < 0 || i !== di + 1));          // without --date, di + 1 is 0: it used to drop the names file (v368 deploy)
  if (pos.length < 2 || !/^\d{4}-\d\d-\d\d$/.test(date)) { console.error('usage: node tools/price-history.js <manapool-names.json> <history-dir> [--date YYYY-MM-DD]'); process.exit(2); }
  try {
    const r = run(pos[0], pos[1], path.join(__dirname, '..', 'goldfish', 'static'), date);
    console.log(`Price history ${date}: ${r.dates} day(s), ${r.cards} cards with a price (${r.priced} of ${r.tracked} tracked cards listed today)`);
  } catch (e) { console.error(e.message); process.exit(1); }
}
