// PC: clicking a card outside the table opens the same viewer as on phones (price, printings, previous / next),
// and the autopilot speed slider slows the autopilot down (turtle) from full speed (rabbit).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { const d = JSON.parse(localStorage.getItem('isf_display') || '{}'); if (d.payChoose == null) { d.payChoose = false; localStorage.setItem('isf_display', JSON.stringify(d)); } } catch (e) {} });          // T-099: the pay sheet is on by default; these tests answer other questions, so the setting is off
  await ctx.addInitScript(() => { try { const s = JSON.parse(localStorage.getItem('isf_sound') || '{}'); if (s.bg == null) { s.bg = false; localStorage.setItem('isf_sound', JSON.stringify(s)); } } catch (e) {} });   // the background-music question is answered: its banner stays out of the way
  await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
    const q = route.request();
    const c = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: c });
    try {
      const res = await fetch(q.url(), { method: q.method(), headers: { 'User-Agent': 'goldfish-calc-test/0.1', 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(q.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: q.method() === 'POST' ? q.postData() : undefined });
      route.fulfill({ status: res.status, headers: { ...c, 'content-type': res.headers.get('content-type') || '' }, body: Buffer.from(await res.arrayBuffer()) });
    } catch (e) { route.abort(); }
  });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/');
  await p.evaluate(() => { localStorage.removeItem('isf_speed'); localStorage.removeItem('isf_speed10'); localStorage.removeItem('isf_pace'); });          // the test run seeds full speed; a new browser has none
  await p.reload(); await p.waitForFunction(() => window.__isf);
  await p.fill('#deckText', fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8'));
  await p.click('#loadDeck');
  await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 90000 });
  await p.waitForTimeout(2500);

  // viewer from a click on the curve wall
  const card = await p.$('#curveWall .curve-col:nth-child(3) .mtg:last-child');
  await card.click();
  await p.waitForTimeout(500);
  check('clicking a card on the Deck tab opens the viewer', await p.isVisible('#lightbox.show'));
  check('the hover preview is not left on top of it', !(await p.isVisible('#zoom.show')));
  const name0 = await p.textContent('.lb-name'), count = await p.textContent('.lb-count');
  check('it shows where you are in that group of cards', /^\d+ of \d+$/.test(count), count);
  await p.waitForSelector('.lb-print', { timeout: 15000 }).catch(() => {});
  await p.waitForTimeout(500);
  const price = await p.textContent('.lb-price').catch(() => '');
  check('it shows the price of the printing in your deck', /\$\d|No price/.test(price), price.trim());
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(300);
  const name1 = await p.textContent('.lb-name');
  check('the right arrow key moves to the next card', name1 !== name0, name0 + ' → ' + name1);
  await p.click('.lb-nav.prev'); await p.waitForTimeout(300);
  check('the ‹ button moves back to the card before', (await p.textContent('.lb-name')) === name0);
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  check('Escape closes it', !(await p.isVisible('#lightbox.show')));

  // on a wide screen the price and the two shop buttons are on screen without scrolling
  await card.click(); await p.waitForTimeout(400);
  await p.waitForSelector('.lb-price', { timeout: 15000 }).catch(() => {});
  const shopOnScreen = await p.$$eval('.lb-buy', as => as.length === 2 && as.every(a => a.getBoundingClientRect().bottom <= innerHeight));
  check('price and Mana Pool / Star City Games buttons show beside the card without scrolling', shopOnScreen);
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);

  // on the Goldfish Table a click opens the card's menu (as on phones); View card opens the viewer with shop links
  await p.click('[data-tab=table]');
  await p.waitForTimeout(1200);
  const nHand = await p.$$eval('#zHand .mtg', x => x.length);
  await p.click('#zHand .mtg', { position: { x: 12, y: 60 } }); await p.waitForTimeout(400);
  check('a click on a table card opens it in the viewer and plays nothing', await p.isVisible('#lightbox.show') && nHand === await p.$$eval('#zHand .mtg', x => x.length));
  check('the viewer opened from the table has the shop links, the printings and the action button', (await p.$$eval('.lb-buy', x => x.length)) === 2 && await p.$('#lightbox .lb-prints') !== null && (await p.$$eval('#lightbox .lb-act', x => x.length)) >= 1);
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await p.click('#zHand .mtg', { position: { x: 12, y: 60 }, modifiers: ['Control'] }); await p.waitForTimeout(1500);
  check('Ctrl-click acts at once (play or tap) instead of opening the viewer', !(await p.isVisible('#ctxMenu')) && !(await p.isVisible('#lightbox.show')));
  await p.keyboard.press('Escape');

  // autopilot speed: time one autopilot turn at full speed, then at turtle speed (a fresh game each time)
  const timeTurn = async v => {
    await p.$eval('#tSpeed', (e, v) => { e.value = v; e.dispatchEvent(new Event('input')); }, String(v));
    // R15-04: the same seed for every slider position (rseed() reads Math.random), so the timing measures the slider and not the hands
    await p.evaluate(() => { let a = 0x9e3779b9; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; });
    await p.click('#tNew'); await p.waitForTimeout(800);
    const t0 = Date.now();
    await p.click('#tAuto');
    await p.waitForFunction(() => window.__isf.busy, null, { timeout: 5000 }).catch(() => {});
    await p.waitForFunction(() => !window.__isf.busy, null, { timeout: 120000 });
    return Date.now() - t0;
  };
  const txt = () => p.textContent('#tSpeedTxt');
  check('a new browser starts at the default pace: 1 card every 4 s', (await p.$eval('#tSpeed', e => e.value)) === '7' && (await p.$eval('#tSpeed', e => e.min + '-' + e.max)) === '1-10' && (await txt()) === '1 card every 4 s (default)', await txt());
  check('the Duel and Pod sliders show the same default', /1 card every 4 s/.test(await p.evaluate(() => { const b = window.__isfApi.speedBar(); return b.querySelector('.speed-txt').textContent; })));
  const def = await timeTurn(7), fast = await timeTurn(10), slowT = await timeTurn(6);
  check('the rabbit end plays the autopilot much faster than the default', def > fast * 2, `default ${def} ms, rabbit ${fast} ms`);
  check('a lower slider position is slower than the default', slowT > def, `default ${def} ms, 6: ${slowT} ms`);
  await p.reload(); await p.waitForTimeout(800);
  check('the chosen speed is remembered after a reload', (await p.$eval('#tSpeed', e => e.value)) === '6', await txt());
  await p.$eval('#tSpeed', e => { e.value = '1'; e.dispatchEvent(new Event('input')); });
  check('the turtle end says 1 card every 10 s (slowest)', (await txt()) === '1 card every 10 s (slowest)', await txt());
  await p.$eval('#tSpeed', e => { e.value = '10'; e.dispatchEvent(new Event('input')); });
  check('the rabbit end says Full speed', (await txt()) === 'Full speed', await txt());
  // saved speeds from the older sliders keep their pace in seconds (old 3× slower = about 3 s per card), and a saved full speed stays full speed
  const migrate = async (keys) => { await p.evaluate(k => { ['isf_pace', 'isf_speed', 'isf_speed10'].forEach(x => localStorage.removeItem(x)); Object.entries(k).forEach(([a, b]) => localStorage.setItem(a, b)); }, keys); await p.reload(); await p.waitForTimeout(800); return [await p.$eval('#tSpeed', e => e.value), await txt()]; };
  let m = await migrate({ isf_speed10: '8' });
  check('a speed saved on the 1–10 slider keeps its pace (old 8 = 3× slower)', /^1 card every [23](\.5)? s$/.test(m[1]) && +m[0] > 7 && +m[0] < 10, m.join(' | '));
  m = await migrate({ isf_speed10: '10' });
  check('a saved full speed stays full speed', m[0] === '10' && m[1] === 'Full speed', m.join(' | '));
  m = await migrate({ isf_speed10: '1' });
  check('a saved old turtle (10× slower) keeps its pace, a little under the new slowest', /^1 card every (9|9\.5) s$/.test(m[1]), m.join(' | '));
  m = await migrate({ isf_speed: '3' });
  check('a speed saved on the first 1–5 slider keeps its pace (old 3 = 3× slower)', /^1 card every [23](\.5)? s$/.test(m[1]), m.join(' | '));
  m = await migrate({});
  check('with nothing saved: the default', m[0] === '7', m.join(' | '));
  await p.evaluate(() => { localStorage.removeItem('isf_speed'); localStorage.removeItem('isf_speed10'); });
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
