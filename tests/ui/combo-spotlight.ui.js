// T-148 (combo spotlight, step 1): the Fastest-win Watch replay pauses before the winning turn and pulls the combo's cards to the foreground,
// one caption each (Next / Back / Skip / Play it out / Esc); a win with no combo shows the cards that did the work; the replay then ends in the same win.
// Takes screenshots into docs/mockups/combo-spotlight/ (desktop and phone).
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
  const PATH = require('path'), SHOTS = PATH.join(__dirname, '..', '..', 'docs', 'mockups', 'combo-spotlight');
  require('fs').mkdirSync(SHOTS, { recursive: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/');
  await p.waitForFunction(() => document.querySelectorAll('#savedDecks option[value^="builtin:"]').length > 10, null, { timeout: 30000 });
  const fast = await p.evaluate(() => fetch('decks/fastest.json').then(r => r.json()));
  const state = () => p.evaluate(() => { const g = window.__isfVersus.duel.game; return g ? { ply: g.ply, over: g.over, winner: g.match.winner, turn: g.games[0].turn, busy: g.busy } : null; });
  const done = () => p.waitForFunction(() => { const g = window.__isfVersus.duel.game; return g && g.over; }, null, { timeout: 180000 });
  const watch = async file => {
    const sig = () => window.__isf && window.__isf.cards ? window.__isf.cards.map(c => c.name).join('|') : '';
    const was = await p.evaluate(sig).catch(() => '');
    await p.selectOption('#savedDecks', 'builtin:' + file);
    await p.waitForFunction(([f, was]) => { const S = window.__isf; return S && S.deck && S.cards && S.cards.map(c => c.name).join('|') !== was; }, [file, was], { timeout: 120000 }).catch(() => {});
    await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 120000 });
    await p.waitForSelector('#deckWatch:not([hidden])', { timeout: 10000 });
    await p.click('#deckWatch .dw-go');
    await p.waitForFunction(() => document.body.dataset.view === 'duel', null, { timeout: 60000 });
  };
  const names = () => p.$$eval('.cs-ov .cs-slot', els => els.map(s => { const m = s.querySelector('.mtg'); return (m && m._card && m._card.name) || ''; }));
  const shot = n => p.screenshot({ path: PATH.join(SHOTS, n + '.jpg'), type: 'jpeg', quality: 72 });
  const text = sel => p.textContent(sel);
  // 1. a combo win: death-tax.txt ("Combo: Gravecrawler is sacrificed to Warren Soultrader ... Zulaport Cutthroat drains")
  const file = 'death-tax.txt', stored = fast.decks[file];
  await watch(file);
  await p.waitForSelector('.cs-ov', { timeout: 120000 });
  let s = await state();
  check('the overlay appears when the replay reaches the winning turn, paused before it is played', s.ply === 2 * (stored.round - 1) + (stored.first === 0 ? 0 : 1) && !s.over, JSON.stringify(s));
  const nm = await names();
  check('the overlay names the combo and shows every card of it', /Combo: Gravecrawler \+ Warren Soultrader \+ Zulaport Cutthroat/.test(await text('.cs-ov .cs-cap')) && nm.join('|') === 'Gravecrawler|Warren Soultrader|Zulaport Cutthroat', nm.join('|') + ' / ' + await text('.cs-ov .cs-cap'));
  await shot('desktop-overview');
  check('the pieces are in a row, numbered, each with a role chip', (await p.$$eval('.cs-ov .cs-n', e => e.map(x => x.textContent))).join() === '1,2,3' && (await p.$$eval('.cs-ov .cs-role', e => e.every(x => x.textContent.length > 2))));
  await p.click('.cs-next');
  const c1 = await text('.cs-cap');
  check('Next: card 1 is highlighted, with its step number, rules text and what it did in this game', await p.$eval('.cs-ov .cs-slot:nth-child(1)', e => e.classList.contains('now')) && /Step 1 of 3/.test(c1) && /Gravecrawler/.test(c1) && (await p.$$('.cs-cap .cs-or')).length === 1 && /In this game:/.test(c1), c1);
  await shot('desktop-step1');
  await p.click('.cs-next'); await p.click('.cs-next');
  check('Next to the last card: the button says Play it out', /Play it out/.test(await text('.cs-next')) && /Step 3 of 3/.test(await text('.cs-cap')));
  await p.click('.cs-back');
  check('Back: card 2 again', /Step 2 of 3/.test(await text('.cs-cap')) && await p.$eval('.cs-ov .cs-slot:nth-child(2)', e => e.classList.contains('now')));
  await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft');
  check('Back stops at the overview (the left arrow works too)', /Combo: /.test(await text('.cs-cap')) && await p.$eval('.cs-back', e => e.disabled));
  await p.click('.cs-skip');
  check('Skip closes the overlay at once', (await p.$$('.cs-ov')).length === 0);
  await done();
  s = await state();
  check('the replay then plays the winning turn: the same result as before', s.winner === 0 && s.turn === stored.turn, JSON.stringify(s));
  // 2. Restart: the overlay again; step through and Play it out
  await p.click('.vs-rs'); await p.waitForSelector('.cs-ov', { timeout: 120000 });
  check('Restart: the overlay comes again at the combo turn', (await names()).length === 3);
  for (let k = 0; k < 4; k++) await p.click('.cs-next');
  check('Play it out closes the overlay', (await p.$$('.cs-ov')).length === 0);
  await done(); s = await state();
  check('...and the replay ends in the same win', s.winner === 0 && s.turn === stored.turn);
  await p.selectOption('.vs-jump', String(2 * stored.round)); await p.waitForFunction(() => { const g = window.__isfVersus.duel.game; return g && g.over && !g.busy; }, null, { timeout: 90000 });
  check('Jump to the win: no overlay (it only opens when the replay plays into the turn)', (await p.$$('.cs-ov')).length === 0);
  await p.click('.vs-rs'); await p.waitForSelector('.cs-ov', { timeout: 120000 });
  await p.keyboard.press('Escape');
  check('Escape closes it', (await p.$$('.cs-ov')).length === 0);
  await done();
  await p.click('.vs-leave'); await p.waitForFunction(() => document.body.dataset.view === 'deck', null, { timeout: 10000 });
  // 3. a win that is not a combo: the cards that did the work
  const file2 = 'black-mage-blackout.txt', st2 = fast.decks[file2];
  await watch(file2); await p.waitForSelector('.cs-ov', { timeout: 120000 });
  const cap = await text('.cs-ov .cs-cap'), nm2 = await names();
  check('a win with no combo: "The winning turn" and the cards that cast, triggered or dealt damage', /The winning turn/.test(cap) && nm2.includes('Vivi Ornitier'), cap + ' ' + nm2.join('|'));
  await p.waitForTimeout(400);          // let the overlay settle before the click
  await p.click('.cs-skip'); await done();
  s = await state(); check('...and the replay ends in the same win', s.winner === 0 && s.turn === st2.turn);
  await p.click('.vs-leave'); await p.waitForFunction(() => document.body.dataset.view === 'deck', null, { timeout: 10000 });
  // phone portrait
  await p.setViewportSize({ width: 390, height: 780 });
  await watch(file); await p.waitForSelector('.cs-ov', { timeout: 120000 });
  await shot('phone-overview'); await p.click('.cs-next'); await shot('phone-step1');
  const box = await p.evaluate(() => { const r = e => document.querySelector(e).getBoundingClientRect(); const o = r('.cs-ov'), c = r('.cs-ctl'), cp = r('.cs-cap'); return { fit: c.bottom <= o.bottom + 1 && c.top >= 0 && cp.left >= 0 && cp.right <= innerWidth + 1, w: innerWidth, sw: document.documentElement.scrollWidth }; });
  check('phone portrait: the controls and the caption fit on the screen', box.fit && box.sw <= box.w + 1, JSON.stringify(box));
  await p.$eval('.cs-skip', e => e.click());
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
