// Teach lists: file the exact printings of a list of cards into the card database.
//   node tools/teach-cards.js docs/teach/commanders-2026-11-30.txt 51 100     (lines 51-100 of a file of `Name (SET) collector#` lines)
// Reuses fetch-sets.js (its functions are borrowed, its command line is not run): the full record goes in the set of the card's first printing,
// a pointer in the requested printing's set (a new partial set file when there is none). Then run: node tools/build-fuzzy-index.js and node tools/engine/t145-known.js
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'fetch-sets.js'), 'utf8').replace(/\(async \(\) => \{\n  fs\.mkdirSync[\s\S]*$/, '');
const mod = { exports: {} };
new Function('require', 'module', '__dirname', src + '\nmodule.exports = { get, fileCard, ensureSet, saveCache, rebuild, API };')(p => require(p.startsWith('.') ? path.join(__dirname, p) : p), mod, __dirname);
const { get, fileCard, ensureSet, saveCache, rebuild, API } = mod.exports;
(async () => {
  const [file, from, to] = process.argv.slice(2);
  const lines = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).slice((+from || 1) - 1, +to || undefined);
  for (const f of fs.readdirSync(path.join(__dirname, '..', 'goldfish', 'static', 'data', 'sets'))) if (/^[a-z0-9]+_?\.json$/.test(f) && f !== 'index.json') { try { await ensureSet(f.replace(/_?\.json$/, '')); } catch (e) {} }
  for (const ln of lines) {
    const m = ln.match(/^(.*) \((\w+)\) (\S+)$/); if (!m) { console.log('SKIP', ln); continue; }
    const set = m[2].toLowerCase(), cn = m[3];
    const sc = await get(`${API}/cards/${set}/${encodeURIComponent(cn)}`);
    if (!sc) { console.log('NOT FOUND on Scryfall:', ln); continue; }
    console.log(await fileCard(sc, await ensureSet(set)), '|', ln);
  }
  saveCache();
  rebuild();                                                                // writes the set files, the index and docs/SETS.md
})();
