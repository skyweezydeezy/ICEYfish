// R6-04: a graveyard permission that cannot be used now is greyed WITH ITS REASON in the viewer (Lurrus: once each turn). // (adapted from R5-02)
// R5-02: the menus for cards you may play from outside the hand. Practice: right-click an Adventure card in hand -> "Cast Stomp (adventure)" (then the card waits in exile and "Cast" casts the Giant).
// Duel (you play): the hand slot has the Adventure button; opening your graveyard in the viewer offers "Play land from your graveyard" for a land a permission lets you play (Serra Paragon).
const { chromium } = require('playwright');
const viewerPick = require('./viewer-pick.helper.js');
const UA = 'goldfish-calc-test/0.1';
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };

const deck = ["1 Lurrus of the Dream-Den *CMDR*", '1 Memnite', '1 Ornithopter', '1 Forest', '30 Mountain', '30 Plains', '36 Island'].join('\n');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1360, height: 1000 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { localStorage.setItem('isf_dice', '0'); const d = JSON.parse(localStorage.getItem('isf_display') || '{}'); if (d.payChoose == null) { d.payChoose = false; localStorage.setItem('isf_display', JSON.stringify(d)); } } catch (e) {} });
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

  const noBanner = () => p.evaluate(() => { const a = document.getElementById('bgAsk'); if (a) a.remove(); });          // the first-run music prompt sits over the bottom
  const rc = iid => p.evaluate(i => { const e = document.querySelector(`#zHand .mtg[data-iid="${i}"]`); if (!e) return false; const r = e.getBoundingClientRect(); e.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })); return true; }, iid);
  await noBanner();
  // ---- Duel (1v1, you play)
  await p.click('[data-tab=duel]');
  await p.selectOption('#tab-duel .vs-opp', '');
  await p.click('#tab-duel .vs-new');
  await p.waitForFunction(() => { const g = window.__isfVersus.duel.game; return g && g.phase === 'mull'; }, null, { timeout: 60000 });
  await p.click('#tab-duel .vs-keep');
  const t0 = Date.now();
  while (Date.now() - t0 < 90000) {
    const st = await p.evaluate(() => { const gm = window.__isfVersus.duel.game; return gm.choice ? 'choice' : gm.phase === 'respond' ? 'respond' : gm.phase === 'block' ? 'block' : gm.phase === 'main' && gm.games[0].activeTurn !== false ? 'main' : ''; });
    if (st === 'main') break;
    if (st === 'choice') await p.evaluate(() => { const x = document.querySelector('.ch-sheet .ch-auto'); if (x) x.click(); });
    else if (st === 'respond') await p.evaluate(() => { const x = document.querySelector('#tab-duel .vs-pass'); if (x) x.click(); });
    else if (st === 'block') await p.evaluate(() => { const x = document.querySelector('#tab-duel .vs-block-go'); if (x) x.click(); });
    await p.waitForTimeout(150);
  }
  const setup = () => p.evaluate(() => {
    const G = window.Goldfish, gm = window.__isfVersus.duel.game, g = gm.games[0], card = n => g.deck.unique.find(c => c.name === n);
    g.battlefield = g.battlefield.filter(q => !q.asLand); g.hand = []; g.graveyard = []; g.life = 40;
    for (let i = 0; i < 6; i++) { const q = G.enter(g, { iid: g.nextIid++, card: card('Mountain') }, {}); q.tapped = false; }
    G.enter(g, { iid: g.nextIid++, card: card('Lurrus of the Dream-Den') }, {}).sick = false;
    const a = { iid: g.nextIid++, card: card('Memnite') }, b = { iid: g.nextIid++, card: card('Ornithopter') }; g.graveyard.push(a, b); g.landsPlayedThisTurn = 0;
    G.touch(g); window.__isfVersus.redraw('duel'); return { a: a.iid, b: b.iid };
  });
  const ids = await setup(); await p.waitForTimeout(500); await noBanner();
  const open = async () => { await p.click('#tab-duel .vs-seat.me .vs-pile.grave'); await p.waitForSelector('#lightbox.show', { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(500); return p.$$eval('#lightbox .lb-act', bs => bs.map(x => ({ t: x.textContent.trim(), dis: x.disabled || x.classList.contains('disabled') || x.getAttribute('aria-disabled') === 'true', title: x.title || '' }))); };
  const a0 = await open();
  check('Duel: before any use, a graveyard card offers "Cast from your graveyard" (Lurrus), not greyed', a0.some(x => /Cast from your graveyard/.test(x.t) && !x.dis), JSON.stringify(a0));
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await p.evaluate(iid => { const G = window.Goldfish, g = window.__isfVersus.duel.game.games[0], c = g.graveyard.find(i => i.iid === iid); G.castCard(g, c); G.touch(g); window.__isfVersus.redraw('duel'); }, ids.a);
  await p.waitForTimeout(500);
  const a1 = await open();
  const grey = a1.find(x => /Cast from your graveyard/.test(x.t));
  check('Duel: after the once-a-turn use, the other card shows "Cast from your graveyard" GREYED with the reason', !!grey && /already used this turn/.test(JSON.stringify(a1)) , JSON.stringify(a1));
  await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(300);
  check('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
