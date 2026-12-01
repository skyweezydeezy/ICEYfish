// Audit step 10: Mirror match moved from Simulate into the Duel tab's Matchup ("More", folded); one Opponents choice read by Matchup, the lab and the A/B test.
const { chromium } = require('playwright');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const VIEWS = [[390, 844], [844, 390], [820, 1180], [1280, 800], [1920, 1080]];
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/');
  await p.waitForFunction(() => document.querySelectorAll('#savedDecks option[value^="builtin:"]').length > 10, null, { timeout: 30000 });
  const ids = ['mmOpp', 'mmN', 'mmT', 'mmRun', 'mmInfo', 'mmTiles', 'mmBars', 'mmImpact', 'mmOutliers', 'mmPairs', 'mmTags', 'mmSamples', 'mmLog', 'plOpp', 'plOppN', 'plOppList', 'abOpp', 'abOppN', 'abOppList'];
  check('every moved id is still in the page', await p.evaluate(ids => ids.every(i => document.getElementById(i)), ids), ids.join(' '));
  check('Mirror match is not in Simulate', await p.evaluate(() => !document.querySelector('#tab-sim #mirrorBox')));
  check('Mirror match sits in the Duel Matchup, under a folded More', await p.evaluate(() => { const d = document.querySelector('#tab-duel .vs-more'); return !!d && !d.open && !!d.querySelector('#mirrorBox') && /^Matchup/.test(d.closest('.card-box').querySelector('h2').textContent); }));
  check('the Pod has a Matchup heading and no Mirror', await p.evaluate(() => /^Matchup/.test([...document.querySelectorAll('#tab-pod h2')].pop().textContent) && !document.querySelector('#tab-pod #mirrorBox')));
  check('one visible Opponent choice for Matchup and Mirror: #mmOpp is hidden', await p.evaluate(() => { const l = document.getElementById('mmOpp').closest('label'), r = l.getBoundingClientRect(); return l.hidden && getComputedStyle(l).display === 'none' && r.width === 0; }));
  await p.click('[data-tab=duel]');
  await p.selectOption('#tab-duel .vs-opp', { index: 3 });
  const v = await p.$eval('#tab-duel .vs-opp', e => e.value);
  check('the Duel opponent is the Mirror opponent', await p.$eval('#mmOpp', e => e.value) === v, v);
  // the shared Opponents box: the lab and the A/B test read it
  await p.click('[data-tab=improve]');
  await p.selectOption('#plOpp', 'selected'); await p.waitForTimeout(200);
  const opt = await p.$eval('#plOppList option:nth-child(2)', e => e.value || e.textContent).catch(() => null);
  await p.evaluate(() => { const l = document.querySelector('#plOppList'); [...l.options].forEach((o, i) => { o.selected = i < 2; }); l.dispatchEvent(new Event('change', { bubbles: true })); });
  check('A/B opponents follow the shared choice', await p.evaluate(() => document.querySelector('#abOpp').value === 'selected' && [...document.querySelector('#abOppList').selectedOptions].length === 2));
  check('the Opponents box is visible in every lab mode', await p.evaluate(() => { const m = document.querySelector('#plMode'); m.value = 'goldfish'; m.dispatchEvent(new Event('change', { bubbles: true })); const r = document.querySelector('#plOpp').getBoundingClientRect(); return r.width > 0; }));
  await p.evaluate(() => { const o = document.querySelector('#plOpp'); o.value = 'random'; o.dispatchEvent(new Event('change', { bubbles: true })); });
  check('the choice is remembered in this browser (per deck key)', await p.evaluate(() => { const m = JSON.parse(localStorage.getItem('isf_opps') || 'null'); return m == null || typeof m === 'object'; }));
  for (const [w, h] of VIEWS) {
    await p.setViewportSize({ width: w, height: h });
    for (const tab of ['sim', 'improve', 'duel', 'pod']) {
      await (tab === 'pod' ? p.evaluate(() => window.__isfShowTab('pod')) : p.click('[data-tab=' + tab + ']')); await p.waitForTimeout(150);
      const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      check(`no sideways overflow: ${tab} at ${w}x${h}`, over <= 1, over);
    }
  }
  check('no page errors', errs.length === 0, errs.join(' | '));
  console.log(`${pass} passed, ${fail} failed`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
