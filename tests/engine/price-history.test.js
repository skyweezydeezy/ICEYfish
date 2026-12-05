// Price history (tools/price-history.js and tools/price-history-publish.sh): one entry a day, the same day twice gives one, days older than a year
// are trimmed, a card's history survives the delta encoding, the file the app loads stays small, and the deploy's script writes only the data branch.
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const P = require('../../tools/price-history.js');
const STATIC = path.join(__dirname, '..', '..', 'goldfish', 'static');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ph-'));
const sh = (cmd, o) => cp.execSync(cmd, Object.assign({ encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }, o));
const day = (n, base) => new Date(Date.parse((base || '2026-01-01') + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);

// a seeded random source, so a failure repeats
let seed = 12345; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

// ---- encoding ----
let ok = true;
for (let t = 0; t < 300; t++) {
  const n = 1 + Math.floor(rnd() * 40), v = []; let c = rnd() < .2 ? 0 : Math.floor(rnd() * 5000);
  for (let i = 0; i < n; i++) { if (rnd() < .3) c = rnd() < .1 ? 0 : Math.max(0, c + Math.floor(rnd() * 21) - 10); v.push(c); }
  if (JSON.stringify(P.decode(P.encode(v), n)) !== JSON.stringify(v)) { ok = false; console.log('  mismatch', JSON.stringify(v)); break; }
}
check('a card\'s days encode as (gap, delta) pairs and decode to the same prices (300 random cards, gaps and unlisted days included)', ok);
check('an unchanged card costs only its first price', JSON.stringify(P.encode([150, 150, 150, 150])) === '[150]');
check('prices over $10 keep three significant digits; below that they are exact', P.quant(12345) === 12300 && P.quant(999) === 999 && P.quant(1050) === 1050 && P.quant(0) === 0 && P.quant(undefined) === 0);
check('cards are keyed by the front face, lower case', P.frontFace('Delver of Secrets // Insectile Aberration') === 'delver of secrets');
const tracked = P.trackedNames(STATIC);
check('tracked cards: the built-in decks and the 5000 top cards', tracked.size > 5000 && tracked.has('sol ring') && tracked.has('vivi ornitier'), tracked.size);
check('the shard of a name is stable (fnv1a % 16)', P.shardOf('sol ring') === P.fnv('sol ring') % 16 && P.fnv('') === 0x811c9dc5 && P.fnv('a') === 0xe40c292c);

// ---- days ----
const small = new Set(['sol ring', 'forest', 'new card']);
{
  const h = { dates: [], cards: new Map() };
  P.addDay(h, '2026-12-05', { 'sol ring': 150, forest: 5 }, small);
  P.addDay(h, '2026-12-06', { 'sol ring': 160, forest: 5 }, small);
  check('two days give two entries', h.dates.length === 2 && JSON.stringify(h.cards.get('sol ring')) === '[150,160]', h.dates.join(','));
  P.addDay(h, '2026-12-06', { 'sol ring': 170, forest: 6 }, small);
  check('the same day twice gives one entry, the second replacing the first', h.dates.length === 2 && JSON.stringify(h.cards.get('sol ring')) === '[150,170]' && h.cards.get('forest')[1] === 6);
  P.addDay(h, '2026-12-07', { 'sol ring': 170, 'new card': 300 }, small);
  check('a card that is new has no price on earlier days; one that drops out of the export is unlisted that day', JSON.stringify(h.cards.get('new card')) === '[0,0,300]' && h.cards.get('forest')[2] === 0);
  let threw = false; try { P.addDay(h, '2026-12-01', {}, small); } catch (e) { threw = true; }
  check('a date older than the newest entry is refused', threw);
}
{
  const h = { dates: [], cards: new Map() };
  for (let i = 0; i < 400; i++) P.addDay(h, day(i), { 'sol ring': 100 + i, forest: 5 }, small);
  check('400 days are trimmed to the newest 366 (today and a year before)', h.dates.length === 366 && h.dates[365] === day(399) && h.dates[0] === day(34), h.dates.length);
  check('trimming keeps each card\'s prices for the days that remain', h.cards.get('sol ring')[0] === 134 && h.cards.get('sol ring')[365] === 499 && !h.cards.has('new card'));
  const h2 = { dates: [], cards: new Map() }; for (let i = 0; i < 365; i++) P.addDay(h2, day(i), { forest: 5 }, small);
  check('365 days are all kept', h2.dates.length === 365);
  const h3 = { dates: [], cards: new Map() }; P.addDay(h3, '2026-01-01', { forest: 5 }, small); P.addDay(h3, '2026-06-01', { forest: 6 }, small);
  check('a gap in days is not filled in: entries are recorded days', h3.dates.length === 2);
}

// ---- files, with a fake export ----
const fakeNames = d => { const cents = {}; for (let i = 0; i < 10500; i++) cents['filler ' + i] = 25; for (const n of tracked) cents[n] = 20 + (P.fnv(n) % 900) + d; return cents; };
const writeNames = (file, d) => fs.writeFileSync(file, JSON.stringify({ asOf: '2026-12-05T10:00:00Z', cents: fakeNames(d) }));
{
  const dir = path.join(tmp, 'h1'), nf = path.join(tmp, 'names.json');
  writeNames(nf, 0); const r1 = P.run(nf, dir, STATIC, '2026-12-05');
  writeNames(nf, 3); const r2 = P.run(nf, dir, STATIC, '2026-12-06');
  writeNames(nf, 5); const r3 = P.run(nf, dir, STATIC, '2026-12-06');
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'history-meta.json'), 'utf8'));
  check('files: two runs on two days, a third on the second day, make two recorded dates', r1.dates === 1 && r2.dates === 2 && r3.dates === 2 && meta.dates.join(',') === '2026-12-05,2026-12-06', meta.dates.join(','));
  const back = P.readHistory(dir), v = back.cards.get('sol ring');
  check('files: a card reads back with the last write of each day', v.length === 2 && v[0] === P.quant(20 + (P.fnv('sol ring') % 900)) && v[1] === P.quant(20 + (P.fnv('sol ring') % 900) + 5), JSON.stringify(v));
  check('files: 16 shards and a meta file, nothing else', fs.readdirSync(dir).length === 17 && fs.existsSync(path.join(dir, 'history-f.json')));
  const shard = JSON.parse(fs.readFileSync(path.join(dir, 'history-' + P.shardOf('sol ring').toString(16) + '.json'), 'utf8'));
  check('files: a card is in the shard its name hashes to', !!shard.cards['sol ring']);
  let bad = false; fs.writeFileSync(path.join(tmp, 'few.json'), JSON.stringify({ cents: { 'sol ring': 1 } }));
  try { P.run(path.join(tmp, 'few.json'), path.join(tmp, 'h2'), STATIC, '2026-12-07'); } catch (e) { bad = true; }
  check('a short export does not write history', bad && !fs.existsSync(path.join(tmp, 'h2')));
}

// ---- size: a year of daily changes on the tracked cards stays small enough to lazy-load ----
{
  const h = { dates: [], cards: new Map() }, names = [...tracked], price = {};
  for (const n of names) price[n] = Math.max(5, Math.round(Math.exp(rnd() * 7.5)));          // 5 cents to about $18
  for (let d = 0; d < 366; d++) {
    for (const n of names) if (rnd() < .12) price[n] = Math.max(5, Math.round(price[n] * (1 + (rnd() - .5) * .1)));          // 12% of cards move by up to 5% a day
    P.addDay(h, day(d), price, tracked);
  }
  const dir = path.join(tmp, 'size'); P.writeHistory(dir, h);
  const sizes = fs.readdirSync(dir).map(f => fs.statSync(path.join(dir, f)).size);
  const big = Math.max(...sizes), total = sizes.reduce((a, b) => a + b, 0);
  console.log(`  year of history: ${(total / 1024).toFixed(0)} KB in total, largest file ${(big / 1024).toFixed(0)} KB`);
  check('a full year for every tracked card: no file over 400 KB (a deck loads at most 16 of them)', big < 400 * 1024, (big / 1024).toFixed(0) + ' KB');
  const back = P.readHistory(dir), n = names[7];
  check('a full year reads back exactly', JSON.stringify(back.cards.get(n)) === JSON.stringify(h.cards.get(n)) && back.dates.length === 366);
}

// ---- the deploy's script: writes only the data branch, copies the history out ----
{
  const bare = path.join(tmp, 'remote.git'); sh(`git init -q --bare "${bare}"`);
  sh(`git -C "${bare}" symbolic-ref HEAD refs/heads/main`);
  const nf = path.join(tmp, 'names2.json'), out = path.join(tmp, 'site');
  const run = (d, offset, names) => sh(`bash tools/price-history-publish.sh "${names || nf}" "${out}"`, { cwd: path.join(__dirname, '..', '..'), env: Object.assign({}, process.env, { PH_REMOTE: 'file://' + bare, PH_DATE: d }) });
  writeNames(nf, 0); const o1 = run('2026-12-05');
  const branches1 = sh(`git -C "${bare}" branch --list`).trim();
  check('script, first run: creates the price-history branch and nothing else (no default branch)', /price-history/.test(branches1) && !/main|master|claude/.test(branches1), branches1);
  check('script, first run: the history is copied into the published copy', fs.existsSync(path.join(out, 'history-meta.json')) && /copied/.test(o1), o1.trim());
  writeNames(nf, 2); run('2026-12-06'); writeNames(nf, 4); run('2026-12-06');
  const log = sh(`git -C "${bare}" log --format=%s price-history`).trim().split('\n');
  const meta = JSON.parse(sh(`git -C "${bare}" show price-history:history-meta.json`));
  check('script: a second day adds a commit; the same day again replaces that day (2 dates)', meta.dates.length === 2 && log.length >= 2 && log[0] === 'Price history 2026-12-06', log.join(' | '));
  const published = JSON.parse(fs.readFileSync(path.join(out, 'history-meta.json'), 'utf8'));
  check('script: the published copy matches the branch', JSON.stringify(published) === JSON.stringify(meta));
  const out2 = path.join(tmp, 'site2'); sh(`bash tools/price-history-publish.sh - "${out2}"`, { cwd: path.join(__dirname, '..', '..'), env: Object.assign({}, process.env, { PH_REMOTE: 'file://' + bare }) });
  check('script: with no prices (a failed download) the site still gets the history it had, and the branch is unchanged', fs.existsSync(path.join(out2, 'history-meta.json')) && sh(`git -C "${bare}" log --format=%s price-history`).trim().split('\n').length === log.length);
  const empty = path.join(tmp, 'empty.git'), out3 = path.join(tmp, 'site3'); sh(`git init -q --bare "${empty}"`);
  const o3 = sh(`bash tools/price-history-publish.sh - "${out3}"`, { cwd: path.join(__dirname, '..', '..'), env: Object.assign({}, process.env, { PH_REMOTE: 'file://' + empty }) });
  check('script: no data branch and no prices: no history, no error', /No price history yet/.test(o3));
  // as the deploy runs it: no PH_DATE, so no --date reaches price-history.js (the v368 deploy printed its usage and pushed nothing)
  const fresh = path.join(tmp, 'fresh.git'), out4 = path.join(tmp, 'site4'); sh(`git init -q --bare "${fresh}"`);
  const envNoDate = Object.assign({}, process.env, { PH_REMOTE: 'file://' + fresh }); delete envNoDate.PH_DATE;
  const o4 = sh(`bash tools/price-history-publish.sh "${nf}" "${out4}" 2>&1`, { cwd: path.join(__dirname, '..', '..'), env: envNoDate });
  check('script without PH_DATE (the deploy): today is written and pushed', /pushed to price-history/.test(o4) && !/usage:/.test(o4) && fs.existsSync(path.join(out4, 'history-meta.json')), o4.trim());
}

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
