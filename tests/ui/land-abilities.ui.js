// LAND-1 (the user: "War Room ... I have tried to use that skill and it does not work"): a land's activated ability is reachable by a person in the
// browser. Practice: right-click War Room, "Pay 4 life: draw a card" (Atraxa: four colors) draws a card and pays the life. Duel: War Room glows
// as usable, clicking it opens its ability, and choosing it draws a card and pays the life (before, lands could not be clicked for abilities at all).
const { chromium } = require('playwright');
const viewerPick = require('./viewer-pick.helper.js');
const UA = 'goldfish-calc-test/0.1';
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const deck = ["1 Atraxa, Praetors' Voice *CMDR*", '1 War Room', '1 Mutavault', '1 Rishadan Port', '1 Sol Ring', '30 Forest', '30 Plains', '35 Island'].join('\n');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1360, height: 1000 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { localStorage.setItem('isf_dice', '0'); const d = JSON.parse(localStorage.getItem('isf_display') || '{}'); if (d.payChoose == null) { d.payChoose = false; localStorage.setItem('isf_display', JSON.stringify(d)); } const s = JSON.parse(localStorage.getItem('isf_sound') || '{}'); if (s.bg == null) { s.bg = false; localStorage.setItem('isf_sound', JSON.stringify(s)); } } catch (e) {} });
  await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
    const r = route.request(), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    try { const res = await fetch(r.url(), { method: r.method(), headers: { 'User-Agent': UA, 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(r.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: r.method() === 'POST' ? r.postData() : undefined });
      route.fulfill({ status: res.status, headers: { ...cors, 'content-type': res.headers.get('content-type') || 'application/octet-stream' }, body: Buffer.from(await res.arrayBuffer()) }); } catch (e) { route.abort(); }
  });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/');
  await p.fill('#deckText', deck);
  await p.click('#loadDeck');
  await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 90000 });

  // ---- Practice (the single-player table)
  await p.click('[data-tab=table]');
  await p.waitForFunction(() => window.__isf.game, null, { timeout: 30000 });
  await p.waitForTimeout(600);
  const wr = await p.evaluate(() => {
    const G = window.Goldfish, g = window.__isf.game, card = n => g.deck.unique.find(c => c.name === n);
    g.battlefield = []; g.life = 40;
    for (let i = 0; i < 3; i++) { const q = G.enter(g, { iid: g.nextIid++, card: card('Forest') }, {}); q.tapped = false; }
    const w = G.enter(g, { iid: g.nextIid++, card: card('War Room') }, {}); w.tapped = false; G.touch(g); return w.iid;
  });
  await p.click('#zLibrary .card-back'); await p.waitForTimeout(500);          // the table redraws
  let items = [];
  for (let k = 0; k < 4; k++) {
    await p.waitForSelector(`.table .mtg[data-iid="${wr}"]`, { timeout: 15000 });
    await p.click(`.table .mtg[data-iid="${wr}"]`, { button: 'right' }).catch(() => {});
    if (await p.waitForSelector('#ctxMenu button', { state: 'visible', timeout: 3000 }).then(() => true, () => false)) break;
  }
  items = await p.$$eval('#ctxMenu button', bs => bs.map(x => x.textContent));
  const it = items.find(t => /draw a card/.test(t));
  check('Practice: War Room\'s menu offers "Pay 4 life: draw a card" for {3}, {T}', !!it && /Pay 4 life/.test(it) && /\{3\}, \{T\}/.test(it) && !/not now/.test(it), items.join(' | '));
  const before = await p.evaluate(() => ({ hand: window.__isf.game.hand.length, life: window.__isf.game.life }));
  await p.click('#ctxMenu button:has-text("draw a card")');
  await p.waitForFunction(h => window.__isf.game.hand.length !== h, before.hand, { timeout: 10000 }).catch(() => {}); await p.waitForTimeout(300);
  const after = await p.evaluate(() => { const g = window.__isf.game; return { hand: g.hand.length, life: g.life, tapped: g.battlefield.filter(q => q.tapped).length }; });
  check('Practice: using it draws a card, pays 4 life, taps War Room and three lands', after.hand === before.hand + 1 && after.life === before.life - 4 && after.tapped === 4, JSON.stringify({ before, after }));

  // ---- Duel (1v1, you play): the land glows as usable and opens its ability on a click
  await p.click('[data-tab=duel]');
  await p.selectOption('#tab-duel .vs-opp', '');
  await p.click('#tab-duel .vs-new');
  await p.waitForFunction(() => { const g = window.__isfVersus.duel.game; return g && g.phase === 'mull'; }, null, { timeout: 60000 });
  await p.click('#tab-duel .vs-keep');
  const t0 = Date.now();
  while (Date.now() - t0 < 90000) {          // to your main phase: take the autopilot's pick on every question, pass on other turns, confirm blocks
    const st = await p.evaluate(() => { const gm = window.__isfVersus.duel.game; return gm.choice ? 'choice' : gm.phase === 'respond' ? 'respond' : gm.phase === 'block' ? 'block' : gm.phase === 'main' && gm.games[0].activeTurn !== false ? 'main' : ''; });
    if (st === 'main') break;
    if (st === 'choice') await p.evaluate(() => { const x = document.querySelector('.ch-sheet .ch-auto'); if (x) x.click(); });
    else if (st === 'respond') await p.evaluate(() => { const x = document.querySelector('#tab-duel .vs-pass'); if (x) x.click(); });
    else if (st === 'block') await p.evaluate(() => { const x = document.querySelector('#tab-duel .vs-block-go'); if (x) x.click(); });
    await p.waitForTimeout(150);
  }
  const dw = await p.evaluate(() => {
    const G = window.Goldfish, gm = window.__isfVersus.duel.game, g = gm.games[0], card = n => g.deck.unique.find(c => c.name === n);
    g.battlefield = g.battlefield.filter(q => !q.asLand); g.life = 40;
    for (let i = 0; i < 3; i++) { const q = G.enter(g, { iid: g.nextIid++, card: card('Island') }, {}); q.tapped = false; }
    const w = G.enter(g, { iid: g.nextIid++, card: card('War Room') }, {}); w.tapped = false; G.touch(g); window.__isfVersus.redraw('duel'); return w.iid;
  });
  await p.waitForTimeout(500);
  const glow = await p.evaluate(iid => { const e = document.querySelector(`#tab-duel .vs-seat.me .mtg[data-iid="${iid}"]`); return e ? e.className : 'not drawn'; }, dw);
  check('Duel: War Room glows as usable (vs-act)', /vs-act/.test(glow), glow);
  const d0 = await p.evaluate(() => { const g = window.__isfVersus.duel.game.games[0]; return { hand: g.hand.length, life: g.life }; });
  const el = await p.$(`#tab-duel .vs-seat.me .mtg.vs-act[data-iid="${dw}"]`);          // T-134: the card opens in the viewer; its ability is the viewer's button
  if (el) { await el.click(); await p.waitForSelector('#lightbox.show .lb-act', { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(450); await p.click('#lightbox .lb-act:has-text("Use its ability")').catch(() => {}); }
  const sheet = await p.waitForSelector('.ch-sheet.ability .ch-opt', { timeout: 8000 }).then(() => true, () => false);
  const opts = sheet ? await p.$$eval('.ch-sheet .ch-opt', bs => bs.map(x => x.textContent)) : [];
  check('Duel: clicking it opens its ability: "Pay 4 life: draw a card"', opts.some(t => /Pay 4 life: draw a card/.test(t)), opts.join(' | '));
  if (sheet) { await p.click('.ch-sheet .ch-opt:has-text("draw a card")'); await viewerPick(p); await p.click('.ch-sheet .ch-ok').catch(() => {}); }
  await p.waitForFunction(h => window.__isfVersus.duel.game.games[0].hand.length !== h, d0.hand, { timeout: 10000 }).catch(() => {});
  const d1 = await p.evaluate(() => { const g = window.__isfVersus.duel.game.games[0]; return { hand: g.hand.length, life: g.life }; });
  check('Duel: choosing it draws a card and pays 4 life', d1.hand === d0.hand + 1 && d1.life === d0.life - 4, JSON.stringify({ d0, d1 }));
  check('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
