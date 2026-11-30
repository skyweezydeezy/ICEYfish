// T-155 (owner, v282 photo): the four piles on the right of the Practice table (Library, Command zone, Graveyard, Exile) are the SAME size, so Exile shows a card
// as clearly as the others, at every size and turn of the screen; Next turn and + Token stay in the corner beside Exile and cover nothing.
// SHOTS=dir writes screenshots (docs/mockups/ui-piles/). Needs playwright, a server on :8800, internet for Scryfall (or the cache).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const SIZES = [['phone 390x844', 390, 844, true], ['phone 844x390', 844, 390, true], ['foldable 904x1088', 904, 1088, true], ['foldable 1088x904', 1088, 904, true], ['iPad 820x1180', 820, 1180, true], ['iPad 1180x820', 1180, 820, true], ['iPad 1366x1024', 1366, 1024, true], ['PC 1280x720', 1280, 720, false], ['PC 1920x1080', 1920, 1080, false]];
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const SHOTS = process.env.SHOTS; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
(async () => {
  // a foldable with a horizontal hinge keeps its own Practice rows (hinge row + hand/log row): the last .table rows rule in that media query is the hinge template, after the equal-pile rows
  { const css = fs.readFileSync(path.join(__dirname, '..', '..', 'goldfish', 'static', 'styles.css'), 'utf8'), t155 = css.indexOf('T-155: the four piles'), fix = css.lastIndexOf('(vertical-viewport-segments: 2) {');
    check('vertical-segments foldable: the hinge rows come after the equal-pile rows and win', t155 > 0 && fix > t155 && /grid-template-rows: auto repeat\(3, minmax\(0, 1fr\)\) var\(--hingeH\) var\(--s1h\)/.test(css.slice(fix))); }
  const b = await chromium.launch();
  for (const [name, w, h, touch] of SIZES) {
    if (ONLY && !ONLY.some(o => name.includes(o))) continue;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', hasTouch: touch, isMobile: touch, deviceScaleFactor: SHOTS ? 2 : 1 });
    await ctx.addInitScript(() => { try { const d = JSON.parse(localStorage.getItem('isf_display') || '{}'); if (d.payChoose == null) { d.payChoose = false; localStorage.setItem('isf_display', JSON.stringify(d)); }
      localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); localStorage.setItem('isf_autosave', '0'); localStorage.setItem('isf_focus', 'on'); localStorage.setItem('isf_dice', '0'); localStorage.setItem('isf_tutorial_off', '1');
      localStorage.setItem('isf_tutorial', '{"seen":{"deck":1,"table":1,"duel":1,"pod":1}}'); } catch (e) {} });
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
    await p.fill('#deckText', fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8'));
    await p.click('#loadDeck');
    await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 90000 });
    await p.waitForTimeout(800);
    await p.evaluate(() => document.querySelector('.tab[data-tab=table]').click());
    await p.waitForFunction(() => document.body.classList.contains('tfocus') && window.__isf.game, null, { timeout: 30000 });
    await p.waitForTimeout(600); await p.evaluate(() => window.__isfFocus && window.__isfFocus.hide()); await p.waitForTimeout(400);
    const tag = name.replace(/ /g, '-');
    const geo = () => p.evaluate(() => {
      const hit = (a, b) => a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5;
      const R = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }; };
      const ids = ['#zLibrary', '#zCommand', '#zGrave', '#zExile'], piles = ids.map(R), tb = R('.table'), others = ['#tNext', '#tToken', '#zHand', '.fs-exit', '.fs-handle'].map(s => [s, R(s)]);
      const inner = ids.map(s => { const e = document.querySelector(s), lab = e.querySelector('.pile-label'), c = ([...e.querySelectorAll('.mtg')].pop() || e.querySelector('.card-back')); const r = c && c.getBoundingClientRect(), pr = e.getBoundingClientRect();
        return { label: lab ? parseFloat(getComputedStyle(lab).fontSize) : 0, one: !lab || (lab.getBoundingClientRect().height < parseFloat(getComputedStyle(lab).fontSize) * 1.6 && lab.scrollWidth <= lab.clientWidth + 1), cardIn: !r || (r.left >= pr.left - 1 && r.right <= pr.right + 1 && r.top >= pr.top - 1 && r.bottom <= pr.bottom + 1), cardW: r ? Math.round(r.width) : 0 }; });
      const overlaps = [];
      for (let i = 0; i < 4; i++) { for (let j = i + 1; j < 4; j++) if (hit(piles[i], piles[j])) overlaps.push(ids[i] + '+' + ids[j]); for (const [s, o] of others) if (o && o.width > 1 && hit(piles[i], o)) overlaps.push(ids[i] + '+' + s); }
      const ex = document.querySelector('#zExile .mtg');
      return { piles: piles.map(r => r && [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]), overlaps, inner, W: innerWidth, H: innerHeight, page: document.documentElement.scrollHeight, exCards: document.querySelectorAll('#zExile .mtg').length,
        inside: piles.every(r => r && r.left >= -0.5 && r.right <= innerWidth + 0.5 && r.top >= -0.5 && r.bottom <= innerHeight + 0.5), x: others.find(o => o[0] === '.fs-exit')[1], acts: R('.table-act') };
    });
    const verify = async (L, g) => {
      const ws = g.piles.map(a => a[0]), hs = g.piles.map(a => a[1]);
      check(`${L}: the four piles are the same width`, Math.max(...ws) - Math.min(...ws) <= 1, ws.join('/'));
      check(`${L}: the four piles are the same height`, Math.max(...hs) - Math.min(...hs) <= 1, hs.join('/'));
      check(`${L}: every pile is tall enough to show a card (>= 60px)`, Math.min(...hs) >= 60, hs.join('/'));
      check(`${L}: no pile overlaps another pile, the buttons, the hand, the ✕ or the handle`, g.overlaps.length === 0, g.overlaps.join(','));
      check(`${L}: the piles stay on the screen and the page does not scroll`, g.inside && g.page <= g.H + 2, `page ${g.page}/${g.H}`);
      check(`${L}: the card art stays inside its pile and the labels are one line and readable (>= 7.5px)`, g.inner.every(i => i.cardIn) && g.inner.every(i => i.label >= 7.5) && g.inner.every(i => i.one), JSON.stringify(g.inner.map(i => [i.label, i.cardIn, i.cardW])));
    };
    await verify(`${name} Exile empty`, await geo()); if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${tag}-empty.jpg`), type: 'jpeg', quality: 70 });
    // two cards into the exile and one into the graveyard (the draw re-renders the table)
    await p.evaluate(() => { const g = window.__isf.game; g.exile.push(g.library.shift(), g.library.shift()); g.graveyard.push(g.library.shift()); });
    await p.click('#zLibrary .card-back'); await p.waitForTimeout(600);
    const g2 = await geo(); check(`${name}: the exile pile holds cards now`, g2.exCards >= 1, String(g2.exCards));
    await verify(`${name} Exile with cards`, g2); if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${tag}-cards.jpg`), type: 'jpeg', quality: 70 });
    check(`${name}: no page errors`, errs.length === 0, errs.join(' | '));
    await ctx.close();
  }
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
