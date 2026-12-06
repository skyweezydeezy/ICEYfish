// Mini games (games.js): the Puzzle tab is now "Mini games" with three views (Puzzles, Ladder, Tournament). The Ladder climbs ten built-in decks from the
// lowest rating to the highest (decks/ratings.json); a game is played on the 1v1 table and its result comes back to the Ladder. The Tournament draws a
// seeded single-elimination bracket, plays the matches between built-in decks with the engine (best of three), and your games on the 1v1 table.
// Needs playwright and a static server on :8800 (node tests/run.js --ui mini-games).
const { chromium } = require('playwright');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', '1'); localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); localStorage.setItem('isf_dice', '0'); localStorage.setItem('isf_tutorial', '{"seen":{"deck":1,"hands":1,"table":1,"duel":1,"pod":1,"sim":1,"odds":1,"compare":1,"tune":1,"puzzle":1},"welcome":1}'); } } catch (e) {} });
  await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {          // card data from Scryfall, fetched here with a User-Agent (as versus.ui.js does)
    const r = route.request(), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    try {
      const res = await fetch(r.url(), { method: r.method(), headers: { 'User-Agent': 'goldfish-calc-test/0.1', 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(r.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: r.method() === 'POST' ? r.postData() : undefined });
      route.fulfill({ status: res.status, headers: { ...cors, 'content-type': res.headers.get('content-type') || 'application/octet-stream' }, body: Buffer.from(await res.arrayBuffer()) });
    } catch (e) { route.abort(); }
  });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/');
  await p.waitForFunction(() => document.querySelectorAll('#savedDecks option[value^="builtin:"]').length > 10 && window.ISFGames, null, { timeout: 60000 });

  check('the tab reads "Mini games"', (await p.textContent('[data-tab=puzzle]')).trim() === 'Mini games');
  await p.click('[data-tab=puzzle]');
  await p.waitForSelector('#mg-puzzle .pz-pick', { timeout: 30000 });
  check('Puzzles is the first view, and the puzzles are listed in it', await p.evaluate(() => !document.getElementById('mg-puzzle').hidden && document.getElementById('mg-ladder').hidden && /Puzzles/.test(document.querySelector('#mg-puzzle h2').textContent)));

  // no deck yet: the Ladder asks for one
  await p.click('.mg-pick[data-mg=ladder]');
  await p.waitForSelector('#mg-ladder .mg-body', { timeout: 10000 });
  check('Ladder without a deck: asks to load one on Build', /Load your deck/.test(await p.textContent('#mg-ladder')));

  // load a built-in deck
  const file = 'blood-bank.txt';
  await p.click('[data-tab=deck]');
  await p.selectOption('#savedDecks', 'builtin:' + file);
  await p.waitForFunction(() => { const S = window.__isf; return S && S.deck && S.cards && S.cards.length > 50; }, null, { timeout: 120000 });

  // pure parts: rungs and seeding
  const pure = await p.evaluate(async () => {
    const G = window.ISFGames, list = await G.rated(), r = G.rungsOf(list);
    return { n: list.length, sorted: list.every((x, i) => !i || list[i - 1].rating <= x.rating), rungs: r.map(x => x.rating), first: r[0].file === list[0].file, last: r[r.length - 1].file === list[list.length - 1].file,
      own: list.some(x => x.file === 'blood-bank.txt'), seed8: G.seedOrder(8).join(','), seed16: G.seedOrder(16).slice(0, 4).join(',') };
  });
  check('the rated list is the built-in decks lowest first, without your own deck', pure.n > 30 && pure.sorted && !pure.own, `${pure.n} decks`);
  check('ten rungs, rising, from the lowest-rated deck to the highest', pure.rungs.length === 10 && pure.first && pure.last && pure.rungs.every((v, i) => !i || pure.rungs[i - 1] <= v), pure.rungs.join(' '));
  check('standard seeding: 1-8, 4-5, 2-7, 3-6 in an 8-deck bracket; 1 and 2 meet only in the final', pure.seed8 === '1,8,4,5,2,7,3,6' && pure.seed16 === '1,16,8,9', pure.seed8);

  // the Ladder: start, play rung 1 with the autopilot in your seat, back to the Ladder with the result
  await p.click('[data-tab=puzzle]'); await p.click('.mg-pick[data-mg=ladder]');
  await p.waitForSelector('#mg-ladder .mg-l-start', { timeout: 20000 });
  check('Ladder: the ten rungs are shown before the climb, top rung on top', await p.$$eval('#mg-ladder .mg-rung', xs => xs.length) === 10);
  await p.selectOption('#mg-ladder .mg-l-seat', 'auto'); await p.click('#mg-ladder .mg-l-start');
  await p.waitForSelector('#mg-ladder .mg-l-play', { timeout: 10000 });
  const rung1 = await p.evaluate(() => JSON.parse(localStorage.getItem('isf_ladder')));
  check('Ladder: a run starts at rung 1 with two lives', rung1.at === 0 && rung1.lives === 2 && rung1.rungs.length === 10);
  await p.selectOption('#mg-ladder .mg-l-seat', 'auto');
  await p.click('#mg-ladder .mg-l-play');
  await p.waitForFunction(() => { const g = window.__isfVersus.duel.game; return g && document.body.dataset.view === 'duel'; }, null, { timeout: 120000 });
  const opp = await p.evaluate(() => window.__isfVersus.duel.lastVals[0]);
  check('Ladder: the game is on the 1v1 table against rung 1', opp === 'builtin:' + rung1.rungs[0], opp);
  await p.waitForSelector('#tab-duel .vs-toend', { timeout: 30000 }).catch(() => {});
  if (!(await p.evaluate(() => !!window.__isfVersus.duel.game.over))) await p.click('#tab-duel .vs-toend').catch(() => {});
  await p.waitForFunction(() => window.__isfVersus.duel.game && window.__isfVersus.duel.game.over, null, { timeout: 180000 });
  await p.waitForSelector('#tab-duel .vs-ctx', { timeout: 10000 });
  check('Ladder: the game-over panel has only "Back to the Ladder"', (await p.textContent('#tab-duel .vs-ctx')).trim() === 'Back to the Ladder' && !(await p.$('#tab-duel .vs-again')));
  const after = await p.evaluate(() => JSON.parse(localStorage.getItem('isf_ladder')));
  const over = await p.evaluate(() => window.__isfVersus.duel.game.over);
  const want = /^You win/.test(over) ? { at: 1, lives: 2 } : /No winner/.test(over) ? { at: 0, lives: 2 } : { at: 0, lives: 1 };
  check('Ladder: the result is recorded (win: up a rung; loss: a life; no winner: the rung again)', after.at === want.at && after.lives === want.lives && after.log.length === 1, `${over} -> rung ${after.at + 1}, lives ${after.lives}`);
  await p.click('#tab-duel .vs-ctx');
  await p.waitForFunction(() => document.body.dataset.view === 'puzzle' && !document.getElementById('mg-ladder').hidden, null, { timeout: 10000 });
  check('Ladder: Back returns to the Ladder', await p.evaluate(() => !!document.querySelector('#mg-ladder .mg-rung.now') || !!document.querySelector('#mg-ladder .mg-banner')));

  // the Tournament: an 8-deck bracket; the other matches of round 1 are played by the engine, best of three
  await p.click('.mg-pick[data-mg=cup]');
  await p.waitForSelector('#mg-cup .mg-c-start', { timeout: 20000 });
  await p.selectOption('#mg-cup .mg-c-size', '8'); await p.selectOption('#mg-cup .mg-c-seat', 'auto');
  await p.click('#mg-cup .mg-c-start');
  await p.waitForSelector('#mg-cup .mg-c-sim', { timeout: 10000 });
  const T0 = await p.evaluate(() => JSON.parse(localStorage.getItem('isf_cup')));
  check('Tournament: 8 entrants, seeded by rating, you among them, 4 first-round matches', T0.entrants.length === 8 && T0.entrants.filter(e => e.you).length === 1 && T0.rounds[0].length === 4 && T0.entrants.every((e, i) => !i || T0.entrants[i - 1].rating >= e.rating));
  await p.click('#mg-cup .mg-c-sim');
  await p.waitForSelector('#mg-cup .mg-c-play', { timeout: 240000 });
  const T1 = await p.evaluate(() => JSON.parse(localStorage.getItem('isf_cup')));
  const y = T1.entrants.findIndex(e => e.you), others = T1.rounds[0].filter(m => m.a !== y && m.b !== y);
  check('Tournament: the 3 other matches are decided, best of three (a winner with 2 wins, at most 3 counted games)', others.length === 3 && others.every(m => m.winner != null && (m.tiebreak || Math.max(m.wa, m.wb) === 2) && m.wa + m.wb <= 3), others.map(m => m.wa + '-' + m.wb).join(' '));
  await p.click('#mg-cup .mg-c-play');
  await p.waitForFunction(() => document.body.dataset.view === 'duel' && window.__isfVersus.duel.game, null, { timeout: 120000 });
  await p.waitForSelector('#tab-duel .vs-toend', { timeout: 30000 }).catch(() => {});
  if (!(await p.evaluate(() => !!window.__isfVersus.duel.game.over))) await p.click('#tab-duel .vs-toend').catch(() => {});
  await p.waitForSelector('#tab-duel .vs-ctx', { timeout: 180000 });
  check('Tournament: the game-over panel says "Back to the Tournament"', (await p.textContent('#tab-duel .vs-ctx')).trim() === 'Back to the Tournament');
  await p.click('#tab-duel .vs-ctx');
  const T2 = await p.evaluate(() => JSON.parse(localStorage.getItem('isf_cup')));
  const m2 = T2.rounds[0].find(m => m.a === y || m.b === y);
  check('Tournament: your game is recorded in your match', m2.games.length === 1, JSON.stringify(m2));
  check('Tournament: the bracket is drawn, a round per section', await p.$$eval('#mg-cup .mg-round', xs => xs.length) >= 1 && await p.$$eval('#mg-cup .mg-match', xs => xs.length) >= 4);
  check('no page errors', !errs.length, errs.join(' | '));
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
