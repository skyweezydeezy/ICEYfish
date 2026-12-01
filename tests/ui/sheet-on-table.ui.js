// Owner report: "in full screen mode on desktop the decision pop up falls below the tabletop. it should show on the table top".
// Table focus on (body.tfocus) and the browser's real full screen on (the bar's Full screen button), at 1280x800 and 1920x1080: the choose-X
// sheet of the Duel table and of the Practice table lies inside the viewport and inside the table's box, and its Cancel and primary buttons
// are on screen and not covered by anything else. Needs playwright, a static server on :8800 and internet access to Scryfall.
const { chromium } = require('playwright');
const viewerPick = require('./viewer-pick.helper.js');
const fs = require('fs'), path = require('path');
const UA = 'goldfish-calc-test/0.1';
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const deckText = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8').replace('1 Arcane Signet', '1 Hangarback Walker');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { const d = JSON.parse(localStorage.getItem('isf_display') || '{}'); if (d.payChoose == null) { d.payChoose = false; localStorage.setItem('isf_display', JSON.stringify(d)); } } catch (e) {} localStorage.setItem('isf_dice', '0'); localStorage.setItem('isf_focus', 'on'); });
  await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
    const r = route.request(); const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    try { const res = await fetch(r.url(), { method: r.method(), headers: { 'User-Agent': UA, 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(r.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: r.method() === 'POST' ? r.postData() : undefined });
      route.fulfill({ status: res.status, headers: { ...cors, 'content-type': res.headers.get('content-type') || 'application/octet-stream' }, body: Buffer.from(await res.arrayBuffer()) }); } catch (e) { route.abort(); }
  });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/');
  await p.fill('#deckText', deckText); await p.click('#loadDeck');
  await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 120000 }); await p.waitForTimeout(1000);
  // where the open sheet is, against the viewport and the table; its buttons must be hit by a click at their centre
  const where = box => p.evaluate(sel => {
    const s = document.querySelector('.ch-sheet'), t = document.querySelector(sel), r = e => e.getBoundingClientRect(), a = r(s), tb = r(t), vw = innerWidth, vh = innerHeight;
    const hit = e => { const c = r(e), x = (c.left + c.right) / 2, y = (c.top + c.bottom) / 2, top = document.elementFromPoint(x, y); return !!top && (top === e || e.contains(top) || top.contains(e)); };
    return { vp: [vw, vh], sheet: [a.left, a.top, a.right, a.bottom].map(Math.round), table: [tb.left, tb.top, tb.right, tb.bottom].map(Math.round), tfocus: document.body.classList.contains('tfocus'), full: !!document.fullscreenElement,
      inView: a.left >= 0 && a.top >= 0 && a.right <= vw && a.bottom <= vh, onTable: a.left >= tb.left - 1 && a.right <= tb.right + 1 && a.top >= tb.top - 1 && a.bottom <= tb.bottom + 1,
      okHit: hit(s.querySelector('.ch-ok')), cancelHit: hit(s.querySelector('.ch-cancel')), autoHit: hit(s.querySelector('.ch-auto')) };
  }, box);
  const sizeFull = async (w, h) => { if (await p.evaluate(() => !!document.fullscreenElement)) { await p.evaluate(() => document.exitFullscreen()); await p.waitForTimeout(500); } await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(400); await fullScreenOn(); };
  const fullScreenOn = async () => { await p.evaluate(() => document.body.classList.add('tbar-open')); const f = await p.$('.topbar button[title="Full screen on or off"]'); if (f) { await f.click(); await p.waitForTimeout(800); } await p.evaluate(() => document.body.classList.remove('tbar-open')); };

  // ---------- Duel ----------
  await p.click('[data-tab=duel]'); await p.selectOption('#tab-duel .vs-opp', ''); await p.click('#tab-duel .vs-new');
  await p.waitForFunction(() => { const g = window.__isfVersus.duel.game; return g && g.phase === 'mull'; }, null, { timeout: 60000 });
  await p.click('#tab-duel .vs-keep');
  await p.waitForFunction(() => window.__isfVersus.duel.game.phase === 'main', null, { timeout: 60000 });
  await p.evaluate(() => { const G = window.Goldfish, me = window.__isfVersus.duel.game.games[0], land = me.deck.unique.find(c => /Basic Land/.test(c.type_line || ''));
    for (let i = 0; i < 6; i++) { const q = G.enterWithTriggers(me, { iid: me.nextIid++, card: land }, {}, []); q.sick = false; q.tapped = false; }
    me.hand = []; const hw = { iid: me.nextIid++, card: me.deck.unique.find(c => c.name === 'Hangarback Walker') }; me.hand.push(hw); window.__hw = hw.iid; window.__isfVersus.redraw('duel'); });
  for (const [w, h] of [[1280, 800], [1920, 1080]]) {
    await sizeFull(w, h); await p.waitForTimeout(500);
    await p.evaluate(() => { const a = document.getElementById('bgAsk'); if (a) a.remove(); document.querySelector('#tab-duel .vs-card[data-iid="' + window.__hw + '"]').click(); });
    await viewerPick(p); await p.waitForSelector('.ch-sheet', { timeout: 15000 }); await p.waitForTimeout(300);
    const r = await where('#tab-duel .vs-game');
    check(`Duel ${w}x${h}, table focus + full screen: the sheet is inside the viewport and on the table`, r.tfocus && r.inView && r.onTable, JSON.stringify(r));
    check(`Duel ${w}x${h}: Choose, Cancel and the autopilot button are on screen and not covered`, r.okHit && r.cancelHit && r.autoHit);
    await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('.ch-sheet'), null, { timeout: 10000 });
  }

  // ---------- Practice ----------
  await p.evaluate(() => document.querySelector('[data-tab=table]').click()); await p.waitForFunction(() => window.__isf.game && !window.__isf.busy, null, { timeout: 60000 });
  await p.evaluate(() => { const G = window.Goldfish, g = window.__isf.game, find = n => g.deck.unique.find(c => c.name === n);
    g.hand = []; g.battlefield = []; g.floating = []; for (let i = 0; i < 6; i++) { const q = G.enterWithTriggers(g, { iid: g.nextIid++, card: g.deck.unique.find(c => /Basic Land/.test(c.type_line || '')) }, {}, []); q.sick = false; q.tapped = false; q.enteredTurn = 0; }
    const sp = { iid: g.nextIid++, card: find('Hangarback Walker') }; g.hand.push(sp); window.__pw = sp.iid; });
  await p.click('#zLibrary .card-back'); await p.waitForTimeout(500);
  for (const [w, h] of [[1280, 800], [1920, 1080]]) {
    await sizeFull(w, h); await p.waitForTimeout(500);
    await p.evaluate(() => { const a = document.getElementById('bgAsk'); if (a) a.remove(); });
    await p.click(`#zHand .mtg[data-iid="${await p.evaluate(() => window.__pw)}"]`, { modifiers: ['Control'] }); await p.waitForSelector('.ch-sheet', { timeout: 15000 }); await p.waitForTimeout(300);
    const r = await where('body.tfocus main');
    check(`Practice ${w}x${h}, table focus + full screen: the sheet is inside the viewport and on the table`, r.tfocus && r.inView && r.onTable, JSON.stringify(r));
    check(`Practice ${w}x${h}: Choose, Cancel and the autopilot button are on screen and not covered`, r.okHit && r.cancelHit && r.autoHit);
    await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('.ch-sheet') && !window.__isf.busy, null, { timeout: 10000 });
  }
  check('real full screen was on during the test', await p.evaluate(() => !!document.fullscreenElement));
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' || '));
  await b.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL  threw ' + (e.stack || e)); process.exit(1); });
