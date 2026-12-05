// The card menu is the PC pop-up on every device (the owner, 2026-12-05): on a touch viewport (phone, iPad, both ways) it opens beside the card, as wide as on a
// PC (not a full-width bottom sheet), fully inside the screen, in Practice (long-press), Duel and Pod (selectCard); an option and Back work; an outside tap only closes it.
// CTX_SHOTS=<folder> saves a screenshot of each menu. Needs playwright, a static server on :8800 (node tests/run.js --ui ctx-popup) and internet access to Scryfall.
const { chromium, devices } = require('playwright');
const { pin } = require('../ui-seed');
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const phone = (w, h) => ({ ...devices['iPhone 13'], viewport: { width: w, height: h }, screen: { width: w, height: h }, deviceScaleFactor: 1 });
const RUNS = [
  ['desktop 1440x900', { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, false],
  ['iPhone 13', { ...devices['iPhone 13'], deviceScaleFactor: 1 }, true],
  ['iPhone 13 sideways', phone(844, 390), true],
  ['iPad Pro 11', { ...devices['iPad Pro 11'], deviceScaleFactor: 1 }, true],
  ['iPad Pro 11 sideways', { ...devices['iPad Pro 11 landscape'], deviceScaleFactor: 1 }, true],
  ['iPad gen 7', { ...devices['iPad (gen 7)'], deviceScaleFactor: 1 }, true],
  ['iPad gen 7 sideways', { ...devices['iPad (gen 7) landscape'], deviceScaleFactor: 1 }, true],
];
const ONLY = process.env.CTX_ONLY ? new RegExp(process.env.CTX_ONLY) : null, SHOTS = process.env.CTX_SHOTS;
(async () => {
  const b = await chromium.launch();
  for (const [name, dev, touch] of RUNS) {
    if (ONLY && !ONLY.test(name)) continue;
    const ctx = await b.newContext({ ...dev, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { const s = JSON.parse(localStorage.getItem('isf_sound') || '{}'); if (s.bg == null) { s.bg = false; localStorage.setItem('isf_sound', JSON.stringify(s)); } } catch (e) {} });
    await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {          // Scryfall is the only external host: proxied, anything else is aborted
      const q = route.request(), c = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: c });
      try {
        const res = await fetch(q.url(), { method: q.method(), headers: { 'User-Agent': 'goldfish-calc-test/0.1', 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(q.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: q.method() === 'POST' ? q.postData() : undefined });
        route.fulfill({ status: res.status, headers: { ...c, 'content-type': res.headers.get('content-type') || '' }, body: Buffer.from(await res.arrayBuffer()) });
      } catch (e) { route.abort(); }
    });
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://127.0.0.1:8800/');
    await p.fill('#deckText', fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8'));
    await p.click('#loadDeck');
    await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 90000 });
    await p.waitForTimeout(1500);
    const geo = () => p.evaluate(() => { const m = document.querySelector('#ctxMenu'), r = m.getBoundingClientRect(), sel = document.querySelector('.sel-card'); return { shown: getComputedStyle(m).display !== 'none', l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, vw: innerWidth, vh: innerHeight, btn: Math.min(...[...m.querySelectorAll('button')].map(x => x.getBoundingClientRect().height)), glow: !!sel, bar: !!document.querySelector('.sel-preview'), back: (m.querySelector('.ctx-cancel') || {}).textContent }; });
    const popup = (tag, s, touchDev) => {
      check(`${name}: ${tag}: the menu is open`, s.shown);
      check(`${name}: ${tag}: a pop-up, not a full-width sheet (${Math.round(s.w)} of ${s.vw} px)`, s.w < s.vw * (s.vw < 500 ? .8 : .5) && s.w >= 140, Math.round(s.w) + ' px');
      check(`${name}: ${tag}: fully inside the screen`, s.l >= 0 && s.r <= s.vw && s.t >= 0 && s.b <= s.vh, `${Math.round(s.l)}-${Math.round(s.r)} x ${Math.round(s.t)}-${Math.round(s.b)} of ${s.vw}x${s.vh}`);
      check(`${name}: ${tag}: no enlarged preview${touchDev ? ', the tapped card stays lifted and glowing' : ''}`, !s.bar && (!touchDev || s.glow));
      if (touchDev) check(`${name}: ${tag}: a row is at least 36 px tall`, s.btn >= 36, Math.round(s.btn) + ' px');
    };
    const shot = async tag => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${tag}-${name.replace(/ /g, '-')}.png`) }); };

    // ---- Practice: long-press (touch) or right-click (mouse) a hand card ----
    await p.click('[data-tab=table]'); await pin(p);
    await p.click('#tNew'); await p.waitForTimeout(600);
    const first = await p.evaluate(() => { const els = [...document.querySelectorAll('#zHand .mtg')], last = els[els.length - 1]; last.scrollIntoView({ block: 'nearest' }); const r = last.getBoundingClientRect(); return { iid: last.dataset.iid, x: r.left + r.width / 2, y: r.top + r.height / 3, n: window.__isf.game.hand.length }; });
    if (touch) await p.evaluate(({ x, y, iid }) => { const el = document.querySelector(`#zHand .mtg[data-iid="${iid}"]`); el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', clientX: x, clientY: y, pointerId: 7 })); }, first);
    else await p.mouse.click(first.x, first.y, { button: 'right' });
    await p.waitForTimeout(touch ? 800 : 300);
    let s = await geo(); popup('Practice', s, touch); await shot('practice');
    const labels = await p.$$eval('#ctxMenu button', bs => bs.map(x => x.textContent));
    check(`${name}: Practice: the menu lists the card's options and Back`, labels.length > 3 && labels[labels.length - 1] === 'Back', labels.slice(0, 3).join(' | '));
    if (touch) await p.evaluate(() => document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch' })));
    await p.waitForTimeout(450);          // past the 350 ms guard
    await p.click('#ctxMenu .ctx-cancel'); await p.waitForTimeout(200);
    s = await geo(); check(`${name}: Practice: Back closes the menu and nothing is played`, !s.shown && !s.glow && (await p.evaluate(() => window.__isf.game.hand.length)) === first.n);
    // an option: View card opens the viewer
    if (touch) await p.evaluate(({ x, y, iid }) => { document.querySelector(`#zHand .mtg[data-iid="${iid}"]`).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', clientX: x, clientY: y, pointerId: 8 })); }, first);
    else await p.mouse.click(first.x, first.y, { button: 'right' });
    await p.waitForTimeout(touch ? 800 : 300);
    if (touch) await p.evaluate(() => document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch' })));
    await p.waitForTimeout(450);
    await p.evaluate(() => [...document.querySelectorAll('#ctxMenu button')].find(x => /View card/.test(x.textContent)).click()); await p.waitForTimeout(500);
    check(`${name}: Practice: an option runs (View card opens the viewer, the menu closes)`, await p.isVisible('#lightbox.show') && !(await geo()).shown);
    await p.evaluate(() => document.querySelector('#lightbox .lb-x').click()); await p.waitForTimeout(300);

    // ---- Duel and Pod: the engine's own selectCard on a card of the human seat ----
    for (const [mode, tab] of [['duel', '#tab-duel'], ['pod', '#tab-pod']]) {
      await p.evaluate(t => t === 'pod' ? window.__isfShowTab('pod') : document.querySelector(`.tab[data-tab="${t}"]`).click(), mode); await p.waitForTimeout(700);
      for (const sel of await p.$$(`${tab} .vs-opp`)) await sel.selectOption('');
      await p.selectOption(`${tab} .vs-you`, 'human');
      await pin(p); await p.click(`${tab} .vs-new`);
      await p.waitForFunction(m => { const g = window.__isfVersus[m].game; return g && g.phase === 'mull'; }, mode, { timeout: 60000 });
      await p.evaluate(t => document.querySelector(t + ' .vs-keep').click(), tab);
      await p.waitForFunction(m => { const g = window.__isfVersus[m].game; return g && (g.phase === 'main' || g.over); }, mode, { timeout: 40000 });
      await p.waitForTimeout(600);
      const ran = await p.evaluate(tab => { window.__ranOpt = 0; const els = [...document.querySelectorAll(tab + ' .vs-hand .mtg')]; const el = els[els.length - 1]; el.scrollIntoView({ block: 'nearest' }); window.__isfApi.selectCard(el, window.__isfApi.cardOf(el), [['Do it', () => { window.__ranOpt++; }, 'primary'], ['Other option', () => {}]]); return true; }, tab);
      await p.waitForTimeout(500);
      s = await geo(); popup(mode === 'duel' ? 'Duel' : 'Pod', s, touch); await shot(mode);
      // a tap outside only closes it (the backdrop), nothing runs
      await p.mouse.click(2, Math.round(s.vh / 2)); await p.waitForTimeout(200);
      s = await geo(); check(`${name}: ${mode}: a tap outside closes the menu and runs nothing`, !s.shown && !s.glow && (await p.evaluate(() => window.__ranOpt)) === 0);
      await p.evaluate(tab => { const els = [...document.querySelectorAll(tab + ' .vs-hand .mtg')]; const el = els[els.length - 1]; window.__isfApi.selectCard(el, window.__isfApi.cardOf(el), [['Do it', () => { window.__ranOpt++; }, 'primary'], ['Other option', () => {}]]); }, tab);
      await p.waitForTimeout(450);
      await p.evaluate(() => document.querySelector('#ctxMenu button.primary').click()); await p.waitForTimeout(200);
      check(`${name}: ${mode}: the option runs and closes the menu`, (await p.evaluate(() => window.__ranOpt)) === 1 && !(await geo()).shown);
    }
    check(`${name}: no page errors`, !errs.length, errs.join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
