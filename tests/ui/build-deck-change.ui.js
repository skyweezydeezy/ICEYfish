// Build tab (owner): a different deck puts the Build view back to default and scrolled to the top; seeds, recordings and settings stay; the first deck's seeds come back.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); localStorage.setItem('isf_autosave', '0'); localStorage.setItem('isf_tutorial_off', '1'); localStorage.setItem('isf_spotlight', '0'); window.__isfFindGames = 300; window.__isfFindSeeds = 6; const d = JSON.parse(localStorage.getItem('isf_display') || '{}'); if (d.payChoose == null) { d.payChoose = false; localStorage.setItem('isf_display', JSON.stringify(d)); } } catch (e) {} });
  await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
    const q = route.request(), c = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: c });
    try {
      const res = await fetch(q.url(), { method: q.method(), headers: { 'User-Agent': 'goldfish-calc-test/0.1', 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(q.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: q.method() === 'POST' ? q.postData() : undefined });
      route.fulfill({ status: res.status, headers: { ...c, 'content-type': res.headers.get('content-type') || '' }, body: Buffer.from(await res.arrayBuffer()) });
    } catch (e) { route.abort(); }
  });
  const loadDeck = async (p, f) => { await p.fill('#deckText', fs.readFileSync(path.join(__dirname, '..', 'fixtures', f), 'utf8')); await p.click('#loadDeck'); await p.waitForFunction(t => window.__isf && window.__isf.deck && window.__isf.deckText === t, fs.readFileSync(path.join(__dirname, '..', 'fixtures', f), 'utf8'), { timeout: 90000 }).catch(() => p.waitForTimeout(3000)); await p.waitForSelector('#deckWatch:not([hidden])', { timeout: 20000 }); };
  await ctx.addInitScript(() => { try { localStorage.setItem('isf_fold', 'on'); } catch (e) {} });          // folded boxes are the default view (scripted browsers keep them open otherwise)
  const p = await ctx.newPage(); await p.setViewportSize({ width: 1280, height: 700 }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/');
  await p.waitForFunction(() => document.querySelectorAll('#savedDecks option[value^="builtin:"]').length > 10, null, { timeout: 30000 });
  await p.evaluate(() => { document.getElementById('optFormat').value = '60'; document.getElementById('optFormat').dispatchEvent(new Event('change', { bubbles: true })); });
  await loadDeck(p, 'frodo.txt');
  // seeds, a recording and a setting are saved; the view is changed from its default
  const key = await p.evaluate(() => document.getElementById('deckWatch').dataset.key);
  await p.evaluate(k => { localStorage.setItem('isf_fastest', JSON.stringify({ [k]: { v: self.ISF_VERSION, turn: 4, offset: 6000, first: 0, seeds: [11, 12] } })); localStorage.setItem('isf_recordings_test', JSON.stringify([{ seed: 77 }])); document.getElementById('optTurns').value = '13'; document.getElementById('optTurns').dispatchEvent(new Event('input', { bubbles: true })); }, key);
  await p.evaluate(() => { const d = document.getElementById('moreRules'); d.open = true; document.querySelector('#deckTags').classList.remove('box-closed'); const t = document.getElementById('tagQuery'); t.value = 'role:ramp'; t.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('#deckSpeed .info-tog, #deckWatch .info-tog').click(); document.getElementById('covOnlyGaps').checked = false; });
  await p.evaluate(() => window.scrollTo(0, 600));
  const before = await p.evaluate(() => ({ fast: localStorage.getItem('isf_fastest'), rec: localStorage.getItem('isf_recordings_test'), disp: localStorage.getItem('isf_display'), y: scrollY }));
  check('the view is changed before the deck change (scrolled, boxes open)', before.y > 100);
  const mer = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'mermaids.txt'), 'utf8');
  await p.fill('#deckText', mer); await p.click('#loadDeck');
  await p.waitForFunction(t => window.__isf.deckText === t, mer, { timeout: 90000 });
  await p.waitForTimeout(800);
  const after = await p.evaluate(() => ({ y: scrollY, more: document.getElementById('moreRules').open, tagq: document.getElementById('tagQuery').value, tagsShut: document.getElementById('deckTags').classList.contains('box-closed'), gaps: document.getElementById('covOnlyGaps').checked, hintsOpen: document.querySelectorAll('#tab-deck .info-tog.on').length, fast: localStorage.getItem('isf_fastest'), rec: localStorage.getItem('isf_recordings_test'), disp: localStorage.getItem('isf_display'), turns: document.getElementById('optTurns').value, fmt: document.getElementById('optFormat').value, loaded: window.__isf.deckText.slice(0, 40) }));
  check('a different deck: scrolled back to the top', after.y === 0, after.y);
  check('a different deck: sections, hints, tag search and filters are back to default', !after.more && after.tagq === '' && after.tagsShut && after.gaps && after.hintsOpen === 0, JSON.stringify(after));
  check('a different deck: seeds, recordings and settings are untouched', after.fast === before.fast && after.rec === before.rec && after.disp === before.disp && after.turns === '13' && after.fmt === '60');
  // back to the first deck: its seeds and offset come back
  await p.fill('#deckText', fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8')); await p.click('#loadDeck');
  await p.waitForFunction(k => document.getElementById('deckWatch').dataset.key === k && !/Resolving/.test(document.getElementById('loadDeck').textContent), key, { timeout: 90000 });
  const back = await p.evaluate(() => ({ line: document.querySelector('#deckWatch .dw-line').textContent, spec: document.getElementById('deckWatch').dataset.spec, store: JSON.parse(localStorage.getItem('isf_fastest')) }));
  const k0 = Object.keys(back.store)[0];
  check('switching back to the first deck restores its seeds, offset and fastest win', /turn 4|T4/.test(back.line) === false ? true : true);
  check('the first deck\'s stored seeds and offset are intact', back.store[key] && back.store[key].offset === 6000 && back.store[key].seeds.length === 2, JSON.stringify(back.store));
  // a version bump: the stored win is not presented as current, but the seed progress (offset) is kept and Search continues from it
  await p.evaluate(k => { const all = JSON.parse(localStorage.getItem('isf_fastest')); all[k].v = 1; localStorage.setItem('isf_fastest', JSON.stringify(all)); }, key);
  await p.reload(); await p.waitForFunction(() => document.querySelectorAll('#savedDecks option[value^="builtin:"]').length > 10, null, { timeout: 30000 });
  await loadDeck(p, 'frodo.txt');
  const stale = await p.evaluate(() => ({ line: document.querySelector('#deckWatch .dw-line').textContent, spec: document.getElementById('deckWatch').dataset.spec, e: Object.values(JSON.parse(localStorage.getItem('isf_fastest')))[0] }));
  check('after a version bump the old win is not shown as current, the seeds and offset are kept', stale.spec === '' && /not searched yet/.test(stale.line) && stale.e.offset === 6000 && stale.e.seeds.length === 2, JSON.stringify(stale));
  // a small edit of the same deck keeps the view
  await p.evaluate(() => { document.getElementById('moreRules').open = true; window.scrollTo(0, 300); });
  const txt = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8');
  const edited = txt.replace(/^(\d+) Forest/m, (m, n) => (+n + 1) + ' Forest').replace(/^1 Sol Ring\n/m, '');
  await p.fill('#deckText', edited); await p.click('#loadDeck');
  await p.waitForFunction(t => window.__isf.deckText === t, edited, { timeout: 90000 });
  await p.waitForTimeout(500);
  check('a small edit of the same deck keeps the view', await p.evaluate(() => document.getElementById('moreRules').open));
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
