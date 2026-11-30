// T-148 step 4: the game-ender offer. A real game (Duel, Practice) won by a combo shows "Watch how it won" + Replay; Replay opens the slow replay (and Explain) of that very game's winning turn. isf_spotlight=0 removes it.
// Takes screenshots into docs/mockups/combo-ender/. Real-mouse check of the Leave button in focus mode.
const { chromium } = require('playwright');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { const d = JSON.parse(localStorage.getItem('isf_display') || '{}'); if (d.payChoose == null) { d.payChoose = false; localStorage.setItem('isf_display', JSON.stringify(d)); } } catch (e) {} });
  await ctx.addInitScript(() => { try { localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); localStorage.setItem('isf_autosave', '0'); localStorage.setItem('isf_tutorial_off', '1'); } catch (e) {} });
  await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
    const q = route.request(), c = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: c });
    try {
      const res = await fetch(q.url(), { method: q.method(), headers: { 'User-Agent': 'goldfish-calc-test/0.1', 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(q.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: q.method() === 'POST' ? q.postData() : undefined });
      route.fulfill({ status: res.status, headers: { ...c, 'content-type': res.headers.get('content-type') || '' }, body: Buffer.from(await res.arrayBuffer()) });
    } catch (e) { route.abort(); }
  });
  const PATH = require('path'), SHOTS = PATH.join(__dirname, '..', '..', 'docs', 'mockups', 'combo-ender');
  require('fs').mkdirSync(SHOTS, { recursive: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/');
  await p.waitForFunction(() => document.querySelectorAll('#savedDecks option[value^="builtin:"]').length > 10, null, { timeout: 30000 });
  const shot = n => p.screenshot({ path: PATH.join(SHOTS, n + '.jpg'), type: 'jpeg', quality: 72 });
  const cnt = () => p.textContent('.cs-sln'), cap = () => p.textContent('.cs-slx');
  const loadBuiltin = async file => {
    const sig = () => window.__isf && window.__isf.cards ? window.__isf.cards.map(c => c.name).join('|') : '';
    const was = await p.evaluate(sig).catch(() => '');
    await p.selectOption('#savedDecks', 'builtin:' + file);
    await p.waitForFunction(([f, was]) => { const S = window.__isf; return S && S.deck && S.cards && S.cards.map(c => c.name).join('|') !== was; }, [file, was], { timeout: 120000 }).catch(() => {});
    await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 120000 });
  };
  await loadBuiltin('death-tax.txt');
  // ---- Duel: an autopilot game of the deck against a copy of itself, seeds tried until one is won by a combo ----
  await p.click('[data-tab=duel]');
  for (const sel of await p.$$('#tab-duel .vs-opp')) await sel.selectOption('');
  await p.selectOption('#tab-duel .vs-you', 'auto');
  let found = null;
  for (let seed = 1; seed <= 14 && !found; seed++) {
    await p.evaluate(sd => { window.ISFTutorial = Object.assign(window.ISFTutorial || {}, { takeSeed: () => sd }); }, seed);
    await p.click('#tab-duel .vs-new');
    await p.waitForFunction(() => { const g = window.__isfVersus.duel.game; return g && g.games; }, null, { timeout: 40000 });
    await p.waitForSelector('#tab-duel .vs-toend:not([disabled])', { timeout: 40000 }).catch(() => {});
    await p.evaluate(() => { const b = document.querySelector('#tab-duel .vs-toend'); if (b) b.click(); });
    await p.waitForFunction(() => { const g = window.__isfVersus.duel.game; return g && g.over; }, null, { timeout: 180000 });
    const r = await p.evaluate(() => { const g = window.__isfVersus.duel.game, w = g.match.winner; return { w, combo: w != null && !!g.games[w].winBy && g.games[w].winBy.kind === 'combo' }; });
    if (r.combo) found = seed;
  }
  check('a seeded Duel game was won by a combo (seed ' + found + ')', !!found);
  check('the result banner offers "Watch how it won" with a one-word Replay button', /Watch how it won/.test(await p.textContent('.vs-bar .cs-offer, .vs-endp .cs-offer')) && /Replay/.test(await p.textContent('.cs-replay')));
  check('the detail is folded behind the ⓘ', await p.$eval('.cs-offer .cs-more', e => !e.open));
  await shot('duel-offer');
  const own = await p.evaluate(() => { const V = window.__isfVersus.duel, g = V.game, r = g.lastEv[g.match.winner]; return r.ev.filter(e => e.type === 'cast').map(e => e.inst.card.name); });
  await p.evaluate(() => document.querySelector('.cs-replay').click());
  await p.waitForSelector('.cs-sl', { timeout: 10000 });
  const texts = [];
  for (let k = 0; k < 40; k++) { texts.push(await cap()); if (/Done/.test(await p.textContent('.cs-sln2'))) break; await p.keyboard.press('ArrowRight'); }
  check('Replay opens the slow replay of THAT game\'s winning turn: it names cards that game cast', own.length > 0 && own.some(n => texts.some(t => t.includes(n))), own.join(',') + ' | ' + texts.slice(0, 4).join(' / '));
  await shot('duel-replay');
  await p.keyboard.press('Escape');
  await p.evaluate(() => document.querySelector('.cs-replay').click()); await p.waitForSelector('.cs-sl');
  await p.click('.cs-slex'); await p.waitForSelector('.cs-ov');
  for (let k = 0; k < 6 && !/How the (combo|win) works/.test(await p.textContent('.cs-ov .cs-cap')); k++) await p.click('.cs-next');
  check('Explain on that dock reaches "How the combo works"', /How the (combo|win) works/.test(await p.textContent('.cs-ov .cs-cap')));
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
  check('both close', (await p.$$('.cs-ov, .cs-sl')).length === 0);
  // reduced motion: manual only
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.evaluate(() => document.querySelector('.cs-replay').click()); await p.waitForSelector('.cs-sl'); await p.waitForTimeout(2800);
  check('reduced motion: the replay never advances by itself', /Step 1 of/.test(await cnt()) && await p.$eval('.cs-slpl', e => e.hidden));
  await p.keyboard.press('Escape'); await p.emulateMedia({ reducedMotion: 'no-preference' });
  // phone portrait and landscape
  for (const [name, vw, vh] of [['phone-portrait', 390, 780], ['phone-landscape', 780, 390]]) {
    await p.setViewportSize({ width: vw, height: vh });
    await p.evaluate(() => document.querySelector('.cs-replay').click()); await p.waitForSelector('.cs-sl');
    await p.evaluate(() => document.querySelector('.cs-slpl').click()); await p.click('.cs-sln2'); await shot('duel-' + name);
    const fit = await p.evaluate(() => { const r = document.querySelector('.cs-sl').getBoundingClientRect(), o = document.querySelector('.cs-replay').getBoundingClientRect(); return { dock: r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && r.top >= 0, offer: o.width > 0, sw: document.documentElement.scrollWidth, w: innerWidth }; });
    check(name + ': the offer and the dock fit', fit.dock && fit.offer && fit.sw <= fit.w + 1, JSON.stringify(fit));
    await p.keyboard.press('Escape');
  }
  await p.setViewportSize({ width: 1280, height: 900 });
  // opt-out
  await p.evaluate(() => { localStorage.setItem('isf_spotlight', '0'); window.__isfVersus.duel.game._ender = null; window.__isfVersus.redraw('duel'); });
  check('opt-out (isf_spotlight=0): no offer', (await p.$$('.cs-offer')).length === 0);
  await p.evaluate(() => { localStorage.setItem('isf_spotlight', '1'); window.__isfVersus.duel.game._ender = null; window.__isfVersus.redraw('duel'); });
  check('...and it comes back when switched on again', (await p.$$('.cs-offer')).length > 0);
  // ---- Practice: autopilot turns until the goldfish is dead by a combo ----
  await p.click('[data-tab=table]').catch(() => {});
  await p.evaluate(() => { const f = document.querySelector('#tFast'); if (f && !f.checked) f.click(); });
  let pf = null;
  for (let k = 0; k < 6 && !pf; k++) {
    await p.click('#tNew'); await p.waitForFunction(() => window.__isf.game, null, { timeout: 30000 });
    await p.evaluate(() => { document.querySelector('#tAutoToN').value = 14; });
    await p.evaluate(() => document.querySelector('#tAutoTo').click());          // (a click on its number box does nothing)
    await p.waitForFunction(() => { const g = window.__isf.game; return g && !window.__isf.busy && (g.killTurn != null || g.turn >= 14); }, null, { timeout: 120000 }).catch(() => {});
    pf = await p.evaluate(() => { const g = window.__isf.game; return g && g.killTurn != null ? { t: g.killTurn, kind: g.winBy && g.winBy.kind } : null; });
  }
  check('a Practice game ended in a kill (a goldfish combo kill is rare, about 1 game in 30, so any kill is accepted)', !!pf, JSON.stringify(pf));
  const ol = await p.textContent('#gameLog .cs-ol').catch(() => '');
  check('the log offers the replay of it, worded for how it was won ("Watch how it won" for a combo, "Watch the win" otherwise)', (await p.$$('#gameLog .cs-replay')).length > 0 && new RegExp(pf && pf.kind === 'combo' ? 'Watch how it won' : 'Watch the win').test(ol), ol);
  await shot('practice-offer');
  await p.evaluate(() => document.querySelector('#gameLog .cs-replay').click()); await p.waitForSelector('.cs-sl', { timeout: 10000 });
  check('Replay opens the slow replay of the Practice turn', /Step 1 of/.test(await cnt()) && (await cap()).length > 3, await cnt());
  await p.keyboard.press('Escape');
  // ---- Leave with a real mouse in focus mode at 1280x900 ----
  await p.evaluate(() => localStorage.setItem('isf_focus', 'on'));
  await p.click('[data-tab=deck]').catch(() => {});
  await p.waitForSelector('#deckWatch:not([hidden])', { timeout: 15000 });
  await p.click('#deckWatch .dw-go');
  await p.waitForFunction(() => document.body.dataset.view === 'duel', null, { timeout: 60000 });
  await p.waitForSelector('.cs-ov', { timeout: 120000 }); await p.click('.cs-skip');
  await p.waitForFunction(() => { const g = window.__isfVersus.duel.game; return g && g.over; }, null, { timeout: 180000 });
  await p.evaluate(() => { const h = document.querySelector('.fs-handle'); if (h && !document.body.classList.contains('fs-open')) h.click(); }); await p.waitForTimeout(500);          // T-152: the controls (Leave) wait in the drawer behind the handle
  const lv = await p.evaluate(() => { const e = document.querySelector('.vs-leave'); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, top = document.elementFromPoint(x, y); return { x, y, focus: document.body.classList.contains('tfocus'), hit: !!(top && top.closest('.vs-leave')), top: top ? top.tagName + '.' + top.className : '' }; });
  check('Leave is not covered at 1280x900 in focus mode (real element at its centre; focus mode: ' + lv.focus + ')', lv.hit, JSON.stringify(lv));
  await p.mouse.click(lv.x, lv.y);
  const left = await p.waitForFunction(() => document.body.dataset.view !== 'duel', null, { timeout: 8000 }).then(() => true, () => false);
  check('a real mouse click on Leave leaves the replay', left);
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
