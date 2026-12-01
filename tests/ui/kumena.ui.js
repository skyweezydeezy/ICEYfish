// Owner bug: "kumena needs to choose what gets tapped with his abilities". The real Duel tab, Tap Water (Kumena, Tyrant of Orazca) as your deck, Kumena and four Merfolk on the table:
// "Tap three untapped Merfolk you control: Draw a card" asks WHICH three (a choice sheet listing every untapped Merfolk), and exactly the ones chosen are tapped.
// Needs playwright, a static server on :8800 and internet access to Scryfall (like versus.ui.js).
const { chromium } = require('playwright');
const viewerPick = require('./viewer-pick.helper.js');
const fs = require('fs'), path = require('path');
const UA = 'goldfish-calc-test/0.1';
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const deckText = fs.readFileSync(path.join(__dirname, '..', '..', 'goldfish', 'static', 'decks', 'tap-water.txt'), 'utf8');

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
  await p.click('#tab-duel .vs-keep');
  await until(() => window.__isfVersus.duel.game.phase === 'main');
  // seed: Kumena and four Merfolk (Merfolk Looter x4 stand in; one more Merfolk is tapped, and a Serra-like non-Merfolk is there too) on the table
  const seed = await p.evaluate(() => { const G = window.Goldfish, gm = window.__isfVersus.duel.game, me = gm.games[gm.human];
    const find = n => { const c = me.deck.unique.find(x => x.name === n) || me.deck.commander; return c; };
    const kc = (me.command.concat(me.hand)).map(i => i.card).find(c => c.name === 'Kumena, Tyrant of Orazca') || me.deck.unique.find(c => c.name === 'Kumena, Tyrant of Orazca');
    const put = c => { const q = G.enterWithTriggers(me, { iid: me.nextIid++, card: c }, {}, []); q.sick = false; q.tapped = false; q.enteredTurn = 1; return q; };
    me.command = me.command.filter(i => i.card.name !== 'Kumena, Tyrant of Orazca'); me.hand = me.hand.filter(i => i.card.name !== 'Kumena, Tyrant of Orazca');
    const k = put(kc); const mer = me.deck.unique.filter(c => c.a && c.a.isCreature && /Merfolk/.test(c.type_line || '') && c.name !== kc.name).slice(0, 3);
    const ms = mer.map(c => put(c)); const other = me.deck.unique.find(c => c.a && c.a.isCreature && !/Merfolk/.test(c.type_line || '') && !/Changeling/i.test(c.oracle_text || '')); const o = other ? put(other) : null;
    window.__k = k.iid; window.__ms = ms.map(q => q.iid); window.__o = o && o.iid; window.__handN = me.hand.length; window.__isfVersus.redraw('duel');
    return { k: k.iid, ms: ms.map(q => q.card.name), o: o && o.card.name }; });
  check('setup: Kumena and three more Merfolk are on the table', seed.ms.length >= 2, JSON.stringify(seed));
  const state = () => p.evaluate(() => { const me = window.__isfVersus.duel.game.games[window.__isfVersus.duel.game.human]; const by = i => me.battlefield.find(q => q.iid === i); return { k: !!(by(window.__k) || {}).tapped, ms: window.__ms.map(i => !!by(i).tapped), hand: me.hand.length }; });
  const s0 = await state();
  const kEl = await p.waitForSelector(`#tab-duel .vs-seat.me .mtg.vs-act[data-iid="${await p.evaluate(() => window.__k)}"]`, { timeout: 8000 }).catch(() => null);
  check("Kumena glows (he has abilities you can use)", !!kEl);
  if (kEl) {
    await kEl.click(); await p.waitForSelector('#lightbox.show .lb-act', { timeout: 5000 }); await p.waitForTimeout(450); await p.click('#lightbox .lb-act:has-text("Use its ability")');
    await p.waitForSelector('.ch-sheet.ability', { timeout: 8000 });
    const abil = await p.evaluate(() => [...document.querySelectorAll('.ch-sheet .ch-opt')].map(o => o.textContent.replace(/\s+/g, ' ').trim().slice(0, 60)));
    check('the abilities sheet lists the three abilities', abil.length >= 3 && abil.some(t => /Draw a card/i.test(t)), abil.join(' | '));
    const di = abil.findIndex(t => /Draw a card/i.test(t)); await p.evaluate(i => document.querySelectorAll('.ch-sheet .ch-opt')[i].click(), di); await viewerPick(p); await p.evaluate(() => document.querySelector('.ch-sheet .ch-ok').click());
    await p.waitForSelector('.ch-sheet:not(.ability)', { timeout: 8000 }).catch(() => {});
    const sheet = await p.evaluate(() => { const s = document.querySelector('.ch-sheet'); return s ? { title: (s.querySelector('h3, .ch-title') || s).textContent.slice(0, 90), opts: [...s.querySelectorAll('.ch-opt')].map(o => o.title.split(' (')[0] || o.textContent.trim().slice(0, 40)), n: s.querySelectorAll('.ch-opt').length } : null; });
    check('a choice sheet asks which Merfolk to tap, and lists every untapped Merfolk (Kumena too)', !!sheet && /which Merfolk to tap/i.test(sheet.title) && sheet.n === 1 + seed.ms.length, JSON.stringify(sheet));
    check('the non-Merfolk is not offered', !!sheet && !sheet.opts.some(t => seed.o && t.indexOf(seed.o) === 0 && !seed.ms.includes(seed.o)), seed.o);
    // choose the last two Merfolk and Kumena (the defaults are the weakest first)
    const names = await p.evaluate(() => [...document.querySelectorAll('.ch-sheet .ch-opt')].map(o => (o.title || o.textContent).split(' (')[0].trim()));
    const want = [0, names.length - 1, names.length - 2];
    const deflt = await p.evaluate(() => [...document.querySelectorAll('.ch-sheet .ch-opt')].map(o => o.classList.contains('sel')));
    for (let i = 0; i < names.length; i++) if (deflt[i] !== want.includes(i)) { await p.evaluate(j => document.querySelectorAll('.ch-sheet .ch-opt')[j].click(), i); await viewerPick(p); }
        const picked = await p.evaluate(() => [...document.querySelectorAll('.ch-sheet .ch-opt.sel')].length);
    await viewerPick(p); await p.evaluate(() => document.querySelector('.ch-sheet .ch-ok').click()); await p.waitForFunction(() => !document.querySelector('.ch-sheet'), null, { timeout: 10000 }); await p.waitForTimeout(900);
    const s1 = await state();
    const tappedN = (s1.k ? 1 : 0) + s1.ms.filter(Boolean).length;
    check('exactly three Merfolk are tapped', tappedN === 3, JSON.stringify(s1));
    check('the ones chosen are the ones tapped: Kumena, the first and third Merfolk, and not the second (the default was the first three)', s1.k === true && s1.ms[0] === true && s1.ms[1] === false && s1.ms[2] === true && picked === 3, JSON.stringify(s1) + ' picked ' + picked);
    check('the ability resolved: a card was drawn', s1.hand === s0.hand + 1, s0.hand + ' -> ' + s1.hand);
  }
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close(); console.log(fail ? 'FAILED ' + fail : 'ALL PASSED ' + pass); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL  threw ' + (e.stack || e)); process.exit(1); });
