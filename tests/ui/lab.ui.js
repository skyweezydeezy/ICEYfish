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
  // the lab lists more choices now (opening hand, mulligans...) and tests against other decks by default: pick fetch land timing, goldfish
  await p.selectOption('#plDecision', 'fetch');
  await p.selectOption('#plMode', 'goldfish');
  await p.fill('#plN', '60');
  await p.click('#plRun');
  await p.waitForSelector('#plOut .labtable', { timeout: 120000 });
  const rows = await p.$$eval('#plOut tbody tr', rs => rs.map(r => r.textContent));
  check('the lab compares the four fetch land options', rows.length === 4 && /Crack at once/.test(rows[0]) && /shuffle helps/.test(rows[1]) && /Hold until needed/.test(rows[2]) && /end of the turn/.test(rows[3]), rows.length);
  check('the first row is the baseline and the others are judged against it', /baseline/.test(rows[0]) && rows.slice(1).every(r => /better|worse|no clear difference/.test(r)));
  check('a plain-language verdict is shown above the table', /No option clearly beat|did better than the baseline/.test(await p.textContent('#plOut')));
  await p.click('#plOut [data-use="2"]');
  const saved = await p.textContent('#plSaved');
  check('"Use this" saves the choice for this deck', /When to crack lands that search for a land = Hold until needed/.test(saved), saved.slice(0, 90));
  const stored = await p.evaluate(() => localStorage.getItem('gf_policy'));
  check('it is stored in the browser', /untilNeeded/.test(stored || ''));
  // the table autopilot uses it
  await p.click('[data-tab=table]');
  await p.evaluate(() => { const S = window.__isf; document.querySelector('#tNew').click(); });
  await p.waitForTimeout(800);
  const pol = await p.evaluate(() => window.__isf.game && window.__isf.game.opts && window.__isf.game.opts.policy);
  check('a new game on the table carries the learned policy', pol && pol.fetchHold === 'untilNeeded', JSON.stringify(pol));
  // reset
  await p.click('[data-tab=improve]');
  await p.click('#plReset');
  check('Reset goes back to the default choices', /Nothing learned/.test(await p.textContent('#plSaved')) && !/untilNeeded/.test(await p.evaluate(() => localStorage.getItem('gf_policy') || '')));
  // "Every choice" (the owner, 2026-12-05): every choice this deck can use runs one after another, the lab scene builds a tower meanwhile,
  // and one table lists every result with a box for each change that beat the baseline; nothing is saved until Apply.
  const allOpt = await p.$eval('#plDecision', s => s.options[0].value + '|' + s.options[0].textContent + '|' + s.value);
  check('"Every choice" is the first option of Choice', /^__all\|Every choice \(\d+\)/.test(allOpt), allOpt);
  const nOk = await p.$$eval('#plDecision option', os => os.length - 1);
  const mirrorOnly = await p.evaluate(() => window.Goldfish.labChoices(window.__isf.deck).filter(c => c.applies && c.mirrorOnly).length);
  await p.selectOption('#plDecision', '__all');
  await p.selectOption('#plMode', 'goldfish');
  await p.fill('#plN', '50');
  await p.click('#plRun');
  await p.waitForSelector('.bt-lab .lb-tower', { timeout: 20000 });
  check('the lab scene shows while the run goes, with a Stop button', await p.isVisible('#plStop') && (await p.$$('.bt-lab .lb-block')).length === 8);
  await p.waitForSelector('#plOut .lab-all', { timeout: 600000 });
  const allRows = await p.$$eval('#plOut .lab-all tbody tr:not(.lab-detail)', rs => rs.map(r => r.textContent));
  check('one row for every choice that runs in a goldfish test', allRows.length === nOk - mirrorOnly && allRows.length > 3, `${allRows.length} rows, ${nOk} choices, ${mirrorOnly} need an opponent`);
  check('every row says whether an option did better or the default holds', allRows.every(r => /did better|no clear difference/.test(r)));
  check('the scene and Stop are gone when it is done', !(await p.$('.bt-lab')) && !(await p.isVisible('#plStop')));
  check('choices that need an opponent are listed as not run', mirrorOnly === 0 || /not run/.test(await p.textContent('#plOut')));
  check('nothing is saved before Apply', /Nothing learned/.test(await p.textContent('#plSaved')));
  await p.click('#plOut [data-detail="0"]');
  check('Details opens that choice\'s full table', (await p.$$('#plOut .lab-detail:not([hidden]) .labtable tbody tr')).length >= 2);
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
    // a "Use this" in Details keeps the boxes you set on the other rows
    await p.click('#plNone');
    const other = await p.$$eval('#plOut .lab-all tbody tr:not(.lab-detail)', rs => rs.findIndex(r => !r.querySelector('[data-apply]')));
    if (other >= 0) {
      await p.click(`#plOut [data-detail="${other}"]`);
      await p.click(`#plOut .lab-detail[data-for="${other}"] [data-use="1"]`);
      check('saving one option in Details keeps the other boxes unticked', (await p.$$('#plOut [data-apply]:checked')).length === 0);
      await p.click('#plReset');
    }
  } else check('with no clear winner the table says the defaults hold and offers no Apply', /default choices hold/.test(await p.textContent('#plOut')) && !(await p.$('#plApply')));
  // Every test + Stop: the run stops during the test in progress, and what finished is shown
  await p.selectOption('#plMode', 'every');
  await p.click('#plRun');
  await p.waitForFunction(() => /^Test 2 of/.test(document.querySelector('#plInfo').textContent), null, { timeout: 120000 });
  await p.click('#plStop');
  await p.waitForSelector('#plOut .lab-all', { timeout: 30000 });
  const stopInfo = await p.textContent('#plInfo');
  check('Stop ends the run and keeps the finished tests', /^Stopped: 1 of \d+ tests finished/.test(stopInfo) && (await p.$$('#plOut .lab-all tbody tr:not(.lab-detail)')).length === 1, stopInfo);
  check('"Every test" plans goldfish and other-deck runs', +(stopInfo.match(/of (\d+) tests/) || [])[1] === 2 * nOk - mirrorOnly, stopInfo);
  check('Run is ready again after Stop', !(await p.$eval('#plRun', b => b.disabled)));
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
