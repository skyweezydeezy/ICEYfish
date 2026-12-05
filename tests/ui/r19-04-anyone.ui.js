// R19-04: Anypony in the app. In the real Duel tab, tapping an OPPONENT's permanent whose ability you (the seated person) may activate ("Anypony may activate this ability", Nightmare Moon)
// opens a sheet listing ONLY those abilities, with Cancel; a permanent with none opens no sheet; Cancel changes nothing; choosing it pays all of the cost from YOUR lands and the Moon transforms.
// Every external endpoint is mocked (Scryfall and friends: aborted, the card data is local) and any unmatched request to those hosts is aborted. Needs playwright and a static server on :8800.
const { chromium } = require('playwright');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1360, height: 1000 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { const s = JSON.parse(localStorage.getItem('isf_sound') || '{}'); if (s.bg == null) { s.bg = false; localStorage.setItem('isf_sound', JSON.stringify(s)); } } catch (e) {} });
  const hit = [];
  await ctx.addInitScript(() => { try { const d = JSON.parse(localStorage.getItem('isf_display') || '{}'); if (d.payChoose == null) { d.payChoose = false; localStorage.setItem('isf_display', JSON.stringify(d)); } localStorage.setItem('isf_dice', '0'); } catch (e) {} });
    // Scryfall (card data, read-only GETs) is forwarded like every UI test does; any OTHER host (the issue endpoint, analytics, Google, ...) is aborted and counted: nothing is ever sent to it.
  await ctx.route(u => !/^(127\.0\.0\.1|localhost)$/.test(u.hostname), async route => {
    const r = route.request(), u = new URL(r.url());
    if (!/(^|\.)scryfall\.(com|io)$/.test(u.hostname)) { hit.push(r.url()); return route.abort(); }
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    try { const res = await fetch(r.url(), { method: r.method(), headers: { 'User-Agent': 'goldfish-calc-test/0.1', 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(r.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: r.method() === 'POST' ? r.postData() : undefined });
      route.fulfill({ status: res.status, headers: { ...cors, 'content-type': res.headers.get('content-type') || 'application/octet-stream' }, body: Buffer.from(await res.arrayBuffer()) }); } catch (e) { route.abort(); }
  });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/');
  await p.selectOption('#optFormat', '60', { force: true });
  await p.fill('#deckText', ['4 Nightmare Moon // Princess Luna', '4 Serra Angel', '30 Island', '22 Plains'].join('\n')); await p.click('#loadDeck');
  await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 90000 }); await p.waitForTimeout(800);
  const until = async (cond, arg, ms) => {
    const t0 = Date.now();
    while (Date.now() - t0 < (ms || 60000)) {
      const ask = await p.evaluate(() => { const g = window.__isfVersus.duel.game; return !g ? '' : g.choice ? 'choice' : g.phase === 'respond' ? 'respond' : g.phase === 'block' ? 'block' : ''; });
      if (ask === 'choice') await p.evaluate(() => { const b = document.querySelector('.ch-sheet .ch-auto'); if (b) b.click(); });
      else if (ask === 'respond') await p.evaluate(() => document.querySelector('#tab-duel .vs-pass').click());
      else if (ask === 'block') await p.evaluate(() => document.querySelector('#tab-duel .vs-block-go').click());
      if (await p.evaluate(cond, arg)) return true; await p.waitForTimeout(150);
    }
    throw new Error('timed out');
  };
  await p.click('[data-tab=duel]'); await p.selectOption('#tab-duel .vs-opp', ''); await p.click('#tab-duel .vs-new');
  await p.waitForFunction(() => { const g = window.__isfVersus.duel.game; return g && g.phase === 'mull'; }, null, { timeout: 60000 });
  await p.click('#tab-duel .vs-keep');
  await until(() => { const g = window.__isfVersus.duel.game; return g.phase === 'main' && g.games[g.human].activeTurn === true; });
  // the board: you have seven Islands; the opponent (seat 1) has Nightmare Moon and a Serra Angel
  const ids = await p.evaluate(() => { const G = window.Goldfish, gm = window.__isfVersus.duel.game, me = gm.games[gm.human], opp = gm.games[1 - gm.human];
    const card = n => me.deck.unique.find(c => c.name.startsWith(n));
    for (let i = 0; i < 7; i++) { const q = G.enterWithTriggers(me, { iid: me.nextIid++, card: card('Island') }, {}, []); q.sick = false; q.tapped = false; }
    const moon = G.enterWithTriggers(opp, { iid: opp.nextIid++, card: card('Nightmare Moon') }, {}, []), ang = G.enterWithTriggers(opp, { iid: opp.nextIid++, card: card('Serra Angel') }, {}, []);
    window.__isfVersus.redraw('duel'); return { moon: moon.iid, ang: ang.iid, opp: opp.pid, me: me.pid }; });
  await p.waitForTimeout(400);
  const sel = iid => `#tab-duel .vs-seat:not(.me) .mtg[data-iid="${iid}"]`;
  const cls = async iid => p.$eval(sel(iid), e => e.className).catch(() => 'missing');
  check('the opponent\'s Nightmare Moon glows as something you may activate (vs-anyone)', /vs-anyone/.test(await cls(ids.moon)), await cls(ids.moon));
  check('the opponent\'s Serra Angel (no Anypony ability) does not glow', !/vs-anyone/.test(await cls(ids.ang)), await cls(ids.ang));
  const state = () => p.evaluate(ids => { const gm = window.__isfVersus.duel.game, me = gm.games[gm.human], opp = gm.games[ids.opp], m = opp.battlefield.find(q => q.iid === ids.moon);
    return { tapped: me.battlefield.filter(q => q.card.name === 'Island' && q.tapped).length, moon: !!(m && m.transformed), moonName: m ? m.card.name : 'gone', oppTapped: opp.battlefield.filter(q => q.tapped).length }; }, ids);
  const s0 = await state();
  // a permanent with no such ability opens no sheet
  await p.click(sel(ids.ang), { force: true }); await p.waitForTimeout(500);
  check('tapping the Serra Angel opens no choice sheet', (await p.$$('.ch-sheet')).length === 0);
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  // the Moon: a sheet with exactly its one ability, and Cancel
  await p.click(sel(ids.moon), { force: true });
  await p.waitForSelector('.ch-sheet', { timeout: 10000 });
  const opts = await p.$$eval('.ch-sheet .ch-opt', bs => bs.map(x => x.textContent));
  const title = await p.$eval('.ch-sheet .ch-title', e => e.textContent).catch(() => '');
  check('tapping the Moon lists only its Anypony ability (' + opts.length + ' option: ' + opts.join(' | ').slice(0, 120) + ')', opts.length === 1 && /Activate Nightmare Moon/.test(opts[0]) && /anypony/i.test(title), title);
  check('the sheet has Cancel', (await p.$$('.ch-sheet .ch-none')).length === 1 && /Cancel/.test(await p.$eval('.ch-sheet .ch-none', e => e.textContent)));
  await p.click('.ch-sheet .ch-none'); await p.waitForTimeout(500);
  const s1 = await state();
  check('Cancel changes nothing: no Island tapped, the Moon is not transformed', JSON.stringify(s1) === JSON.stringify(s0) && s1.tapped === 0 && !s1.moon, JSON.stringify(s1));
  // choose it: you pay {6} from your own Islands, the Moon transforms
  await p.click(sel(ids.moon), { force: true });
  await p.waitForSelector('.ch-sheet .ch-opt', { timeout: 10000 });
  await p.click('.ch-sheet .ch-opt'); await p.click('.ch-sheet .ch-ok');
  await until(() => !window.__isfVersus.duel.game.choice && !window.__isfVersus.duel.game.acting, null, 30000).catch(() => {});
  await p.waitForTimeout(600);
  const s2 = await state();
  check('choosing it: six of YOUR Islands are tapped (' + s2.tapped + '), the opponent paid nothing (' + s2.oppTapped + '), the Moon is now ' + s2.moonName, s2.tapped === 6 && s2.oppTapped === 0 && (s2.moon || s2.moonName !== 'Nightmare Moon // Princess Luna'), JSON.stringify(s2));
  check('no page errors; nothing was sent to a non-Scryfall host (' + hit.length + ' aborted)', errs.length === 0 && hit.length === 0, errs.join(' | '));
  await b.close(); console.log(fail ? 'FAILED ' + fail : 'ALL PASSED ' + pass); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL  threw ' + (e.stack || e)); process.exit(1); });
