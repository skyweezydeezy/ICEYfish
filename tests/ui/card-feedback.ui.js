// "Not working as intended" in the card viewer: one tap sends the card to the Teach requests as a user REPORT (source 'report'). The endpoint is mocked
// with Playwright routing. Present for a fully understood card and a partial one; exactly one POST with the right payload and no decklist; the second
// tap is a no-op; a failed endpoint falls back to the GitHub link (with the 'reported' label and the re-test line); the optional note rides along when
// typed and is never required; no endpoint -> GitHub link; phone width (390px) fits and a screenshot is taken.
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const EP = 'https://script.google.com/macros/s/TESTID/exec';
(async () => {
  const b = await chromium.launch();
  for (const [label, opts] of [['desktop', { viewport: { width: 1360, height: 900 } }], ['iPhone', { ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }]]) for (const mode of ['unconfigured', 'ok', 'down']) {
    const L = `${label}/${mode}`;
    const ctx = await b.newContext({ ...opts, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { localStorage.setItem('isf_tutorial_off', '1'); localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); } catch (e) {} });
    await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
      const q = route.request(), c = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: c });
      try { const res = await fetch(q.url(), { method: q.method(), headers: { 'User-Agent': 'goldfish-calc-test/0.1', 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(q.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: q.method() === 'POST' ? q.postData() : undefined });
        route.fulfill({ status: res.status, headers: { ...c, 'content-type': res.headers.get('content-type') || '' }, body: Buffer.from(await res.arrayBuffer()) }); } catch (e) { route.abort(); }
    });
    const posts = [];
    await ctx.route(/ticket-config\.js/, r => r.fulfill({ contentType: 'text/javascript', body: `self.ISF_TICKET = { endpoint: '${mode === 'unconfigured' ? '' : EP}' };` }));          // never the real endpoint
    await ctx.route(EP, r => { const q = r.request(); posts.push(JSON.parse(q.postData() || 'null'));
      if (mode === 'down') return r.abort();
      r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: true, id: 'T9' }) }); });
    await ctx.route(u => /github\.com$/.test(u.hostname), r => r.fulfill({ contentType: 'text/html', body: 'github' }));
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://127.0.0.1:8800/'); await p.evaluate(() => window.__isfApi.ready);
    const Ls = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8').split('\n'); let k = Ls.length;
    while (!/^1 /.test(Ls[--k])); Ls[k] = '1 Panoptic Mirror';
    await p.fill('#deckText', Ls.join('\n')); await p.click('#loadDeck');
    await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 90000 });
    const view = async nm => { await p.evaluate(n => { const c = window.__isf.deck.unique.find(x => x.name === n); window.__isfApi.viewCard(c); }, nm); await p.waitForSelector('#lightbox.show .lb-report', { timeout: 5000 }); await p.waitForTimeout(450); };
    const ok = await p.evaluate(() => { const c = window.__isf.deck.unique.find(x => x.a.coverageLevel === 'ok' && !(x.a.isLand && /Basic/.test(x.type_line))); return c && c.name; });
    const part = 'Panoptic Mirror';
    await p.evaluate(() => { const c = window.__isf.deck.unique.find(x => x.name === 'Panoptic Mirror'); c.a.coverage = [{ text: 'A wording the engine does not read yet.', status: 'partial' }]; c.a.coverageLevel = 'partial'; });          // a partial card, whatever the engine has learned by now
    if (mode === 'ok') { await p.evaluate(() => window.__isfApi.showTab('table')); await p.waitForTimeout(500); }          // the mode sent is the tab you are in
    await view(ok);
    const btn = '#lightbox .lb-report';
    const geo = await p.evaluate(() => { const b = document.querySelector('#lightbox .lb-report'), r = b.getBoundingClientRect(), n = document.querySelector('#lightbox .lb-report-note').getBoundingClientRect(); return { fits: r.right <= innerWidth && n.right <= innerWidth && r.left >= 0, h: r.height, w: r.width, text: b.textContent }; });
    check(`${L}: present for a fully understood card (${ok}), fits the width, reads "Not working as intended"`, /Not working as intended/.test(geo.text) && geo.fits && geo.h >= 32, JSON.stringify(geo));
    if (label === 'iPhone' && mode === 'ok') { await p.locator(btn).scrollIntoViewIfNeeded(); await p.waitForTimeout(300); await p.screenshot({ path: path.join(__dirname, '..', '..', 'docs', 'mockups', 'card-feedback-phone.png') }); }
    await p.keyboard.press('Escape'); await p.waitForTimeout(250);
    await view(part);
    check(`${L}: present for a partial card (${part})`, await p.isVisible(btn));
    if (mode === 'unconfigured') {
            const [pop] = await Promise.all([p.waitForEvent('popup', { timeout: 5000 }).catch(() => null), p.click(btn)]);
      if (pop) await pop.waitForLoadState('commit').catch(() => {});
      const u = pop && new URL(pop.url());
      const q = u && u.searchParams;
      check(`${L}: no endpoint: opens the GitHub link ('Teach: Panoptic Mirror', labels unlearned+reported, re-test line first, no deck)`, !!u && /github\.com\/.+\/issues\/new/.test(pop.url()) && q.get('title') === 'Teach: Panoptic Mirror' && q.get('labels') === 'unlearned,reported' && /^USER REPORT[^\n]*every mode/.test(q.get('cards')) && /Mode: /.test(q.get('cards')) && !/Frodo|Sol Ring|\n1 /.test(q.get('cards')), u && String(q.get('cards')).slice(0, 200));
      check(`${L}: nothing POSTed, no page errors`, !posts.length && !errs.length, errs.join('; '));
      await ctx.close(); continue;
    }
    await p.fill('#lightbox .lb-report-note', mode === 'ok' ? 'it never gives creatures 1/1' : '');
    await p.click(btn); await p.waitForFunction(() => /^(Reported|Send failed)/.test(document.querySelector('#lightbox .lb-report').textContent), null, { timeout: 8000 }).catch(() => {});
    await p.waitForTimeout(300);
    const t1 = posts[0], txt = await p.textContent(btn);
    check(`${L}: one tap posts exactly one request: kind teach, source report, one card with its unread lines, version, mode, client id, no deck`, posts.length === 1 && t1.kind === 'teach' && t1.source === 'report' && t1.cards.length === 1 && t1.cards[0].name === 'Panoptic Mirror' && t1.cards[0].lines.length > 0 && /^v/.test(t1.version) && t1.mode === (mode === 'ok' ? 'Practice' : '') && /^c[a-z0-9]+$/.test(t1.cid) && t1.deck === null, JSON.stringify(t1).slice(0, 260));
    check(`${L}: the payload holds no decklist and no other card`, !!t1 && t1.deck === null && t1.cards.length === 1 && !JSON.stringify(t1).includes('Opalescence') && JSON.stringify(t1).length < 1500);
    if (mode === 'ok') {
      check(`${L}: the typed note is included; the button reads "Reported ✓"`, t1.note === 'it never gives creatures 1/1' && /Reported/.test(txt), txt);
      await p.click(btn, { force: true }); await p.waitForTimeout(400);
      check(`${L}: the second tap is a no-op`, posts.length === 1);
      await p.keyboard.press('Escape'); await p.waitForTimeout(250); await view(part);
      check(`${L}: reopened in the same session it still reads "Reported ✓" and does nothing`, /Reported/.test(await p.textContent(btn)) && (await p.click(btn, { force: true }), await p.waitForTimeout(300), posts.length === 1));
      await p.keyboard.press('Escape'); await p.waitForTimeout(250); await view(ok);
      await p.click(btn); await p.waitForFunction(() => /Reported/.test(document.querySelector('#lightbox .lb-report').textContent), null, { timeout: 8000 }).catch(() => {});
      check(`${L}: with no note typed the send still works (the note is never required)`, posts.length === 2 && posts[1].note === '' && posts[1].cards[0].name === ok);
    } else {
      check(`${L}: a failed send shows the GitHub fallback label`, /Send failed/.test(txt), txt);
      const [pop] = await Promise.all([p.waitForEvent('popup', { timeout: 5000 }).catch(() => null), p.click(btn)]);
      check(`${L}: the next tap opens the GitHub link and sends nothing more`, !!pop && /github\.com/.test(pop.url()) && posts.length === 1);
    }
    if (mode === 'ok') {          // Codex P2: typing in the note must not drive the viewer's keyboard shortcuts (Left/Right turn the card, f flips it)
      const names = await p.evaluate(() => { const u = window.__isf.deck.unique, a = u[u.length - 2], c = u[u.length - 1]; window.__isfApi.viewCard(a, [a, c]); return [a.name, c.name]; });
      await p.waitForSelector('#lightbox.show .lb-report-note', { timeout: 5000 });
      await p.click('#lightbox .lb-report-note'); await p.keyboard.type('f'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowRight');
      const after = await p.evaluate(() => ({ name: (document.querySelector('#lightbox .lb-name') || {}).textContent, note: (document.querySelector('#lightbox .lb-report-note') || {}).value }));
      check(`${L}: arrow keys and f typed in the note do not turn or flip the card, and the note keeps its text`, after.name === names[0] && after.note === 'f', JSON.stringify(after) + ' ' + names[0]);
    }
    check(`${L}: no page errors`, !errs.length, errs.join('; '));
    await ctx.close();
  }
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
