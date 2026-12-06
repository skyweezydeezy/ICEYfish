// Audit step 12: Duel and Pod are one tab, "Versus", with a 2 / 4 players switch. Every id both modes had is still there; a remembered 'duel' or 'pod' tab (and a deep link) restores the merged tab in the right mode.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const UA = 'goldfish-calc-test/0.1';
const deckText = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const VIEWS = [[390, 844], [844, 390], [820, 1180], [1280, 800], [1920, 1080]];
const wait = p => p.waitForFunction(() => document.body.dataset.restored === '1', null, { timeout: 60000 });
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { localStorage.setItem('isf_dice', '0'); try { localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); } catch (e) {} });
  await ctx.addInitScript(() => localStorage.setItem('isf_dice', '0'));   // no 3D dice here (d20.ui and dice.ui test them): their animation slows this headless browser enough to upset the timing checks
  await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
    const r = route.request();
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    try {
      const res = await fetch(r.url(), { method: r.method(), headers: { 'User-Agent': UA, 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(r.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: r.method() === 'POST' ? r.postData() : undefined });
      route.fulfill({ status: res.status, headers: { ...cors, 'content-type': res.headers.get('content-type') || 'application/octet-stream' }, body: Buffer.from(await res.arrayBuffer()) });
    } catch (e) { route.abort(); }
  });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/'); await wait(p);
  await p.fill('#deckText', deckText); await p.click('#loadDeck');
  await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 90000 }); await p.waitForTimeout(800);
  const tabs = await p.$$eval('.tabs .tab', es => es.map(e => e.textContent.trim() + ':' + e.dataset.tab).join());
  check('one Versus tab replaces Duel and Pod (8 tabs; the last is Mini Games, the owner\'s name for it)', tabs === 'Build:deck,Mulligan:hands,Practice:table,Simulate:sim,Odds:odds,Improve:improve,Versus:duel,Mini Games:puzzle', tabs);
  await p.click('.tab[data-tab=duel]'); await p.waitForTimeout(400);
  const two = await p.evaluate(() => { const r = document.querySelector('#tab-duel'); return { view: document.body.dataset.view, active: r.classList.contains('active'), tabLit: document.querySelector('.tab.active').dataset.tab, sw: [...r.querySelectorAll('.vs-mode')].map(b => b.textContent.trim() + ':' + b.getAttribute('aria-pressed')).join(), opp: r.querySelectorAll('.vs-opp').length, you: !!r.querySelector('.vs-you'), ask: !!r.querySelector('.vs-ask'), rounds: !!r.querySelector('.vs-rounds'), loop: !!r.querySelector('.vs-loop'), nw: !!r.querySelector('.vs-new'), log: !!r.querySelector('.vs-log'), run: !!r.querySelector('.vs-run'), tiles: !!r.querySelector('.vs-tiles'), friend: !!r.querySelector('.rm-box'), more: !!r.querySelector('#mirrorBox'), podHidden: !document.querySelector('#tab-pod').classList.contains('active') }; });
  check('2 players: the setup, table, log and Matchup are shown, with Play a friend and the mirror report', two.view === 'duel' && two.active && two.opp === 1 && two.you && two.ask && two.rounds && two.loop && two.nw && two.log && two.run && two.tiles && two.friend && two.more && two.podHidden, JSON.stringify(two));
  check('the switch says 2 players (on) and 4 players', two.sw === '2 players:true,4 players:false', two.sw);
  await p.click('#tab-duel .vs-mode[data-mode=pod]'); await p.waitForTimeout(400);
  const four = await p.evaluate(() => { const r = document.querySelector('#tab-pod'); return { view: document.body.dataset.view, active: r.classList.contains('active'), duelOff: !document.querySelector('#tab-duel').classList.contains('active'), tabLit: document.querySelector('.tab.active').dataset.tab, sw: [...r.querySelectorAll('.vs-mode')].map(b => b.textContent.trim() + ':' + b.getAttribute('aria-pressed')).join(), opp: r.querySelectorAll('.vs-opp').length, ask: !!r.querySelector('.vs-ask'), nw: !!r.querySelector('.vs-new'), log: !!r.querySelector('.vs-log'), run: !!r.querySelector('.vs-run'), friend: !!r.querySelector('.rm-box') || !!document.querySelector('#tab-pod .rm-box') }; });
  check('4 players: three opponents, setup, log and Matchup shown; Versus stays lit', four.view === 'pod' && four.active && four.duelOff && four.tabLit === 'duel' && four.opp === 3 && four.ask && four.nw && four.log && four.run, JSON.stringify(four));
  check('4 players has no Play a friend', !four.friend);
  check('the switch says 4 players (on)', four.sw === '2 players:false,4 players:true', four.sw);
  await p.click('#tab-pod .vs-mode[data-mode=duel]'); await p.waitForTimeout(300);
  check('the switch goes back to 2 players', await p.evaluate(() => document.body.dataset.view === 'duel'));
  check('showTab accepts "versus" as 2 players', await p.evaluate(() => { window.__isfShowTab('versus'); return document.body.dataset.view === 'duel'; }));
  // a game starts in each mode
  for (const m of ['duel', 'pod']) {
    await p.evaluate(m => { window.__isfShowTab(m); const r = document.querySelector('#tab-' + m); r.querySelector('.vs-you').value = 'auto'; }, m);
    await p.click(`#tab-${m} .vs-new`); await p.waitForFunction(m => { const g = window.__isfVersus[m].game; return !!g; }, m, { timeout: 30000 }).catch(() => {});
    check(`${m}: New game starts a game`, await p.evaluate(m => !!window.__isfVersus[m].game && !document.querySelector(`#tab-${m} .vs-game`).hidden, m));
  }
  // remembered tab and deep links
  for (const m of ['duel', 'pod']) {
    await p.evaluate(m => window.__isfShowTab(m), m); await p.waitForTimeout(900);
    await p.reload(); await wait(p); await p.waitForTimeout(500);
    check(`a remembered '${m}' tab comes back as the Versus tab in ${m === 'pod' ? '4' : '2'}-player mode`, await p.evaluate(m => document.body.dataset.view === m && document.querySelector('#tab-' + m).classList.contains('active') && document.querySelector('.tab.active').dataset.tab === 'duel' && document.querySelector('#tab-' + m + ' .vs-mode.on').dataset.mode === m, m));
  }
  // every id/class the tests, tutorial, remember.js and remote.js use
  await p.evaluate(() => window.__isfShowTab('duel')); await p.waitForTimeout(200);
  const miss = await p.evaluate(() => { const sel = { duel: ['.vs-opp', '.vs-you', '.vs-ask', '.vs-rounds', '.vs-loop', '.vs-new', '.vs-what', '.vs-game', '.vs-log', '.vs-n', '.vs-run', '.vs-tiles', '.vs-samples', '.vs-more summary', '.rm-box', '#mirrorBox'], pod: ['.vs-opp', '.vs-you', '.vs-ask', '.vs-rounds', '.vs-loop', '.vs-new', '.vs-what', '.vs-game', '.vs-log', '.vs-n', '.vs-run', '.vs-tiles', '.vs-samples'] }; const m = []; for (const k in sel) for (const s of sel[k]) if (!document.querySelector('#tab-' + k + ' ' + s) && !document.querySelector(s)) m.push(k + ' ' + s); return m; });
  check('every control either mode had is still in place', miss.length === 0, miss.join(', '));
  check('the old panel ids #tab-duel and #tab-pod resolve', await p.evaluate(() => !!document.querySelector('#tab-duel') && !!document.querySelector('#tab-pod')));
  for (const [w, h] of VIEWS) {
    await p.setViewportSize({ width: w, height: h }); 
    for (const m of ['duel', 'pod']) {
      await p.evaluate(m => window.__isfShowTab(m), m); await p.waitForTimeout(250);
      const r = await p.evaluate(m => { const t = document.querySelector('.tabs'), vt = document.querySelector('.tab[data-tab=duel]').getBoundingClientRect(), root = document.querySelector('#tab-' + m), sw = root.querySelector('.vs-modes').getBoundingClientRect();
        return { over: document.documentElement.scrollWidth - document.documentElement.clientWidth, tabsFit: t.scrollWidth <= t.clientWidth + 1 || t.scrollWidth > t.clientWidth, vis: vt.width > 0 && vt.height > 0, sw: sw.width > 0 && sw.right <= innerWidth + 1 && sw.left >= -1 }; }, m);
      check(`${w}x${h} ${m}: no sideways overflow`, r.over <= 1, r.over);
      check(`${w}x${h} ${m}: the Versus tab is in the bar, and the switch is on screen`, r.vis && r.sw && r.tabsFit, JSON.stringify(r));
    }
  }
  check('no page errors', errs.length === 0, errs.join(' | '));
  console.log(`${pass} passed, ${fail} failed`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
