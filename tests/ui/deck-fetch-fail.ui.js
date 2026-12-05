// A built-in deck whose file cannot be fetched at all (the page opened from the offline copy while the server is down: start.bat closed,
// or no connection) says which server to start or check, instead of the browser's bare "Failed to fetch"; once it answers, the same pick loads.
// Desktop size, Build tab, both the deck menu and the 🔍 deck picker.
const { chromium } = require('playwright');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); } catch (e) {} });
  let down = true;
  await ctx.route(/\/decks\/[^/]+\.txt$/, r => (down ? r.abort('internetdisconnected') : r.continue()));
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const toasts = [];
  await p.exposeFunction('__seenToast', t => toasts.push(t));
  await p.goto('http://127.0.0.1:8800/');
  await p.waitForFunction(() => document.querySelectorAll('#savedDecks option[value^="builtin:"]').length > 10, null, { timeout: 30000 });
  await p.evaluate(() => { const t = document.querySelector('#toast'); new MutationObserver(() => { if (t.textContent) window.__seenToast(t.textContent); }).observe(t, { childList: true, characterData: true, subtree: true }); });
  const v = await p.$$eval('#savedDecks option[value^="builtin:"]', o => o[0].value);
  await p.selectOption('#savedDecks', v);
  await p.waitForTimeout(800);
  const msg = toasts.join(' | ');
  check('menu, server down: the message names the server on this PC and start.bat (the page is on 127.0.0.1)', /server on this PC is not running/.test(msg) && /start\.bat/.test(msg), msg);
  check('menu, server down: not the bare "Failed to fetch"', !/Failed to fetch/i.test(msg), msg);
  check('menu, server down: no deck loaded', !(await p.evaluate(() => (document.querySelector('#deckMsgs') || {}).innerText || '')).includes('Loaded'));
  // the 🔍 picker goes through the same path
  toasts.length = 0;
  await p.click('#savedDecks ~ * .dp-btn, .dp-btn >> nth=0'); await p.waitForSelector('.dp-row');
  await p.click('.dp-row >> nth=2'); await p.waitForTimeout(800);
  check('🔍 picker, server down: the same message', /server on this PC is not running/.test(toasts.join(' | ')), toasts.join(' | '));
  // the server is back: the same pick loads the deck
  down = false;
  await p.selectOption('#savedDecks', ''); await p.selectOption('#savedDecks', v);
  await p.waitForFunction(() => /Loaded \d+ cards/.test((document.querySelector('#deckMsgs') || {}).innerText || ''), null, { timeout: 60000 }).catch(() => {});
  const ok = await p.evaluate(() => (document.querySelector('#deckMsgs') || {}).innerText || '');
  check('menu, server back: the deck loads', /Loaded 100 cards/.test(ok), ok.slice(0, 80));
  check('no page errors', !errs.length, errs[0]);
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
