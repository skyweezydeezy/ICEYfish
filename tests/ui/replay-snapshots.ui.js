// T-148 replay snapshots: while the slow replay steps through the winning turn the TABLE follows each event (cards leave the hand and arrive on the battlefield one event at a time),
// Prev goes back, closing the dock returns to the final state; reduced motion, phone fit, the opt-out. Screenshots into docs/mockups/replay-snapshots/.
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
  const PATH = require('path'), SHOTS = PATH.join(__dirname, '..', '..', 'docs', 'mockups', 'replay-snapshots');
  require('fs').mkdirSync(SHOTS, { recursive: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/');
  await p.waitForFunction(() => document.querySelectorAll('#savedDecks option[value^="builtin:"]').length > 10, null, { timeout: 30000 });
  const fast = await p.evaluate(() => fetch('decks/fastest.json').then(r => r.json()));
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
  const shot = n => p.screenshot({ path: PATH.join(SHOTS, n + '.jpg'), type: 'jpeg', quality: 72 });
  const cnt = () => p.textContent('.cs-sln'), cap = () => p.textContent('.cs-slx');
  const slowOn = async () => { await p.waitForSelector('.vs-slow', { timeout: 20000 }); if (await p.getAttribute('.vs-slow', 'aria-pressed') !== 'true') await p.click('.vs-slow'); };
  const toSlow = async () => { await p.waitForSelector('.cs-ov', { timeout: 120000 }); await p.click('.cs-skip'); await p.waitForSelector('.cs-sl', { timeout: 30000 }); };
  const pausePlay = () => p.evaluate(() => document.querySelector('.cs-slpl').click());
  const swipe = (a, b) => p.$eval('.cs-sl', (el, [a, b]) => { const t = (type, x) => { const ev = new Event(type, { bubbles: true }); ev[type === 'touchstart' ? 'touches' : 'changedTouches'] = [{ clientX: x }]; el.dispatchEvent(ev); }; t('touchstart', a); t('touchend', b); }, [a, b]);
  const leave = async () => { await p.click('.vs-leave'); await p.waitForFunction(() => document.body.dataset.view === 'deck', null, { timeout: 10000 }); };
  const file = 'death-tax.txt';
  // the table as the person sees it: the cards in the hands and on the battlefields, by name
  const table = () => p.evaluate(() => { const names = sel => [...document.querySelectorAll(sel)].map(m => m._card && m._card.name).filter(Boolean);
    const g = window.__isfVersus.duel.game; return { hand: names('.vs-game .vs-hand .mtg').length, handNames: names('.vs-game .vs-hand .mtg'), bf: names('.vs-game .vs-board .mtg').length, bfNames: names('.vs-game .vs-board .mtg'), preview: !!g.preview }; });
  const same = (a, b) => JSON.stringify([a.hand, a.bf, a.handNames, a.bfNames]) === JSON.stringify([b.hand, b.bf, b.handNames, b.bfNames]);
  await watch(file);
  await slowOn(); await toSlow(); await pausePlay();
  const N = +/of (\d+)/.exec(await cnt())[1];
  const first = await table();
  check('the dock opens on step 1 and the table is drawn from a snapshot (the game keeps its real state behind it)', first.preview === true && N >= 3, JSON.stringify({ n: N, hand: first.hand, bf: first.bf }));
  await p.evaluate(() => document.querySelector('.vs-arena').scrollIntoView({ block: 'center' })); await p.waitForTimeout(200); await shot('desktop-step1');
  // walk every step, writing down the table each time
  const frames = []; for (let k = 0; k < N; k++) { frames.push(Object.assign({ cap: await cap() }, await table())); if (k < N - 1) await p.keyboard.press('ArrowRight'); }
  const handCounts = frames.map(f => f.hand), bfCounts = frames.map(f => f.bf);
  check('the table changes while stepping: the hands shrink and the battlefields grow over the turn', new Set(handCounts).size > 1 && new Set(bfCounts).size > 1 && handCounts[handCounts.length - 1] < Math.max(...handCounts), handCounts.join(',') + ' | ' + bfCounts.join(','));
  const ci = frames.findIndex((f, k) => /^Casts /.test(f.cap) && k > 0);
  const cname = ci > 0 ? /^Casts (.+?)\.( \(it goes.*)?$/.exec(frames[ci].cap)[1] : '';
  check('a Casts step: the card is in a hand one step earlier', ci > 0 && frames[ci - 1].handNames.includes(cname), cname + ' @' + ci);
  check('...it has left the hand at that step, and it shows on a battlefield at a later step', ci > 0 && frames[ci].hand < frames[ci - 1].hand && frames.slice(ci).some(f => f.bfNames.includes(cname)), frames.slice(ci - 1).map(f => (f.handNames.includes(cname) ? 'H' : '') + (f.bfNames.includes(cname) ? 'B' : '') || '-').join(' '));
  // Prev reverses
  for (let k = 0; k < N; k++) await p.keyboard.press('ArrowLeft');
  check('Prev, all the way back: step 1 and the table exactly as it was then', /Step 1 of/.test(await cnt()) && same(await table(), frames[0]));
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight');
  const mid = await table(); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowRight');
  check('Next, Prev, Next lands on the same table', same(await table(), mid));
  if (ci > 0) { for (let k = 0; k < Math.abs(ci - 2); k++) await p.keyboard.press(ci > 2 ? 'ArrowRight' : 'ArrowLeft'); await p.waitForTimeout(250); await shot('desktop-cast'); }
  // close: the final state
  await p.keyboard.press('Escape');
  check('closing the dock returns the table to the real state (no preview)', (await p.$$('.cs-sl')).length === 0 && (await table()).preview === false);
  await done();
  const fin = await table();
  check('...and the replay ends with the table as the game left it', fin.preview === false && fin.bf >= 1, fin.bf + ' on the battlefields, last frame ' + bfCounts[bfCounts.length - 1]);
  await leave();
  for (const [name, vw, vh] of [['phone-portrait', 390, 780], ['phone-landscape', 780, 390]]) {
    await p.setViewportSize({ width: vw, height: vh });
    await watch(file); await slowOn(); await toSlow(); await pausePlay(); for (let k = 0; k < 4; k++) await p.keyboard.press('ArrowRight'); await p.waitForTimeout(200); await shot(name);
    const fit = await p.evaluate(() => { const r = document.querySelector('.cs-sl').getBoundingClientRect(), t = document.querySelector('.vs-arena').getBoundingClientRect(); return { ok: r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && r.top >= 0, sw: document.documentElement.scrollWidth, w: innerWidth, table: t.width > 100, preview: !!window.__isfVersus.duel.game.preview }; });
    check(name + ': the dock fits and the table is drawn from the snapshot', fit.ok && fit.sw <= fit.w + 1 && fit.table && fit.preview, JSON.stringify(fit));
    await p.keyboard.press('Escape'); await done(); await leave();
  }
  await p.setViewportSize({ width: 1280, height: 900 }); await p.emulateMedia({ reducedMotion: 'reduce' });
  await watch(file); await slowOn(); await toSlow(); await p.waitForTimeout(2500);
  const t1 = await table(); await p.click('.cs-sln2'); await p.click('.cs-sln2'); await p.click('.cs-sln2'); await p.waitForTimeout(150);
  const t2 = await table(); const anim = await p.evaluate(() => [...document.querySelectorAll('.cs-arrive')].map(e => getComputedStyle(e).animationName));
  check('reduced motion: it never advances by itself, Next steps the table, arrivals do not animate', /Step 4 of/.test(await cnt()) && !same(t1, t2) && anim.every(a => a !== 'cs-arrive'), JSON.stringify({ anim }));
  await p.keyboard.press('Escape'); await done(); await leave();
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  await p.evaluate(() => localStorage.setItem('isf_spotlight', '0'));
  await watch(file); await slowOn(); await p.evaluate(() => { window.__sawPreview = false; setInterval(() => { const g = window.__isfVersus.duel.game; if (g && g.preview) window.__sawPreview = true; }, 20); });
  await done();
  check('opt-out (isf_spotlight=0): no dock and the table never showed a snapshot', (await p.$$('.cs-sl, .cs-ov')).length === 0 && !(await p.evaluate(() => window.__sawPreview)));
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
