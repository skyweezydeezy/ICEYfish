// Promotion: link previews and the Simulate tab's "Share report card".
// The page head carries Open Graph tags whose picture is served at 1200x630; Share report card stays hidden until a run, then saves a
// 1200x630 PNG named after the commander (no Web Share in headless Chromium, so the download path is the one tested), and hides again on a new deck.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const UA = 'goldfish-calc-test/0.1';
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1360, height: 1000 }, serviceWorkers: 'block', acceptDownloads: true });
  await ctx.addInitScript(() => { try { const s = JSON.parse(localStorage.getItem('isf_sound') || '{}'); if (s.bg == null) { s.bg = false; localStorage.setItem('isf_sound', JSON.stringify(s)); } } catch (e) {} });
  await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
    const r = route.request();
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    try {
      const res = await fetch(r.url(), { method: r.method(), headers: { 'User-Agent': UA, 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(r.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: r.method() === 'POST' ? r.postData() : undefined });
      route.fulfill({ status: res.status, headers: { ...cors, 'content-type': res.headers.get('content-type') || 'application/octet-stream' }, body: Buffer.from(await res.arrayBuffer()) });
    } catch (e) { route.abort(); }
  });
  await ctx.route(u => u.hostname === 'gc.zgo.at' || /goatcounter\.com$/.test(u.hostname), r => r.abort());          // the counter never loads off iceyfish.com; abort it all the same
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/');

  // ---- link previews
  const og = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('meta[property^="og:"], meta[name^="twitter:"]')].map(m => [m.getAttribute('property') || m.getAttribute('name'), m.content])));
  check('the head has og:title, og:description, og:image on iceyfish.com and a large-image card', !!og['og:title'] && !!og['og:description'] && og['og:image'] === 'https://iceyfish.com/og-image.jpg' && og['twitter:card'] === 'summary_large_image', JSON.stringify(og).slice(0, 160));
  const dim = await p.evaluate(() => new Promise(res => { const i = new Image(); i.onload = () => res(i.naturalWidth + 'x' + i.naturalHeight); i.onerror = () => res('missing'); i.src = 'og-image.jpg'; }));
  check('...and the preview picture is in the app at 1200x630', dim === '1200x630' && og['og:image:width'] === '1200' && og['og:image:height'] === '630', dim);
  check('the preview text does not claim a verified bracket (a pasted deck gets a bracket by speed)', !/verified bracket/i.test(JSON.stringify(og)));

  // ---- report card
  check('Share report card is hidden before any run', await p.$eval('#shareCard', e => e.hidden));
  await p.fill('#deckText', fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8'));
  await p.click('#loadDeck');
  await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 90000 });
  await p.evaluate(() => { document.querySelector('#optN').value = '200'; });
  await p.click('[data-tab=sim]'); await p.click('#runSim');
  await p.waitForFunction(() => !document.querySelector('#shareCard').hidden, null, { timeout: 90000 });
  check('after a run, Share report card shows next to Run simulation', await p.isVisible('#shareCard'));
  const cv = await p.evaluate(async () => { const c = await window.ICEY_reportCard(); return { w: c.width, h: c.height, png: c.toDataURL('image/png').length }; });
  check('the report card is a 1200x630 picture with something drawn on it', cv.w === 1200 && cv.h === 630 && cv.png > 20000, JSON.stringify(cv));
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), p.click('#shareCard')]);
  const name = dl.suggestedFilename(), file = await dl.path(); if (process.env.SAVE_CARD) fs.copyFileSync(file, process.env.SAVE_CARD); const head = fs.readFileSync(file).subarray(0, 24);
  check('pressing it saves a PNG named after the commander', /^iceyfish-frodo.*\.png$/.test(name) && head.toString('latin1', 1, 4) === 'PNG', name);
  check('...at 1200x630', head.readUInt32BE(16) === 1200 && head.readUInt32BE(20) === 630, head.readUInt32BE(16) + 'x' + head.readUInt32BE(20));
  await p.evaluate(() => { window.__oldDeck = window.__isf.deck; });
  await p.click('[data-tab=deck]'); await p.fill('#deckText', fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'death-tax.txt'), 'utf8')); await p.click('#loadDeck');
  await p.waitForFunction(() => window.__isf.deck && window.__isf.deck !== window.__oldDeck, null, { timeout: 60000 });
  check('loading another deck hides it again (the picture would be of the old deck)', await p.$eval('#shareCard', e => e.hidden));
  check('no page errors', errs.length === 0, errs.join(' | '));
  console.log(`${pass} passed, ${fail} failed`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
