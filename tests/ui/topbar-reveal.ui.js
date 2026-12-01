// T-149: during a game (table focus on) the top bar stays hidden; it slides in when the player moves to another page (tab, menu) or pulls the screen
// down from the top edge, and goes away again (tap on the table, swipe up, or about 4 s idle). The table never changes height.
// Table focus is off in scripted browsers, so the test turns it on (isf_focus=on). Needs playwright, a server on :8800, internet access to Scryfall.
// TOPBAR_SHOTS=dir writes before/after screenshots.
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const phone = (w, h) => ({ ...devices['iPhone 13'], viewport: { width: w, height: h }, screen: { width: w, height: h }, deviceScaleFactor: 1 });
const SIZES = [['portrait 390x844', phone(390, 844)], ['landscape 844x390', phone(844, 390)]];
const shots = process.env.TOPBAR_SHOTS; if (shots) fs.mkdirSync(shots, { recursive: true });
(async () => {
  const b = await chromium.launch();
  for (const [name, dev] of SIZES) {
    const ctx = await b.newContext({ ...dev, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); localStorage.setItem('isf_autosave', '0'); localStorage.setItem('isf_focus', 'on'); } catch (e) {} });
      await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
        const q = route.request(), c = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
        if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: c });
        try {
          const res = await fetch(q.url(), { method: q.method(), headers: { 'User-Agent': 'goldfish-calc-test/0.1', 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(q.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: q.method() === 'POST' ? q.postData() : undefined });
          route.fulfill({ status: res.status, headers: { ...c, 'content-type': res.headers.get('content-type') || '' }, body: Buffer.from(await res.arrayBuffer()) });
        } catch (e) { route.abort(); }
      });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    const cdp = await ctx.newCDPSession(p);
    await p.goto('http://127.0.0.1:8800/');
    await p.selectOption('#optFormat', '60', { force: true });
    await p.fill('#deckText', ['24 Island', '4 Brainstorm', '4 Ponder', '4 Opt', '24 Mountain'].join('\n'));
    await p.click('#loadDeck');
    await p.waitForFunction(() => window.__isf && window.__isf.deck && window.__isf.cards.length > 3, null, { timeout: 90000 });
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const shown = () => p.evaluate(() => { const tb = document.querySelector('.topbar'), r = tb.getBoundingClientRect(), c = getComputedStyle(tb); return c.visibility !== 'hidden' && r.bottom > 5 && r.top >= -1; });
    const eventually = async f => { for (let i = 0; i < 25; i++) { if (await f()) return true; await p.waitForTimeout(100); } return false; };   // the page is busy playing: allow a moment
    const open = () => p.evaluate(() => document.body.classList.contains('tbar-open'));
    const tableH = tab => p.evaluate(tab => { const e = document.querySelector(tab === 'table' ? '#tab-table' : '#tab-' + tab + ' .vs-screen'); return Math.round(e.getBoundingClientRect().height); }, tab);
    const shot = async n => { if (shots) await p.screenshot({ path: path.join(shots, n + '.jpg'), type: 'jpeg', quality: 55, clip: { x: 0, y: 0, width: dev.viewport.width, height: Math.min(dev.viewport.height, 260) } }); };
    for (const tab of ['table', 'duel', 'pod']) {
      const L = `${name}, ${tab === 'table' ? 'Practice' : tab === 'duel' ? 'Duel' : 'Pod'}`;
      await p.evaluate(t => document.querySelector(`.tab[data-tab=${t}]`).click(), tab);
      if (tab !== 'table') await p.evaluate(t => document.querySelector(`#tab-${t} .vs-new`).click(), tab);
      await p.waitForFunction(() => document.body.classList.contains('tfocus'), null, { timeout: 20000 });
      await p.waitForTimeout(300);
      // the arrival from a tab shows the bar for a moment; put it away so we test the in-game state
      await p.evaluate(() => window.__isfFocus.hide()); await p.waitForTimeout(400);
      const h0 = await tableH(tab);
      check(`${L}: the bar is hidden in the game`, !(await shown()) && !(await open()));
      await shot(`${name.split(' ')[0]}-${tab}-1-hidden`);
      // a short drag from the middle of the screen does nothing
      await touch('touchStart', 60, 300); await touch('touchMove', 60, 380); await touch('touchEnd');
      await p.waitForTimeout(150);
      check(`${L}: a drag in the middle of the table does not show the bar`, !(await open()));
      // pull down from the top edge
      await touch('touchStart', 120, 4); await touch('touchMove', 120, 30); await touch('touchMove', 120, 90);
      await p.waitForTimeout(350);
      check(`${L}: a pull-down from the top edge shows the bar`, await eventually(async () => (await shown()) && (await open())));
      check(`${L}: the table height is the same while the bar is shown`, (await tableH(tab)) === h0, h0 + ' vs ' + (await tableH(tab)));
      await shot(`${name.split(' ')[0]}-${tab}-2-pulled`);
      await touch('touchEnd');
      await p.waitForTimeout(100);
      check(`${L}: the bar stays after the finger lifts`, await shown());
      // swipe up puts it away
      await touch('touchStart', 120, 500); await touch('touchMove', 120, 470); await touch('touchMove', 120, 430); await touch('touchMove', 120, 390); await touch('touchEnd');
      await p.waitForTimeout(450);
      check(`${L}: a swipe up hides the bar`, await eventually(async () => !(await shown()) && !(await open())));
      // a tab change shows it
      await p.evaluate(t => window.__isfShowTab(t), tab === 'table' ? 'duel' : 'table');
      await p.evaluate(t => window.__isfShowTab(t), tab);
      await p.waitForTimeout(350);
      check(`${L}: a tab change shows the bar over the game`, tab === 'table' || tab === 'duel' || tab === 'pod' ? await eventually(shown) : true);
      check(`${L}: the table height is the same after the tab change`, (await tableH(tab)) === h0, h0 + ' vs ' + (await tableH(tab)));
      // tap on the table puts it away
      await p.evaluate(() => window.__isfFocus.hide()); await p.waitForTimeout(350);
      await p.evaluate(() => window.__isfFocus.reveal()); await p.waitForTimeout(350);
      await p.mouse.click(dev.viewport.width / 2, dev.viewport.height - 6);
      await p.waitForTimeout(450);
      check(`${L}: a tap on the table hides the bar`, await eventually(async () => !(await shown())));
      // the menu button still opens it
      await p.evaluate(() => document.querySelector('.focus-menu').click()); await p.waitForTimeout(350);
      check(`${L}: the menu button still opens the bar`, await eventually(shown));
      // idle: it goes by itself after about 4 s
      await p.waitForTimeout(3300);
      check(`${L}: the bar hides by itself after about 4 s`, await eventually(async () => !(await shown()) && !(await open())));
      check(`${L}: the table height never changed`, (await tableH(tab)) === h0);
    }
    check(`${name}: no page errors`, !errs.length, errs[0]);
    await ctx.close();
  }
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
