// T-147: the top bar (logo, version, tabs, sound, full-screen) is the same on every tab and every screen size: the same elements, in the
// same boxes (within 1px), and the full-screen button is in the same place on every tab and toggles. Checked with the bar always showing
// (isf_focus=off) on all eight tabs, and with table focus on (Practice, Duel, Pod: ☰ brings the bar back, and it is the same bar).
// Needs playwright, a static server on :8800 (node tests/run.js --ui topbar-consistent) and internet access to Scryfall.
// TOPBAR_SHOTS=dir writes a screenshot of the top of every tab at every size (before/after); TOPBAR_TABLE=1 prints the boxes.
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const phone = (w, h, base) => ({ ...devices[base || 'iPhone 13'], viewport: { width: w, height: h }, screen: { width: w, height: h }, deviceScaleFactor: 1 });
const SIZES = [['iPhone 390x844', phone(390, 844), true], ['iPhone 844x390', phone(844, 390), true],
  ['iPad 820x1180', phone(820, 1180, 'iPad (gen 7)'), true], ['iPad 1180x820', phone(1180, 820, 'iPad (gen 7)'), true],
  ['desktop 1440x900', { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, false]];
const TABS = ['deck', 'hands', 'table', 'sim', 'odds', 'improve', 'duel', 'pod', 'puzzle'];
const ONLY = process.env.TOPBAR_ONLY ? new RegExp(process.env.TOPBAR_ONLY) : null;
const shots = process.env.TOPBAR_SHOTS; if (shots) fs.mkdirSync(shots, { recursive: true });
const R = n => Math.round(n * 10) / 10;

// every visible part of the bar (and the bar itself), as [name, x, y, width, height]
const bar = () => (() => {
  const tb = document.querySelector('.topbar'), vis = e => { const c = getComputedStyle(e); return c.display !== 'none' && c.visibility !== 'hidden' && e.offsetWidth > 0; };
  const rr = e => { const b = e.getBoundingClientRect(), R = n => Math.round(n * 10) / 10; return [R(b.x), R(b.y), R(b.width), R(b.height)]; };
  const parts = {};
  parts.bar = rr(tb);
  for (const e of tb.querySelectorAll('.brand, .brand-text, #mirrorStatus, #appVersion, .top-sound, .fs-btn, .tab')) if (vis(e)) parts[e.dataset.tab ? 'tab:' + e.dataset.tab : (e.id || ['brand-text', 'brand', 'top-sound', 'fs-btn'].find(c => e.classList.contains(c)))] = rr(e);   // the logo swims (a transform), so its box is the brand's
  return parts; })();
const same = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= 1);
function diff(ref, got) {                      // what differs from the reference tab: a part missing, extra, or moved by more than 1px
  const d = [];
  for (const k of new Set([...Object.keys(ref), ...Object.keys(got)])) {
    if (!ref[k]) d.push(k + ' appears'); else if (!got[k]) d.push(k + ' gone'); else if (!same(ref[k], got[k])) d.push(k + ' ' + ref[k].join(',') + ' -> ' + got[k].join(','));
  }
  return d;
}

(async () => {
  const b = await chromium.launch();
  for (const [name, dev, touch] of SIZES) {
    if (ONLY && !ONLY.test(name)) continue;
    for (const focus of ['off', 'on']) {
      const ctx = await b.newContext({ ...dev, serviceWorkers: 'block' });
      await ctx.addInitScript(f => { try { localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); localStorage.setItem('isf_autosave', '0'); localStorage.setItem('isf_focus', f); } catch (e) {} }, focus);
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
      await p.selectOption('#optFormat', '60', { force: true });
      await p.fill('#deckText', ['24 Island', '4 Brainstorm', '4 Ponder', '4 Opt', '24 Mountain'].join('\n'));
      await p.click('#loadDeck');
      await p.waitForFunction(() => window.__isf && window.__isf.deck && window.__isf.cards.length > 3, null, { timeout: 90000 });
      const tap = sel => touch ? p.tap(sel) : p.click(sel);
      const label = `${name}, bar ${focus === 'off' ? 'always shown' : 'opened with ☰'}`;
      const seen = {};
      for (const t of TABS) {
        if (t === 'pod') { await tap(`.tabs .tab[data-tab=duel]`); await p.evaluate(() => window.__isfShowTab('pod')); }          // Versus in 4-player mode (a duel game in focus hides the 2 / 4 switch, so the test goes through showTab)
        else await tap(`#topbarTabs .tab[data-tab=${t}], .tabs .tab[data-tab=${t}]`.split(',').pop().trim()).catch(async () => { await p.evaluate(t => document.querySelector(`.tab[data-tab=${t}]`).click(), t); });
        if (focus === 'on') {                                    // Practice opens a table at once; Duel and Pod need a game started
          if (t === 'duel' || t === 'pod') { await p.evaluate(t => { document.querySelector(`#tab-${t} .vs-new`).click(); }, t); await p.waitForFunction(() => document.body.classList.contains('tfocus'), null, { timeout: 15000 }).catch(() => {}); }
          if (await p.evaluate(() => document.body.classList.contains('tfocus'))) {
            if (!(await p.evaluate(() => document.body.classList.contains('tbar-open')))) await p.evaluate(() => document.querySelector('.focus-menu').click());
          }
        }
        await p.waitForTimeout(150);
        seen[t] = await p.evaluate(bar);
        if (shots) await p.screenshot({ path: path.join(shots, `${name.replace(/[ ]/g, '-')}-${focus === 'off' ? 'bar' : 'focus'}-${t}.png`), clip: { x: 0, y: 0, width: dev.viewport.width, height: Math.min(dev.viewport.height, 150) }, timeout: 8000 }).catch(e => console.log("no screenshot: " + e.message.split("\n")[0]));
      }
      if (process.env.TOPBAR_TABLE) console.log(label + '\n' + TABS.map(t => '  ' + t.padEnd(7) + JSON.stringify(Object.fromEntries(Object.entries(seen[t]).filter(([k]) => !k.startsWith('tab:'))))).join('\n'));
      const ref = seen.deck;
      for (const t of TABS.slice(1)) { const d = diff(ref, seen[t]); check(`${label}: ${t} has the same bar as Build`, !d.length, d.slice(0, 4).join('; ')); }
      check(`${label}: the full-screen button is in the bar on every tab`, TABS.every(t => seen[t]['fs-btn']), TABS.filter(t => !seen[t]['fs-btn']).join(','));
      check(`${label}: the logo, the version and the eight tabs (Versus is Duel and Pod) are in the bar on every tab`, TABS.every(t => seen[t].brand && seen[t].appVersion && TABS.filter(x => x !== 'pod').every(x => seen[t]['tab:' + x])), TABS.filter(t => !(seen[t].brand && seen[t].appVersion)).join(','));
      // the full-screen button toggles (Chromium headless honours requestFullscreen), from a table tab and from a plain one
      // the full-screen button is tapped for real: the browser only allows full screen after a tap
      const tapAt = async sel => { const r = await p.evaluate(sel => { const b = document.querySelector(sel).getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, sel); if (touch) await p.touchscreen.tap(r[0], r[1]); else await p.mouse.click(r[0], r[1]); };
      const isFs = () => p.evaluate(() => !!(document.fullscreenElement || document.webkitFullscreenElement));
      const waitFs = want => p.waitForFunction(w => !!(document.fullscreenElement || document.webkitFullscreenElement) === w, want, { timeout: 4000 }).then(() => true, () => false);
      for (const t of ['deck', 'table']) {
        await p.evaluate(() => { try { localStorage.setItem('isf_fs', '0'); } catch (e) {} if (document.fullscreenElement) document.exitFullscreen(); });   // the app re-enters full screen on a table tab once chosen: start clean
        await waitFs(false);
        await p.evaluate(t => (window.__isfShowTab(t)), t); await p.waitForTimeout(200);
        if (focus === 'on' && t === 'table' && !(await p.evaluate(() => document.body.classList.contains('tbar-open')))) await p.evaluate(() => document.querySelector('.focus-menu').click());
        const before = await isFs();
        await tapAt('.fs-btn');   const on = await waitFs(true);
        await tapAt('.fs-btn');   const off = await waitFs(false);
        check(`${label}: ${t}: the full-screen button goes in and back out`, !before && on && off, `${before} -> ${on} -> ${!off}`);
      }
      check(`${label}: no page errors`, !errs.length, errs[0]);
      await ctx.close();
    }
  }
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
