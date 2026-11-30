// Wins by round (winseeds.js): Build tab, Fastest-win box -> "Wins by round" lists the rounds that have a stored win; tapping a round plays back a winning seed of that
// round in the Duel replay, which ends with this deck winning on that turn; the next seed of the same round is one tap away; a stored seed that does not win is dropped quietly.
// WINS (env, JSON) overrides the seeds used: [[seed, first, turn], ...] for black-mage-blackout.txt (found with tools/lib/fastest.js playDuel).
const { chromium } = require('playwright');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const FILE = 'black-mage-blackout.txt', SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block', deviceScaleFactor: SHOTS ? 2 : 1 });
  await ctx.addInitScript(() => { try { localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); localStorage.setItem('isf_autosave', '0'); localStorage.setItem('isf_tutorial_off', '1'); localStorage.setItem('isf_spotlight', '0'); const d = JSON.parse(localStorage.getItem('isf_display') || '{}'); if (d.payChoose == null) { d.payChoose = false; localStorage.setItem('isf_display', JSON.stringify(d)); } } catch (e) {} });
  await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
    const q = route.request(), c = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: c });
    try {
      const res = await fetch(q.url(), { method: q.method(), headers: { 'User-Agent': 'goldfish-calc-test/0.1', 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(q.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: q.method() === 'POST' ? q.postData() : undefined });
      route.fulfill({ status: res.status, headers: { ...c, 'content-type': res.headers.get('content-type') || '' }, body: Buffer.from(await res.arrayBuffer()) });
    } catch (e) { route.abort(); }
  });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/');
  await p.waitForFunction(() => document.querySelectorAll('#savedDecks option[value^="builtin:"]').length > 10, null, { timeout: 30000 });
  const stored = (await p.evaluate(() => fetch('decks/fastest.json').then(r => r.json()))).decks[FILE];
  // the stored fastest win, a seed that cannot win (first, so the drop is tested), then the other wins
  const extra = JSON.parse(process.env.WINS || '[]'), T = extra.length ? extra[0][2] : stored.turn;
  await p.evaluate(([f, st, ex]) => { const bad = { seed: 999999, first: 1, turn: ex.length ? ex[0][2] : st.turn, round: 3, opp: st.opp }; localStorage.setItem('isf_winseeds', JSON.stringify({ [f]: [bad].concat(ex.map(([seed, first, turn]) => ({ seed, first, turn, round: turn, opp: st.opp }))) })); }, [FILE, stored, extra]);
  await p.reload();
  await p.waitForFunction(() => document.querySelectorAll('#savedDecks option[value^="builtin:"]').length > 10, null, { timeout: 30000 });
  await p.selectOption('#savedDecks', 'builtin:' + FILE);
  await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 120000 });
  await p.waitForSelector('#deckWatch:not([hidden])', { timeout: 10000 });
  check('the Wins by round control is folded behind the box\'s i: hidden until it is opened,', !(await p.isVisible('#deckWatch .dw-wins')) && await p.$eval('#deckWatch .dw-line', e => e.getBoundingClientRect().height < 30));
  await p.click('#deckWatch .info-tog');
  check('opening the i shows "Wins by round (N)", itself folded', await p.isVisible('#deckWatch .dw-wins summary') && !(await p.$eval('#deckWatch .dw-wins', e => e.open)), await p.textContent('#deckWatch .dw-wins summary'));
  const chips = () => p.$$eval('#deckWatch .dw-chip', l => l.map(e => ({ t: +e.dataset.turn, n: +e.querySelector('small').textContent })));
  let cs = await chips();
  check('the stored fastest win gives a chip for its round; rounds with no win are not listed', cs.some(c => c.t === stored.turn) && !cs.some(c => c.t === 1), JSON.stringify(cs));
  await p.click('#deckWatch .dw-wins summary');
  if (SHOTS) { await p.screenshot({ path: SHOTS + '/build-desktop.png', clip: await p.$eval('#deckWatch', e => { const r = e.getBoundingClientRect(); return { x: Math.max(0, r.x - 10), y: Math.max(0, r.y - 10), width: Math.min(1280, r.width + 20), height: r.height + 20 }; }) }); }
  const before = cs.find(c => c.t === T).n;
  await p.click(`#deckWatch .dw-chip[data-turn="${T}"]`);
  await p.waitForFunction(() => document.body.dataset.view === 'duel', null, { timeout: 120000 });
  await p.waitForFunction(() => { const g = window.__isfVersus.duel.game; return g && g.over; }, null, { timeout: 180000 });
  const r1 = await p.evaluate(() => { const g = window.__isfVersus.duel.game; return { w: g.match.winner, t: g.games[0].turn, seed: g.replay.seed, first: g.replay.first }; });
  check(`tapping round ${T} plays back a win: this deck wins on turn ${T}`, r1.w === 0 && r1.t === T && r1.seed !== 999999, JSON.stringify(r1));
  check('the seed that does not win was dropped quietly', (await p.evaluate(f => (JSON.parse(localStorage.getItem('isf_winseeds'))[f] || []).some(w => w.seed === 999999), FILE)) === false);
  if (SHOTS) await p.screenshot({ path: SHOTS + '/replay-desktop.png' });
  const hasNext = await p.isVisible('.vs-nextwin');
  if (extra.length > 1 || before > 2) {
    check('the replay bar offers the next winning seed of the same round', hasNext, await p.evaluate(() => (document.querySelector('.vs-nextwin') || {}).textContent));
    const reach = () => p.evaluate(() => { const e = document.querySelector('.vs-nextwin'); if (!e) return false; e.scrollIntoView({ block: 'center', inline: 'center' }); window.__rr = JSON.stringify(e.getBoundingClientRect()) + innerWidth; const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!t && (t === e || e.contains(t)) && r.x >= 0 && r.x + r.width <= innerWidth; });
    check('the Next-win button is reachable in the replay bar on desktop', await reach());
    await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(500);
    check('...and on a phone (390 wide): inside the screen, nothing on top of it', await reach(), await p.evaluate(() => window.__rr));
    await p.setViewportSize({ width: 1280, height: 900 }); await p.waitForTimeout(500);
    await p.click('.vs-nextwin', { force: true });          // (Playwright's own 'stable' wait times out on this animated table page; reachability is checked above)
    await p.waitForFunction(old => { const g = window.__isfVersus.duel.game; return g && g.replay && g.replay.seed !== old; }, r1.seed, { timeout: 120000 });
    await p.waitForFunction(() => { const g = window.__isfVersus.duel.game; return g && g.over; }, null, { timeout: 180000 });
    const r2 = await p.evaluate(() => { const g = window.__isfVersus.duel.game; return { w: g.match.winner, t: g.games[0].turn, seed: g.replay.seed }; });
    check(`the next seed is another game of round ${T}, won by this deck`, r2.w === 0 && r2.t === T && r2.seed !== r1.seed, JSON.stringify(r2));
  } else check('only one win of that round: no next-seed button', !hasNext);
  await p.click('.vs-leave'); await p.waitForSelector('#deckWatch:not([hidden])');
  check('Leave returns to Build with the control still there', await p.isVisible('#deckWatch .dw-wins summary'));
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
