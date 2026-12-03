#!/usr/bin/env node
// Drafts goldfish/static/data/plans/<stem>.json (combo-piece holds, docs/guides/README.md) for built-in decks:
//   the combos of the deck's play guide (every "A + B (+ C)" line of docs/guides/<stem>.md whose parts name cards of the deck: each part is one slot of alternatives)
//   plus the combos of the engine's own snapshot (deckCombos) that the guide does not list; pieces that make mana are listed in "free" (never held).
//   node tools/draft-hold-plans.js [--write] [--only=stem,stem]     without --write it only prints the table
const fs = require('fs'), path = require('path');
const F = require('./lib/fastest.js'), G = F.G;
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const only = arg('only', '') ? arg('only').split(',') : null, WRITE = process.argv.includes('--write');
const PLANS = path.join(F.STATIC, 'data', 'plans'), GUIDES = path.join(F.ROOT, 'docs', 'guides');
const NAME = /\\?\[\\?\[(.+?)\\?\]\\?\]/g, key = n => n.toLowerCase(), front = n => key(n.split(' // ')[0]);
const SKIP = ['second-draw', 'dead-ringers'];          // the fastest-win replay's standard opponent and its fallback stay plan-free: the fixed opponent must not move
const L = F.loadDecks(only || undefined);
// combos the guide states in prose, not as "A + B" lines (read by hand from docs/guides/<stem>.md)
const MANUAL = {
  'heavy-metal-landfall': [[['Ashaya, Soul of the Wild'], ["Ashnod's Altar", 'Goblin Bombardment'], ['Toph, the Blind Bandit', 'Badgermole']], 'Ashaya with Ashnod\'s Altar or Goblin Bombardment, plus Toph or Badgermole: infinite enters, leaves and sacrifices'],
  'value-meal': [[['Nuka-Cola Vending Machine'], ['Krark-Clan Ironworks'], ['Peregrin Took', 'Academy Manufactor']], 'Infinite colorless mana: Nuka-Cola, Krark-Clan Ironworks and Peregrin Took or Academy Manufactor'],
  'counter-culture': [[['Rishkar, Peema Renegade'], ['Animation Module'], ['Concordant Crossroads'], ['Renata, Called to the Hunt', 'Tribute to the World Tree', 'Bloodspore Thrinax']], 'Servo loop: Rishkar + Animation Module + Concordant Crossroads + a counter source'],
  'friendship-is-magic': [[['Applejack'], ['Fluttershy'], ['Pinkie Pie'], ['Rainbow Dash'], ['Rarity']], 'Princess Twilight Sparkle: everypony wins if you control Applejack, Fluttershy, Pinkie Pie, Rainbow Dash and Rarity'],
};
// a piece that makes mana is cast on curve: it produces mana, or taps for mana ({T}: Add), untaps a land, or enchants a land
const MANA_TEXT = /(^|[.)] )\{T\}: Add |untap target (land|Forest)|Enchanted land (has|taps)|[Ww]henever enchanted (land|Forest) is tapped/i;
const rows = [];
for (const d of L.decks) {
  if (SKIP.includes(d.file.replace(/\.txt$/, ''))) continue;
  const stem = d.file.replace(/\.txt$/, ''), gf = path.join(GUIDES, stem + '.md');
  if (!fs.existsSync(gf)) { rows.push({ stem, note: 'no guide' }); continue; }
  const guide = fs.readFileSync(gf, 'utf8'), mod = (guide.match(/^modifiedTime: (.+)$/m) || [])[1];
  const byName = new Map(); for (const c of d.cards) { byName.set(key(c.name), c.name); byName.set(front(c.name), c.name); }
  const combos = [], seen = new Set(), sig = slots => slots.map(s => s.map(key).sort().join('|')).sort().join(' + ');
  const add = (slots, source, why) => { const k = sig(slots); if (seen.has(k) || slots.length < 2) return; seen.add(k); combos.push({ slots, source, why }); };
  for (const raw of guide.split('\n')) {
    if (!/^\s*(?:[-*]|\d+\.)\s/.test(raw) || !raw.includes(' + ')) continue;
    const line = raw.replace(/^\s*(?:[-*]|\d+\.)\s+/, ''), head = line.split(/:\s|\s—\s/)[0], slots = [];
    for (const part of head.split(' + ')) { const names = [...part.matchAll(NAME)].map(m => byName.get(key(m[1]))).filter(Boolean); if (names.length) slots.push([...new Set(names)]); }
    if (slots.length >= 2) add(slots, 'guide', line.replace(NAME, '$1').replace(/\s+/g, ' ').slice(0, 160));
  }
  if (MANUAL[stem]) add(MANUAL[stem][0].map(sl => sl.map(n => byName.get(key(n))).filter(Boolean)).filter(sl => sl.length), 'guide', MANUAL[stem][1]);
  const nGuide = combos.length;
  for (const r of G.deckCombos ? G.deckCombos(d.deck) : []) add(r.slots.map(s => s.cards.slice()), 'engine', r.name);
  const pieces = new Set(); combos.forEach(cb => cb.slots.forEach(sl => sl.forEach(n => pieces.add(n))));
  const freeNames = [...pieces].filter(n => { const c = d.deck.unique.find(x => x.name === n); return c && c.a && !c.a.isLand && (c.a.produce || c.a.isRock || c.a.rampLands || MANA_TEXT.test((c.oracle_text || '').replace(/\n/g, ' '))); });
  rows.push({ stem, guide: nGuide, engine: combos.length - nGuide, pieces: pieces.size, free: freeNames.length });
  if (!combos.length) { rows[rows.length - 1].note = 'no combo'; continue; }
  const plan = { deck: stem, guide: 'docs/guides/' + stem + '.md', guideModified: mod, combos, free: freeNames.length ? [{ cards: freeNames, why: 'makes mana: a mana source that is part of a combo is cast on curve, never held' }] : [] };
  if (WRITE) fs.writeFileSync(path.join(PLANS, stem + '.json'), JSON.stringify(plan, null, 1) + '\n');
}
console.table(rows);
