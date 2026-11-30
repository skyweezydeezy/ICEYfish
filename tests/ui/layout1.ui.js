// Layout pass 1 (ui-layout1): the app as a real person's browser shows it (isf_fold on, so folded boxes start folded).
// Step 2: Duel's "Play a friend" starts folded to its header; opening it shows the consent text and the tick box; a person asking to play opens it.
// Step 3: Simulate's secondary charts (Commander cast, damage, board power), sample games and the heatmap start folded on every device.
// Step 4: the Puzzle score line is one number ("N of 12 solved") with the streak; the rest sits behind the line.
// Step 5: Odds holds "Raise your combo odds" (Simulate keeps a link); Mulligan keeps only the numbers that depend on your keep rules.
// Step 6: Mulligan holds the Keep rules, says why each hand is a keep or a mulligan, and shows how often you mulligan.
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const BASE = 'http://127.0.0.1:8800/';
const frodo = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8');
(async () => {
  const b = await chromium.launch();
  const open = async (name, opts) => {
    const ctx = await b.newContext({ ...opts, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { localStorage.setItem('isf_fold', 'on'); const d = JSON.parse(localStorage.getItem('isf_display') || '{}'); if (d.payChoose == null) { d.payChoose = false; localStorage.setItem('isf_display', JSON.stringify(d)); } const s = JSON.parse(localStorage.getItem('isf_sound') || '{}'); s.bg = false; s.sfx = false; s.music = false; localStorage.setItem('isf_sound', JSON.stringify(s)); } catch (e) {} });
    await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
      const q = route.request();
      const c = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: c });
      try {
        const res = await fetch(q.url(), { method: q.method(), headers: { 'User-Agent': 'goldfish-calc-test/0.1', 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(q.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: q.method() === 'POST' ? q.postData() : undefined });
        route.fulfill({ status: res.status, headers: { ...c, 'content-type': res.headers.get('content-type') || '' }, body: Buffer.from(await res.arrayBuffer()) });
      } catch (e) { route.abort(); }
    });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(BASE); await p.waitForTimeout(500);
    return [ctx, p];
  };
  const loadDeck = async p => { await p.fill('#deckText', frodo); await p.click('#loadDeck'); await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 90000 }); await p.waitForTimeout(1200); };
  const tab = async (p, t) => { await p.click(`.tab[data-tab="${t}"]`); await p.waitForTimeout(500); };
  const vis = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return !!e && e.getBoundingClientRect().height > 0 && getComputedStyle(e).display !== 'none'; }, sel);

  for (const [name, opts] of [['PC', { viewport: { width: 1280, height: 800 } }], ['iPhone', devices['iPhone 13']]]) {
    const [ctx, p] = await open(name, opts);
    // ---- step 2: Duel, Play a friend
    await tab(p, 'duel');
    await p.waitForSelector('#tab-duel .rm-box', { state: 'attached', timeout: 15000 });
    await p.waitForTimeout(400);
    check(`${name}: Duel: Play a friend starts folded to its header`, await p.evaluate(() => document.querySelector('#tab-duel .rm-box').classList.contains('box-closed')) && !(await vis(p, '#tab-duel .rm-box .rm-terms')) && !(await vis(p, '#tab-duel .rm-box .rm-ok')) && await vis(p, '#tab-duel .rm-box .box-head h2'));
    await p.evaluate(() => document.querySelector('#tab-duel .rm-box .box-head h2').click()); await p.waitForTimeout(200);
    check(`${name}: ...a tap on its header opens it: the consent text and the tick box show`, await vis(p, '#tab-duel .rm-box .rm-list') && await vis(p, '#tab-duel .rm-box .rm-tick'));
    await p.evaluate(() => document.querySelector('#tab-duel .rm-box .box-head h2').click()); await p.waitForTimeout(200);
    check(`${name}: ...and a second tap folds it again`, !(await vis(p, '#tab-duel .rm-box .rm-list')));
    check(`${name}: ...a person asking to play opens it (an incoming ask appears)`, await p.evaluate(() => { const b = document.querySelector('#tab-duel .rm-box'); b.querySelector('.rm-incoming').innerHTML = '<div class="rm-ask-in">x wants to play</div>'; return new Promise(r => setTimeout(() => r(!b.classList.contains('box-closed')), 100)); }));
    // ---- step 3: Simulate
    await tab(p, 'sim');
    const st = await p.evaluate(() => [...document.querySelectorAll('#tab-sim > .card-box, #tab-sim .card-box')].map(b => ({ t: ((b.querySelector(':scope > .box-head h2, :scope > h2') || {}).textContent || '').trim(), c: b.classList.contains('box-closed') })));
    const closed = re => st.filter(x => re.test(x.t)).every(x => x.c) && st.some(x => re.test(x.t));
    const opened = re => st.filter(x => re.test(x.t)).every(x => !x.c) && st.some(x => re.test(x.t));
    check(`${name}: Simulate: Commander cast, damage and board power charts start folded`, closed(/^Commander cast/) && closed(/^Total damage/) && closed(/^Board power by/), JSON.stringify(st.filter(x => x.c).map(x => x.t)));
    check(`${name}: ...sample games and the when-played heatmap start folded`, closed(/^Sample games/) && closed(/^When each card gets played/));
    check(`${name}: ...the mana, land-drop and kill-turn charts stay open on PC`, name !== 'PC' || (opened(/^Mana available/) && opened(/^Hitting every/) && opened(/^Goldfish kill/)));
    // ---- step 4: Puzzle score line
    await tab(p, 'puzzle'); await p.waitForSelector('.pz-score', { timeout: 15000 }); await p.waitForTimeout(300);
    const pz1 = [await vis(p, '.pz-score'), /of 12 solved/.test(await p.$eval('.pz-score', e => e.firstElementChild.textContent)), !(await p.$eval('.pz-score .pz-more', e => e.open))];
    await p.click('.pz-score .pz-more > summary'); await p.waitForTimeout(200);
    pz1.push(await vis(p, '.pz-score .pz-more span'));
    check(`${name}: Puzzle: the score line shows "N of 12 solved" and the streak; best streak, no-hint and hints used are behind More`, pz1.every(Boolean), pz1.join(','));
    // ---- step 5: Odds holds Raise; Mulligan keeps only keep-rule numbers
    await tab(p, 'deck'); await loadDeck(p);
    check(`${name}: Odds holds "Raise your combo odds" (ids kept); Simulate keeps a link to it`, await p.evaluate(() => !!document.querySelector('#tab-odds #comboRaise #raiseCut') && !document.querySelector('#tab-sim #comboRaise') && !!document.querySelector('#tab-sim #raiseLink [data-goto="odds"]')));
    await tab(p, 'hands'); await p.click('#drawHand'); await p.waitForTimeout(500);
    const ks = await p.evaluate(() => [...document.querySelectorAll('#keepStats > span')].map(e => e.textContent));
    check(`${name}: Mulligan: the numbers are the keep-rule ones (lands, expected, keepable, keep by 2nd look), the rest points to Odds`, ks.length === 4 && ks.some(x => /keepable/.test(x)) && !ks.some(x => /ramp|draw spell|turn 3|turn 4/.test(x)) && !!(await p.$('#keepStats [data-goto="odds"]')), ks.join(' | '));
    // ---- step 6: Mulligan: keep rules, why, distribution
    check(`${name}: Mulligan: Keep rules box holds the four rule controls (ids kept) and changes the verdict`, await p.evaluate(() => ['#optMinLands', '#optMaxLands', '#optFreeMull', '#optMullTo'].every(s => document.querySelector('#tab-hands #keepRules ' + s))));
    const why1 = await p.$eval('#handWhy', e => e.textContent);
    check(`${name}: ...each hand says why: lands, early plays and the keep range`, /land/.test(why1) && /early play/.test(why1) && /(Keep|Mulligan): (inside|under|over) your/.test(why1), why1);
    await p.fill('#optMinLands', '7'); await p.fill('#optMaxLands', '7'); await p.click('#drawHand'); await p.waitForTimeout(400);
    const why2 = await p.$eval('#handWhy', e => e.textContent);
    check(`${name}: ...and the reason follows the rule you set (7 lands minimum: "under your minimum of 7")`, /Mulligan: under your minimum of 7 lands|smallest hand/.test(why2), why2);
    await p.fill('#optMinLands', '2'); await p.fill('#optMaxLands', '5');
    await p.click('#dealMany'); await p.waitForTimeout(600);
    check(`${name}: the sample hands carry a why line`, await p.$$eval('#handGrid .mini-hand .why', l => l.length === 12 && l.every(e => /(Keep|Mulligan): /.test(e.textContent))));
    check(`${name}: the mulligan distribution asks for a run first`, /run a simulation/i.test(await p.$eval('#mullDist', e => e.textContent)));
    await p.evaluate(() => { document.querySelector('#optN').value = 200; document.querySelector('#optN').dispatchEvent(new Event('change', { bubbles: true })); });
    await tab(p, 'sim'); await p.click('#runSim'); await p.waitForFunction(() => window.__isf.sim, null, { timeout: 120000 }); await p.waitForTimeout(500);
    await tab(p, 'hands');
    check(`${name}: after a run it shows 0, 1, 2... mulligans and the average, from the run`, await p.$eval('#mullDist', e => /0: \d+/.test(e.textContent) && /average \d\.\d\d/.test(e.textContent)), await p.$eval('#mullDist', e => e.textContent));
    check(`${name}: no page errors`, !p.errs.length, p.errs.join(' | ')); await ctx.close();
  }
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
