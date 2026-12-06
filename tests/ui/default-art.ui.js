// ART-PRICE: a list with no printings shows the default-art table's printing (priciest non-foil printing of the last 15 years, or the original
// printing for an older card; goldfish/static/data/default-art.json) on every screen: the loaded list, the Practice table and a Duel table
// (checked by the card's set and number, and by the picture the page draws). Needs playwright, a static server on :8800 and internet access
// to Scryfall (answered through Node's fetch, as in the other art tests).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const TABLE = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'goldfish', 'static', 'data', 'default-art.json'), 'utf8')).c;
// the fixture deck with every "(SET) number" taken off its lines: nothing is chosen, so the table decides
const text = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8').split(/\r?\n/).map(l => l.replace(/\s+\([A-Za-z0-9]{2,6}\)\s+\S+\s*$/, '')).join('\n');
const want = name => TABLE[name.toLowerCase().replace(/ \/ /g, ' // ')] || TABLE[name.toLowerCase().split(' // ')[0]];

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('isf_dice', '0'); localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); localStorage.setItem('isf_display', JSON.stringify({ payChoose: false })); } catch (e) {} });
  await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
    const q = route.request(), c = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: c });
    try {
      const res = await fetch(q.url(), { method: q.method(), headers: { 'User-Agent': 'goldfish-calc-test/0.1', 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(q.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: q.method() === 'POST' ? q.postData() : undefined });
      route.fulfill({ status: res.status, headers: { ...c, 'content-type': res.headers.get('content-type') || '' }, body: Buffer.from(await res.arrayBuffer()) });
    } catch (e) { route.abort(); }
  });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/');
  await p.fill('#deckText', text); await p.click('#loadDeck');
  await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 90000 }); await p.waitForTimeout(1500);
  check('the table is served with the app', Object.keys(TABLE).length > 20000, Object.keys(TABLE).length);

  const cards = await p.evaluate(() => window.__isf.cards.filter(c => !String(c.uid || '').startsWith('t:')).map(c => ({ name: c.name, set: c.set, cn: c.cn, input: c.input_name })));
  const bad = cards.filter(c => want(c.input || c.name) && want(c.input || c.name) !== `${c.set}/${c.cn}`);
  check('Build: every card of a list with no printings has the table\'s printing', cards.length > 50 && !bad.length, bad.slice(0, 3).map(c => `${c.name} ${c.set}/${c.cn} want ${want(c.input || c.name)}`).join('; ') || cards.length + ' cards');

  // the picture each element draws is its card's remote image (the page's imgFor), and that card is the table's printing
  const shown = async sel => p.evaluate(sel => [...document.querySelectorAll(sel)].map(e => { const c = e._card, img = e.querySelector('img'); return c && c.id ? { name: c.name, set: c.set, cn: c.cn, input: c.input_name, src: img && img.src || '', want: (c.remote_images || [])[0] || '' } : null; }).filter(Boolean), sel);
  const verify = (label, list) => {
    const wrong = list.filter(x => want(x.input || x.name) && want(x.input || x.name) !== `${x.set}/${x.cn}`);
    check(`${label}: the cards on screen carry the table's printing`, list.length >= 5 && !wrong.length, wrong.slice(0, 3).map(x => `${x.name} ${x.set}/${x.cn}`).join('; ') || list.length + ' cards');
    const pics = list.filter(x => x.src && x.want);
    check(`${label}: the picture drawn is that printing's picture`, pics.length >= 3 && pics.every(x => x.src === x.want), pics.filter(x => x.src !== x.want).slice(0, 2).map(x => x.name).join('; ') || pics.length + ' pictures');
  };
  await p.evaluate(() => window.__isfShowTab('table')); await p.waitForFunction(() => window.__isf.game && document.querySelectorAll('#zHand .mtg').length > 0, null, { timeout: 30000 }); await p.waitForTimeout(1500);
  verify('Practice', await shown('#zHand .mtg'));
  await p.evaluate(() => window.__isfShowTab('duel')); await p.waitForTimeout(500);
  await p.click('#tab-duel .vs-new');
  await p.waitForFunction(() => document.querySelectorAll('#tab-duel .vs-hand .mtg.vs-card').length >= 5, null, { timeout: 120000 }); await p.waitForTimeout(1500);
  verify('Duel', await shown('#tab-duel .vs-hand .mtg.vs-card'));
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
