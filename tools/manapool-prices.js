#!/usr/bin/env node
// Mana Pool prices for the app, from Mana Pool's public singles export (https://manapool.com/api/v1/prices/singles, no key).
// The deploy downloads the export (about 70 MB) and runs this to write two small files into the published copy only:
//   prices/manapool-names.json   {asOf, cents: {"sol ring": 99, ...}}         the cheapest copy of each card, any printing
//   prices/manapool-prints.json  {asOf, cents: {"c21/263": 120, ...}}         the cheapest copy of each printing (set/number)
// Prices are in cents and are what a buyer pays: the lowest listing plus Mana Pool's buyer fee. Names are lower case; a
// double-faced card is listed under its full name and its front face.
// Usage: node tools/manapool-prices.js <export.json> <out-dir>
const fs = require('fs'), path = require('path');
const [src, outDir] = process.argv.slice(2);
if (!src || !outDir) { console.error('usage: node tools/manapool-prices.js <export.json> <out-dir>'); process.exit(2); }

const doc = JSON.parse(fs.readFileSync(src, 'utf8'));
const rows = Array.isArray(doc && doc.data) ? doc.data : [];
// a short or broken download must not replace good prices with a handful
if (rows.length < 10000) { console.error(`only ${rows.length} rows in the export; not writing prices`); process.exit(1); }

const asOf = (doc.meta && doc.meta.as_of) || new Date().toISOString();
const names = {}, prints = {};
const low = (t, k, c) => { if (!(k in t) || c < t[k]) t[k] = c; };
for (const r of rows) {
  const c = Math.min(...[r.price_cents, r.price_cents_foil, r.price_cents_etched].filter(x => x > 0), Infinity);          // the cheapest finish that is for sale
  if (!isFinite(c) || !r.name) continue;
  const n = String(r.name).toLowerCase();
  low(names, n, c);
  if (n.includes(' // ')) low(names, n.split(' // ')[0], c);
  if (r.set_code && r.number) low(prints, String(r.set_code).toLowerCase() + '/' + String(r.number).toLowerCase(), c);
}

fs.mkdirSync(outDir, { recursive: true });
const write = (file, cents) => fs.writeFileSync(path.join(outDir, file), JSON.stringify({ asOf, cents }));
write('manapool-names.json', names);
write('manapool-prints.json', prints);
console.log(`Mana Pool prices as of ${asOf}: ${Object.keys(names).length} card names, ${Object.keys(prints).length} printings`);
