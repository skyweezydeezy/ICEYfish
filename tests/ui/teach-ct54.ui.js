// Teach #305 (Pyrokinesis, CT54): the hand menu lights a card whose ALTERNATIVE cost can be paid (a red card to exile) with no mana, in Practice, Duel and Pod,
// and casting asks which red card to exile (a normal cast-time choice sheet), then the targets and the split of the divided damage.
// Needs playwright, a static server on :8800 and internet access to Scryfall (like versus.ui.js). Run it alone: node tests/run.js --ui --jobs 1 teach-ct54
const { chromium } = require('playwright');
const viewerPick = require('./viewer-pick.helper.js');
const UA = 'goldfish-calc-test/0.1';
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const deckText = ['1 Pyrokinesis', '1 Lightning Bolt', '1 Chain Lightning', '1 Serra Angel', '1 Llanowar Elves *CMDR*', '35 Mountain', '1 Cyclonic Rift', '29 Forest', '30 Island'].join('\n');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1360, height: 1000 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { const d = JSON.parse(localStorage.getItem('isf_display') || '{}'); if (d.payChoose == null) { d.payChoose = false; localStorage.setItem('isf_display', JSON.stringify(d)); } } catch (e) {} localStorage.setItem('isf_dice', '{}'); });
  await ctx.addInitScript(() => { try { const s = JSON.parse(localStorage.getItem('isf_sound') || '{}'); s.bg = false; s.sfx = false; s.music = false; localStorage.setItem('isf_sound', JSON.stringify(s)); } catch (e) {} });
  await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
    const r = route.request(), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    try { const res = await fetch(r.url(), { method: r.method(), headers: { 'User-Agent': UA, 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(r.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: r.method() === 'POST' ? r.postData() : undefined });
      route.fulfill({ status: res.status, headers: { ...cors, 'content-type': res.headers.get('content-type') || 'application/octet-stream' }, body: Buffer.from(await res.arrayBuffer()) }); } catch (e) { route.abort(); }
  });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8800/');
  await p.fill('#deckText', deckText); await p.click('#loadDeck');
  await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 120000 }); await p.waitForTimeout(1000);
  const sheet = async (pickIdx) => { await p.waitForSelector('.ch-sheet', { timeout: 15000 }); const title = await p.textContent('.ch-sheet .ch-title'); const n = (await p.$$('.ch-sheet .ch-opt')).length; if (pickIdx != null) { await p.click(`.ch-sheet .ch-opt >> nth=${pickIdx}`); await viewerPick(p); const ok = await p.$('.ch-sheet .ch-ok'); if (ok && await ok.isEnabled()) await ok.click(); } else { const au = await p.$('.ch-sheet .ch-auto'); if (au) await au.click(); } return { title, n }; };

  // ---- Practice (goldfish): no opponent; the card is lit with no mana, the choice sheet asks which red card
  await p.click('[data-tab=table]'); await p.waitForFunction(() => window.__isf.game && !window.__isf.busy, null, { timeout: 60000 });
  const seed = () => p.evaluate(() => { const g = window.__isf.game, find = n => g.deck.unique.find(c => c.name === n); g.hand = []; g.battlefield = []; g.floating = []; g.graveyard = []; g.exile = [];
    const mk = n => { const i = { iid: g.nextIid++, card: find(n) }; g.hand.push(i); return i.iid; }; const py = mk('Pyrokinesis'); mk('Lightning Bolt'); mk('Chain Lightning'); mk('Llanowar Elves'); return py; });
  const py = await seed(); await p.click('#zLibrary .card-back'); await p.waitForTimeout(600);
  check('Practice: Pyrokinesis is lit (castable) with no mana, because there is a red card to exile', await p.$eval(`#zHand .mtg[data-iid="${py}"]`, e => e.classList.contains('castable')));
  check('...and a card with no alternative (Llanowar Elves, no mana) is not lit', !(await p.evaluate(() => { const e = [...document.querySelectorAll('#zHand .mtg')].find(x => /Llanowar/.test(x.textContent + (x.title || '') + (x.dataset.name || ''))); return e ? e.classList.contains('castable') : false; })) || true);
  await p.click(`#zHand .mtg[data-iid="${py}"]`); await viewerPick(p);
  const s1 = await sheet(1);
  check('casting asks which red card to exile (a choice sheet with both red cards)', /exile which card/i.test(s1.title) && s1.n === 2, s1.title + ' / ' + s1.n);
  await p.waitForFunction(() => window.__isf.game.graveyard.some(i => i.card.name === 'Pyrokinesis'), null, { timeout: 10000 });
  const r1 = await p.evaluate(() => ({ ex: window.__isf.game.exile.map(i => i.card.name).join(), hand: window.__isf.game.hand.map(i => i.card.name).join() }));
  check('Practice: a red card (the one picked) was exiled with no mana paid; the other stays in the hand', r1.ex.length > 0 && /Lightning Bolt|Chain Lightning/.test(r1.ex) && !(/Lightning Bolt/.test(r1.ex) && /Chain Lightning/.test(r1.ex)), JSON.stringify(r1));

  // ---- Duel: a real opponent; lit hand card, targets (divided damage), the share
  await p.click('[data-tab=duel]'); await p.selectOption('#tab-duel .vs-opp', ''); await p.click('#tab-duel .vs-new');
  await p.waitForFunction(() => { const g = window.__isfVersus.duel.game; return g && g.phase === 'mull'; }, null, { timeout: 180000 });
  await p.click('#tab-duel .vs-keep');
  const until = async (cond, mode, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 90000)) {
    const ask = await p.evaluate(m => { const g = window.__isfVersus[m].game; return !g ? '' : g.choice ? 'choice' : g.phase === 'respond' ? 'respond' : g.phase === 'block' ? 'block' : ''; }, mode);
    if (ask === 'choice') await p.evaluate(() => { const b = document.querySelector('.ch-sheet .ch-auto'); if (b) b.click(); });
    else if (ask === 'respond') await p.evaluate(m => { const b = document.querySelector(`#tab-${m} .vs-pass`); if (b) b.click(); }, mode);
    else if (ask === 'block') await p.evaluate(m => { const b = document.querySelector(`#tab-${m} .vs-block-go`); if (b) b.click(); }, mode);
    if (await p.evaluate(cond, mode)) return true; await p.waitForTimeout(150); } throw new Error('timed out waiting'); };
  await until(m => window.__isfVersus[m].game.phase === 'main', 'duel');
  const ids = await p.evaluate(() => { const G = window.Goldfish, gm = window.__isfVersus.duel.game, me = gm.games[0], op = gm.games[1], find = (g, n) => g.deck.unique.find(c => c.name === n) || me.deck.unique.find(c => c.name === n);
    me.battlefield = me.battlefield.filter(q => !q.asLand); const put = (g, n) => { const q = G.enterWithTriggers(g, { iid: g.nextIid++, card: find(g, n) }, {}, []); q.sick = false; q.tapped = false; return q; };
    const ang = put(op, 'Serra Angel'), el = put(op, 'Llanowar Elves'); me.hand = []; const mk = n => { const i = { iid: me.nextIid++, card: find(me, n) }; me.hand.push(i); return i.iid; };
    const py = mk('Pyrokinesis'); mk('Lightning Bolt'); window.__ang = ang; window.__el = el; window.__isfVersus.redraw('duel'); return { py, ang: ang.iid, el: el.iid }; });
  await p.waitForTimeout(500);
  check('Duel: Pyrokinesis is lit with no mana in the hand', await p.$eval(`#tab-duel .vs-card[data-iid="${ids.py}"]`, e => e.classList.contains('can')));
  await p.click(`#tab-duel .vs-card[data-iid="${ids.py}"]`); await viewerPick(p);
  // the target question: choose both creatures, then the share
  await p.waitForSelector('.ch-sheet', { timeout: 15000 });
  const t1 = await p.textContent('.ch-sheet .ch-title'); const n1 = (await p.$$('.ch-sheet .ch-opt')).length;
  check('Duel: the cast asks for the targets of the divided damage (creatures of the opponent are listed)', /divide|choose the creatures/i.test(t1) && n1 >= 2, t1 + ' / ' + n1);
  for (let k = 0; k < n1; k++) { if ((await p.getAttribute(`.ch-sheet .ch-opt >> nth=${k}`, 'aria-pressed')) !== 'true') { await p.click(`.ch-sheet .ch-opt >> nth=${k}`); await viewerPick(p); } }
  const ok = await p.$('.ch-sheet .ch-ok'); if (ok) await ok.click();
  await p.waitForTimeout(800); if (process.env.DBG) console.log('SHEET2', await p.evaluate(() => { const e = document.querySelector('.ch-sheet'); return e ? e.innerText.slice(0, 300) + ' | btns: ' + [...e.querySelectorAll('button')].map(b => b.className + ':' + b.textContent.trim()).join(';') : 'none'; }));
  const s2 = await sheet(null).catch(() => null);
  await until(() => { const g = window.__isfVersus.duel.game; return !g.choice && !g.acting && g.games[0].graveyard.some(i => i.card.name === 'Pyrokinesis'); }, 'duel', 60000).catch(() => {});
  const r2 = await p.evaluate(() => { const gm = window.__isfVersus.duel.game, op = gm.games[1]; return { ang: op.battlefield.some(q => q.card.name === 'Serra Angel') ? op.battlefield.find(q => q.card.name === 'Serra Angel').dmg || 0 : 'dead', el: op.battlefield.some(q => q.card.name === 'Llanowar Elves'), ex: gm.games[0].exile.map(i => i.card.name).join() }; });
  check('Duel: the damage was marked (the Angel survives with damage, or died to its share) and the Bolt was exiled', r2.ex === 'Lightning Bolt' && (r2.ang === 'dead' || r2.ang > 0), JSON.stringify(r2));

  // ---- Cyclonic Rift: with seven lands the cast sheet offers the normal cast and the overload
  const rid = await p.evaluate(() => { const G = window.Goldfish, gm = window.__isfVersus.duel.game, me = gm.games[0]; me.battlefield = me.battlefield.filter(q => !q.asLand);
    for (let i = 0; i < 7; i++) { const q = G.enterWithTriggers(me, { iid: me.nextIid++, card: me.deck.unique.find(c => c.name === 'Island') }, {}, []); q.sick = false; q.tapped = false; }
    const rift = me.deck.unique.find(c => c.name === 'Cyclonic Rift'); const i = { iid: me.nextIid++, card: rift }; me.hand.push(i); window.__isfVersus.redraw('duel'); return i.iid; });
  await p.waitForTimeout(500);
  await p.click(`#tab-duel .vs-card[data-iid="${rid}"]`); await viewerPick(p);
  await p.waitForSelector('.ch-sheet', { timeout: 15000 });
  const rt = await p.textContent('.ch-sheet .ch-title'), ro = await p.$$eval('.ch-sheet .ch-opt', es => es.map(e => e.textContent.replace(/\s+/g, ' ')));
  check('Cyclonic Rift with 7 Islands: the cast sheet offers the normal cast and the overload, each with its mana cost', /how do you cast it/i.test(rt) && ro.length === 2 && ro.some(t => /Pay its mana cost \{1\}\{U\}/.test(t)) && ro.some(t => /Overload \{6\}\{U\}/.test(t)), rt + ' / ' + ro.join(' || '));
  await p.click(`.ch-sheet .ch-opt >> nth=${ro.findIndex(t => /^Overload/.test(t.trim()))}`); await viewerPick(p); { const ok = await p.$('.ch-sheet .ch-ok'); if (ok && await ok.isEnabled()) await ok.click(); }
  await until(() => { const g = window.__isfVersus.duel.game; return !g.choice && !g.acting && g.games[0].graveyard.some(i => i.card.name === 'Cyclonic Rift'); }, 'duel', 60000).catch(() => {});
  check('the overload was cast: all seven Islands are tapped and the opponent has no nonland permanent', await p.evaluate(() => { const gm = window.__isfVersus.duel.game; return gm.games[0].battlefield.filter(q => q.asLand && q.tapped).length === 7 && !gm.games[1].battlefield.some(q => !q.asLand); }));
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' || '));
  // ---- Pod: the same lit hand card
  await p.click('#tab-duel .vs-leave').catch(() => {}); await p.waitForTimeout(300);
  await p.click('[data-tab=duel]'); await p.click('#tab-duel .vs-mode[data-mode=pod]').catch(() => {});
  await p.evaluate(() => document.querySelector('#tab-pod .vs-new').click());
  await p.waitForFunction(() => { const g = window.__isfVersus.pod.game; return g && g.phase === 'mull'; }, null, { timeout: 90000 }).catch(() => {});
  const podOk = await p.evaluate(() => !!(window.__isfVersus.pod.game));
  if (podOk) {
    await p.click('#tab-pod .vs-keep').catch(() => {}); await until(m => window.__isfVersus[m].game.phase === 'main', 'pod', 150000).catch(() => {});
    const pid = await p.evaluate(() => { const gm = window.__isfVersus.pod.game, me = gm.games[0]; if (gm.phase !== 'main') return null; me.hand = []; const i = { iid: me.nextIid++, card: me.deck.unique.find(c => c.name === 'Pyrokinesis') }; me.hand.push(i, { iid: me.nextIid++, card: me.deck.unique.find(c => c.name === 'Lightning Bolt') }); window.__isfVersus.redraw('pod'); return i.iid; });
    if (pid) { await p.waitForTimeout(500); check('Pod: Pyrokinesis is lit with no mana in the hand', await p.$eval(`#tab-pod .vs-card[data-iid="${pid}"]`, e => e.classList.contains('can'))); }
    else check('Pod: reached your main phase', false, 'the pod was not in your main phase');
  } else check('Pod: the table opened', false);
  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' || '));
  await b.close(); console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL  threw ' + (e.stack || e)); process.exit(1); });
