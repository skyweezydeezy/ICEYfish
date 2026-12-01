// Owner bug: "There is no check for Eminence from the command zone in duel. Edgar Markov does not produce vampires unless he's on the battlefield."
// The real Duel tab, Blood Bank (Edgar Markov) as your deck: a Vampire cast from the hand makes a 1/1 Vampire token while Edgar is still in the command zone.
// Needs playwright, a static server on :8800 and internet access to Scryfall (like versus.ui.js).
const { chromium } = require('playwright');
const viewerPick = require('./viewer-pick.helper.js');
const fs = require('fs'), path = require('path');
const UA = 'goldfish-calc-test/0.1';
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const deckText = fs.readFileSync(path.join(__dirname, '..', '..', 'goldfish', 'static', 'decks', 'blood-bank.txt'), 'utf8');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1360, height: 1000 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { const d = JSON.parse(localStorage.getItem('isf_display') || '{}'); if (d.payChoose == null) { d.payChoose = false; localStorage.setItem('isf_display', JSON.stringify(d)); } } catch (e) {} localStorage.setItem('isf_dice', '0'); });
  await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
    const r = route.request(); const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    try { const res = await fetch(r.url(), { method: r.method(), headers: { 'User-Agent': UA, 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(r.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: r.method() === 'POST' ? r.postData() : undefined });
      route.fulfill({ status: res.status, headers: { ...cors, 'content-type': res.headers.get('content-type') || 'application/octet-stream' }, body: Buffer.from(await res.arrayBuffer()) }); } catch (e) { route.abort(); }
  });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/');
  await p.fill('#deckText', deckText); await p.click('#loadDeck');
  await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 90000 }); await p.waitForTimeout(1000);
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
  check('your Edgar Markov starts in the command zone', await p.evaluate(() => window.__isfVersus.duel.game.games[0].command.map(i => i.card.name).join() === 'Edgar Markov'));
  await p.click('#tab-duel .vs-keep');
  await until(() => window.__isfVersus.duel.game.phase === 'main');
  // seed: eight Swamps on the table and a Vampire in hand (the deal is random), then play it through the real card click
  const VAMP = process.env.VAMP || 'Bloodghast';
  await p.evaluate(v => { const G = window.Goldfish, gm = window.__isfVersus.duel.game, me = gm.games[0];
    const sw = me.deck.unique.find(c => c.name === 'Swamp'), vc = me.deck.unique.find(c => c.name === v);
    for (let i = 0; i < 8; i++) { const q = G.enterWithTriggers(me, { iid: me.nextIid++, card: sw }, {}, []); q.sick = false; q.tapped = false; }
    me.hand = me.hand.filter(i => !i.card.a.isLand).slice(0, 0); me.hand.push({ iid: me.nextIid++, card: vc }); window.__vi = me.nextIid - 1; window.__isfVersus.redraw('duel'); }, VAMP);
  const t0 = await p.evaluate(() => window.__isfVersus.duel.game.games[0].battlefield.filter(q => q.token).length);
  await p.evaluate(() => document.querySelector('#tab-duel .vs-card[data-iid="' + window.__vi + '"]').click()); await viewerPick(p);
  await until(() => { const g = window.__isfVersus.duel.game; return !g.choice && !g.acting && g.games[0].graveyard.concat(g.games[0].battlefield).some(x => x.iid === window.__vi); }, null, 30000).catch(() => {});
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => { const g = window.__isfVersus.duel.game.games[0]; return { tokens: g.battlefield.filter(q => q.token && q.card.name === 'Vampire').length, cmd: g.command.map(i => i.card.name).join(), cast: g.battlefield.some(x => x.iid === window.__vi) || g.graveyard.some(x => x.iid === window.__vi), log: [...document.querySelectorAll('#tab-duel .vs-log .vs-line')].slice(-4).map(l => l.textContent).join(' | ') }; });
  check('the Vampire spell was cast from the hand', r.cast, JSON.stringify(r));
  check('Edgar is still in the command zone', r.cmd === 'Edgar Markov', r.cmd);
  check('Eminence made a 1/1 Vampire token (table + log)', r.tokens === t0 + 1, r.tokens + ' tokens; ' + r.log.slice(0, 200));
  check('the Duel log shows the Eminence', /Edgar Markov's Eminence triggers from the command zone/.test(await p.$eval('#tab-duel .vs-log', e => e.textContent)));
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close(); console.log(fail ? 'FAILED ' + fail : 'ALL PASSED ' + pass); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL  threw ' + (e.stack || e)); process.exit(1); });
