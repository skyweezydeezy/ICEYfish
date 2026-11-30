// Build tab (owner): the Fastest-win box sits in the free space of the stat-tile grid, to the right of the Avg mana value tile; below the tiles on a phone.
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
  for (const [name, vp] of [['desktop-1180', { width: 1180, height: 800 }], ['desktop-1920', { width: 1920, height: 1000 }], ['ipad-gen7-landscape', { width: 1080, height: 810 }], ['ipad-pro-landscape', { width: 1366, height: 1024 }], ['ipad-portrait', { width: 820, height: 1180 }], ['phone', { width: 390, height: 844 }]]) {
    const p = await ctx.newPage(); await p.setViewportSize(vp); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://127.0.0.1:8800/');
    await p.waitForFunction(() => document.querySelectorAll('#savedDecks option[value^="builtin:"]').length > 10, null, { timeout: 30000 });
    await loadDeck(p, 'frodo.txt');
    const g = await p.evaluate(() => {
      const r = e => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; };
      const tiles = [...document.querySelectorAll('#deckTiles > .tile')], avg = tiles.find(t => /Avg mana value/.test(t.textContent)), w = document.querySelector('#deckWatch');
      return { avg: r(avg), box: r(w), grid: r(document.querySelector('#deckTiles')), n: tiles.length, parent: w.parentElement.id, over: document.documentElement.scrollWidth - innerWidth, hidden: getComputedStyle(w).display };
    });
    const sameRow = g.box.t < g.avg.b && g.box.b > g.avg.t, below = g.box.t >= g.avg.b - 1;
    check(name + ': the box takes the free space right of the last tile on its row, or its own full row below', g.parent === 'deckTiles' && g.box.r <= g.grid.r + 1 && ((sameRow && g.box.l >= g.avg.r - 1 && g.box.r - g.box.l >= 140) || (below && g.box.l <= g.grid.l + 1 && g.box.r >= g.grid.r - 1)), JSON.stringify(g));
    check(name + ': nothing overflows the page', g.over <= 1, g.over);
    const hint = '#deckWatch .hint';
    check(name + ': the hint starts folded; the i opens it and shuts it again', await p.isHidden(hint) && (await p.click('#deckWatch .info-tog'), await p.isVisible(hint)) && (await p.click('#deckWatch .info-tog'), await p.isHidden(hint)));
    { const fit = await p.evaluate(() => { const w = document.querySelector('#deckWatch'), l = w.querySelector('.dw-line'), h = w.querySelector('.hint'); h.classList.remove('folded'); const wr = w.getBoundingClientRect(), hr = h.getBoundingClientRect();
        const vis = [...l.querySelectorAll('.dw-full, .dw-short')].find(e => getComputedStyle(e).display !== 'none'), r = vis ? vis.getBoundingClientRect() : l.getBoundingClientRect(); const out = { cut: l.scrollWidth > l.clientWidth + 1 || l.scrollHeight > l.clientHeight + 1, turn: /(turn|T)\s?\d+/.test(l.textContent) || /not searched/.test(l.textContent), hintIn: hr.left >= wr.left - 1 && hr.right <= wr.right + 1 && h.scrollWidth <= h.clientWidth + 1, lineIn: r.right <= wr.right + 1 }; h.classList.add('folded'); return out; });
      check(name + ': the Fastest-win title is not cut off (it wraps) and the opened (i) text fits the box', !fit.cut && fit.turn && fit.hintIn && fit.lineIn, JSON.stringify(fit)); }
    check(name + ': Search/Watch/Search again hooks are there', await p.locator('#deckWatch .dw-line, #deckWatch .dw-find, #deckWatch .dw-go').count() === 3);
    await p.locator('#deckTiles').scrollIntoViewIfNeeded(); await p.locator('.deck-view').screenshot({ path: path.join(__dirname, '..', '..', 'docs', 'mockups', 'build-tab', name + '.png'), clip: undefined }).catch(() => {});
    check(name + ': no page errors', errs.length === 0, errs.join(' | '));
    await p.close();
  }
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
