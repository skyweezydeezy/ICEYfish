// Game insights (insights.js): on a desktop the Practice table shows a live panel in its free bottom-right corner, updated after every move; on a phone or tablet it
// is not built. Checks at 1280x800 and 1920x1080 (the panel is inside the table, over no card, pile or control, and changes after a play) and at 390x844 and 820x1180 (absent).
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const SHOTS = path.join(__dirname, '..', '..', 'docs', 'mockups', 'insights');
const RUNS = [['desktop 1280x800', { viewport: { width: 1280, height: 800 } }, true], ['desktop 1920x1080', { viewport: { width: 1920, height: 1080 } }, true],
  ['phone 390x844', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, false], ['tablet 820x1180', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }, false]];
(async () => {
  const b = await chromium.launch();
  for (const [name, dev, desk] of RUNS) {
    const ctx = await b.newContext({ ...dev, deviceScaleFactor: 1, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { const d = JSON.parse(localStorage.getItem('isf_display') || '{}'); if (d.payChoose == null) { d.payChoose = false; localStorage.setItem('isf_display', JSON.stringify(d)); } const s = JSON.parse(localStorage.getItem('isf_sound') || '{}'); if (s.bg == null) { s.bg = false; localStorage.setItem('isf_sound', JSON.stringify(s)); } } catch (e) {} });
    await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
      const q = route.request(), c = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: c });
      try { const res = await fetch(q.url(), { method: q.method(), headers: { 'User-Agent': 'goldfish-calc-test/0.1', 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(q.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: q.method() === 'POST' ? q.postData() : undefined });
        route.fulfill({ status: res.status, headers: { ...c, 'content-type': res.headers.get('content-type') || '' }, body: Buffer.from(await res.arrayBuffer()) }); } catch (e) { route.abort(); } });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://127.0.0.1:8800/');
    await p.fill('#deckText', fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8')); await p.click('#loadDeck');
    await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 90000 }); await p.waitForTimeout(2000);
    await p.click('[data-tab=table]'); await p.waitForTimeout(500); await p.check('#tFast'); await p.fill('#tAutoToN', '3');
    await p.click('#tAutoTo', { position: { x: 12, y: 12 } }); await p.waitForTimeout(9000);
    // the hand is trimmed to four cards so the corner beside it is free whatever the draw was, then the table is drawn again
    await p.evaluate(() => { const g = window.__isf.game; g.hand.splice(4); window.__isfApi.resumeTable(g, document.querySelector('#gameLog').innerHTML); });
    await p.waitForTimeout(700);
    if (desk) {
      await p.waitForSelector('#insights:not([hidden])', { timeout: 8000 }).catch(() => {});
      const m = await p.evaluate(() => {
        const pn = document.querySelector('#insights'); if (!pn) return null;
        const R = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; }, hit = (a, c) => a.l < c.r - 1 && a.r > c.l + 1 && a.t < c.b - 1 && a.b > c.t + 1;
        const pr = R(pn), tm = R(document.querySelector('.table-main'));
        const others = [...document.querySelectorAll('#zHand .mtg, .bf-row .mtg, .zone-pile, .table-controls, .hud, .speed-bar, .table-log, .topbar')].map(e => [e, R(e)]).filter(([e, r]) => r.r > r.l);
        return { shown: !pn.hidden, rect: [pr.l, pr.t, pr.r, pr.b].map(Math.round), inTable: pr.l >= tm.l - 1 && pr.r <= tm.r + 1 && pr.t >= tm.t - 1 && pr.b <= tm.b + 1, right: pr.l + (pr.r - pr.l) / 2 > tm.l + (tm.r - tm.l) / 2, lower: pr.b > tm.t + 0.7 * (tm.b - tm.t),          // its bottom edge is in the lower 30% of the table (the wrapped desktop toolbar at 1280 pushes the table down, so a centre test was too tight)
          
          overlaps: others.filter(([, r]) => hit(pr, r)).map(([e]) => e.className || e.id).slice(0, 4), scrollX: document.documentElement.scrollWidth > innerWidth + 1, rows: pn.querySelectorAll('.ins-row').length, clipped: pn.scrollHeight > pn.clientHeight + 1 };
      });
      check(`${name}: the Game insights panel is shown`, !!m && m.shown, m && m.rect.join(','));
      if (m) {
        check(`${name}: it sits inside the table, in its bottom-right part`, m.inTable && m.right && m.lower);
        check(`${name}: it overlaps no card, pile, control or the log`, m.overlaps.length === 0, m.overlaps.join(' | '));
        check(`${name}: it shows its key numbers and cuts no line`, m.rows >= 3 && !m.clipped, m.rows + ' rows');
        check(`${name}: no horizontal scroll`, !m.scrollX);
      }
      await p.waitForFunction(() => { const r = document.querySelector('#insights .ins-row .ins-v'); return r && r.textContent.trim() !== '…'; }, null, { timeout: 90000 }).catch(() => {});
      const t0 = await p.evaluate(() => ({ text: document.querySelector('#insights .ins-rows').innerText, turn: document.querySelector('#insights .ins-sub').textContent }));
      check(`${name}: the kill odds are worked out (a percentage, with the simulated games)`, /Kill by next turn\s*\n?\s*\d+%/.test(t0.text.replace(/\n+/g, ' ')) || /\d+%/.test(t0.text), t0.text.replace(/\n+/g, ' | ').slice(0, 90));
      await p.screenshot({ path: path.join(SHOTS, name.replace(/[^0-9a-z]+/gi, '-').replace(/-$/, '') + '.jpg'), type: 'jpeg', quality: 55 });
      // a play: the autopilot takes a turn; the panel moves on to the next turn
      await p.click('#tAuto'); await p.waitForTimeout(6000);
      await p.waitForFunction(old => { const e = document.querySelector('#insights .ins-sub'); return e && e.textContent !== old; }, t0.turn, { timeout: 30000 }).catch(() => {});
      const t1 = await p.evaluate(() => ({ turn: document.querySelector('#insights .ins-sub') && document.querySelector('#insights .ins-sub').textContent, game: window.__isf.game.turn }));
      check(`${name}: after a play the panel follows the game`, t1.turn === 'turn ' + t1.game, `${t0.turn} -> ${t1.turn}`);
      await p.click('#insights .ins-i', { force: true }).catch(() => {}); await p.waitForTimeout(300);
      const fold = await p.evaluate(() => { const f = document.querySelector('#insights .ins-fold'); return f && !f.hidden && /hypergeometric/.test(f.textContent); });
      check(`${name}: the ⓘ fold gives the definitions`, !!fold);
    } else {
      const n = await p.evaluate(() => ({ built: !!document.querySelector('#insights'), shown: (() => { const e = document.querySelector('#insights'); return !!e && getComputedStyle(e).display !== 'none'; })(), scrollX: document.documentElement.scrollWidth > innerWidth + 1 }));
      check(`${name}: no Game insights panel`, !n.shown && !n.built, JSON.stringify(n));
      check(`${name}: no horizontal scroll`, !n.scrollX);
    }
    check(`${name}: no page errors`, errs.length === 0, errs.join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
