// Symmetric alignment (ui-layout1): on every tab and at phone, landscape, tablet and desktop widths, containers and control rows share one
// left and one right edge, and the controls in a row share one height and one vertical centre.
//   1. a visible block child of a tab or of a box sits on its parent's content edges (±2 px);
//   2. every line of a control row (.row) starts at the row's left edge and ends at its right edge (±2 px): the row fills the width;
//   3. controls on one line of a row have the same height and the same vertical centre (±2 px);
//   4. a card grid (.mtg cards inside a grid or wrap) has equal gutters left and right (±2 px, one card width of slack for the last line).
// Intentional exceptions are listed in EXCEPT below. Practice's table and the Duel/Pod game screens are tuned for fit and are not measured.
// ALIGN_REPORT=1 prints every violation instead of only a count (to find what to fix).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const BASE = 'http://127.0.0.1:8800/';
const frodo = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8');
const TOL = 2;
// not measured: things that are narrower or off-edge on purpose
const EXCEPT = ['.vs-game', '.vs-screen', '.hud', '.table-controls', '.lightbox', '.modal', '.ctx-menu', '.toast', '.info-tog', '.pill', '.tutorial', '[hidden]', '.sr-only', '.sep', '.fx-layer', '.tabs'];
const MEASURE = function (arg) {
  const { panel, tol, except } = arg;
  const root = document.querySelector(panel); if (!root) return { missing: true, bad: [] };
  const bad = [];
  const sel = e => { let s = e.tagName.toLowerCase(); if (e.id) s += '#' + e.id; else if (e.className && typeof e.className === 'string') s += '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.'); return s; };
  const shown = e => { const cs = getComputedStyle(e), r = e.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0 && cs.position !== 'absolute' && cs.position !== 'fixed' && !except.some(x => e.matches(x) || e.closest(x)); };
  const content = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return { l: r.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft), r: r.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight) }; };
  const blockish = e => { const d = getComputedStyle(e).display; return /^(block|flex|grid|list-item|table)$/.test(d) && !/^(SVG|CANVAS|IMG)$/i.test(e.tagName); };
  // 1. block children sit on the parent's content edges
  const parents = [root, ...root.querySelectorAll('.card-box')].filter(shown);
  for (const p of parents) {
    const c = content(p);
    if (getComputedStyle(p).display === 'grid') { const ks = [...p.children].filter(shown).map(k => k.getBoundingClientRect()); if (ks.length && (Math.abs(Math.min(...ks.map(r => r.left)) - c.l) > tol || Math.abs(c.r - Math.max(...ks.map(r => r.right))) > tol)) bad.push(`edge grid ${sel(p)}`); }
    for (const k of p.children) {
      if (!shown(k) || !blockish(k)) continue;
      if (k.matches('details, summary, .box-head, p, h2, h3, h4, ul, ol, .hint, .row, .card-box, .two-col, .tiles, table, .chart') === false && k.getBoundingClientRect().height < 1) continue;
      const r = k.getBoundingClientRect();
      if (getComputedStyle(p).display === 'grid') continue;              // columns: checked below for the whole grid
      if (Math.abs((r.left - c.l) - (c.r - r.right)) <= tol && getComputedStyle(k).maxWidth !== 'none') continue;          // a centred box with a max width keeps equal gaps left and right
      if (Math.abs(r.left - c.l) > tol || Math.abs(r.right - c.r) > tol) bad.push(`edge ${sel(p)} > ${sel(k)}: ${Math.round(r.left - c.l)} / ${Math.round(c.r - r.right)}`);
    }
  }
  // 2 + 3. control rows
  const CTL = 'button, select, input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=hidden]), textarea, label:not(.check)';
  for (const row of root.querySelectorAll('.row')) {
    if (!shown(row)) continue;
    const kids = [...row.children].filter(shown); if (kids.length < 2) continue;
    const lines = []; for (const k of kids) { const r = k.getBoundingClientRect(); let ln = lines.find(l => Math.abs(l.top - r.top) < r.height / 2 || (r.top < l.bottom - 2 && r.bottom > l.top + 2)); if (!ln) lines.push(ln = { top: r.top, bottom: r.bottom, items: [] }); ln.items.push(k); ln.top = Math.min(ln.top, r.top); ln.bottom = Math.max(ln.bottom, r.bottom); }
    const c = content(row);
    for (const ln of lines) {
      const rs = ln.items.map(k => k.getBoundingClientRect());
      const l = Math.min(...rs.map(r => r.left)), r2 = Math.max(...rs.map(r => r.right));
      const ctls = ln.items.filter(k => k.matches(CTL));
      if (ctls.length >= 2 && ctls.length === ln.items.length) {         // a line of controls only fills the width (a line with text or pills in it keeps its text width)
        if (Math.abs(l - c.l) > tol || Math.abs(r2 - c.r) > tol) bad.push(`fill ${sel(row)} line: ${Math.round(l - c.l)} / ${Math.round(c.r - r2)}`);
      }
      if (ctls.length >= 2) {
        const hs = ctls.map(k => k.getBoundingClientRect().height), cy = ctls.map(k => { const q = k.getBoundingClientRect(); return (q.top + q.bottom) / 2; });
        if (Math.max(...hs) - Math.min(...hs) > tol) bad.push(`height ${sel(row)}: ${hs.map(Math.round).join('/')} (${ctls.map(sel).join(' ')})`);
        else if (Math.max(...cy) - Math.min(...cy) > tol) bad.push(`centre ${sel(row)}: ${cy.map(Math.round).join('/')}`);
      }
    }
  }
  // 4. card grids: equal gutters
  for (const g of root.querySelectorAll('.odds-picker, #oddsPicker, .hand-grid, #sampleHands, .hands-grid')) {
    if (!shown(g)) continue;
    const kids = [...g.querySelectorAll(':scope > *')].filter(shown); if (kids.length < 2) continue;
    const c = content(g), rs = kids.map(k => k.getBoundingClientRect());
    const gl = Math.min(...rs.map(r => r.left)) - c.l, gr = c.r - Math.max(...rs.map(r => r.right));
    if (Math.abs(gl - gr) > Math.max(tol, 1) * 3) bad.push(`grid ${sel(g)}: gutters ${Math.round(gl)} / ${Math.round(gr)}`);
  }
  return { bad: [...new Set(bad)] };
};
(async () => {
  const b = await chromium.launch();
  const sizes = [['phone 390x844', { width: 390, height: 844 }, true], ['landscape 844x390', { width: 844, height: 390 }, true], ['tablet 820x1180', { width: 820, height: 1180 }, false], ['desktop 1280x800', { width: 1280, height: 800 }, false]];
  for (const [name, vp, touch] of sizes) {
    const ctx = await b.newContext({ viewport: vp, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { localStorage.setItem('isf_fold', 'on'); localStorage.setItem('isf_tutorial_off', '1'); const d = JSON.parse(localStorage.getItem('isf_display') || '{}'); if (d.payChoose == null) { d.payChoose = false; localStorage.setItem('isf_display', JSON.stringify(d)); } const s = JSON.parse(localStorage.getItem('isf_sound') || '{}'); s.bg = false; s.sfx = false; s.music = false; localStorage.setItem('isf_sound', JSON.stringify(s)); } catch (e) {} });
    await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
      const q = route.request(); const c = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: c });
      try { const res = await fetch(q.url(), { method: q.method(), headers: { 'User-Agent': 'goldfish-calc-test/0.1', 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(q.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: q.method() === 'POST' ? q.postData() : undefined }); route.fulfill({ status: res.status, headers: { ...c, 'content-type': res.headers.get('content-type') || '' }, body: Buffer.from(await res.arrayBuffer()) }); } catch (e) { route.abort(); }
    });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(BASE); await p.waitForTimeout(500);
    await p.fill('#deckText', frodo); await p.click('#loadDeck');
    await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 90000 }); await p.waitForTimeout(1200);
    const tab = async t => { await p.evaluate(t => t === 'pod' ? window.__isfShowTab('pod') : document.querySelector(`.tab[data-tab="${t}"]`).click(), t); await p.waitForTimeout(700); };
    const run = async (label, panel) => {
      const r = await p.evaluate(MEASURE, { panel, tol: TOL, except: EXCEPT });
      if (process.env.ALIGN_REPORT) r.bad.forEach(x => console.log('   ' + name + ' ' + label + ': ' + x));
      check(`${name}: ${label}: containers, rows and controls share the same edges and heights`, !r.missing && !r.bad.length, r.missing ? 'panel missing' : r.bad.length + ' off: ' + r.bad.slice(0, 4).join(' | '));
    };
    // the top bar: equal gaps left and right
    { const g = await p.evaluate(() => { const t = document.querySelector('.topbar'), k = [...t.children].filter(e => e.getBoundingClientRect().width > 0 && getComputedStyle(e).display !== 'none'); const r = t.getBoundingClientRect(), cs = getComputedStyle(t); return [Math.min(...k.map(e => e.getBoundingClientRect().left)) - r.left, r.right - Math.max(...k.map(e => e.getBoundingClientRect().right))]; });
      check(`${name}: top bar: equal gaps at the left and right edge`, Math.abs(g[0] - g[1]) <= TOL + 1, g.map(Math.round).join(' / ')); }
    await tab('deck'); await run('Build', '#tab-deck');
    await tab('hands'); await p.click('#drawHand'); await p.click('#dealMany'); await p.waitForTimeout(800); await run('Mulligan', '#tab-hands');
    await tab('sim'); await p.evaluate(() => { const n = document.querySelector('#optN'); if (n) { n.value = 60; n.dispatchEvent(new Event('change', { bubbles: true })); } }); await p.click('#runSim'); await p.waitForFunction(() => window.__isf && window.__isf.sim, null, { timeout: 120000 }).catch(() => {}); await p.waitForTimeout(1500); await run('Simulate', '#tab-sim');
    await tab('odds'); await p.evaluate(() => { document.querySelector('#oddsChoose').open = true; }); await p.waitForTimeout(600); await run('Odds', '#tab-odds');
    await tab('duel'); await p.waitForTimeout(800); await p.evaluate(() => { const b = document.querySelector('#tab-duel .rm-box'); b && b.classList.remove('box-closed'); }); await run('Duel', '#tab-duel');
    await tab('pod'); await p.waitForTimeout(600); await run('Pod', '#tab-pod');
    await tab('puzzle'); await p.waitForTimeout(600); await run('Puzzle', '#tab-puzzle');
    check(`${name}: no page errors`, !errs.length, errs.join(' | ')); await ctx.close();
  }
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
