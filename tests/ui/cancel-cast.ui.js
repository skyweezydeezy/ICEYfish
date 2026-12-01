// Cancel a cast: the choose-X sheet of Hangarback Walker (Duel tab and Practice tab) has a Cancel button, reachable on a 390x844 phone and a
// 1280x800 desktop; Cancel (and Escape on the desktop) closes the sheet and leaves the card in the hand, the mana untapped; casting again works.
// Needs playwright, a static server on :8800 and internet access to Scryfall (like versus.ui.js).
const { chromium } = require('playwright');
const viewerPick = require('./viewer-pick.helper.js');
const fs = require('fs'), path = require('path');
const UA = 'goldfish-calc-test/0.1', SHOT = process.env.CANCEL_SHOTS;
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const deckText = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8').replace('1 Arcane Signet', '1 Hangarback Walker');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { const d = JSON.parse(localStorage.getItem('isf_display') || '{}'); if (d.payChoose == null) { d.payChoose = false; localStorage.setItem('isf_display', JSON.stringify(d)); } } catch (e) {} localStorage.setItem('isf_dice', '0'); });
  await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
    const r = route.request(); const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    try { const res = await fetch(r.url(), { method: r.method(), headers: { 'User-Agent': UA, 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(r.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: r.method() === 'POST' ? r.postData() : undefined });
      route.fulfill({ status: res.status, headers: { ...cors, 'content-type': res.headers.get('content-type') || 'application/octet-stream' }, body: Buffer.from(await res.arrayBuffer()) }); } catch (e) { route.abort(); }
  });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/');
  await p.fill('#deckText', deckText); await p.click('#loadDeck');
  await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 120000 }).catch(async e => { console.log("DECK LOAD", errs, await p.evaluate(() => document.querySelector("#loadStatus, #status, .status") ? document.body.innerText.slice(0, 600) : document.body.innerText.slice(0, 600))); throw e; }); await p.waitForTimeout(1000);
  const SIZES = [['phone', 390, 844], ['desktop', 1280, 800]];
  // the sheet's Cancel is visible and inside the screen
  const noBanner = () => p.evaluate(() => { const a = document.getElementById('bgAsk'); if (a) a.remove(); });          // the first-run music prompt sits over the bottom of a phone
  const cancelInfo = () => p.evaluate(() => { const s = document.querySelector('.ch-sheet'), c = s && s.querySelector('.ch-cancel'); if (!c) return null; const r = c.getBoundingClientRect(), ok = s.querySelector('.ch-ok').getBoundingClientRect();
    return { label: c.getAttribute('aria-label'), text: c.textContent, inside: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && r.width > 0, sameRow: Math.abs(r.top - ok.top) < 4, h: Math.round(r.height), okH: Math.round(ok.height), title: s.querySelector('.ch-title').textContent }; });

  // ---------- Duel ----------
  await p.click('[data-tab=duel]'); await p.selectOption('#tab-duel .vs-opp', ''); await p.click('#tab-duel .vs-new');
  await p.waitForFunction(() => { const g = window.__isfVersus.duel.game; return g && g.phase === 'mull'; }, null, { timeout: 60000 });
  await p.click('#tab-duel .vs-keep');
  await p.waitForFunction(() => window.__isfVersus.duel.game.phase === 'main', null, { timeout: 60000 });
  const arrangeDuel = () => p.evaluate(() => { const G = window.Goldfish, gm = window.__isfVersus.duel.game, me = gm.games[0];
    if (!me.battlefield.some(q => q.asLand)) { const land = me.deck.unique.find(c => /Basic Land/.test(c.type_line || '')); for (let i = 0; i < 6; i++) { const q = G.enterWithTriggers(me, { iid: me.nextIid++, card: land }, {}, []); q.sick = false; q.tapped = false; } }
    me.hand = me.hand.slice(0, 0); const hw = { iid: me.nextIid++, card: me.deck.unique.find(c => c.name === 'Hangarback Walker') }; me.hand.push(hw); window.__hw = hw.iid; window.__isfVersus.redraw('duel'); });
  const duelState = () => p.evaluate(() => { const me = window.__isfVersus.duel.game.games[0]; return { hand: me.hand.map(i => i.iid).join(), tapped: me.battlefield.filter(q => q.tapped).length, bf: me.battlefield.length, gy: me.graveyard.length, life: me.life, sc: me.spellsCast || 0, asking: !!window.__isfVersus.duel.game.choice, acting: window.__isfVersus.duel.game.acting }; });
  const clickCard = async () => { await p.evaluate(() => document.querySelector('#tab-duel .vs-card[data-iid="' + window.__hw + '"]').click()); await viewerPick(p); await p.waitForSelector('.ch-sheet', { timeout: 15000 }); await noBanner(); };
  await arrangeDuel(); const before = await duelState();
  for (const [name, w, h] of SIZES) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(300);
    await clickCard();
    const ci = await cancelInfo();
    check(`Duel ${name}: the choose-X sheet is up ("${ci && ci.title}")`, !!ci && /choose X/i.test(ci.title));
    check(`Duel ${name}: Cancel is there, visible on screen, next to the primary button, same size`, !!ci && ci.text === 'Cancel' && ci.inside && ci.sameRow && ci.h === ci.okH, JSON.stringify(ci));
    check(`Duel ${name}: its accessible label names the card`, !!ci && ci.label === 'Cancel casting Hangarback Walker');
    check(`Duel ${name}: "Let the autopilot decide" is still there`, !!(await p.$('.ch-sheet .ch-auto')));
    if (SHOT && name === 'phone') await p.screenshot({ path: path.join(SHOT, 'choose-x-duel-phone.jpg'), type: 'jpeg', quality: 60 });
    if (name === 'desktop') await p.keyboard.press('Escape'); else await p.click('.ch-sheet .ch-cancel');
    await p.waitForFunction(() => !document.querySelector('.ch-sheet') && !window.__isfVersus.duel.game.acting, null, { timeout: 10000 });
    const after = await duelState();
    check(`Duel ${name}: ${name === 'desktop' ? 'Escape' : 'Cancel'} closes the sheet; the card is still in the hand, nothing tapped, no spell counted`, JSON.stringify(after) === JSON.stringify(before), JSON.stringify(before) + ' / ' + JSON.stringify(after));
    check(`Duel ${name}: the card can be clicked again (you still have priority)`, await p.evaluate(() => !!document.querySelector('#tab-duel .vs-card[data-iid="' + window.__hw + '"]')));
  }
  // casting afterwards works
  await clickCard(); await p.click('.ch-sheet .ch-ok');
  for (let k = 0; k < 40; k++) { const st = await p.evaluate(() => { const g = window.__isfVersus.duel.game; return g.choice ? 'ask:' + g.choice.kind : g.acting ? 'acting' : g.games[0].battlefield.some(q => q.card.name === 'Hangarback Walker') ? 'done' : 'idle'; }); if (st === 'done') break; if (/^ask/.test(st)) await p.evaluate(() => { const b = document.querySelector('.ch-sheet .ch-auto, .ch-sheet .ch-none'); if (b) b.click(); }); await p.waitForTimeout(250); }
  check('Duel: after cancelling, casting Hangarback Walker for real works (it is on the battlefield)', await p.evaluate(() => window.__isfVersus.duel.game.games[0].battlefield.some(q => q.card.name === 'Hangarback Walker')));

  // ---------- Practice ----------
  await p.setViewportSize({ width: 1280, height: 800 });
  await p.click('[data-tab=table]'); await p.waitForFunction(() => window.__isf.game && !window.__isf.busy, null, { timeout: 60000 });
  const arrangeP = () => p.evaluate(() => { const G = window.Goldfish, g = window.__isf.game, find = n => g.deck.unique.find(c => c.name === n);
    g.hand = []; g.battlefield = []; g.floating = []; for (let i = 0; i < 6; i++) { const q = G.enterWithTriggers(g, { iid: g.nextIid++, card: g.deck.unique.find(c => /Basic Land/.test(c.type_line || '')) }, {}, []); q.sick = false; q.tapped = false; q.enteredTurn = 0; }
    const sp = { iid: g.nextIid++, card: find('Hangarback Walker') }; g.hand.push(sp); return sp.iid; });
  const pState = () => p.evaluate(() => { const g = window.__isf.game; return { hand: g.hand.map(i => i.iid).join(), tapped: g.battlefield.filter(q => q.tapped).length, bf: g.battlefield.length, gy: g.graveyard.length, life: g.life, sc: g.spellsCast || 0 }; });
  let drew = false;
  const pcast = async iid => { if (!drew) { drew = true; await p.click('#zLibrary .card-back'); await p.waitForTimeout(400); } await p.click(`#zHand .mtg[data-iid="${iid}"]`, { modifiers: ['Control'] }); await p.waitForSelector('.ch-sheet', { timeout: 15000 }); await noBanner(); };
  let iid = await arrangeP(); await p.click('#zLibrary .card-back'); drew = true; await p.waitForTimeout(500); const pb = await pState();
  for (const [name, w, h] of SIZES) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(300);
    await pcast(iid);
    const ci = await cancelInfo();
    check(`Practice ${name}: the choose-X sheet has Cancel, visible, same row and size as the primary button`, !!ci && /choose X/i.test(ci.title) && ci.text === 'Cancel' && ci.inside && ci.sameRow && ci.h === ci.okH && ci.label === 'Cancel casting Hangarback Walker', JSON.stringify(ci));
    if (SHOT && name === 'phone') await p.screenshot({ path: path.join(SHOT, 'choose-x-practice-phone.jpg'), type: 'jpeg', quality: 60 });
    if (name === 'desktop') await p.keyboard.press('Escape'); else await p.click('.ch-sheet .ch-cancel');
    await p.waitForFunction(() => !document.querySelector('.ch-sheet') && !window.__isf.busy, null, { timeout: 10000 });
    check(`Practice ${name}: ${name === 'desktop' ? 'Escape' : 'Cancel'} closes the sheet; the card is still in the hand, mana untapped, state as before`, JSON.stringify(await pState()) === JSON.stringify(pb), JSON.stringify(await pState()));
  }
  await pcast(iid); await p.click('.ch-sheet .ch-ok');
  await p.waitForFunction(() => window.__isf.game.battlefield.some(q => q.card.name === 'Hangarback Walker'), null, { timeout: 15000 }).catch(() => {});
  check('Practice: after cancelling, casting Hangarback Walker for real works', await p.evaluate(() => window.__isf.game.battlefield.some(q => q.card.name === 'Hangarback Walker')));
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' || '));
  await b.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL  threw ' + (e.stack || e)); process.exit(1); });
