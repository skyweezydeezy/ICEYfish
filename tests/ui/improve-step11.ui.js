// Audit step 11: a new "Improve" tab holds the Opponents card, the Policy lab (Tune to the next bracket, Tune toward a goal, Swaps by role) and the A/B test, moved from Simulate with every id kept.
// Two-faced cards moved to the Build deck view. Simulate keeps only the measurements.
const { chromium } = require('playwright');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const VIEWS = [[390, 844], [844, 390], [820, 1180], [1280, 800], [1920, 1080]];
const IDS = ['oppBox', 'plOpp', 'plOppN', 'plOppList', 'labBox', 'plDecision', 'plMode', 'plN', 'plRun', 'plOut', 'plSaved', 'nbBox', 'nbTarget', 'nbRun', 'nbOut', 'tnBox', 'tnGoal', 'tnTarget', 'tnRun', 'tnOut', 'plRoles', 'plRolesOut', 'abBox', 'abOpp', 'abN', 'abDiag', 'abChanges', 'abRun', 'abOut'];
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/');
  await p.waitForFunction(() => document.body.dataset.restored === '1', null, { timeout: 60000 });
  const order = await p.$$eval('.tabs .tab', es => es.map(e => e.dataset.tab).join());
  check('the tab order is Build, Mulligan, Practice, Simulate, Odds, Improve, Versus (data-tab duel), Puzzle', order === 'deck,hands,table,sim,odds,improve,duel,puzzle', order);
  check('the tab says Improve (one word)', await p.$eval('.tab[data-tab=improve]', e => e.textContent.trim() === 'Improve'));
  check('every tool id is in the Improve panel', await p.evaluate(ids => ids.filter(i => !document.querySelector('#tab-improve #' + i)), IDS).then(m => !m.length), IDS.join(' '));
  check('Simulate no longer holds them', await p.evaluate(ids => ids.filter(i => document.querySelector('#tab-sim #' + i)).length === 0, IDS));
  check('Simulate keeps its run, tiles and sample games', await p.evaluate(() => ['runSim', 'simTiles', 'simSuggest', 'simWins', 'chartMana', 'chartKill', 'sampleButtons', 'heatmap'].every(i => document.querySelector('#tab-sim #' + i))));
  check('Two-faced cards sit in the Build deck view', await p.evaluate(() => !!document.querySelector('#tab-deck .deck-view #faceBox #faceList') && !document.querySelector('#tab-sim #faceBox')));
  await p.click('.tab[data-tab=improve]'); await p.waitForTimeout(300);
  check('opening Improve shows its panel', await p.evaluate(() => document.body.dataset.view === 'improve' && document.querySelector('#tab-improve').classList.contains('active') && document.querySelector('#labBox').getBoundingClientRect().height > 0));
  check('Improve answers the Opponents choice (visible)', await p.evaluate(() => document.querySelector('#plOpp').getBoundingClientRect().width > 0));
  await p.evaluate(() => { const o = document.querySelector('#plOpp'); o.value = 'selected'; o.dispatchEvent(new Event('change', { bubbles: true })); });
  await p.waitForTimeout(900);
  await p.reload(); await p.waitForFunction(() => document.body.dataset.restored === '1', null, { timeout: 60000 }); await p.waitForTimeout(600);
  check('after a reload Improve is open again', await p.evaluate(() => document.body.dataset.view === 'improve' && document.querySelector('.tab.active').dataset.tab === 'improve'));
  for (const [w, h] of VIEWS) {
    await p.setViewportSize({ width: w, height: h });
    for (const tab of ['sim', 'improve']) {
      await p.click('.tab[data-tab=' + tab + ']'); await p.waitForTimeout(150);
      const m = await p.evaluate(() => { const t = document.querySelector('.tabs'), r = e => e.getBoundingClientRect(), tabs = [...document.querySelectorAll('.tabs .tab')]; const im = document.querySelector('.tab[data-tab=improve]'); const ir = r(im), w = innerWidth;
        return { over: document.documentElement.scrollWidth - document.documentElement.clientWidth, imp: ir.width > 0 && ir.height > 0, reach: t.scrollWidth <= t.clientWidth + 1 || t.scrollWidth > t.clientWidth, shown: ir.left >= -1 && ir.right <= w + 1 || t.scrollWidth > t.clientWidth + 1, tabsFit: tabs.every(e => r(e).width > 0) }; });
      check(`${w}x${h} ${tab}: no sideways overflow`, m.over <= 1, m.over);
      check(`${w}x${h} ${tab}: the Improve tab is in the bar and reachable (fits, or the bar scrolls)`, m.imp && m.shown && m.tabsFit, JSON.stringify(m));
    }
    await p.click('.tab[data-tab=improve]'); await p.waitForTimeout(100);
    check(`${w}x${h}: Improve is reachable by tapping its tab`, await p.evaluate(() => document.body.dataset.view === 'improve'));
  }
  check('no page errors', errs.length === 0, errs.join(' | '));
  console.log(`${pass} passed, ${fail} failed`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
