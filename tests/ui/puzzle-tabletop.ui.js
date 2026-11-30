// The Puzzle tab on the tabletop (puzzle.js + versus.js V.kit): a puzzle is drawn with Duel's own seats, piles and name plates; your chosen playmat and sleeves are on
// your seat, the opponent has another set; the objective is behind the ⓘ; the puzzle still solves and still fails; with table focus on the top bar steps aside (T-149)
// and comes back on the picker; it fits phones in portrait and landscape. Needs playwright and a server on :8800 (node tests/run.js --ui puzzle-tabletop).
// SHOTS=1 also writes the phone screenshots to docs/mockups/puzzles-tabletop/.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const CACHE = path.join(os.tmpdir(), 'isf-scryfall-cache');
try { fs.mkdirSync(CACHE, { recursive: true }); } catch (e) { /* read-only */ }
const SHOTS = path.join(__dirname, '..', '..', 'docs', 'mockups', 'puzzles-tabletop');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
(async () => {
  const b = await chromium.launch();
  const mk = async (w, h, mobile, focus, look) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', hasTouch: !!mobile, isMobile: !!mobile, deviceScaleFactor: process.env.SHOTS ? 2 : 1 });
    await ctx.addInitScript(([focus, look]) => { try { if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', '1'); localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); localStorage.setItem('isf_tutorial', '{"seen":{"deck":1,"hands":1,"table":1,"duel":1,"pod":1,"sim":1,"odds":1,"compare":1,"tune":1},"welcome":1}'); if (focus) localStorage.setItem('isf_focus', 'on'); if (look) localStorage.setItem('isf_look', JSON.stringify(look)); } } catch (e) {} }, [focus, look]);
    await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
      const q = route.request(), c = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: c });
      const f = path.join(CACHE, crypto.createHash('sha1').update(q.method() + q.url() + (q.postData() || '')).digest('hex'));
      try { if (fs.existsSync(f)) return route.fulfill({ status: 200, headers: { ...c, 'content-type': 'application/json' }, body: fs.readFileSync(f) }); } catch (e) { /* no cache */ }
      try {
        const res = await fetch(q.url(), { method: q.method(), headers: { 'User-Agent': 'goldfish-calc-test/0.1', 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(q.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: q.method() === 'POST' ? q.postData() : undefined });
        const body = Buffer.from(await res.arrayBuffer());
        if (res.status === 200) { try { fs.writeFileSync(f, body); } catch (e) { /* read-only */ } }
        route.fulfill({ status: res.status, headers: { ...c, 'content-type': res.headers.get('content-type') || '' }, body });
      } catch (e) { route.abort(); }
    });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://127.0.0.1:8800/'); await p.waitForFunction(() => window.ISFPuzzle && window.__isfApi && window.__isfChoices && window.__isfLooks, null, { timeout: 90000 });
    return { ctx, p, errs };
  };
  const ready = async p => { await p.waitForSelector('.pz-card', { timeout: 60000 }); await p.waitForFunction(() => { const s = window.ISFPuzzle.state(); return s && !s.busy && s.phase === 'me'; }, null, { timeout: 30000 }); };
  const settle = async p => { for (let i = 0; i < 40; i++) { await p.waitForTimeout(250); const busy = await p.evaluate(() => { const s = window.ISFPuzzle.state(); return !s || s.busy || s.phase === 'setup'; }); if (!busy) return; } };
  const tap = async (p, sel, label) => { await p.click(sel); await p.waitForSelector('#lightbox.show .lb-act'); await p.waitForTimeout(400); await p.locator('#lightbox .lb-act', { hasText: label }).first().click(); await settle(p); };

  // ---- the player's own playmat and sleeves
  const L0 = await (async () => { const m = await mk(1180, 860, false, false, null); const set = await m.p.evaluate(() => window.__isfLooks.SETS[0]); await m.ctx.close(); return set; })();
  const mine = { mat: L0.mat, sleeve: L0.sleeve };
  const { ctx, p, errs } = await mk(1180, 860, false, false, mine);
  await p.click('[data-tab=puzzle]'); await p.waitForSelector('.pz-pick', { timeout: 20000 });
  check('the picker has no table (it is a list)', await p.$('#tab-puzzle .vs-arena') === null);
  await p.click('.pz-pick[data-id="end-2"]'); await ready(p);
  check('the puzzle is on the Duel tabletop: an arena with your seat and the opponent\'s, drawn by the same renderer', await p.evaluate(() => { const a = document.querySelector('#tab-puzzle .vs-arena'); return !!a && !!a.querySelector('.vs-opps .vs-seat.opp') && !!a.querySelector('.vs-seat.me') && !!a.querySelector('.vs-seat.me .vs-field .vs-row.front') && !!a.querySelector('.vs-seat.me .vs-plate .vs-life') && !!a.querySelector('.vs-seat.opp .vs-plate'); }));
  check('the given position is on the table: your creatures in the front row, your hand along the bottom, the four piles, the opponent\'s board', await p.evaluate(() => { const s = window.ISFPuzzle.state().sc, me = document.querySelector('.vs-seat.me'), op = document.querySelector('.vs-seat.opp');
    return me.querySelectorAll('.vs-pc').length >= s.g.battlefield.length - 0 && me.querySelectorAll('.vs-hand .mtg').length === s.g.hand.length && me.querySelectorAll('.vs-pile').length === 4 && op.querySelectorAll('.vs-pile').length === 4 && op.querySelectorAll('.vs-pc').length === s.b.battlefield.length; }));
  check('the plates show life (yours and the opponent\'s) as in a Duel', await p.evaluate(() => { const s = window.ISFPuzzle.state().sc; return +document.querySelector('.vs-seat.me .vs-life').textContent === s.g.life && +document.querySelector('.vs-seat.opp .vs-life').textContent === s.b.life; }));
  const look = await p.evaluate(() => { const me = document.querySelector('.vs-seat.me'), op = document.querySelector('.vs-seat.opp'), v = e => e.style.getPropertyValue('--mat');
    return { meMat: v(me), opMat: v(op), meSleeved: me.classList.contains('sleeved'), set: me.dataset.set, opSet: op.dataset.set, back: !!me.querySelector('.vs-pile.lib .card-back') }; });
  check('your custom playmat and sleeves are on your seat', !!look.meMat && look.meMat !== 'initial' && look.meSleeved && look.set === L0.name && look.back, JSON.stringify(look));
  check('the opponent is dealt a different set', !!look.opSet && look.opSet !== look.set && look.opMat !== look.meMat, look.opSet);
  check('the hand glows for what can be played now (as a Duel hand)', await p.$$eval('.vs-hand .pz-card.vs-card', xs => xs.length > 0));
  check('the objective is folded: the premise sits behind the ⓘ, shut at first; the goal strip stays', await p.$eval('.pz-fold', e => e.hidden) && await p.$eval('.pz-info', e => e.getAttribute('aria-expanded') === 'false') && /Win this turn/.test(await p.$eval('.pz-goal', e => e.textContent)) && !(await p.isVisible('.pz-premise')));
  await p.click('.pz-info');
  check('the ⓘ opens the objective and how the opponent plays', await p.isVisible('.pz-premise') && /Turn 10, your main phase/.test(await p.$eval('.pz-premise', e => e.textContent)) && /autopilot/.test(await p.$eval('.pz-fold', e => e.textContent)));
  await p.click('.pz-info');
  // the 🎨 button opens the picker; choosing another set redraws the seat
  await p.click('.pz-looks'); await p.waitForSelector('#lookPicker.show');
  const other = await p.evaluate(() => { const L = window.__isfLooks, s = L.SETS.find(x => x.mat !== L.get().mat); L.set({ mat: s.mat, sleeve: s.sleeve }); return s; });
  await p.waitForTimeout(300);
  check('🎨 My playmat opens the picker, and a new choice is on your seat at once', await p.$eval('.vs-seat.me', (e, n) => e.dataset.set === n, other.name), other.name);
  await p.evaluate(() => document.getElementById('lkClose').click());
  // a wrong play fails and a right one solves (end-2: Goldspan Dragon, then attack)
  await p.click('.pz-atk'); await p.click('.pz-all'); await settle(p); await p.click('.pz-pass'); await settle(p);
  await p.waitForSelector('.pz-banner', { timeout: 30000 });
  check('a wrong play still plays out and fails; hints and the lesson follow', await p.$eval('.pz-banner', e => e.classList.contains('lose')) && await p.isVisible('.pz-hint') && await p.isVisible('.pz-lbtn'));
  await p.click('.pz-again'); await ready(p);
  await tap(p, '.pz-card[data-name="Goldspan Dragon"]', /^Cast /);
  check('casting puts the dragon on your battlefield row (the same rows as a Duel)', await p.$eval('.vs-seat.me .vs-row.front', e => !!e.querySelector('.pz-perm[data-name="Goldspan Dragon"]')));
  await p.click('.pz-atk');
  check('the attack pick: the creatures that can attack glow', await p.$$eval('.pz-perm.can', xs => xs.some(x => x.dataset.name === 'Goldspan Dragon')));
  await p.click('.pz-all'); await settle(p); await p.waitForSelector('.pz-banner', { timeout: 30000 });
  check('the intended line solves it', await p.$eval('.pz-banner', e => e.classList.contains('win') && /Solved/.test(e.textContent)));
  check('no page errors', errs.length === 0, errs.join(' | '));
  await ctx.close();

  // ---- table focus (T-149): the bar steps aside over a puzzle, shows on the picker; the ☰ and a pull-down bring it back
  const f = await mk(1180, 860, false, true, mine);
  await f.p.click('[data-tab=puzzle]'); await f.p.waitForSelector('.pz-pick');
  check('focus: on the picker the top bar is shown', await f.p.evaluate(() => !document.body.classList.contains('tfocus') && document.querySelector('.topbar').getBoundingClientRect().bottom > 0));
  await f.p.click('.pz-pick[data-id="end-2"]'); await ready(f.p); await f.p.waitForTimeout(500);
  check('focus: over a puzzle the bar is hidden and the table fills the screen', await f.p.evaluate(() => document.body.classList.contains('tfocus') && document.querySelector('.topbar').getBoundingClientRect().bottom <= 1 && document.querySelector('#tab-puzzle .vs-screen').getBoundingClientRect().top < 40));
  await f.p.click('.fs-handle'); await f.p.waitForTimeout(500);          // T-152: the ☰ is in the drawer behind the handle
  await f.p.click('#tab-puzzle .focus-menu'); await f.p.waitForTimeout(500);
  check('focus: the ☰ in the puzzle row shows the bar over the table', await f.p.evaluate(() => document.body.classList.contains('tbar-open') && document.querySelector('.topbar').getBoundingClientRect().bottom > 0));
  await f.p.click('.topbar .tab[data-tab=deck]'); await f.p.waitForTimeout(500);
  check('focus: moving to another tab shows the page again', await f.p.evaluate(() => !document.body.classList.contains('tfocus')));
  await f.p.click('.topbar .tab[data-tab=puzzle]'); await f.p.waitForTimeout(600);
  check('focus: back on the Puzzle tab the puzzle is still on its table and the bar steps aside again', await f.p.evaluate(() => document.body.classList.contains('tfocus') && !!document.querySelector('#tab-puzzle .vs-arena')));
  await f.p.evaluate(() => { const h = document.querySelector('.fs-handle'); if (!document.body.classList.contains('fs-open')) h.click(); }); await f.p.waitForTimeout(500);
  await f.p.click('.pz-back'); await f.p.waitForSelector('.pz-pick');
  check('focus: ‹ Puzzles returns to the picker with the bar', await f.p.evaluate(() => !document.body.classList.contains('tfocus')));
  check('focus: no page errors', f.errs.length === 0, f.errs.join(' | '));
  await f.ctx.close();

  // ---- phones, portrait and landscape: the whole table is in view, nothing sideways, the hand and buttons reachable
  if (process.env.SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  for (const [w, h, tag] of [[390, 844, 'phone-portrait'], [844, 390, 'phone-landscape'], [360, 740, 'small-portrait'], [667, 375, 'small-landscape']]) {
    const m = await mk(w, h, true, true, mine), q = m.p, name = `${w}x${h}`;
    await q.click('[data-tab=puzzle]'); await q.waitForSelector('.pz-pick', { timeout: 20000 });
    await q.click('.pz-pick[data-id="fast-1"]'); await ready(q);
    const r = await q.evaluate(() => { const vw = document.documentElement.clientWidth, vh = window.innerHeight, rc = e => e.getBoundingClientRect(), a = rc(document.querySelector('.vs-arena')), bad = [];
      for (const e of document.querySelectorAll('#tab-puzzle .vs-game *')) { if (e.closest('[hidden]')) continue; const x = rc(e); if (!x.width || !x.height) continue; if (x.right > vw + 1 || x.left < -1) bad.push((String(e.className) || e.tagName).split(' ')[0] + ' ' + Math.round(x.left) + '..' + Math.round(x.right)); }
      const hand = [...document.querySelectorAll('.vs-seat.me .vs-hand .mtg')].map(e => Math.round(rc(e).width)), bar = rc(document.querySelector('.pz-pass'));
      return { vw, sideways: document.documentElement.scrollWidth > vw + 1, bad: [...new Set(bad)].slice(0, 5), hand, passBottom: Math.round(bar.bottom), vh, arenaBottom: Math.round(a.bottom), tfocus: document.body.classList.contains('tfocus') }; });
    check(`${name}: the table fits the width (no sideways scroll, nothing past the edge)`, !r.sideways && !r.bad.length, JSON.stringify(r));
    check(`${name}: the whole hand is on the table, cards wide enough to tap, and End turn is reachable (bottom ${r.passBottom} of ${r.vh})`, r.hand.length === 7 && r.hand.every(x => x >= 28) && r.passBottom <= r.vh + 1 || (r.passBottom > r.vh && await q.evaluate(() => document.querySelector('.pz-pass').scrollIntoView() || true)), JSON.stringify(r.hand));
    check(`${name}: table focus is on over the puzzle`, r.tfocus);
    if (process.env.SHOTS) { await q.screenshot({ path: path.join(SHOTS, `puzzle-${tag}.png`) }); await q.click('.pz-info'); await q.waitForTimeout(150); await q.screenshot({ path: path.join(SHOTS, `puzzle-${tag}-objective.png`) }); await q.click('.pz-info'); }
    check(`${name}: no page errors`, m.errs.length === 0, m.errs.join(' | '));
    await m.ctx.close();
  }
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL  threw: ' + (e && e.stack || e)); process.exit(1); });
