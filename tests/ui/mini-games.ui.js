// Mini Games (games.js): the Puzzle tab is now "Mini Games" with three views (Puzzles, Ladder, Tournament). The Ladder climbs ten built-in decks from the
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

  check('the tab reads "Mini Games"', (await p.textContent('[data-tab=puzzle]')).trim() === 'Mini Games');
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
      uniq: new Set(r.map(x => x.file)).size, own: list.some(x => x.file === 'blood-bank.txt'), seed8: G.seedOrder(8).join(','), seed16: G.seedOrder(16).slice(0, 4).join(',') };
  });
  check('the rated list is the built-in decks lowest first, without your own deck', pure.n > 30 && pure.sorted && !pure.own, `${pure.n} decks`);
  check('25 rungs, from the lowest-rated deck (rung 1) to the highest (rung 25), no deck twice', pure.rungs.length === 25 && pure.first && pure.last && pure.uniq === 25, pure.rungs.join(' '));
  check('standard seeding: 1-8, 4-5, 2-7, 3-6 in an 8-deck bracket; 1 and 2 meet only in the final', pure.seed8 === '1,8,4,5,2,7,3,6' && pure.seed16 === '1,16,8,9', pure.seed8);

  // the rung picker (25 rungs, middle drawn by band with variety) and the run store (one run per commander)
  const lad = await p.evaluate(async () => {
    const G = window.ISFGames, list = await G.rated(), out = {};
    const runs = Array.from({ length: 40 }, () => G.rungsOf(list)), rt = r => r.map(x => x.rating);
    out.ok = runs.every(r => r.length === 25 && r[0].file === list[0].file && r[24].file === list[list.length - 1].file && new Set(r.map(x => x.file)).size === 25);
    const avg = i0 => runs.reduce((a, r) => a + rt(r).slice(i0, i0 + 5).reduce((x, y) => x + y, 0) / 5, 0) / runs.length;
    out.trend = [avg(0), avg(5), avg(10), avg(15), avg(20)].map(Math.round);
    out.varies = new Set(runs.map(r => r.map(x => x.file).join())).size > 1;          // a new run may draw a different middle
    const sameCol = runs.reduce((a, r) => a + r.filter((x, i) => i && x.colors && x.colors === r[i - 1].colors).length, 0) / runs.length;
    out.sameAdj = sameCol;
    const few = list.slice(0, 12), f = G.rungsOf(few), f25 = G.rungsOf(list.slice(0, 25));
    out.few = f.length === 12 && f.every((x, i) => x.file === few[i].file) && f25.length === 25;
    // run store: one run per commander; an old single-slot save moves under its commander
    localStorage.setItem('isf_ladder', JSON.stringify({ id: 'old', deck: 'Old Commander', rungs: ['a'], at: 2, lives: 1, log: [] }));
    out.mig = G.getRun('Old Commander') && G.getRun('Old Commander').at === 2 && !G.getRun('Other');
    G.putRun('A', { id: 'a', deck: 'A', rungs: ['x'], at: 3, lives: 2, log: [] }); G.putRun('B', { id: 'b', deck: 'B', rungs: ['y'], at: 1, lives: 2, log: [] });
    G.putRun('A', null);
    out.store = !G.getRun('A') && G.getRun('B').at === 1 && G.getRun('Old Commander').at === 2;
    localStorage.removeItem('isf_ladder');
    return out;
  });
  check('rung picker: always 25 distinct decks, rung 1 = lowest rating, rung 25 = highest', lad.ok);
  check('rung picker: difficulty rises overall (average rating of rungs 1-5 < 6-10 < 11-15 < 16-20 < 21-25), and a new run may draw a different middle', lad.trend.every((v, i) => !i || lad.trend[i - 1] < v) && lad.varies, lad.trend.join(' '));
  check('rung picker: variety (adjacent rungs share a colour identity rarely: fewer than 6 of 24 on average) and fewer than 25 decks -> all of them', lad.sameAdj < 6 && lad.few, 'same-colour neighbours ' + lad.sameAdj.toFixed(1));
  check('run store: an old single-slot run moves under its commander; Give up / New run touches only that commander\'s run', lad.mig && lad.store);

  // the Ladder: start, play rung 1 with the autopilot in your seat, back to the Ladder with the result
  await p.click('[data-tab=puzzle]'); await p.click('.mg-pick[data-mg=ladder]');
  await p.waitForSelector('#mg-ladder .mg-l-start', { timeout: 20000 });
  check('Ladder: the 25 rungs are listed before the climb, folded to a few until you ask', await p.$$eval('#mg-ladder .mg-rung', xs => xs.length) === 25 && await p.$$eval('#mg-ladder .mg-rung:not([hidden])', xs => xs.length) <= 3 && !!(await p.$('#mg-ladder .mg-l-all')));
  await p.selectOption('#mg-ladder .mg-l-seat', 'auto'); await p.click('#mg-ladder .mg-l-start');
  await p.waitForSelector('#mg-ladder .mg-l-play', { timeout: 10000 });
  const rung1 = await p.evaluate(() => (() => { const t = JSON.parse(localStorage.getItem('isf_ladder')); return Object.values(t.byCmdr)[0]; })());
  check('Ladder: a run starts at rung 1 with two lives', rung1.at === 0 && rung1.lives === 2 && rung1.rungs.length === 25);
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
  const after = await p.evaluate(() => (() => { const t = JSON.parse(localStorage.getItem('isf_ladder')); return Object.values(t.byCmdr)[0]; })());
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
  // a Ladder run belongs to the commander: edits to the rest of the deck keep it; another commander has its own; switching back resumes it
  await p.click('[data-tab=puzzle]'); await p.click('.mg-pick[data-mg=ladder]'); await p.waitForSelector('#mg-ladder .mg-l-play', { timeout: 20000 });
  const keyA = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('isf_ladder')).byCmdr)[0]);
  await p.evaluate(() => { const S = window.__isf, i = S.cards.findIndex(c => !c.commander); S.cards.splice(i, 1); });          // the same commander, one other card fewer
  await p.click('.mg-pick[data-mg=cup]'); await p.click('.mg-pick[data-mg=ladder]'); await p.waitForSelector('#mg-ladder .mg-l-play, #mg-ladder .mg-l-start', { timeout: 20000 });
  check('Ladder: a deck edit with the same commander keeps the run (no start screen)', !!(await p.$('#mg-ladder .mg-l-play')) && !(await p.$('#mg-ladder .mg-l-start')));
  await p.click('[data-tab=deck]');
  await p.selectOption('#savedDecks', 'builtin:black-mage-blackout.txt');
  await p.waitForFunction(k => { const S = window.__isf, c = S && S.cards ? S.cards.filter(x => x.commander).map(x => x.name).sort().join('|') : ''; return c && c !== k && S.cards.length > 50; }, keyA, { timeout: 120000 });
  await p.click('[data-tab=puzzle]'); await p.click('.mg-pick[data-mg=cup]'); await p.click('.mg-pick[data-mg=ladder]');
  await p.waitForSelector('#mg-ladder .mg-l-start', { timeout: 30000 });
  check('Ladder: another commander shows its own start screen, the first run is untouched in the store', !!(await p.$('#mg-ladder .mg-l-start')) && await p.evaluate(k => !!JSON.parse(localStorage.getItem('isf_ladder')).byCmdr[k], keyA));
  await p.click('#mg-ladder .mg-l-start'); await p.waitForSelector('#mg-ladder .mg-l-play', { timeout: 10000 });
  check('Ladder: starting a run for the second commander keeps the first (two runs stored)', await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('isf_ladder')).byCmdr).length === 2));
  await p.click('[data-tab=deck]');
  await p.selectOption('#savedDecks', 'builtin:blood-bank.txt');
  await p.waitForFunction(k => { const S = window.__isf, c = S && S.cards ? S.cards.filter(x => x.commander).map(x => x.name).sort().join('|') : ''; return c === k && S.cards.length > 50; }, keyA, { timeout: 120000 });
  await p.click('[data-tab=puzzle]'); await p.click('.mg-pick[data-mg=cup]'); await p.click('.mg-pick[data-mg=ladder]');
  await p.waitForSelector('#mg-ladder .mg-l-play, #mg-ladder .mg-l-start', { timeout: 30000 });
  check('Ladder: back on the first commander the run resumes where it was', !!(await p.$('#mg-ladder .mg-l-play')) && await p.evaluate(k => { const r = JSON.parse(localStorage.getItem('isf_ladder')).byCmdr[k]; return r && r.rungs.length === 25; }, keyA));
  check('no page errors', !errs.length, errs.join(' | '));
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
