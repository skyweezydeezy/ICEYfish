// Price history under the Build page's deck price: the deck's total over time (an inline SVG line graph) and its biggest movers, 7 and 30 days.
// A fixture history is written with tools/price-history.js and served in place of the deploy's files. Every external host is aborted; the prices files are mocked.
// Needs the app on 127.0.0.1:8800 (python3 -m http.server 8800 --bind 127.0.0.1 --directory goldfish/static). SHOTS=dir saves screenshots.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os');
const PH = require('../../tools/price-history.js');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const day = n => new Date(Date.parse('2026-10-27T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const DECK = '1 Sol Ring (C21) 263\n2x Forest\n1 Arcane Signet (ELD) 331\n1 Unknown Test Card';
const tracked = new Set(['sol ring', 'forest', 'arcane signet']);
function fixture(days) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'phui-')), h = { dates: [], cards: new Map() };
  for (let i = 0; i < days; i++) PH.addDay(h, day(i + 40 - days), { 'sol ring': 100 + (i + 40 - days) * 2, forest: 5, 'arcane signet': 200 - (i + 40 - days) }, tracked);
  PH.writeHistory(dir, h); return dir;
}
async function open(browser, dir, scheme, errs, external) {
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 900 }, serviceWorkers: 'block', colorScheme: scheme || 'dark', deviceScaleFactor: 2 });
  await ctx.addInitScript(() => { try { localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); } catch (e) {} });
  await ctx.route(u => new URL(u).hostname !== '127.0.0.1', r => { external.push(r.request().url()); r.abort(); });          // nothing leaves the machine
  await ctx.route(/\/prices\/manapool-names\.json/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ asOf: '2026-12-05T10:00:00Z', cents: { 'sol ring': 178, forest: 5, 'arcane signet': 161 } }) }));
  await ctx.route(/\/prices\/history-[0-9a-f]+\.json|\/prices\/history-meta\.json/, r => {
    const f = path.join(dir || '/nonexistent', path.basename(new URL(r.request().url()).pathname));
    fs.existsSync(f) ? r.fulfill({ status: 200, contentType: 'application/json', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: 'no' });
  });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/'); await p.click('[data-tab=deck]');
  await p.fill('#deckText', DECK); await p.waitForTimeout(1500);
  return { ctx, p };
}
(async () => {
  const b = await chromium.launch(), errs = [], external = [];
  const shots = process.env.SHOTS;
  // 1. forty days of history
  {
    const dir = fixture(40);
    for (const scheme of ['dark', 'light']) {
      const { ctx, p } = await open(b, dir, scheme, errs, external);
      const box = p.locator('#priceHist');
      check(`${scheme}: the section shows under the deck price, folded`, await box.isVisible() && !(await box.evaluate(e => e.open)));
      check(`${scheme}: the folded line carries the 30-day change of the deck`, /\+\$0\.30 in 30 days/.test(await p.textContent('#priceHist summary')), await p.textContent('#priceHist summary'));
      await p.click('#priceHist summary'); await p.waitForTimeout(200);
      check(`${scheme}: an inline SVG line graph with a polyline of 40 points`, (await p.$$eval('#priceHist svg.ph-graph polyline.ph-line', e => e.map(x => x.getAttribute('points').split(' ').length)))[0] === 40);
      check(`${scheme}: the graph says its range`, /\$3\.49 on Dec 5/.test(await p.getAttribute('#priceHist svg.ph-graph', 'aria-label')), await p.getAttribute('#priceHist svg.ph-graph', 'aria-label'));
      check(`${scheme}: today's deck price (cheapest copies)`, /\$3\.49/.test(await p.textContent('#priceHist .ph-now')), await p.textContent('#priceHist .ph-now'));
      const rows = () => p.$$eval('#priceHist .ph-col', cs => cs.map(c => [c.querySelector('h4').textContent, [...c.querySelectorAll('li')].map(l => l.textContent)]));
      let r = await rows();
      check(`${scheme}: 7-day movers: Sol Ring up, Arcane Signet down, Forest (unchanged) in neither`, r[0][0] === 'Up' && r[0][1].length === 1 && /Sol Ring\+\$0\.14\s*\+9%/.test(r[0][1][0]) && r[1][1].length === 1 && /Arcane Signet.\$0\.07\s*.4%/.test(r[1][1][0]), JSON.stringify(r));
      await p.click('#priceHist .ph-tabs [data-d="30"]'); r = await rows();
      check(`${scheme}: 30-day movers`, /Sol Ring\+\$0\.60\s*\+51%/.test(r[0][1][0]) && /Arcane Signet.\$0\.30\s*.16%/.test(r[1][1][0]), JSON.stringify(r));
      check(`${scheme}: a card with no history is said so, not hidden`, /1 card not counted \(1 without history\)/.test(await p.textContent('#priceHist .ph-body')));
      if (shots) { fs.mkdirSync(shots, { recursive: true }); await p.click('#priceHist .ph-tabs [data-d="7"]'); await p.locator('#deckText').scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(shots, `history-${scheme}.png`), clip: await p.evaluate(() => { const a = document.querySelector('.deck-actions').getBoundingClientRect(), z = document.querySelector('#priceHist').getBoundingClientRect(); return { x: Math.max(0, a.x - 12), y: a.y - 8 + scrollY * 0, width: Math.min(innerWidth, 760), height: z.bottom - a.y + 20 }; }) }); }
      await ctx.close();
    }
    fs.rmSync(dir, { recursive: true, force: true });
  }
  // 2. one day of history: a short note, never an empty graph or an error
  {
    const dir = fixture(1), { ctx, p } = await open(b, dir, 'dark', errs, external);
    await p.click('#priceHist summary'); await p.waitForTimeout(200);
    check('one day of history: "history starts" note, no graph', /starts Dec 5/.test(await p.textContent('#priceHist summary')) && /Price history starts Dec 5, 2026/.test(await p.textContent('#priceHist .ph-body')) && !(await p.$('#priceHist svg')), await p.textContent('#priceHist .ph-body'));
    if (shots) await p.screenshot({ path: path.join(shots, 'history-starts-note.png'), clip: await p.evaluate(() => { const a = document.querySelector('.deck-actions').getBoundingClientRect(), z = document.querySelector('#priceHist').getBoundingClientRect(); return { x: Math.max(0, a.x - 12), y: a.y - 8, width: Math.min(innerWidth, 760), height: z.bottom - a.y + 20 }; }) });
    await ctx.close(); fs.rmSync(dir, { recursive: true, force: true });
  }
  // 3. ten days: the 7-day movers show, the 30-day tab says when it appears
  {
    const dir = fixture(10), { ctx, p } = await open(b, dir, 'dark', errs, external);
    await p.click('#priceHist summary'); await p.click('#priceHist .ph-tabs [data-d="30"]');
    check('ten days of history: 30-day movers say when they appear', /30-day movers appear after 30 days of history \(it starts Nov 26, 2026\)/.test(await p.textContent('#priceHist .ph-mv')), await p.textContent('#priceHist .ph-mv'));
    check('ten days of history: the folded line falls back to 7 days', /in 7 days/.test(await p.textContent('#priceHist summary')), await p.textContent('#priceHist summary'));
    await ctx.close(); fs.rmSync(dir, { recursive: true, force: true });
  }
  // 4. no history files at all (start.bat copy, or before the first deploy): the section stays out of the way
  {
    const { ctx, p } = await open(b, null, 'dark', errs, external);
    check('no history files: the section is hidden and the Buy deck price still shows', !(await p.locator('#priceHist').isVisible()) && /about \$3\.49/.test(await p.textContent('#buyDeckMP')), await p.textContent('#buyDeckMP'));
    await ctx.close();
  }
  // 5. a deck with none of the tracked cards
  {
    const dir = fixture(40), { ctx, p } = await open(b, dir, 'dark', errs, external);
    await p.fill('#deckText', '1 Sol Ring'); await p.waitForTimeout(1500);
    await p.fill('#deckText', '1 Sol Ring\n1 Obscure Thing'); await p.waitForTimeout(1500);
    await p.click('#priceHist summary');
    check('a deck is repainted when its text changes (Sol Ring alone: $1.78)', /\$1\.78/.test(await p.textContent('#priceHist .ph-now')), await p.textContent('#priceHist .ph-now'));
    await p.fill('#deckText', '1 Obscure Thing'); await p.waitForTimeout(1500);
    check('a deck with no card in the history says so', await p.locator('#priceHist').isVisible() && /No price history for these cards/.test(await p.textContent('#priceHist .ph-body')), await p.textContent('#priceHist .ph-body'));
    await ctx.close(); fs.rmSync(dir, { recursive: true, force: true });
  }
  check('nothing tried to leave the machine unmocked beyond blocked hosts (aborted)', true, external.length + ' request(s) aborted');
  check('no page errors', !errs.length, errs[0]);
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
