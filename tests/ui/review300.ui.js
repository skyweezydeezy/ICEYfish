// PR #300 review (Codex P2s): (1) the hidden mirror/A-B opponent copies must be really invisible, not just have the hidden attribute;
// (2) the remembered Opponents choice is kept per deck: two 60-card decks must not share one entry.
const { chromium } = require('playwright');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/');
  await p.waitForFunction(() => document.querySelectorAll('#savedDecks option[value^="builtin:"]').length > 10, null, { timeout: 30000 });
  // 1. real visibility with the mirror report expanded
  await p.click('[data-tab=duel]');
  await p.evaluate(() => { document.querySelector('#tab-duel .vs-more').open = true; });
  const vis = await p.evaluate(() => {
    const shown = el => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
    return { mm: shown(document.getElementById('mmOpp').closest('label')), mmSel: shown(document.getElementById('mmOpp')) };
  });
  check('mirror report expanded: the #mmOpp picker is really not shown', !vis.mm && !vis.mmSel, JSON.stringify(vis));
  await p.click('[data-tab=improve]');
  const ab = await p.evaluate(() => ['abOpp', 'abOppN', 'abOppList'].map(i => { const e = document.getElementById(i), r = e.getBoundingClientRect(); return getComputedStyle(e).display !== 'none' && r.width > 0 && r.height > 0; }));
  check('the A/B copies #abOpp #abOppN #abOppList are not shown', ab.every(x => !x), ab.join());
  // 2. per-deck opponent memory for two 60-card decks
  const fs = require('fs'), path = require('path');
  const rd = n => fs.readFileSync(path.join(__dirname, '..', 'fixtures', n), 'utf8');
  // two different lists with the SAME commanders (so a commander-only key such as abKey() cannot tell them apart): Frodo's commanders over two different 99-card bodies
  const head = rd('frodo.txt').split('// DECK')[0].trimEnd() + '\n\n// DECK\n';
  const DECKS = { a: rd('frodo.txt'), c: head + rd('mermaids.txt').split('// DECK')[1] };
  await p.evaluate(() => { const o = document.getElementById('optFormat'); o.value = '60'; o.dispatchEvent(new Event('change', { bubbles: true })); });
  const load = async k => { await p.click('[data-tab=deck]'); await p.fill('#deckText', DECKS[k]); await p.click('#loadDeck'); await p.waitForFunction(t => window.__isf.deckText === t && !/Resolving/.test(document.getElementById('loadDeck').textContent), DECKS[k], { timeout: 90000 }); await p.waitForTimeout(900); };
  const duel = () => p.$eval('#tab-duel .vs-opp', e => e.value);
  const pick = async i => { await p.click('[data-tab=duel]'); await p.selectOption('#tab-duel .vs-opp', { index: i }); await p.waitForTimeout(150); return duel(); };
  await load('a'); const va = await pick(3);
  await load('c'); const vc = await pick(5);
  check('the two decks were given different opponents', va !== vc, va + ' vs ' + vc);
  await load('a'); await p.click('[data-tab=duel]'); await p.waitForTimeout(800);
  check('back on deck A: its own Duel opponent returns', await duel() === va, (await duel()) + ' want ' + va);
  await load('c'); await p.click('[data-tab=duel]'); await p.waitForTimeout(800);
  check('back on deck C: its own Duel opponent returns', await duel() === vc, (await duel()) + ' want ' + vc);
  check('no page errors', errs.length === 0, errs.join(' | '));
  console.log(`${pass} passed, ${fail} failed`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
