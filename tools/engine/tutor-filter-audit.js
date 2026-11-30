#!/usr/bin/env node
// Tutor-filter audit (the Goblin Matron class): a card that says "search your library for a <qualifiers> card" must read a filter that keeps EVERY qualifier.
// This goes over every card in goldfish/static/data/sets whose text contains "search your library for", reads it with G.analyze, and for each searched description
// checks that each of its words shows up in the fx the engine built (a type in filters/alts, a colour in colors, "basic", a creature/land type, "mana value" in
// maxMv/minMv/eqMv, "non-" in not...). It lists the cards where a word is missing (an unrestricted or too wide search) and, for those, the coverage status of the line
// (a line that reads 'ok' while it is wrong is the real bug; 'partial' is honest).
//   node tools/engine/tutor-filter-audit.js              the report: counts, then one line per card      --json out.json  every hit as JSON      SIM=path  another engine
const fs = require('fs'), L = require('./lib.js'), G = L.engine();
const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; };
const STOP = new Set(['a', 'an', 'one', 'the', 'card', 'cards', 'with', 'or', 'and', 'and/or', 'that', 'it', 'is', 'to', 'of', 'in', 'your', 'on', 'x', 'less', 'greater', 'value', 'mana', 'reveal', 'then', 'put', 'into', 'hand', 'onto', 'battlefield', 'tapped', 'exile', 'them', 'those', 'up', 'many', 'number', 'any', 'different', 'names', 'for', 'search', 'library']);
const COL = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' };
const RE = /search(?:es)? (?:your|their|its controller's|that player's|target player's) library(?: and\/or graveyard)? for (?:a|an|one) ([^,.]*)/gi;
const hits = []; let cards = 0;
for (const c of L.db().all) {
  const text = c.oracle_text || ''; if (!/search your library/i.test(text)) continue;
  let an; try { an = G.analyze(Object.assign({ qty: 1 }, c), ['W', 'U', 'B', 'R', 'G']); } catch (e) { continue; }
  const a = an.a || an; cards++;
  const fx = [a.spellFx].concat(a.triggers.map(t => t.fx), a.activated.map(t => t.fx)).reduce((s, x) => s.concat(x || []), []).filter(f => f && (f.type === 'tutor' || f.type === 'ramp'));
  if (!fx.length) continue;
  const blob = JSON.stringify(fx, (k, v) => v instanceof RegExp ? String(v) : v).toLowerCase();
  for (let m; (m = RE.exec(text));) {
    const desc = m[1].replace(/\s+and (?:exile|reveal|cast|put)\b.*$/i, '');
    const missing = [];
    for (const w of desc.split(/[\s/]+/).map(x => x.replace(/[^\w'-]/g, '').toLowerCase()).filter(Boolean)) {
      if (STOP.has(w) || /^\d+$/.test(w)) continue;
      let ok;
      if (w === 'land') ok = blob.includes('"ramp"') || blob.includes('land');
      else if (w === 'named') ok = blob.includes('names');
      else if (w === 'power' || w === 'toughness') ok = blob.includes('pow') || blob.includes('tou');
      else if (/^(?:could|enchant)$/.test(w)) ok = blob.includes('aurafor');
      else if (/newauraname|difflands/.test(blob) || (/devo|"lands"/.test(blob) && /^(?:than|equal|lands|you|control|devotion|your|black|white|blue|red|green|number)$/.test(w))) ok = true;          // Light-Paws, Boreas Charger: their own readers keep the whole description
      else if (COL[w]) ok = blob.includes('"' + COL[w].toLowerCase() + '"');
      else if (/^non/.test(w)) ok = blob.includes('"not');
      else ok = blob.includes(w.replace(/s$/, ''));
      if (!ok) missing.push(w);
    }
    if (/mana value/i.test(desc) && !/maxmv|minmv|eqmv|mv/.test(blob)) missing.push('mana value');
    if (missing.length) { const cov = (a.coverage || []).filter(r => /search your library/i.test(r.text)).map(r => r.status); hits.push({ card: c.name, desc, missing, status: [...new Set(cov)].join('/') }); }
  }
}
const uniq = [...new Map(hits.map(h => [h.card + '|' + h.desc, h])).values()];
const out = arg('--json'); if (out) fs.writeFileSync(out, JSON.stringify(uniq, null, 1));
const bad = uniq.filter(h => /\bok\b|neutral/.test(h.status));
console.log(`${cards} cards with a library search read; ${uniq.length} searches with a word the filter does not keep (${bad.length} of them read ok/neutral = false ok)`);
for (const h of uniq.sort((x, y) => x.card.localeCompare(y.card))) console.log(`  ${h.card} [${h.status}]  "${h.desc}"  missing: ${h.missing.join(', ')}`);
