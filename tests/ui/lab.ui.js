// Browser test for the Policy lab on the Simulation tab: run it, read the table, save a choice, and see the autopilot use it.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const UA = 'goldfish-calc-test/0.1';
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1360, height: 1000 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { const d = JSON.parse(localStorage.getItem('isf_display') || '{}'); if (d.payChoose == null) { d.payChoose = false; localStorage.setItem('isf_display', JSON.stringify(d)); } } catch (e) {} });          // T-099: the pay sheet is on by default; these tests answer other questions, so the setting is off
  await ctx.addInitScript(() => { try { const s = JSON.parse(localStorage.getItem('isf_sound') || '{}'); if (s.bg == null) { s.bg = false; localStorage.setItem('isf_sound', JSON.stringify(s)); } } catch (e) {} });   // the background-music question is answered: its banner stays out of the way
  await ctx.route(u => !/^(127\.0\.0\.1|localhost)$/.test(u.hostname), route => route.abort());          // no other endpoint (feedback, Teach, config) is ever reached from this test
  await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
    const r = route.request();
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    try {
      const res = await fetch(r.url(), { method: r.method(), headers: { 'User-Agent': UA, 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(r.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: r.method() === 'POST' ? r.postData() : undefined });
      route.fulfill({ status: res.status, headers: { ...cors, 'content-type': res.headers.get('content-type') || 'application/octet-stream' }, body: Buffer.from(await res.arrayBuffer()) });
    } catch (e) { route.abort(); }
  });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/');
  await p.fill('#deckText', fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'second-breakfast.txt'), 'utf8'));
  await p.click('#loadDeck');
  await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 90000 });
  await p.waitForTimeout(1500);
  await p.click('[data-tab=improve]');
  check('the Policy lab says nothing is learned yet', /Nothing learned/.test(await p.textContent('#plSaved')));
  // The lab (the owner, 2026-12-05): no picker for a choice, a test or an opponent; one Run tests every choice that applies, each option in a MIRROR
  // (the deck with the option against an unchanged copy of itself); the games are counted up front; the combined table has ticks, Details and Apply.
  check('no choice picker, no test picker and no opponent picker in the lab', !(await p.$('#plDecision')) && !(await p.$('#plMode')) && !(await p.$('#labBox #plOpp')) && !(await p.$('#labBox #plOppList')));
  check('the lab has one Run button and a Stop button that starts hidden', (await p.$$('#labBox #plRun')).length === 1 && !(await p.isVisible('#plStop')));
  const plan = await p.evaluate(() => { const G = window.Goldfish, ok = G.labChoices(window.__isf.deck).filter(c => c.applies); return { choices: ok.length }; });
  const total = await p.textContent('#plCount');
  const tm = total.match(/(\d+) choices?, (\d+) options?, ([\d,]+) games in all/);
  check('the lab says up front how many choices, options and games', !!tm && +tm[1] >= 3 && +tm[2] >= +tm[1] && +tm[1] <= plan.choices, total.slice(0, 100));
  check('the count is (options + 1 unchanged copy) x games per option', !!tm && +tm[3].replace(/,/g, '') === (+tm[2] + 1) * 1850, tm && tm[0]);
  await p.fill('#plN', '100');
  await p.dispatchEvent('#plN', 'input');
  check('the count follows Games per option', (await p.textContent('#plTotal')).replace(/,/g, '').includes(String((+tm[2] + 1) * 100)), await p.textContent('#plTotal'));
  check('the longer explanation is folded behind the i toggle', await p.$eval('#plCountWhy', e => e.classList.contains('folded')) && (await p.$('#plCountTog')) !== null);
  await p.click('#plCountTog');
  check('the i toggle opens the explanation', !(await p.$eval('#plCountWhy', e => e.classList.contains('folded'))) && /unchanged copy/.test(await p.textContent('#plCountWhy')));
  const nChoices = +tm[1], nOptions = +tm[2];
  // a mirror run of a small count: the scene, then one row per choice
  await p.fill('#plN', '50');
  await p.dispatchEvent('#plN', 'input');
  await p.click('#plRun');
  await p.waitForSelector('.bt-lab .lb-tower', { timeout: 20000 });
  check('the lab scene shows while the run goes, with a Stop button', await p.isVisible('#plStop') && (await p.$$('.bt-lab .lb-block')).length === 8);
  check('the scene has the flask, the magnifying glass, five test tubes and the rising lines, and no crane', !!(await p.$('.bt-lab .lb-flask')) && !!(await p.$('.bt-lab .lb-look')) && (await p.$$('.bt-lab .lb-tube')).length === 5 && !!(await p.$('.bt-lab .lb-tower')) && !(await p.$('.bt-lab .lb-crane')) && !(await p.$('.bt-lab .lb-hook')));
  check('the run says it is a mirror and gives the games in all', /mirror/.test(await p.textContent('#plInfo')) && /games in all/.test(await p.textContent('#plInfo')), (await p.textContent('#plInfo')).slice(0, 120));
  await p.waitForSelector('#plOut .lab-all', { timeout: 900000 });
  const info = await p.textContent('#plInfo');
  const allRows = await p.$$eval('#plOut .lab-all tbody tr:not(.lab-detail)', rs => rs.map(r => r.textContent));
  check('one row for every choice, all tested in the mirror (the ones that need an opponent too)', allRows.length === nChoices && allRows.length > 3, `${allRows.length} rows, ${nChoices} choices`);
  check('every row says whether an option did better than its default or the default holds', allRows.every(r => /did better than its default|no clear difference/.test(r)));
  check('the finished run reports its choices, options and games in all', new RegExp(`${nChoices} choices, ${nOptions} options, ${((nOptions + 1) * 50).toLocaleString()} games in all`).test(info), info.slice(0, 140));
  check('the scene and Stop are gone when it is done', !(await p.$('.bt-lab')) && !(await p.isVisible('#plStop')));
  check('nothing is saved before Apply', /Nothing learned/.test(await p.textContent('#plSaved')));
  await p.click('#plOut [data-detail="0"]');
  const det = await p.$$eval('#plOut .lab-detail:not([hidden]) .labtable tbody tr', rs => rs.map(r => r.textContent));
  check('Details opens that choice\'s table: the current choice first as the baseline, then its options', det.length >= 2 && /baseline/.test(det[0]) && /unchanged copy/.test(det[0]) && det.slice(1).every(r => /better|worse|no clear difference/.test(r)), det.length);
  check('the baseline row is a win rate near 50% (a copy of itself)', (() => { const m = det[0].match(/(\d+(?:\.\d)?)% ±/); return !!m && +m[1] > 30 && +m[1] < 70; })(), det[0].slice(0, 80));
  // the apply step needs at least one clear winner; with none, the table must say the defaults hold and offer no Apply
  const boxes = await p.$$('#plOut [data-apply]');
  if (boxes.length) {
    await p.click('#plNone');
    check('Untick all clears every box', (await p.$$('#plOut [data-apply]:checked')).length === 0);
    await p.click('#plApply');
    check('Apply with nothing ticked saves nothing', /Nothing learned/.test(await p.textContent('#plSaved')));
    await p.check('#plOut [data-apply]');
    await p.click('#plApply');
    const pol = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('gf_policy') || '{}'))[0]);
    check('Apply saves only the ticked change', !/Nothing learned/.test(await p.textContent('#plSaved')) && pol && Object.keys(pol.policy).length === 1, JSON.stringify(pol && pol.policy));
    await p.click('#plReset');
  } else check('with no clear winner the table says the defaults hold and offers no Apply', /default choices hold/.test(await p.textContent('#plOut')) && !(await p.$('#plApply')));
  // "Use this" in Details saves that option for the choice
  if (!(await p.$('#plOut .lab-detail:not([hidden])'))) await p.click('#plOut [data-detail="0"]');
  await p.click('#plOut .lab-detail:not([hidden]) [data-use="1"]');
  check('"Use this" in Details saves that option for this deck', !/Nothing learned/.test(await p.textContent('#plSaved')));
  const polKeys = await p.evaluate(() => Object.keys(Object.values(JSON.parse(localStorage.getItem('gf_policy') || '{}'))[0].policy));
  check('and only that choice', polKeys.length === 1, polKeys.join());
  await p.click('[data-tab=table]');
  await p.evaluate(() => { document.querySelector('#tNew').click(); });
  await p.waitForTimeout(800);
  const gpol = await p.evaluate(() => window.__isf.game && window.__isf.game.opts && window.__isf.game.opts.policy);
  check('a new game on the table carries the learned policy', !!gpol && gpol[polKeys[0]] !== undefined, JSON.stringify(gpol));
  await p.click('[data-tab=improve]');
  await p.click('#plReset');
  // Stop keeps what is finished: the run plays in stages of games (a small stage size here), Stop in the middle shows the games played so far
  await p.evaluate(() => { window.__labStage = 50; });
  await p.fill('#plN', '200');
  await p.click('#plRun');
  await p.waitForFunction(() => /\((?:[2-7]\d)% done\)/.test(document.querySelector('#plInfo').textContent), null, { timeout: 900000 });
  await p.click('#plStop');
  await p.waitForSelector('#plOut .lab-all', { timeout: 60000 });
  const stopInfo = await p.textContent('#plInfo');
  const stopRows = await p.$$('#plOut .lab-all tbody tr:not(.lab-detail)');
  const played = +(stopInfo.match(/^Stopped: (\d+)/) || [])[1];
  check('Stop ends the run and keeps the finished games', /^Stopped: \d+ of 200 games per option finished/.test(stopInfo) && played >= 50 && played < 200, stopInfo);
  check('the finished games make rows for every choice', stopRows.length === nChoices, stopRows.length + ' rows');
  check('Run is ready again after Stop, and the scene is gone', !(await p.$eval('#plRun', b => b.disabled)) && !(await p.$('.bt-lab')));
  await p.evaluate(() => { window.__labStage = 0; });
  // the deck changes after a run: its results can no longer be saved for the new deck
  await p.evaluate(() => { const S = window.__isf; S.cards = S.cards.slice(1); });          // the loaded deck now differs from the one the run played
  await p.click('[data-tab=deck]');
  await p.click('[data-tab=improve]');
  await p.click('#plOut [data-detail="0"]');
  await p.click('#plOut .lab-detail:not([hidden]) [data-use="1"]');
  const sv = await p.textContent('#plSaved');
  check('a result from before the deck changed is not saved for the new deck', /Nothing learned/.test(sv), sv.slice(0, 120));
  console.log('errors:', errs);
  check('no page errors', errs.length === 0);
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
