// ui-scroll: every one-line bar that can be wider than the phone scrolls (script and a real touch drag), shows an edge fade while there is more,
// reaches its last item, keeps the newest item of the stack strip in view without fighting the person's finger, and never makes the page scroll sideways.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const frodo = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8');
const SHOTS = process.env.SCROLL_SHOTS;
(async () => {
  const b = await chromium.launch();
  for (const [vn, w, h] of [['phone portrait', 390, 844], ['phone landscape', 844, 390]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { localStorage.setItem('isf_dice', '0'); try { const d = JSON.parse(localStorage.getItem('isf_display') || '{}'); d.payChoose = false; localStorage.setItem('isf_display', JSON.stringify(d)); localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); localStorage.setItem('isf_tutorial_off', '1'); } catch (e) {} });
    await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
      const q = route.request(), c = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: c });
      try { const r = await fetch(q.url(), { method: q.method(), headers: { 'User-Agent': 'goldfish-calc-test/0.1', 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(q.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: q.method() === 'POST' ? q.postData() : undefined }); route.fulfill({ status: r.status, headers: { ...c, 'content-type': r.headers.get('content-type') || '' }, body: Buffer.from(await r.arrayBuffer()) }); } catch (e) { route.abort(); }
    });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    const cdp = await ctx.newCDPSession(p);
    await p.goto('http://127.0.0.1:8800/'); await p.fill('#deckText', frodo); await p.click('#loadDeck');
    await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 90000 }); await p.waitForTimeout(1500);
    const noPageX = () => p.evaluate(() => document.scrollingElement.scrollWidth <= document.scrollingElement.clientWidth);
    // make a strip longer than the screen by cloning its first child, then test it
    const strip = async (sel, label, shot) => {
      await p.evaluate(s => { const el = document.querySelector(s); el.dataset.testClones = '1'; for (let i = 0; i < 14; i++) { const kids = [...el.children].filter(k => !k.classList.contains('row-label')), c = kids[kids.length - 1].cloneNode(true); c.removeAttribute('id'); c.classList.add('test-clone'); el.appendChild(c); } }, sel);
      await p.waitForTimeout(250);
      const st = () => p.$eval(sel, e => ({ l: e.scrollLeft, max: e.scrollWidth - e.clientWidth, r: e.classList.contains('more-r'), ml: e.classList.contains('more-l'), hs: e.classList.contains('hs'), ov: getComputedStyle(e).overflowX, oy: getComputedStyle(e).overflowY, mask: getComputedStyle(e).maskImage || getComputedStyle(e).webkitMaskImage }));
      let s = await st();
      check(`${vn}: ${label} is wider than the screen and scrollable`, s.max > 20 && /auto|scroll/.test(s.ov), JSON.stringify({ max: s.max, ov: s.ov }));
      check(`${vn}: ${label} shows an edge fade on the side with more`, s.r && !s.ml && /gradient/.test(s.mask || ''), s.mask && s.mask.slice(0, 40));
      if (shot && SHOTS) await p.screenshot({ path: path.join(SHOTS, `${shot}-after-${w}.jpg`), type: 'jpeg', quality: 55 });
      await p.$eval(sel, e => { e.scrollLeft = 60; }); await p.waitForTimeout(150);
      s = await st(); check(`${vn}: ${label} scrolls by script`, s.l > 30 && s.ml, 'scrollLeft ' + s.l);
      await p.$eval(sel, e => { e.scrollLeft = 0; }); await p.waitForTimeout(150);
      const box = await p.$eval(sel, e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + Math.min(r.height / 2, 30) }; });
      const tp = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: box.y, id: 1 }] });          // a real finger: down, drag left, up
      await tp('touchStart', box.x + 70); for (let i = 1; i <= 14; i++) { await tp('touchMove', box.x + 70 - i * 10); await p.waitForTimeout(16); } await tp('touchEnd', 0);
      await p.waitForTimeout(500); s = await st(); check(`${vn}: ${label} scrolls by a touch drag`, s.l > 40, 'scrollLeft ' + s.l);
      await p.$eval(sel, e => { e.scrollLeft = 1e6; }); await p.waitForTimeout(200);
      const end = await p.$eval(sel, e => { const k = e.lastElementChild.getBoundingClientRect(), r = e.getBoundingClientRect(); return k.right <= r.right + 2 && !e.classList.contains('more-r') && e.classList.contains('more-l'); });
      check(`${vn}: the last item of ${label} can be brought into view (fade moves to the other side)`, end);
      await p.$eval(sel, e => { e.scrollLeft = 0; });
      check(`${vn}: ${label}: the page does not scroll sideways`, await noPageX());
    };
    // Practice with a game in progress
    await p.evaluate(() => document.querySelector('[data-tab=table]').click()); await p.waitForTimeout(500);
    await p.evaluate(() => { const f = document.getElementById('tFast'); if (f && !f.checked) f.click(); }); await p.evaluate(() => document.getElementById('tAutoTo').click()); await p.waitForTimeout(9000);
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `practice-before-after-${w}.jpg`), type: 'jpeg', quality: 55 });
    if (w < 600) await strip('.table-controls', 'the Practice button bar', null);          // wider than the phone held upright; held sideways it fits the screen
    await strip('.hud', 'the Practice stats bar (HUD)', null);
    if (w < 600) await strip('#zLands', 'a battlefield row (lands)', null);          // sideways the rows shrink their cards to fit (nothing to scroll)
    // the stack strip in the choice sheet
    await p.evaluate(() => { const u = window.__isf.deck.unique.filter(c => !c.a.isLand); window.__stack = u.slice(1, 11).map((c, i) => ({ name: c.name, who: 'Zimone', kind: i % 2 ? 'ability' : 'spell', card: c, text: 'item ' + i }));
      window.__isfChoices.ask({ kind: 'counter', title: 'Zimone casts ' + u[0].name, text: 'x', multi: false, min: 1, max: 1, def: [], none: 'Let it resolve', noAuto: true, spell: u[0], spellNote: 'on the stack', stack: window.__stack, options: [{ k: 0, name: u[11].name, card: u[11], note: 'x' }] }); });
    await p.waitForSelector('.ch-sheet', { timeout: 8000 }); await p.evaluate(() => { document.querySelector('.ch-stack').open = true; }); await p.waitForTimeout(500);
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `stack-before-after-${w}.jpg`), type: 'jpeg', quality: 55 });
    const L = '.ch-stack-list';
    const stackOk = await p.$eval(L, e => e.scrollWidth > e.clientWidth + 20);
    check(`${vn}: the stack strip holds more items than fit`, stackOk);
    const inView = () => p.$eval(L, e => { const k = e.firstElementChild.getBoundingClientRect(), r = e.getBoundingClientRect(); return k.left >= r.left - 1 && k.right <= r.right + 1; });
    check(`${vn}: the newest stack item (first) is in view when the stack opens`, await inView());
    await p.$eval(L, e => { e.scrollLeft = 1e6; }); await p.waitForTimeout(300);
    check(`${vn}: the person can scroll back to the earliest entries (last item reachable)`, await p.$eval(L, e => { const k = e.lastElementChild.getBoundingClientRect(), r = e.getBoundingClientRect(); return k.right <= r.right + 2 && e.classList.contains('more-l'); }));
    await p.evaluate(() => { const l = document.querySelector('.ch-stack-list'), n = l.firstElementChild.cloneNode(true); n.classList.add('pushed'); l.insertBefore(n, l.firstChild); });
    await p.waitForTimeout(500);
    check(`${vn}: a newly pushed stack item is brought into view`, await inView());
    const box = await p.$eval(L, e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await p.$eval(L, e => { e.scrollLeft = 300; }); await p.waitForTimeout(200);
    await p.dispatchEvent(L, 'touchstart', {}); const before = await p.$eval(L, e => e.scrollLeft);
    await p.evaluate(() => { const l = document.querySelector('.ch-stack-list'); l.insertBefore(l.firstElementChild.cloneNode(true), l.firstChild); }); await p.waitForTimeout(500);
    check(`${vn}: it does not jump while the person is scrolling it`, Math.abs((await p.$eval(L, e => e.scrollLeft)) - before) < 120, 'scrollLeft ' + before + ' -> ' + await p.$eval(L, e => e.scrollLeft));
    // keyboard
    await p.$eval(L, e => { e.scrollLeft = 0; e.focus(); }); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(600);
    check(`${vn}: the stack strip scrolls with the arrow keys`, await p.$eval(L, e => e.scrollLeft > 40));
    check(`${vn}: no page errors`, errs.length === 0, errs.slice(0, 2).join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
