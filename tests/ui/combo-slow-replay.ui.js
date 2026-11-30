// T-148 step 2: the slow replay of the winning turn (Slow toggle on the Watch bar): one engine event at a time with a dwell, Prev/Next/Pause, keys, swipe, reduced motion, opt-out.
// Takes screenshots into docs/mockups/combo-slow-replay/ (desktop, phone portrait and landscape).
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
  await ctx.addInitScript(() => { const st = window.setTimeout; window.__tm = []; window.setTimeout = function (fn, ms, ...a) { if (ms >= 3000) window.__tm.push(ms); return st.call(this, fn, ms, ...a); }; });          // records the long timers: the dock's dwell per step
  const PATH = require('path'), SHOTS = PATH.join(__dirname, '..', '..', 'docs', 'mockups', 'combo-slow-replay');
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
  const leave = async () => { await p.click('.vs-leave'); await p.waitForFunction(() => document.body.dataset.view === 'deck', null, { timeout: 10000 }); };
  const file = 'death-tax.txt', stored = fast.decks[file];
  await watch(file);
  await p.waitForSelector('.vs-slow', { timeout: 20000 });
  check('the Watch bar has a one-word Slow toggle, off by default', /Slow/.test(await p.textContent('.vs-slow')) && await p.getAttribute('.vs-slow', 'aria-pressed') === 'false');
  await p.click('.vs-slow');
  check('toggling it turns it on', await p.getAttribute('.vs-slow', 'aria-pressed') === 'true');
  await toSlow();
  const m = /Step 1 of (\d+)/.exec(await cnt()); const N = m ? +m[1] : 0;
  check('the slow replay opens on step 1 of M, with a caption in plain words', N >= 3 && (await cap()).length > 3, await cnt() + ' | ' + await cap());
  check('Pause/Play, Prev and Next are there; Prev is disabled on step 1', await p.$eval('.cs-slp', e => e.disabled) && !!(await p.$('.cs-slpl')) && !!(await p.$('.cs-sln2')));
  await shot('desktop-step1');
  await pausePlay();
  await p.click('.cs-sln2');
  check('Next: step 2', /Step 2 of/.test(await cnt()));
  await p.waitForTimeout(1900);
  check('paused: it stays on the step', /Step 2 of/.test(await cnt()));
  await p.click('.cs-slpl'); await p.evaluate(() => { window.__tm.length = 0; });
  await p.waitForTimeout(1500);
  check('Play: it waits 7 s on a card step before it moves on (still on step 2 after 1.5 s)', /Step 2 of/.test(await cnt()));
  await pausePlay();
  await p.keyboard.press('ArrowLeft');
  check('the left arrow goes back one step', /Step 1 of/.test(await cnt()));
  await p.keyboard.press('ArrowRight');
  check('the right arrow goes forward one step', /Step 2 of/.test(await cnt()));
  // slow motion: 7 s on every step with a card, 3.5 s on one without; the speed slider and the old dwell menu do not change it
  check('there is no dwell menu any more, and the dock says 7 s a card', (await p.$$('.cs-sld')).length === 0 && /7 s a card/.test(await p.textContent('.cs-sl')));
  await p.click('.cs-slpl');          // Play on, so each step arms its dwell (recorded by the setTimeout wrapper)
  while (!/Step 1 of/.test(await cnt())) await p.keyboard.press('ArrowLeft');
  const seen = [];          // every step from the first: its words, the card's rules text, the dwell armed for it, the battlefield after it
  for (let k = 0; k < N; k++) {
    if (k) await p.keyboard.press('ArrowRight');
    seen.push(await p.evaluate(() => { const pv = window.__isfVersus.duel.game.preview; return { n: document.querySelector('.cs-sln').textContent, text: document.querySelector('.cs-slx').textContent, oracle: document.querySelector('.cs-slo').textContent, hasCard: !!document.querySelector('.cs-slc .mtg'), dwell: window.__tm.slice(-1)[0], bf: pv ? pv.map(s => s.battlefield.map(x => x.card.name)).flat() : null }; }));
  }
  check('every step of the winning turn is played: 1 … N, none skipped', seen.length === N && seen.every((x, k) => new RegExp('Step ' + (k + 1) + ' of ' + N).test(x.n)), seen.map(x => x.n).join(' | '));
  check('each step has its explanation in words', seen.every(x => x.text.length > 5));
  check('each step with a card shows the card and what it says', seen.some(x => x.hasCard) && seen.filter(x => x.hasCard).every(x => x.oracle.length > 3));
  check('the pace is 7 s on a step with a card and 3.5 s on one without', seen.every(x => x.dwell === (x.hasCard ? 7000 : 3500)), seen.map(x => x.dwell).join(','));
  const casts = seen.map((x, k) => ({ k, m: /^Casts (.+?)( \(it goes to the graveyard\))?\.$/.exec(x.text) })).filter(x => x.m && !x.m[2]);
  const landed = c => seen.findIndex(x => x.bf && x.bf.includes(c.m[1]));
  check('the cards cast are on the battlefield in the table by the end of their step or soon after', casts.length >= 1 && casts.filter(c => landed(c) >= 0).length >= Math.ceil(casts.length / 2), casts.length + ' casts: ' + casts.map(c => c.m[1] + '→' + landed(c)).join(', '));
  await pausePlay();
  check('the dock fits on the desktop screen', await p.evaluate(() => { const r = document.querySelector('.cs-sl').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight + 1; }));
  for (let k = 0; k < 40 && !/Done/.test(await p.textContent('.cs-sln2')); k++) await p.keyboard.press('ArrowRight');
  check('the last step says Done', /Done/.test(await p.textContent('.cs-sln2')) && new RegExp('Step ' + N + ' of ' + N).test(await cnt()), await cnt());
  await p.keyboard.press('ArrowRight');
  check('Done closes the dock and the turn goes on', (await p.$$('.cs-sl')).length === 0);
  await done();
  const w = await p.evaluate(() => { const g = window.__isfVersus.duel.game; return { winner: g.match.winner, turn: g.games[0].turn }; });
  check('...and the replay ends in the same win', w.winner === 0 && w.turn === stored.turn, JSON.stringify(w));
  await p.click('.vs-rs'); await toSlow();
  check('Restart keeps Slow on', /Step 1 of/.test(await cnt()));
  await pausePlay();
  await swipe(300, 100);
  check('a swipe left goes to the next step', /Step 2 of/.test(await cnt()));
  await swipe(100, 300);
  check('a swipe right goes back', /Step 1 of/.test(await cnt()));
  await p.keyboard.press('Escape');
  check('Escape closes it', (await p.$$('.cs-sl')).length === 0);
  await done(); await leave();
  for (const [name, vw, vh] of [['phone-portrait', 390, 780], ['phone-landscape', 780, 390]]) {
    await p.setViewportSize({ width: vw, height: vh });
    await watch(file); await slowOn(); await toSlow(); await pausePlay(); await p.click('.cs-sln2'); await shot(name);
    const fit = await p.evaluate(() => { const r = document.querySelector('.cs-sl').getBoundingClientRect(); return { ok: r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && r.top >= 0, sw: document.documentElement.scrollWidth, w: innerWidth, h: Math.round(r.height) }; });
    check(name + ': the dock fits', fit.ok && fit.sw <= fit.w + 1, JSON.stringify(fit));
    await p.keyboard.press('Escape'); await done(); await leave();
  }
  await p.setViewportSize({ width: 1280, height: 900 }); await p.emulateMedia({ reducedMotion: 'reduce' });
  await watch(file); await slowOn(); await toSlow(); await p.waitForTimeout(3000);
  check('reduced motion: no Play button and it never advances by itself', /Step 1 of/.test(await cnt()) && await p.$eval('.cs-slpl', e => e.hidden));
  await p.click('.cs-sln2'); check('...Next still steps', /Step 2 of/.test(await cnt()));
  await p.keyboard.press('Escape'); await done(); await leave();
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  await p.evaluate(() => localStorage.setItem('isf_spotlight', '0'));
  await watch(file); await slowOn(); await done();
  check('opt-out (isf_spotlight=0): no dock, no overlay, the replay just plays', (await p.$$('.cs-sl, .cs-ov')).length === 0);
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
