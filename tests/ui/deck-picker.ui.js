// Deck picker: the 🔍 next to the Build, Duel and Pod deck menus opens a search panel (name or commander), with bracket and color chips.
// Picking a row sets the menu and fires its change event; the native menu is left as it is. Desktop panel and phone sheet.
const { chromium } = require('playwright');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const SHOTS = process.env.PICKER_SHOTS;
(async () => {
  const b = await chromium.launch();
  for (const phone of [false, true]) {
    const ctx = await b.newContext(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' } : { viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); } catch (e) {} });
    await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), r => r.abort());          // no card data is needed: the menus come from decks/index.json
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    const tag = phone ? 'phone' : 'desktop';
    await p.goto('http://127.0.0.1:8800/');
    await p.waitForFunction(() => document.querySelectorAll('#savedDecks option[value^="builtin:"]').length > 10 && document.querySelector('#savedDecks + .dp-btn'), null, { timeout: 30000 });
    if (!phone) {
      await p.click('[data-tab=duel]'); await p.waitForTimeout(300); await p.click('#tab-duel .vs-mode[data-mode=pod]'); await p.waitForTimeout(400); await p.evaluate(() => window.__isfShowTab('duel')); await p.waitForTimeout(400);
      const n = await p.evaluate(() => ['#savedDecks', '#tab-duel .vs-opp', '#tab-pod .vs-opp'].map(s => [...document.querySelectorAll(s)].filter(x => x.nextElementSibling && x.nextElementSibling.classList.contains('dp-btn')).length));
      check('a 🔍 button sits next to the Build menu, the Duel opponent and each Pod opponent', n[0] === 1 && n[1] === 1 && n[2] === 3, n.join(','));
      const btn = '#tab-duel .vs-opp + .dp-btn';
      await p.click(btn);
      check(`${tag}: the panel opens with the search box focused`, await p.evaluate(() => !!document.querySelector('.dp-panel') && document.activeElement.classList.contains('dp-q')));
      const rnd = await p.textContent('.dp-row[data-v="random"] .dp-n');
      check(`${tag}: Random shows the bracket it draws from`, /^Random built-in deck \((B\d|your bracket)\)$/.test(rnd), rnd);
      const total = await p.$$eval('.dp-row[data-v^="builtin:"]', r => r.length);
      await p.fill('.dp-q', 'esika');
      const hits = await p.$$eval('.dp-row', r => r.map(x => x.dataset.v));
      check(`${tag}: searching a commander's name finds its deck`, hits.includes('builtin:bridge-to-the-inevitable-abyss.txt') && hits.length < total, hits.join(','));
      await p.fill('.dp-q', '');
      await p.click('.dp-chip[data-b="3"]');
      const b3 = await p.$$eval('.dp-row[data-v^="builtin:"] .dp-s', r => r.map(x => x.textContent));
      check(`${tag}: the B3 chip leaves only Bracket 3 decks`, b3.length > 5 && b3.every(t => / · B3$/.test(t)), b3.length);
      check(`${tag}: with a filter on, Random stays and the copy of your deck goes`, await p.$('.dp-row[data-v="random"]') && !(await p.$('.dp-row[data-v=""]')));
      await p.click('.dp-chip[data-c="G"]');
      const g3 = await p.evaluate(() => [...document.querySelectorAll('.dp-row[data-v^="builtin:"]')].map(r => window.__isfApi.builtinByValue(r.dataset.v)));
      check(`${tag}: B3 + Green: every deck is Bracket 3 and has green`, g3.length > 0 && g3.every(d => d.bracket === 3 && d.colors.includes('G')), g3.length);
      if (SHOTS) await p.screenshot({ path: `${SHOTS}/picker-${tag}.png` });
      const v = await p.getAttribute('.dp-row[data-v^="builtin:"]', 'data-v');
      await p.evaluate(() => { window.__dpChanged = 0; document.querySelector('#tab-duel .vs-opp').addEventListener('change', () => window.__dpChanged++); });
      await p.click(`.dp-row[data-v="${v}"]`);
      const after = await p.evaluate(() => ({ v: document.querySelector('#tab-duel .vs-opp').value, mm: document.querySelector('#mmOpp').value, ch: window.__dpChanged, open: !!document.querySelector('.dp-panel') }));
      check(`${tag}: picking a row sets the menu, fires change once and closes`, after.v === v && after.ch === 1 && !after.open, JSON.stringify(after));
      check(`${tag}: the hidden matchup copy follows the pick`, after.mm === v, after.mm);
      await p.click(btn); await p.keyboard.press('Escape');
      check(`${tag}: Escape closes it`, !(await p.$('.dp-panel')));
      await p.click(btn); await p.fill('.dp-q', 'zzzzzz');
      check(`${tag}: no match says so`, /No deck matches/.test(await p.textContent('.dp-list')));
      await p.mouse.click(5, 5);
      check(`${tag}: a click outside closes it`, !(await p.$('.dp-panel')));
      // Build: picking a deck there loads it, as the menu does
      await p.click('[data-tab=deck]');
      await p.click('#savedDecks + .dp-btn'); await p.fill('.dp-q', 'blood bank'); await p.keyboard.press('Enter');
      check(`${tag}: Build, Enter picks the first match`, await p.$eval('#savedDecks', s => s.value) === 'builtin:blood-bank.txt');
    } else {
      await p.click('#savedDecks + .dp-btn');
      const box = await p.evaluate(() => { const r = document.querySelector('.dp-panel').getBoundingClientRect(); return { l: r.left, r: r.right, b: r.bottom, sheet: document.querySelector('.dp-panel').classList.contains('dp-sheet') }; });
      check('phone: the picker is a sheet along the bottom, full width', box.sheet && box.l === 0 && Math.abs(box.r - 390) < 1 && Math.abs(box.b - 844) < 1, JSON.stringify(box));
      // owner, 2026-12-06: a long deck name (the Angels precon wraps to 3 lines) must not be squeezed under the next row
      await p.click('.dp-chip[data-c="W"]');
      const lap = await p.evaluate(() => { const rows = [...document.querySelectorAll('.dp-list > *')], bad = [];
        for (let i = 1; i < rows.length; i++) { const a = rows[i - 1].getBoundingClientRect(), c = rows[i].getBoundingClientRect(); if (a.bottom > c.top + 0.5) bad.push(rows[i - 1].textContent.slice(0, 40)); }
        for (const r of rows) if (r.scrollHeight > r.clientHeight + 1) bad.push('clipped: ' + r.textContent.slice(0, 40));
        return { n: rows.length, bad }; });
      check('phone: no row overlaps the next or is clipped (long names wrap)', lap.n > 5 && !lap.bad.length, JSON.stringify(lap));
      await p.click('.dp-chip[data-c="W"]');
      await p.fill('.dp-q', 'blood bank');
      if (SHOTS) await p.screenshot({ path: `${SHOTS}/picker-phone.png` });
      await p.tap('.dp-row[data-v="builtin:blood-bank.txt"]');
      check('phone: tapping a row picks it and closes the sheet', await p.$eval('#savedDecks', s => s.value) === 'builtin:blood-bank.txt' && !(await p.$('.dp-panel')));
    }
    check(`${tag}: no page errors`, !errs.length, errs.join(' | '));
    await ctx.close();
  }
  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
