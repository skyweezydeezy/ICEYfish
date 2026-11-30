// T-148 step 3: the Explain button (Watch bar and slow-replay dock): the combo cards one at a time, then how it works (detail folded behind the info toggle). Gating: isf_spotlight=0, reduced motion, phone fit, focus mode.
// Takes screenshots into docs/mockups/combo-explain/.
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
  const PATH = require('path'), SHOTS = PATH.join(__dirname, '..', '..', 'docs', 'mockups', 'combo-explain');
  require('fs').mkdirSync(SHOTS, { recursive: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/');
  await p.waitForFunction(() => document.querySelectorAll('#savedDecks option[value^="builtin:"]').length > 10, null, { timeout: 30000 });
  const fast = await p.evaluate(() => fetch('decks/fastest.json').then(r => r.json()));
  const done = () => p.waitForFunction(() => { const g = window.__isfVersus.duel.game; return g && g.over; }, null, { timeout: 180000 });
  const watch = async file => {
    const sig = () => window.__isf && window.__isf.cards ? window.__isf.cards.map(c => c.name).join('|') : '';
    const was = await p.evaluate(sig).catch(() => '');
    const same = await p.$eval('#savedDecks', (e, v) => e.value === v, 'builtin:' + file);          // the deck is already loaded: nothing changes, so do not wait 120 s for it to
    await p.selectOption('#savedDecks', 'builtin:' + file);
    if (!same) await p.waitForFunction(([f, was]) => { const S = window.__isf; return S && S.deck && S.cards && S.cards.map(c => c.name).join('|') !== was; }, [file, was], { timeout: 120000 }).catch(() => {});
    await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 120000 });
    await p.waitForSelector('#deckWatch:not([hidden])', { timeout: 10000 });
    await p.click('#deckWatch .dw-go');
    await p.waitForFunction(() => document.body.dataset.view === 'duel', null, { timeout: 60000 });
  };
  const shot = n => p.screenshot({ path: PATH.join(SHOTS, n + '.jpg'), type: 'jpeg', quality: 72 });
  const cnt = () => p.textContent('.cs-sln'), cap = () => p.textContent('.cs-slx');
  const slowOn = async () => { await p.waitForSelector('.vs-slow', { timeout: 20000 }); if (await p.getAttribute('.vs-slow', 'aria-pressed') !== 'true') await p.click('.vs-slow'); };
  const toSlow = async () => { await p.waitForSelector('.cs-ov', { timeout: 120000 }); await p.click('.cs-skip'); await p.waitForSelector('.cs-sl', { timeout: 30000 }); };
  const pausePlay = () => p.evaluate(() => document.querySelector('.cs-slpl').click());
  const swipe = (a, b) => p.$eval('.cs-sl', (el, [a, b]) => { const t = (type, x) => { const ev = new Event(type, { bubbles: true }); ev[type === 'touchstart' ? 'touches' : 'changedTouches'] = [{ clientX: x }]; el.dispatchEvent(ev); }; t('touchstart', a); t('touchend', b); }, [a, b]);
  const leave = async () => { await p.$eval('.vs-leave', e => e.click()); await p.waitForFunction(() => document.body.dataset.view === 'deck', null, { timeout: 10000 }); };
  const cs = () => p.textContent('.cs-ov .cs-cap');
  const file = 'death-tax.txt', stored = fast.decks[file];
  await watch(file); await p.waitForSelector('.cs-ov', { timeout: 120000 }); await p.click('.cs-skip'); await done();
  check('the Watch bar has an Explain button', /Explain/.test(await p.textContent('.vs-explain')));
  await p.click('.vs-explain'); await p.waitForSelector('.cs-ov');
  check('Explain opens the spotlight on the combo: all three cards', /Combo: Gravecrawler \+ Warren Soultrader \+ Zulaport Cutthroat/.test(await cs()) && (await p.$$('.cs-ov .cs-slot')).length === 3);
  await shot('desktop-overview');
  await p.click('.cs-next');
  check('Next: the first card is highlighted with what it does in plain words', /Step 1 of 3/.test(await cs()) && /Gravecrawler/.test(await cs()) && (await p.$$('.cs-cap .cs-or')).length === 1);
  await p.click('.cs-next'); await p.click('.cs-next'); await p.click('.cs-next');
  const how = await cs();
  check('the last step is "How the combo works": the engine\'s combo text, short', /How the combo works/.test(how) && /Zulaport Cutthroat drains/.test(how) && how.length < 600, how);
  check('the detail is folded behind the ⓘ (closed by default)', await p.$eval('.cs-more', e => !e.open) && /pieces are|Gravecrawler/.test(await p.textContent('.cs-more')));
  await p.click('.cs-more summary'); check('...and opens on tap', await p.$eval('.cs-more', e => e.open));
  await shot('desktop-how');
  check('the button says Done', /Done/.test(await p.textContent('.cs-next')));
  await p.click('.cs-next');
  check('Done closes it', (await p.$$('.cs-ov')).length === 0);
  const w = await p.evaluate(() => { const g = window.__isfVersus.duel.game; return { winner: g.match.winner, turn: g.games[0].turn }; });
  check('the replay result is unchanged', w.winner === 0 && w.turn === stored.turn);
  await p.click('.vs-rs'); await p.waitForSelector('.cs-ov', { timeout: 120000 }); await p.click('.cs-skip'); await done();
  await p.click('.vs-explain'); await p.waitForSelector('.cs-ov'); await p.keyboard.press('Escape');
  check('Escape closes it', (await p.$$('.cs-ov')).length === 0);
  await leave();
  await watch(file); await slowOn(); await toSlow(); await p.waitForSelector('.cs-slex');
  await p.click('.cs-slex'); await p.waitForSelector('.cs-ov');
  const before = await cnt(); await p.keyboard.press('ArrowRight');
  check('with the dock open, Explain opens over it and the arrows move the explanation, not the dock', /Step 1 of 3/.test(await cs()) && await cnt() === before);
  await p.waitForTimeout(2500); check('the dock does not advance under the explanation', await cnt() === before);
  await p.keyboard.press('Escape');
  check('closing the explanation leaves the dock open', (await p.$$('.cs-ov')).length === 0 && (await p.$$('.cs-sl')).length === 1);
  await p.keyboard.press('Escape'); await done(); await leave();
  for (const [name, vw, vh] of [['phone-portrait', 390, 780], ['phone-landscape', 780, 390]]) {
    await p.setViewportSize({ width: vw, height: vh }); await p.evaluate(() => localStorage.setItem('isf_focus', 'on'));
    await watch(file); await slowOn(); await toSlow(); await pausePlay();
    const focus = await p.evaluate(() => document.body.classList.contains('tfocus'));
    await p.click('.cs-slex'); await p.waitForSelector('.cs-ov');
    for (let k = 0; k < 4; k++) await p.click('.cs-next');
    await shot(name);
    check(name + ': the top-bar focus mode (T-149) is on for this check', focus);
    const fit = await p.evaluate(() => { const r = e => document.querySelector(e).getBoundingClientRect(), c = r('.cs-ctl'), cp = r('.cs-cap'); return { ok: c.bottom <= innerHeight + 1 && c.top >= 0 && cp.left >= 0 && cp.right <= innerWidth + 1 && cp.top >= 0, sw: document.documentElement.scrollWidth, w: innerWidth }; });
    check(name + ': explanation and controls fit with the dock open (focus mode: ' + focus + ')', fit.ok && fit.sw <= fit.w + 1, JSON.stringify(fit));
    await p.keyboard.press('Escape');
    const dock = await p.evaluate(() => { const r = document.querySelector('.cs-sl').getBoundingClientRect(); return r.bottom <= innerHeight + 1 && r.top >= 0; });
    check(name + ': the dock is still on screen after it', dock);
    await p.keyboard.press('Escape'); await done(); await leave();
  }
  await p.setViewportSize({ width: 1280, height: 900 }); await p.emulateMedia({ reducedMotion: 'reduce' }); await p.evaluate(() => { window.__isfVersus.duel.slowOn = false; localStorage.removeItem('isf_focus'); });          // the phone loop turned the top-bar focus mode on; it hides the Watch bar at this size too
  await watch(file); await p.waitForSelector('.cs-ov', { timeout: 120000 }); await p.click('.cs-skip'); await done();
  await p.click('.vs-explain'); await p.waitForSelector('.cs-ov'); await p.waitForTimeout(2500);
  check('reduced motion: manual stepping only (stays on the overview)', /Combo: /.test(await cs()));
  await p.click('.cs-next'); check('...Next steps', /Step 1 of/.test(await cs()));
  await p.keyboard.press('Escape'); await leave(); await p.emulateMedia({ reducedMotion: 'no-preference' });
  await p.evaluate(() => localStorage.setItem('isf_spotlight', '0'));
  await watch(file); await p.waitForSelector('.vs-slow', { timeout: 20000 }); await done();
  check('opt-out (isf_spotlight=0): no Explain button', (await p.$$('.vs-explain')).length === 0);
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
