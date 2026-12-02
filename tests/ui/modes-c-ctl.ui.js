// Browser test (MODES-C): a CONTROLLED TURN between two people on two devices (Mindslaver / Emrakul). Alex's next turn control belongs to Sam:
// Sam is asked which of Alex's creatures attack (ctlAttack) on Sam's device, and Alex's creatures hit Sam, who is then asked for the blocks on
// his own device; both devices must end in the same game (the same fingerprint) with the blocks Sam chose. Needs playwright, the :8800 server
// and Scryfall.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const mockBroker = require('../fixtures/mock-broker');
const UA = 'goldfish-calc-test/0.1';
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const deckA = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8');
const deckB = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'veyran.txt'), 'utf8');
const BASE = 'http://127.0.0.1:8800/';
const wait = (p, fn, arg, ms) => p.waitForFunction(fn, arg, { timeout: ms || 30000, polling: 200 });
const tap = async (p, sel, ms) => { await wait(p, s => { const e = document.querySelector(s); return !!e && !e.disabled && e.getClientRects().length > 0; }, sel, ms || 30000); await p.evaluate(s => document.querySelector(s).click(), sel); };

(async () => {
  const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const errs = [], broker = mockBroker();
  const device = async (label, text) => {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 950 }, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { const d = JSON.parse(localStorage.getItem('isf_display') || '{}'); if (d.payChoose == null) { d.payChoose = false; localStorage.setItem('isf_display', JSON.stringify(d)); } } catch (e) {} });          // T-099: the pay sheet is on by default; these tests answer other questions, so the setting is off
    await ctx.addInitScript(() => { try { localStorage.setItem('isf_sound', JSON.stringify({ bg: false, sfx: false, music: false })); } catch (e) {} });
    await ctx.routeWebSocket(/broker\.(hivemq\.com|emqx\.io)/, ws => broker.attach(ws, label));
    await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
      const r = route.request(), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      try { const res = await fetch(r.url(), { method: r.method(), headers: { 'User-Agent': UA, 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(r.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: r.method() === 'POST' ? r.postData() : undefined });
        route.fulfill({ status: res.status, headers: { ...cors, 'content-type': res.headers.get('content-type') || 'application/octet-stream' }, body: Buffer.from(await res.arrayBuffer()) }); } catch (e) { route.abort(); }
    });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(label + ': ' + e.message));
    await p.goto(BASE);
    await p.evaluate(t => { document.querySelector('#deckText').value = t; document.querySelector('#loadDeck').click(); }, text);
    await wait(p, () => window.__isf && window.__isf.deck, null, 120000);
    await p.evaluate(() => { const R = window.__isfRemote; R.ice = []; R.address = 'wifi-1'; if (window.Dice) window.Dice.rollInto = null; });
    await tap(p, '[data-tab=duel]');
    return p;
  };
  const [A, B] = await Promise.all([device('A', deckA), device('B', deckB)]);
  await A.fill('#tab-duel .rm-name', 'Alex'); await B.fill('#tab-duel .rm-name', 'Sam');
  await A.check('#tab-duel .rm-tick'); await B.check('#tab-duel .rm-tick');
  await Promise.all([A, B].map(p => wait(p, () => document.querySelectorAll('#tab-duel .rm-peerlist li').length === 1, null, 30000)));
  await tap(A, '#tab-duel .rm-ask'); await wait(B, () => !!document.querySelector('#tab-duel .rm-yes'), null, 20000); await tap(B, '#tab-duel .rm-yes');
  await Promise.all([A, B].map(p => wait(p, () => { const g = window.__isfVersus.duel.game; return g && g.remote != null && g.phase === 'mull' && window.__isfRemote.connected(); }, null, 40000)));
  await tap(A, '#tab-duel .vs-keep'); await tap(B, '#tab-duel .vs-keep');
  const st = p => p.evaluate(() => { const g = window.__isfVersus.duel.game; return { owner: g.match.order[g.idx].pid, me: g.human, phase: g.phase, acting: g.acting, busy: g.busy, choice: !!g.choice, fp: window.__isfRemote.fp(g.games) }; });
  const drive = p => p.evaluate(() => { const g = window.__isfVersus.duel.game; if (g.choice) { const x = document.querySelector('.ch-sheet .ch-ok:not([disabled])') || document.querySelector('.ch-sheet .ch-none'); if (x) x.click(); } else if (g.phase === 'respond' && g.respond && g.respond.seat === g.human) { const x = document.querySelector('#tab-duel .vs-pass'); if (x) x.click(); } });
  let o;
  for (let i = 0; i < 200; i++) { await Promise.all([A, B].map(drive)); const [x, y] = [await st(A), await st(B)]; if (x.phase === 'main' && y.phase === 'main' && !x.acting && !y.acting && !x.busy && !y.busy && x.owner === y.owner) { o = x; break; } await A.waitForTimeout(200); }
  const A2 = o.owner === o.me ? A : B, B2 = A2 === A ? B : A, aSeat = (await st(A2)).me, bSeat = (await st(B2)).me;
  const setup = (p, seat, list) => p.evaluate(([s, l]) => { const G = window.Goldfish, g = window.__isfVersus.duel.game.games[s]; g.battlefield = g.battlefield.filter(x => !G.isCreaturePerm(x));
    for (const [name, pw, th, must] of l) { G.createTokens(g, { type: 'token', n: 1, creature: true, p: pw, t: th, name, keywords: [] }, 1, [], null); const t = g.battlefield[g.battlefield.length - 1]; t.sick = false; if (must) t.card.a.mustAttack = true; } }, [seat, list]);
  // A2 (the active player) will have its NEXT turn... no: B2's next turn is controlled by A2. A2 owns a Wall (blocker); B2 owns a Bear that attacks A2.
  // The controller of B2's turn is A2, so A2 chooses the attackers and, as the defender, the blocks.
  for (const p of [A, B]) {
    await setup(p, aSeat, [['Wall', 0, 5]]); await setup(p, bSeat, [['Bear', 3, 3, true]]);          // attacks each combat if able: the controller cannot hold it back
    await p.evaluate(([a, b]) => { const g = window.__isfVersus.duel.game.games; g[b].slaveNext = true; g[b].slaveBy = g[a]; window.__isfVersus.redraw('duel'); }, [aSeat, bSeat]);
  }
  const lifeOf = (p, seat) => p.evaluate(s => window.__isfVersus.duel.game.games[s].life, seat);
  const l0 = await lifeOf(A2, aSeat);
  await tap(A2, '#tab-duel .vs-end');
  // drive both devices: A2 answers the ctlAttack sheet (choose the Bear) and then declares NO block
  let asked = null, blockSeen = false;
  for (let i = 0; i < 150; i++) {
    const [x, y] = [await st(A), await st(B)];
    const info = await A2.evaluate(() => { const g = window.__isfVersus.duel.game; return { what: g.choice && g.choice.what, kind: g.choice && g.choice.kind, seat: g.choice && g.choice.seat, phase: g.phase, block: !!g.block }; });
    const infoB = await B2.evaluate(() => { const g = window.__isfVersus.duel.game; return { what: g.choice && g.choice.what, kind: g.choice && g.choice.kind, phase: g.phase }; });
    if (info.what === 'ctlAttack' && !asked) { asked = { onA2: true, seat: info.seat, aSeat, bSeat, onB2: !!infoB.what }; await A2.evaluate(() => { const ok = document.querySelector('.ch-sheet .ch-ok:not([disabled])'); if (ok) ok.click(); }); }
    else if (info.block) { blockSeen = true; await A2.evaluate(() => document.querySelectorAll('#tab-duel .vs-blk').forEach(s => { s.value = ''; s.dispatchEvent(new Event('change', { bubbles: true })); })); await tap(A2, '#tab-duel .vs-block-go'); }          // no block, although the autopilot would block with the Wall
    else if (info.kind && info.what !== 'ctlAttack') await A2.evaluate(() => { const x = document.querySelector('.ch-sheet .ch-ok:not([disabled])') || document.querySelector('.ch-sheet .ch-none'); if (x) x.click(); });
    if (infoB.kind && infoB.what !== 'ctlAttack') await B2.evaluate(() => { const x = document.querySelector('.ch-sheet .ch-ok:not([disabled])') || document.querySelector('.ch-sheet .ch-none'); if (x) x.click(); });
    if (!x.acting && !y.acting && !x.busy && !y.busy && x.phase === 'main' && y.phase === 'main' && x.owner === aSeat && asked && (blockSeen || i > 100)) break;
    await A.waitForTimeout(250);
  }
  check('the attacker sheet (ctlAttack) of a controlled turn is shown on the CONTROLLER\'s device (Alex, whose turn it is not), not on the controlled player\'s', !!asked && asked.seat === aSeat && !asked.onB2, JSON.stringify(asked));
  check('the controller, defending, is asked for the blocks on his own device', blockSeen);
  let same = false;
  for (let i = 0; i < 60 && !same; i++) { const [x, y] = [await st(A), await st(B)]; same = !x.acting && !x.busy && !y.acting && !y.busy && x.fp === y.fp; if (!same) await A.waitForTimeout(200); }
  check('both devices are the same game after the controlled turn', same, JSON.stringify([await st(A), await st(B)].map(x => x.fp)));
  const [la, lb] = [await lifeOf(A, aSeat), await lifeOf(B, aSeat)];
  check('the blocks the controller chose (none) were played on both devices: the Bear dealt 3 to Alex on each', la === l0 - 3 && lb === l0 - 3, l0 + ' -> ' + la + ' / ' + lb);
  check('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log(`\n${pass} passed, ${fail + 1} failed`); process.exit(1); });
