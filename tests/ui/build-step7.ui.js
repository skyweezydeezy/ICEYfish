// Layout audit step 7: Build merges the curve and the lands into one "Curve & mana" box and folds the engine's coverage report to one status line.
// Every id stays; the page is shorter than before (before: 3,871 px at 1280x800 and 8,421 px at 390x844, frodo.txt, every box open as scripted browsers keep them).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const BEFORE = { 'desk-1280x800': 3871, 'phone-390x844': 8421 };
(async () => {
  const b = await chromium.launch();
  for (const [name, w, h] of [['desk-1280x800', 1280, 800], ['phone-390x844', 390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); localStorage.setItem('isf_autosave', '0'); localStorage.setItem('isf_tutorial_off', '1'); } catch (e) {} });
    await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
      const q = route.request(), c = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: c });
      try {
        const res = await fetch(q.url(), { method: q.method(), headers: { 'User-Agent': 'goldfish-calc-test/0.1', 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(q.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: q.method() === 'POST' ? q.postData() : undefined });
        route.fulfill({ status: res.status, headers: { ...c, 'content-type': res.headers.get('content-type') || '' }, body: Buffer.from(await res.arrayBuffer()) });
      } catch (e) { route.abort(); }
    });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://127.0.0.1:8800/');
    await p.waitForFunction(() => document.querySelectorAll('#savedDecks option[value^="builtin:"]').length > 10, null, { timeout: 30000 });
    const t = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8');
    await p.fill('#deckText', t); await p.click('#loadDeck'); await p.waitForFunction(x => window.__isf && window.__isf.deck && window.__isf.deckText === x, t, { timeout: 90000 }); await p.waitForTimeout(1500);
    const g = await p.evaluate(() => {
      const $ = s => document.querySelector(s), vis = e => !!e && e.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true }) && e.getBoundingClientRect().height > 0;
      const box = $('#deckCurve'), eng = $('#engineCheck'), lf = $('#landsFold');
      return {
        merged: !!box && box.contains($('#curveWall')) && box.contains($('#landWall')) && box.querySelector('h2').textContent.trim() === 'Curve & mana',
        oldBoxes: [...document.querySelectorAll('#tab-deck h2')].filter(h => /^(Curve wall|Lands & mana)$/.test(h.textContent.trim())).length,
        landsFolded: !!lf && lf.tagName === 'DETAILS' && !lf.open && !vis($('#landWall')) && /\d+ lands?/.test($('#landCount').textContent),
        landPiles: $('#landWall').children.length,
        engFolded: !!eng && eng.tagName === 'DETAILS' && !eng.open && !vis($('#coverage')) && !vis($('#covOnlyGaps')),
        engLine: ($('#covLine') || {}).textContent, engHead: vis($('#engineCheck > summary h2')),
        ids: ['curveWall', 'landWall', 'coverage', 'covOnlyGaps', 'covSummary', 'tokenWall', 'teachBanner', 'deckTiles', 'deckTags', 'optFormat', 'moreRules'].filter(i => !document.getElementById(i)),
        over: document.documentElement.scrollWidth - innerWidth, tab: Math.round($('#tab-deck').getBoundingClientRect().height),
      };
    });
    check(name + ': curve wall and lands are in ONE box titled "Curve & mana", no separate Curve wall / Lands & mana box', g.merged && g.oldBoxes === 0);
    check(name + ': the lands pile is folded under a header with the land count, and still holds one pile per land', g.landsFolded && g.landPiles > 0, g.landPiles);
    check(name + ': the engine report is folded to a header and one status line ("N of M understood")', g.engFolded && g.engHead && /^\d+ of \d+ understood/.test(g.engLine || ''), g.engLine);
    check(name + ': every id is still there', g.ids.length === 0, g.ids.join(','));
    check(name + ': nothing overflows the page', g.over <= 1, g.over);
    check(name + ': the Build page is shorter than before (' + BEFORE[name] + ' px)', g.tab < BEFORE[name] - 500, g.tab);
    await p.click('#landsFold > summary'); await p.waitForTimeout(200);
    check(name + ': tapping the lands header shows the piles', await p.isVisible('#landWall .mtg'));
    await p.click('#engineCheck > summary'); await p.waitForTimeout(300);
    check(name + ': tapping the engine header shows the filter and the list', await p.isVisible('#covOnlyGaps') && await p.evaluate(() => document.getElementById('engineCheck').open));
    check(name + ': no page errors', errs.length === 0, errs.join(' | '));
    await ctx.close();
  }
  await b.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
