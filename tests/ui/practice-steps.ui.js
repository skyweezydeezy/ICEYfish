// T-157 ui-phases: the Practice table shows WHICH STEP of the turn is being played. The step strip (Untap · Upkeep · Draw · Main 1 · Combat · Main 2 · End)
// sits in the HUD (in flow, so table focus mode keeps it), the lit step moves through the turn, steps already played are dimmed, and the Game log
// names each step (quiet headings under the Turn heading) in which something happened. Sizes: desktop, phone portrait, and focus mode on both.
// Run it alone: node tests/ui/practice-steps.ui.js   (SHOTS=dir writes the screenshots, deviceScaleFactor 2). Needs a server on :8800 and Scryfall (or the cache).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const CACHE = path.join(os.tmpdir(), 'isf-scryfall-cache'); try { fs.mkdirSync(CACHE, { recursive: true }); } catch (e) { /* read-only */ }
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const SIZES = [['desktop 1440x900', 1440, 900, false, false], ['desktop 1440x900 focus', 1440, 900, false, true], ['phone 390x844', 390, 844, true, false], ['phone 390x844 focus', 390, 844, true, true]];
const ORDER = ['untap', 'upkeep', 'draw', 'main1', 'combat', 'main2', 'end'];
const SHOTS = process.env.SHOTS; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
(async () => {
  const b = await chromium.launch();
  for (const [name, w, h, touch, focus] of SIZES) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', hasTouch: touch, isMobile: touch, deviceScaleFactor: SHOTS ? 2 : 1 });
    await ctx.addInitScript(f => { try { localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); localStorage.setItem('isf_autosave', '0'); localStorage.setItem('isf_dice', '0'); localStorage.setItem('isf_focus', f ? 'on' : 'off');
      localStorage.setItem('isf_tutorial', '{"seen":{"deck":1,"table":1,"duel":1,"pod":1}}'); const d = JSON.parse(localStorage.getItem('isf_display') || '{}'); d.payChoose = false; localStorage.setItem('isf_display', JSON.stringify(d)); } catch (e) {} }, focus);
    await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
      const q = route.request(), c = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: c });
      const f = path.join(CACHE, crypto.createHash('sha1').update(q.method() + q.url() + (q.postData() || '')).digest('hex'));
      try { if (fs.existsSync(f)) return route.fulfill({ status: 200, headers: { ...c, 'content-type': 'application/json' }, body: fs.readFileSync(f) }); } catch (e) { /* no cache */ }
      try {
        const res = await fetch(q.url(), { method: q.method(), headers: { 'User-Agent': 'goldfish-calc-test/0.1', 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(q.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: q.method() === 'POST' ? q.postData() : undefined });
        const body = Buffer.from(await res.arrayBuffer()); if (res.status === 200) { try { fs.writeFileSync(f, body); } catch (e) { /* read-only */ } }
        route.fulfill({ status: res.status, headers: { ...c, 'content-type': res.headers.get('content-type') || '' }, body });
      } catch (e) { route.abort(); }
    });
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://127.0.0.1:8800/');
    await p.fill('#deckText', fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8')); await p.click('#loadDeck');
    await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 240000 });
    await p.evaluate(() => document.querySelector('.tab[data-tab="table"]').click());
    await p.waitForSelector('#tSteps', { state: 'visible' });
    check(`${name}: the step strip is in the HUD, seven steps, Main 1 named`, await p.evaluate(() => { const s = document.querySelector('.hud #tSteps'); return !!s && s.querySelectorAll('i').length === 7 && s.querySelector('[data-step=main1]').textContent === 'Main 1'; }));
    await p.waitForFunction(() => window.__isfApi && __isfApi.S.game && document.querySelector('#tSteps i.on[data-step=main1]'), null, { timeout: 120000 });          // opening the table dealt a game: let its first turn begin
    await p.waitForTimeout(500);
    await p.evaluate(() => { const w = window.__seen = { order: [], done: [] }; const s = document.querySelector('#tSteps');
      new MutationObserver(() => { const i = s.querySelector('i.on'); if (i && w.order[w.order.length - 1] !== i.dataset.step) { w.order.push(i.dataset.step); w.done.push([...s.querySelectorAll('i.done')].map(x => x.dataset.step).join('+')); } }).observe(s, { subtree: true, attributes: true, attributeFilter: ['class'] }); });
    await p.evaluate(() => document.querySelector('#tNew').click());
    await p.waitForFunction(() => window.__isfApi && __isfApi.S.game, null, { timeout: 120000 });
    await p.waitForFunction(() => window.__seen.order.includes('main1'), null, { timeout: 20000 });
    const first = await p.evaluate(() => window.__seen.order.join('>'));
    check(`${name}: a new game walks Untap > Upkeep > Draw > Main 1`, first === 'untap>upkeep>draw>main1', first);
    check(`${name}: the steps already played are dimmed while the next is lit`, await p.evaluate(() => window.__seen.done.join('|')) === '|untap|untap+upkeep|untap+upkeep+draw', await p.evaluate(() => window.__seen.done.join('|')));
    // the strip is visible where the HUD is: in focus mode it is in flow, not in the closed drawer
    const vis = await p.evaluate(() => { const s = document.querySelector('#tSteps'), r = s.getBoundingClientRect(), o = [...s.querySelectorAll('i')].filter(i => getComputedStyle(i).visibility !== 'hidden'); return { w: r.width, h: r.height, inView: r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight, drawer: !!s.closest('.fs-drawer'), shown: o.length }; });
    check(`${name}: the strip is on screen and not inside the drawer`, vis.w > 20 && vis.h > 10 && vis.inView && !vis.drawer, JSON.stringify(vis));
    await p.evaluate(() => { window.__seen.order.length = 0; window.__seen.done.length = 0; });
    await p.evaluate(() => document.querySelector('#tNext').dispatchEvent(new MouseEvent('click', { bubbles: true })));
    for (const t0 = Date.now(); Date.now() - t0 < 60000;) {          // a question of the turn (discard to hand size...) is answered with its default
      if (await p.evaluate(() => window.__seen.order.length >= 7 && window.__seen.order[window.__seen.order.length - 1] === 'main1')) break;
      await p.evaluate(() => { const a = document.querySelector('.ch-sheet .ch-auto'); if (a) a.click(); }); await p.waitForTimeout(100); }
    const turn = await p.evaluate(() => window.__seen.order.join('>'));
    check(`${name}: Next turn moves the lit step Combat > Main 2 > End > Untap > Upkeep > Draw > Main 1`, /^combat>main2>end>untap>upkeep>draw>main1$/.test(turn), turn);
    const logt = await p.evaluate(() => [...document.querySelectorAll('#gameLog li')].map(li => li.className === 'turn' ? '# ' + li.textContent : li.className === 'step' ? '- ' + li.textContent : '  ' + li.textContent.slice(0, 30)));
    const heads = logt.filter(x => x.startsWith('- ')).map(x => x.slice(2));
    check(`${name}: the log names the steps under the turn headings, in turn order`, ['Untap', 'Upkeep', 'Draw', 'Main 1', 'Combat', 'Main 2', 'End'].every(k => heads.includes(k)) && heads.every(x => ['Untap', 'Upkeep', 'Draw', 'Main 1', 'Combat', 'Main 2', 'End'].includes(x)) && logt.filter(x => x.startsWith('# ')).length >= 2, logt.slice(0, 40).join(' / '));
    const bad = []; let at = -1; for (const l of logt) { if (l.startsWith('# ')) at = -1; else if (l.startsWith('- ')) { const k = ['Untap', 'Upkeep', 'Draw', 'Main 1', 'Combat', 'Main 2', 'End'].indexOf(l.slice(2)); if (k <= at) bad.push(l); at = k; } }
    check(`${name}: within each turn the headings never go back to an earlier step`, !bad.length, bad.join(','));
    if (SHOTS) { await p.waitForTimeout(400); await p.screenshot({ path: path.join(SHOTS, `practice-${name.replace(/ /g, '-')}.png`) }); }
    check(`${name}: no page errors`, !errs.length, errs.join(' | '));
    await ctx.close();
  }
  await b.close(); console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
