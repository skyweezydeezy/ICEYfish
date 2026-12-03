// R5-02: the menus for cards you may play from outside the hand. Practice: right-click an Adventure card in hand -> "Cast Stomp (adventure)" (then the card waits in exile and "Cast" casts the Giant).
// Duel (you play): the hand slot has the Adventure button; opening your graveyard in the viewer offers "Play land from your graveyard" for a land a permission lets you play (Serra Paragon).
const { chromium } = require('playwright');
const viewerPick = require('./viewer-pick.helper.js');
const UA = 'goldfish-calc-test/0.1';
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };

const deck = ["1 Serra Paragon *CMDR*", '1 Bonecrusher Giant', '1 Forest', '1 Sol Ring', '30 Mountain', '30 Plains', '36 Island'].join('\n');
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
  // ---- Practice
  await p.click('[data-tab=table]');
  await p.waitForFunction(() => window.__isf.game, null, { timeout: 30000 });
  await p.waitForTimeout(600);
  const gi = await p.evaluate(() => {
    const G = window.Goldfish, g = window.__isf.game, card = n => g.deck.unique.find(c => c.name === n);
    g.battlefield = []; g.hand = []; g.life = 40; g.activeTurn = true;
    for (let i = 0; i < 3; i++) { const q = G.enter(g, { iid: g.nextIid++, card: card('Mountain') }, {}); q.tapped = false; }
    const c = { iid: g.nextIid++, card: g.deck.unique.find(c => c.name.startsWith('Bonecrusher')) }; g.hand.push(c); G.touch(g); return c.iid;
  });
  await p.click('#zLibrary .card-back'); await p.waitForTimeout(500);
  let items = [];
  if (process.env.DBG) console.log('DBG', await p.evaluate(() => ({ hand: [...document.querySelectorAll('#zHand .mtg')].map(e => e.dataset.iid + ':' + e.getBoundingClientRect().width), g: window.__isf.game.hand.map(i => i.iid + i.card.name), tab: document.querySelector('.tab.active,[data-tab].on,[data-tab].active') && document.querySelector('.tab.active,[data-tab].on,[data-tab].active').dataset.tab })), gi);
  for (let k = 0; k < 4; k++) {
    await p.waitForSelector(`#zHand .mtg[data-iid="${gi}"]`, { timeout: 15000 });
    await rc(gi);
    if (await p.waitForSelector('#ctxMenu button', { state: 'visible', timeout: 3000 }).then(() => true, () => false)) break;
  }
  items = await p.$$eval('#ctxMenu button', bs => bs.map(x => x.textContent));
  check('Practice: the Adventure card offers "Cast Stomp (adventure)" with its cost', items.some(t => /Cast Stomp \(adventure\)/.test(t) && /\{1\}\{R\}/.test(t) && !/not now/.test(t)), items.join(' | '));
  await p.click('#ctxMenu button:has-text("Stomp")'); await p.waitForTimeout(800);
  for (let k = 0; k < 6; k++) { const x = await p.$('.ch-sheet .ch-auto'); if (!x) break; await x.evaluate(e => e.click()); await p.waitForTimeout(250); }
  const pr = await p.evaluate(iid => { const g = window.__isf.game, c = g.hand.find(i => i.iid === iid); return { waits: !!c && c.temp != null && c.permFrom === 'exile', yard: g.graveyard.map(i => i.card.name) }; }, gi);
  check('Practice: Stomp is cast, the card waits on an adventure (castable from exile), nothing is in the graveyard', pr.waits && !pr.yard.length, JSON.stringify(pr));
  await p.waitForTimeout(300);
  for (let k = 0; k < 4; k++) {
    await rc(gi);
    if (await p.waitForSelector('#ctxMenu button', { state: 'visible', timeout: 3000 }).then(() => true, () => false)) break;
  }
  items = await p.$$eval('#ctxMenu button', bs => bs.map(x => x.textContent));
  check('Practice: the waiting card offers Cast (the Giant) and no second Adventure', items.some(t => /Cast/.test(t) && !/Stomp/.test(t)) && !items.some(t => /Stomp/.test(t)), items.join(' | '));

  await p.keyboard.press('Escape'); await p.evaluate(() => { const b = document.querySelector('.ctx-backdrop.show'); if (b) b.click(); }); await p.waitForTimeout(300);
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
  const dw = await p.evaluate(() => {
    const G = window.Goldfish, gm = window.__isfVersus.duel.game, g = gm.games[0], card = n => g.deck.unique.find(c => c.name === n);
    g.battlefield = g.battlefield.filter(q => !q.asLand); g.hand = []; g.graveyard = []; g.life = 40;
    for (let i = 0; i < 6; i++) { const q = G.enter(g, { iid: g.nextIid++, card: card('Mountain') }, {}); q.tapped = false; }
    G.enter(g, { iid: g.nextIid++, card: card('Serra Paragon') }, {}).sick = false;
    const c = { iid: g.nextIid++, card: g.deck.unique.find(c => c.name.startsWith('Bonecrusher')) }; g.hand.push(c);
    const f = { iid: g.nextIid++, card: card('Forest') }; g.graveyard.push(f); g.landsPlayedThisTurn = 0;
    G.touch(g); window.__isfVersus.redraw('duel'); return { giant: c.iid, forest: f.iid };
  });
  await p.waitForTimeout(500); await noBanner();
  const btn = await p.$(`#tab-duel .vs-hand .vs-adv[data-iid="${dw.giant}"]`);
  check('Duel: the hand slot of the Adventure card has the "Stomp (adventure)" button', !!btn, btn ? await btn.textContent() : 'none');
  // your graveyard opens in the viewer; the land card has "Play land from your graveyard"
  await p.click('#tab-duel .vs-seat.me .vs-pile.grave'); await p.waitForSelector('#lightbox.show', { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(500);
  const acts = await p.$$eval('#lightbox .lb-act', bs => bs.map(x => x.textContent.trim()));
  check('Duel: your graveyard land has "Play land from your graveyard" in the viewer', acts.some(t => /Play land from your graveyard/.test(t) && !/main phase|already/.test(t)), acts.join(' | '));
  const lands0 = await p.evaluate(() => window.__isfVersus.duel.game.games[0].battlefield.filter(q => q.card.name === 'Forest').length);
  await p.click('#lightbox .lb-act:has-text("Play land from your graveyard")').catch(() => {});
  await p.waitForFunction(n => window.__isfVersus.duel.game.games[0].battlefield.filter(q => q.card.name === 'Forest').length > n, lands0, { timeout: 8000 }).catch(() => {});
  const lands1 = await p.evaluate(() => { const g = window.__isfVersus.duel.game.games[0]; return { f: g.battlefield.filter(q => q.card.name === 'Forest').length, yard: g.graveyard.map(i => i.card.name) }; });
  check('Duel: choosing it plays the Forest from the graveyard (it leaves the graveyard)', lands1.f === lands0 + 1 && !lands1.yard.includes('Forest'), JSON.stringify(lands1));
  await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(300);
  if (btn) { await p.evaluate(iid => { const e = document.querySelector(`#tab-duel .vs-hand .vs-adv[data-iid="${iid}"]`); if (e) e.click(); }, dw.giant); }
  for (let k = 0; k < 8; k++) { const x = await p.$('.ch-sheet .ch-auto'); if (!x) break; await x.evaluate(e => e.click()); await p.waitForTimeout(250); }
  await p.waitForTimeout(600);
  const dg = await p.evaluate(iid => { const g = window.__isfVersus.duel.game.games[0], c = g.hand.find(i => i.iid === iid); return { waits: !!c && c.temp != null && c.permFrom === 'exile', yard: g.graveyard.map(i => i.card.name) }; }, dw.giant);
  check('Duel: the Adventure button casts Stomp; the Giant waits in exile (still castable from the hand row)', dg.waits && !dg.yard.includes('Bonecrusher Giant // Stomp'), JSON.stringify(dg));
  const can = await p.evaluate(iid => { const e = document.querySelector(`#tab-duel .vs-hand .vs-card[data-iid="${iid}"]`); return e ? e.className : 'not in hand row'; }, dw.giant);
  check('Duel: the card waiting on an adventure is in the hand row and glows (castable)', /can/.test(can), can);
  check('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
