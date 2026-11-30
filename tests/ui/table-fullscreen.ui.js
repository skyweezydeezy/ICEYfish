// The tabletop takes the whole screen (owner, 2026-11-29: "The tabletop just simply needs to take the entire screen. All screens, all modes.").
// With table focus on (a player's own phone, tablet or PC; the test turns it on with isf_focus=on) Duel, Pod, Practice, a Puzzle and the slow replay each fill
// the viewport: no band above, below or beside the table, no page scrolling, the round / pause / speed / sound controls are NOT in permanent space but in a drawer
// the ⚙ handle opens, and the hand and log stay reachable. Sizes: phone portrait and landscape, a foldable's inner display both ways, iPad, PC.
// SHOTS=dir writes screenshots (docs/mockups/ui-fullscreen/ for the release). Needs playwright, a server on :8800, internet for Scryfall (or the cache).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const CACHE = path.join(os.tmpdir(), 'isf-scryfall-cache'); try { fs.mkdirSync(CACHE, { recursive: true }); } catch (e) { /* read-only */ }
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const SIZES = [['phone 390x844', 390, 844, true], ['phone 844x390', 844, 390, true], ['foldable 904x1088', 904, 1088, true], ['foldable 1088x904', 1088, 904, true], ['iPad 820x1180', 820, 1180, true], ['iPad 1180x820', 1180, 820, true], ['iPad 1024x1366', 1024, 1366, true], ['iPad 1366x1024', 1366, 1024, true], ['PC 1280x720', 1280, 720, false], ['PC 1920x1080', 1920, 1080, false]];
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, MODES = (process.env.MODES || 'duel,pod,table,puzzle,replay').split(',');
const SHOTS = process.env.SHOTS; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
(async () => {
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
      const f = path.join(CACHE, crypto.createHash('sha1').update(q.method() + q.url() + (q.postData() || '')).digest('hex'));
      try { if (fs.existsSync(f)) return route.fulfill({ status: 200, headers: { ...c, 'content-type': 'application/json' }, body: fs.readFileSync(f) }); } catch (e) { /* no cache */ }
      try {
        const res = await fetch(q.url(), { method: q.method(), headers: { 'User-Agent': 'goldfish-calc-test/0.1', 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(q.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: q.method() === 'POST' ? q.postData() : undefined });
        const body = Buffer.from(await res.arrayBuffer()); if (res.status === 200) { try { fs.writeFileSync(f, body); } catch (e) { /* read-only */ } }
        route.fulfill({ status: res.status, headers: { ...c, 'content-type': res.headers.get('content-type') || '' }, body });
      } catch (e) { route.abort(); }
    });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://127.0.0.1:8800/');
    await p.fill('#deckText', fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8'));
    await p.click('#loadDeck');
    await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 90000 });
    await p.waitForTimeout(800);
    const tag = name.replace(/ /g, '-');
    const shot = async n => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${tag}-${n}.jpg`), type: 'jpeg', quality: 70 }); };
    const answer = () => p.evaluate(() => { const a = document.querySelector('.ch-sheet .ch-auto'); if (a) return a.click(); });
    // the table element of a mode and how much of the screen it covers
    const fill = (sel) => p.evaluate(sel => {
      const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(), W = innerWidth, H = innerHeight;
      const ins = k => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;visibility:hidden;padding-' + k + ':env(safe-area-inset-' + k + ',0px)'; document.body.appendChild(d); const v = parseFloat(getComputedStyle(d)['padding' + k[0].toUpperCase() + k.slice(1)]) || 0; d.remove(); return v; };
      const sb = ins('bottom'), st = ins('top');
      return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), W, H, page: document.documentElement.scrollHeight, sw: document.documentElement.scrollWidth, sb, st,
        deadTop: Math.round(r.top - st), deadBottom: Math.round(H - sb - r.bottom), deadSide: Math.round(Math.max(r.left, W - r.right)) };
    }, sel);
    const filled = async (L, sel, sideMax = 14) => {
      const f = await fill(sel); if (!f) return check(`${L}: the table is there`, false, sel);
      check(`${L}: the table starts at the top of the screen (no header band)`, f.deadTop <= 8, `${f.deadTop}px dead at the top`);
      check(`${L}: the table reaches the bottom of the screen`, f.deadBottom <= 8, `${f.deadBottom}px dead at the bottom`);
      check(`${L}: the table is as wide as the screen`, f.deadSide <= sideMax, `${f.deadSide}px at the sides`);
      check(`${L}: the page does not scroll`, f.page <= f.H + 2 && f.sw <= f.W + 2, `page ${f.page}/${f.H}, ${f.sw}/${f.W}`);
    };
    // the first screen of a table holds no control strip: the extra controls wait in a drawer behind a handle
    const strip = async (L, root) => {
      const m = await p.evaluate(root => { const r = document.querySelector(root); if (!r) return null;
        const vis = e => { const c = getComputedStyle(e), b = e.getBoundingClientRect(); return c.display !== 'none' && c.visibility !== 'hidden' && b.width > 1 && b.height > 1 && b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth && !e.closest('[hidden]'); };
        const texts = ['Pause', '+1 turn', '+1 round', 'Skip to the end', 'Loop', 'My playmat', 'Autopilot speed'];
        const found = [...r.querySelectorAll('button, .speed-bar, label')].filter(e => vis(e) && !e.closest('.fs-drawer') && texts.some(t => (e.textContent || '').trim().includes(t)));
        return { handle: !!document.querySelector('.fs-handle'), found: found.map(e => (e.textContent || '').trim().slice(0, 18)) }; }, root);
      return m;
    };
    // T-153: the exit (✕) is at the far right, the handle sits beside it, and neither covers a word of the strip beneath
    const corner = async L => {
      const m = await p.evaluate(() => {
        const vis = e => { const c = getComputedStyle(e); return c.display !== 'none' && c.visibility !== 'hidden'; };
        const x = document.querySelector('.fs-exit'), hd = document.querySelector('.fs-handle'); if (!x || !hd) return null;
        const xr = x.getBoundingClientRect(), hr = hd.getBoundingClientRect(), W = innerWidth;
        const d = document.createElement('div'); d.style.cssText = 'position:fixed;visibility:hidden;padding-right:env(safe-area-inset-right,0px)'; document.body.appendChild(d); const sr = parseFloat(getComputedStyle(d).paddingRight) || 0; d.remove();
        const hit = (a, b) => a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5;
        const covered = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n; (n = w.nextNode());) { const t = n.nodeValue.trim(); const pe = n.parentElement; if (!t || !pe || pe.closest('.fs-handle, .fs-exit, script, style, [hidden]') || !vis(pe)) continue;
          const rg = document.createRange(); rg.selectNodeContents(n); for (const r of rg.getClientRects()) { if (r.width < 1 || r.height < 1 || r.top > 80) continue; let q = { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
            for (let a = pe; a && a !== document.documentElement; a = a.parentElement) { const c = getComputedStyle(a); if (c.overflowX !== 'visible' || c.overflowY !== 'visible') { const b = a.getBoundingClientRect(); q = { left: Math.max(q.left, b.left), right: Math.min(q.right, b.right), top: Math.max(q.top, b.top), bottom: Math.min(q.bottom, b.bottom) }; } }          // text a scroller or an ellipsis clips is not painted
            if (q.right <= q.left || q.bottom <= q.top) continue; if (hit(q, hr) || hit(q, xr)) covered.push(t.slice(0, 24)); } }
        const others = [...document.querySelectorAll('button, a, input, select, label, [role=button]')].filter(e => !e.matches('.fs-handle, .fs-exit') && vis(e) && !e.closest('[hidden], .fs-drawer, .topbar')).map(e => e.getBoundingClientRect()).filter(r => r.width > 1 && r.top < 60 && r.bottom > 0 && r.right > xr.left - 1);
        return { xr: [Math.round(xr.right), Math.round(xr.width), Math.round(xr.height), Math.round(xr.top)], gap: Math.round((W - sr) - xr.right), W, sr, handleLeft: hr.right <= xr.left + 1, handleH: Math.round(hr.height), handleW: Math.round(hr.width), covered, others: others.length, topbar: Math.round(document.querySelector('.topbar').getBoundingClientRect().bottom) };
      });
      if (!m) return check(`${L}: the ✕ and the handle exist`, false);
      check(`${L}: the ✕ is at the far right edge (inside the safe area)`, m.gap >= -1 && m.gap <= 4, `${m.gap}px from the right safe edge`);
      check(`${L}: the ✕ is a 44px tap target`, m.xr[1] >= 44 && m.xr[2] >= 44, `${m.xr[1]}x${m.xr[2]}`);
      check(`${L}: the ✕ is the right-most control of the strip (nothing right of its left edge)`, m.others === 0, `${m.others} controls`);
      check(`${L}: the handle sits left of the ✕ and is still a 44px tap target`, m.handleLeft && m.handleW >= 44 && m.handleH >= 44, `${m.handleW}x${m.handleH}`);
      check(`${L}: no word is under the handle or the ✕`, m.covered.length === 0, JSON.stringify(m.covered));
    };
    // T-154: Next turn and + Token sit in the bottom-right corner, on no pile, not on the hand, not on the ✕ or the handle
    const acts = async L => {
      const m = await p.evaluate(() => {
        const R = s => { const e = document.querySelector(s); return e && e.getBoundingClientRect(); };
        const hit = (a, b) => a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5;
        const ins = k => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;visibility:hidden;padding-' + k + ':env(safe-area-inset-' + k + ',0px)'; document.body.appendChild(d); const v = parseFloat(getComputedStyle(d)['padding' + k[0].toUpperCase() + k.slice(1)]) || 0; d.remove(); return v; };
        const W = innerWidth, H = innerHeight, sr = ins('right'), sb = ins('bottom'), out = {};
        for (const id of ['tNext', 'tToken']) { const e = document.getElementById(id), r = e && e.getBoundingClientRect(); if (!r) { out[id] = null; continue; }
          const cs = getComputedStyle(e), others = ['#zLibrary', '#zCommand', '#zGrave', '#zExile', '#zHand', '.fs-exit', '.fs-handle'].filter(s => { const o = R(s); return o && o.width > 1 && hit(r, o); });
          out[id] = { w: Math.round(r.width), h: Math.round(r.height), shown: cs.display !== 'none' && cs.visibility !== 'hidden', inCorner: r.left >= W / 2 && r.top >= H / 2, inside: r.right <= W - sr + 1 && r.bottom <= H - sb + 1, hits: others, drawer: !!e.closest('.fs-drawer') }; }
        return out;
      });
      for (const id of ['tNext', 'tToken']) { const r = m[id]; if (!r) { check(`${L}: ${id} exists`, false); continue; }
        check(`${L}: ${id} is shown in the bottom-right corner, inside the safe area, outside the drawer`, r.shown && r.inCorner && r.inside && !r.drawer, JSON.stringify(r));
        check(`${L}: ${id} is a 44px target`, r.w >= 44 && r.h >= 44, `${r.w}x${r.h}`);
        check(`${L}: ${id} overlaps no pile, the hand, the ✕ or the handle`, r.hits.length === 0, JSON.stringify(r.hits)); }
    };
    for (const mode of MODES) {
      const label = `${name} ${mode}`;
      try {
        if (mode === 'duel' || mode === 'pod') {
          await p.click(`.tab[data-tab=${mode}]`, { force: true }).catch(() => p.evaluate(m => document.querySelector(`.tab[data-tab=${m}]`).click(), mode));
          await p.evaluate(m => document.querySelector(`#tab-${m} .vs-new`).click(), mode);
          await p.waitForFunction(() => document.body.classList.contains('tfocus'), null, { timeout: 30000 });
          await p.waitForFunction(m => { const v = window.__isfVersus[m].game; return v && v.phase; }, mode, { timeout: 60000 });
          for (let i = 0; i < 8; i++) { await answer(); await p.waitForTimeout(150); }
          await p.evaluate(() => window.__isfFocus.hide()); await p.waitForTimeout(500);
          await shot(mode); await corner(label);
          await filled(label, `#tab-${mode} .vs-screen`);
          const s = await strip(label, `#tab-${mode}`);
          check(`${label}: no round/pause/speed/sound strip takes permanent space`, s && s.found.length === 0, JSON.stringify(s && s.found));
          check(`${label}: a handle opens the controls drawer`, s && s.handle);
          if (s && s.handle) { await p.evaluate(() => document.querySelector('.fs-handle').click()); await p.waitForTimeout(400); await p.waitForFunction(() => { const e = document.querySelector('body.fs-open #tab-' + document.body.dataset.view + ' .fs-drawer'); if (!e) return false; const t = getComputedStyle(e).transform; return t === 'none' || /matrix\(1, 0, 0, 1, 0, 0\)/.test(t); }, null, { timeout: 3000 }).catch(() => {});          // the drawer has finished sliding in
            await shot(mode + '-drawer');
            const d = await p.evaluate(() => { const e = document.querySelector('body.fs-open #tab-' + document.body.dataset.view + ' .fs-drawer'); if (!e) return null; const r = e.getBoundingClientRect(); return { inside: r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1, txt: e.textContent }; });
            check(`${label}: the drawer holds the game controls and fits the screen`, d && d.inside && /Pause|Skip|Loop/.test(d.txt) && /speed/i.test(d.txt), d && String(d.inside));
            await p.evaluate(() => document.querySelector('.fs-handle').click()); await p.waitForTimeout(300); }
          await p.evaluate(m => { const lv = document.querySelector(`#tab-${m} .vs-leave`); if (lv) lv.click(); }, mode).catch(() => {});
        }
        if (mode === 'table') {
          await p.evaluate(() => document.querySelector('.tab[data-tab=table]').click());
          await p.waitForFunction(() => document.body.classList.contains('tfocus'), null, { timeout: 30000 });
          await p.waitForTimeout(600); await p.evaluate(() => window.__isfFocus.hide()); await p.waitForTimeout(400);
          await shot('practice'); await corner(label); await acts(label);
          await filled(label, '#tab-table');
          const s = await strip(label, '#tab-table');
          check(`${label}: no control strip takes permanent space`, s && s.found.length === 0, JSON.stringify(s && s.found));
          check(`${label}: a handle opens the controls drawer`, s && s.handle);
          await p.evaluate(() => document.querySelector('.fs-handle').click()); await p.waitForTimeout(400); await p.waitForFunction(() => { const e = document.querySelector('body.fs-open #tab-' + document.body.dataset.view + ' .fs-drawer'); if (!e) return false; const t = getComputedStyle(e).transform; return t === 'none' || /matrix\(1, 0, 0, 1, 0, 0\)/.test(t); }, null, { timeout: 3000 }).catch(() => {});          // the drawer has finished sliding in
            await shot('practice-drawer');
          const d = await p.evaluate(() => { const e = document.querySelector('body.fs-open #tab-table .fs-drawer'); if (!e) return null; const r = e.getBoundingClientRect(); return { inside: r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1, txt: e.textContent }; });
          check(`${label}: the drawer holds the speed slider and the game buttons and fits the screen`, d && d.inside && /speed/i.test(d.txt) && /New game|Next turn|Loop/.test(d.txt), d && String(d.inside));
          await p.evaluate(() => document.querySelector('.fs-handle').click()); await p.waitForTimeout(300);
        }
        if (mode === 'puzzle') {
          await p.evaluate(() => document.querySelector('.tab[data-tab=puzzle]').click());
          await p.waitForSelector('.pz-pick[data-id="end-2"]', { timeout: 30000 }); await p.evaluate(() => document.querySelector('.pz-pick[data-id="end-2"]').click());
          await p.waitForSelector('.pz-card', { timeout: 60000 }); await p.waitForFunction(() => { const s = window.ISFPuzzle.state(); return s && !s.busy && s.phase === 'me'; }, null, { timeout: 30000 });
          await p.waitForFunction(() => document.body.classList.contains('tfocus'), null, { timeout: 20000 }); await p.evaluate(() => window.__isfFocus.hide()); await p.waitForTimeout(500);
          await shot('puzzle'); await corner(label);
          const f = await fill('#tab-puzzle .pz-body');
          check(`${label}: the puzzle table starts at the top and reaches the bottom of the screen`, f && f.deadTop <= 8 && f.deadBottom <= 8, JSON.stringify(f && [f.deadTop, f.deadBottom]));
          check(`${label}: the page does not scroll`, f && f.page <= f.H + 2 && f.sw <= f.W + 2, f && `${f.page}/${f.H}`);
          const g = await p.evaluate(() => { const r = document.querySelector('#tab-puzzle .vs-arena').getBoundingClientRect(), t = document.querySelector('#tab-puzzle .pz-goal').getBoundingClientRect(); return { arenaTop: Math.round(r.top), goalHidden: t.bottom <= 0 || getComputedStyle(document.querySelector('.pz-drawer')).visibility === 'hidden' }; });
          check(`${label}: the goal and notes wait in the drawer, the table starts at the top`, g.goalHidden && g.arenaTop <= 8, JSON.stringify(g));
          await p.evaluate(() => document.querySelector('.fs-handle').click()); await p.waitForTimeout(400); await p.waitForFunction(() => { const e = document.querySelector('body.fs-open #tab-' + document.body.dataset.view + ' .fs-drawer'); if (!e) return false; const t = getComputedStyle(e).transform; return t === 'none' || /matrix\(1, 0, 0, 1, 0, 0\)/.test(t); }, null, { timeout: 3000 }).catch(() => {});          // the drawer has finished sliding in
            await shot('puzzle-drawer');
          const d = await p.evaluate(() => { const e = document.querySelector('body.fs-open .pz-drawer'); return e && /Goal/.test(e.textContent) && e.getBoundingClientRect().bottom <= innerHeight + 1; });
          check(`${label}: the handle opens the goal, notes and menu`, !!d);
          await p.evaluate(() => document.querySelector('.fs-handle').click()); await p.waitForTimeout(300);
          await p.evaluate(() => { const b = document.querySelector('.pz-back'); if (b) b.click(); }); await p.waitForTimeout(300);
        }
        if (mode === 'replay') {
          await p.evaluate(() => document.querySelector('.tab[data-tab=deck]').click());
          await p.evaluate(() => { localStorage.setItem('isf_spotlight', '0'); });
          await p.waitForFunction(() => document.querySelectorAll('#savedDecks option[value^="builtin:"]').length > 10, null, { timeout: 30000 });
          const was = await p.evaluate(() => window.__isf.cards.map(c => c.name).join('|'));
          await p.selectOption('#savedDecks', 'builtin:death-tax.txt');
          await p.waitForFunction(was => { const S = window.__isf; return S && S.deck && S.cards && S.cards.map(c => c.name).join('|') !== was; }, was, { timeout: 120000 });
          await p.waitForSelector('#deckWatch:not([hidden])', { timeout: 20000 });
          await p.evaluate(() => document.querySelector('#deckWatch .dw-go').click());
          await p.waitForFunction(() => document.body.dataset.view === 'duel', null, { timeout: 60000 });
          await p.waitForSelector('.vs-slow', { timeout: 30000 }).catch(() => {});
          await p.waitForTimeout(1500); await p.evaluate(() => window.__isfFocus.hide()); await p.waitForTimeout(400);
          await shot('replay'); await corner(label);
          await filled(label, '#tab-duel .vs-screen');
          const s = await strip(label, '#tab-duel');
          check(`${label}: the replay controls (Restart / Slow) are in the drawer, not in permanent space`, s && s.found.length === 0);
          await p.evaluate(() => document.querySelector('.fs-handle').click()); await p.waitForTimeout(400); await shot('replay-drawer');
          check(`${label}: the drawer has the replay's Slow toggle`, await p.evaluate(() => !!document.querySelector('body.fs-open #tab-duel .fs-drawer .vs-slow')));
          await p.evaluate(() => document.querySelector('.fs-handle').click());
        }
      } catch (e) { check(`${label}: ran`, false, e.message.slice(0, 160)); }
    }
    check(`${name}: no page errors`, errs.length === 0, errs.join(' | ').slice(0, 200));
    await ctx.close();
  }
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
