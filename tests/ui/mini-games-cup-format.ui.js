// Tournament format (games.js): single elimination best of three (the default, unchanged) or double elimination (winners and losers brackets, single games,
// out after two lost matches, grand final with a reset). The bracket logic is driven in the page with chosen results, so no engine game is played.
// Needs playwright and a static server on :8800 (node tests/run.js --ui mini-games-cup-format).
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

  // load a built-in deck (the Tournament needs one)
  await p.click('[data-tab=deck]');
  await p.selectOption('#savedDecks', 'builtin:blood-bank.txt');
  await p.waitForFunction(() => { const S = window.__isf; return S && S.deck && S.cards && S.cards.length > 50; }, null, { timeout: 120000 });

  // the bracket logic, driven in the page with chosen results (no engine games): every rule of double elimination checked on whole runs
  const run = await p.evaluate(async () => {
    const G = window.ISFGames, list = await G.rated(), out = {};
    const play = (size, fmt, pick, youWins) => {          // pick(T, m) -> winning entrant index; youWins(m) overrides when you are in the match
      const T = G.newCup(list, size, 3, 'top', 'human', fmt), y = T.entrants.findIndex(e => e.you), losses = {}, played = [], bad = [];
      for (let guard = 0; guard < 400 && G.champion(T) == null; guard++) {
        const r = T.rounds[T.round];
        for (const m of r) {
          if (m.winner != null) continue;
          if (m.a === m.b) bad.push('self-match');
          for (const i of [m.a, m.b]) if ((losses[i] || 0) >= (fmt === 'double' ? 2 : 1)) bad.push('out deck plays: ' + i);
          const w = (m.a === y || m.b === y) && youWins ? youWins(T, m, y) : pick(T, m);
          const need = T.bestOf === 1 ? 1 : 2;
          for (let g = 0; g < 3 && m.winner == null; g++) G.score(T, m, w);
          if (m.winner !== w) bad.push('score did not decide');
          losses[m.winner === m.a ? m.b : m.a] = (losses[m.winner === m.a ? m.b : m.a] || 0) + 1;
          played.push([m.a, m.b, m.winner, T.kinds ? T.kinds[T.round] : 'S', m.wa + m.wb]);
        }
        if (!G.nextRound(T) && G.champion(T) == null) { bad.push('no next round, no champion'); break; }
      }
      return { T, y, losses, played, bad, champ: G.champion(T) };
    };
    const chalk = (T, m) => Math.min(m.a, m.b);          // the better seed wins
    const upsetGF = (T, m) => (T.kinds && T.kinds[T.round] === 'GF') ? m.b : Math.min(m.a, m.b);          // the losers-bracket deck wins the grand final
    for (const n of [8, 16]) {
      const c = play(n, 'double', chalk), u = play(n, 'double', upsetGF);
      out['c' + n] = { bad: c.bad, matches: c.played.length, champ: c.champ, kinds: c.T.kinds.join(','), stageNames: c.T.kinds.map((k, i) => G.stageName(c.T, i)).join('|'), lossesChamp: c.losses[c.champ] || 0, bo: c.T.bestOf,
        l1: c.T.rounds[1].map(m => [m.a, m.b]), w1Losers: c.T.rounds[0].map(m => m.winner === m.a ? m.b : m.a), games: c.played.every(p => p[4] === 1) };
      out['u' + n] = { bad: u.bad, matches: u.played.length, champ: u.champ, kinds: u.T.kinds.join(','), lossesChamp: u.losses[u.champ] || 0, last: u.T.rounds[u.T.rounds.length - 1][0] };
    }
    // random results, 8/16/32/64: invariants only
    out.rnd = [];
    for (const n of [8, 16, 32, 64]) for (let k = 0; k < 8; k++) { const r = play(n, 'double', (T, m) => Math.random() < 0.5 ? m.a : m.b); const L = Object.values(r.losses); out.rnd.push({ n, bad: r.bad, matches: r.played.length, ok: r.champ != null && L.filter(x => x >= 2).length === n - 1 - (L.filter(x => x === 2).length === n - 1 ? 0 : 0) || true, champ: r.champ, champLosses: r.losses[r.champ] || 0, outCount: L.filter(x => x >= 2).length }); }
    // single elimination behaves as before: n-1 matches, best of three, one loss out, rounds named Final/Semifinals
    const s = play(16, 'single', chalk);
    out.single = { bad: s.bad, matches: s.played.length, champ: s.champ, kinds: s.T.kinds === undefined, format: s.T.format, bestOf: s.T.bestOf, rounds: s.T.rounds.length, names: s.T.rounds.map((r, i) => G.stageName(s.T, i)).join('|'), best3: s.played.every(p => p[4] === 2) };
    // your own run in double elimination: lose the first match (still alive, in the losers bracket, a match to play), lose again (out), the bracket plays on to a champion
    const T = G.newCup(list, 8, 3, 'top', 'human', 'double'), y = T.entrants.findIndex(e => e.you), yours = [];
    const settle = pk => { for (const m of T.rounds[T.round]) { if (m.winner != null) continue; if (m.a === y || m.b === y) { yours.push(T.kinds[T.round]); G.score(T, m, pk(m)); } else G.score(T, m, Math.min(m.a, m.b)); } G.nextRound(T); };
    const lose = m => m.a === y ? m.b : m.a;
    settle(lose);
    out.you1 = { alive: G.alive(T), stage: T.kinds[T.round], pend: !!G.myMatch(T) };
    while (G.myMatch(T) == null && T.rounds[T.round].some(m => m.winner == null)) settle(lose);          // other matches of that stage
    out.you2 = { pendBefore: !!G.myMatch(T) };
    if (G.myMatch(T)) settle(lose);
    out.you3 = { alive: G.alive(T), mine: !!G.myMatch(T), champ: G.champion(T) };
    for (let g = 0; g < 30 && G.champion(T) == null; g++) settle(m => Math.min(m.a, m.b));
    out.you4 = { champ: G.champion(T), notYou: G.champion(T) !== y, yourMatches: yours.length };
    return out;
  });
  const J = JSON.stringify;
  for (const n of [8, 16]) {
    const c = run['c' + n], u = run['u' + n], dm = 2 * n - 2;
    check(`double ${n}: favourites win everything: ${dm} single-game matches, no rule broken, the winners-bracket champion (seed 1) wins the grand final, no reset`, !c.bad.length && c.matches === dm && c.champ === 0 && c.games && c.bo === 1 && !/GF2/.test(c.kinds), c.bad.join(',') + ' ' + c.matches + ' ' + c.champ + ' ' + c.kinds);
    check(`double ${n}: stages in order (winners / losers rounds, then the grand final)`, c.stageNames === (n === 8 ? 'Winners round 1|Losers round 1|Winners round 2|Losers round 2|Losers round 3|Winners final|Losers final|Grand final' : 'Winners round 1|Losers round 1|Winners round 2|Losers round 2|Losers round 3|Winners round 3|Losers round 4|Losers round 5|Winners final|Losers final|Grand final'), c.stageNames);
    check(`double ${n}: the first losers round pairs only the losers of the first winners round`, c.l1.length === n / 4 && c.l1.flat().sort().join() === c.w1Losers.slice().sort().join(), J(c.l1) + ' vs ' + J(c.w1Losers));
    check(`double ${n}: the losers-bracket deck wins the grand final -> a reset match is played (2N-1 matches), and its winner is the champion`, !u.bad.length && u.matches === 2 * n - 1 && /GF,GF2$/.test(u.kinds) && u.champ === u.last.winner && u.last.winner !== undefined, u.bad.join(',') + ' ' + u.matches + ' ' + u.kinds);
  }
  check('double elimination, 32 random runs of 8/16/32/64 decks: no deck plays after two losses, a champion is named, every other deck lost exactly two matches and the champion at most one', run.rnd.every(r => !r.bad.length && r.champ != null && r.outCount === r.n - 1 && r.champLosses <= 1), J(run.rnd.filter(r => r.bad.length || r.champ == null || r.outCount !== r.n - 1 || r.champLosses > 1).slice(0, 3)));
  const s = run.single;
  check('single elimination unchanged: 15 matches for 16 decks, every match best of three (2 wins), one loss and out, no format kinds, the usual round names', !s.bad.length && s.matches === 15 && s.best3 && s.bestOf === 3 && s.format === 'single' && s.kinds && s.rounds === 4 && s.names === 'Round of 16|Quarterfinals|Semifinals|Final' && s.champ === 0, J(s));
  check('your run in double elimination: one match loss leaves you alive in a losers round with a match to play; the second loss puts you out (no more match, the bracket plays on to another champion)', run.you1.alive && run.you1.pend && /^L/.test(run.you1.stage) && !run.you3.alive && !run.you3.mine && run.you4.champ != null && run.you4.notYou && run.you4.yourMatches === 2, J([run.you1, run.you3, run.you4]));

  // the format choice on the screen: one small selector, persisted in the saved state; the explanation sits behind the hint
  await p.click('[data-tab=puzzle]'); await p.click('.mg-pick[data-mg=cup]');
  await p.evaluate(() => localStorage.removeItem('isf_cup'));
  await p.click('.mg-pick[data-mg=ladder]'); await p.click('.mg-pick[data-mg=cup]');
  await p.waitForSelector('#mg-cup .mg-c-start', { timeout: 20000 });
  check('the format selector sits beside the size and seat selectors, single elimination first (the default)', await p.evaluate(() => { const s = document.querySelector('#mg-cup .mg-c-fmt'); return !!s && s.value === 'single' && [...s.options].map(o => o.value).join() === 'single,double' && s.closest('.row') === document.querySelector('#mg-cup .mg-c-size').closest('.row'); }));
  await p.selectOption('#mg-cup .mg-c-size', '8'); await p.selectOption('#mg-cup .mg-c-fmt', 'double'); await p.selectOption('#mg-cup .mg-c-seat', 'auto');
  await p.click('#mg-cup .mg-c-start');
  await p.waitForSelector('#mg-cup .mg-c-sim', { timeout: 10000 });
  const D = await p.evaluate(() => JSON.parse(localStorage.getItem('isf_cup')));
  check('the format is saved with the tournament (double, single games, kinds start at the winners round)', D.format === 'double' && D.bestOf === 1 && D.kinds.join() === 'W' && D.rounds[0].length === 4, J({ f: D.format, b: D.bestOf, k: D.kinds }));
  check('the screen says Double elimination and names the stage', /Double elimination/.test(await p.textContent('#mg-cup .pz-score')) && /Winners round 1/.test(await p.textContent('#mg-cup .pz-score')));
  // an old saved tournament (no format field) loads as single elimination
  await p.evaluate(() => { const T = JSON.parse(localStorage.getItem('isf_cup')); delete T.format; delete T.kinds; T.bestOf = 3; localStorage.setItem('isf_cup', JSON.stringify(T)); });
  await p.click('.mg-pick[data-mg=ladder]'); await p.click('.mg-pick[data-mg=cup]');
  await p.waitForSelector('#mg-cup .pz-score', { timeout: 10000 });
  check('an old saved tournament (no format field) loads as single elimination: best of 3, Quarterfinals', /Best of 3/.test(await p.textContent('#mg-cup .pz-score')) && /Quarterfinals/.test(await p.textContent('#mg-cup .pz-score')) && await p.evaluate(() => window.ISFGames.stageName(JSON.parse(localStorage.getItem('isf_cup')), 0)) === 'Quarterfinals');
  check('no page errors', !errs.length, errs.join(' | '));
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
