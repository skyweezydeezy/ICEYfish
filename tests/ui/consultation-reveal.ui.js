// T-150: Demonic Consultation shown one card at a time (card-effects.js). Needs playwright and a static server on :8800 (no internet).
// CONSULT_SHOTS=dir writes screenshots (desktop, phone portrait, phone landscape).
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const shots = process.env.CONSULT_SHOTS; if (shots) fs.mkdirSync(shots, { recursive: true });
const phone = (w, h) => ({ ...devices['iPhone 13'], viewport: { width: w, height: h }, screen: { width: w, height: h }, deviceScaleFactor: 2 });
// the engine's own events for a consultation naming Triskelion: six exiled, two more revealed and exiled, the find
const mk = (n, i) => ({ card: { uid: 'x' + n, id: 'x' + n, name: n, mana_cost: '', type_line: 'Card' }, iid: i });
const EVENTS = () => {
  const ex = ['Island', 'Swamp', 'Island', 'Sol Ring', 'Swamp', 'Island'].map((n, i) => ({ type: 'consult', phase: 'exile', inst: mk(n, 10 + i), n: i + 1, text: 'exiles ' + n }));
  const rv = ['Mountain', 'Plains'].map((n, i) => ({ type: 'consult', phase: 'reveal', inst: mk(n, 20 + i), n: 7 + i, text: `reveals ${n}, exiled` }));
  return [{ type: 'consult', phase: 'name', name: 'Triskelion', text: 'Demonic Consultation names Triskelion' }, ...ex, ...rv, { type: 'consult', phase: 'find', inst: mk('Triskelion', 30), n: 9, text: 'reveals Triskelion: finds it and puts it into hand' }];
};
const SIZES = [['desktop', { viewport: { width: 1280, height: 800 } }], ['phone portrait', phone(390, 844)], ['phone landscape', phone(844, 390)]];
(async () => {
  const b = await chromium.launch();
  for (const [name, dev] of SIZES) {
    const ctx = await b.newContext({ ...dev, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { localStorage.setItem('isf_sound', JSON.stringify({ bg: false, music: false })); localStorage.setItem('isf_autosave', '0'); localStorage.setItem('isf_focus', 'on'); } catch (e) {} });
    await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), r => r.abort());
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://127.0.0.1:8800/'); await p.waitForTimeout(500);
    const snap = () => p.evaluate(() => { const b = document.querySelector('.fx-consult'); if (!b) return null; const r = b.getBoundingClientRect();
      return { chip: (b.querySelector('.fx-consult-chip') || {}).textContent, cards: b.querySelectorAll('.fx-consult-stage .mtg').length, name: ((b.querySelector('.fx-consult-stage .mtg') || {}).textContent || ''), count: (b.querySelector('.fx-consult-count') || {}).textContent, found: !!b.querySelector('.fx-found'), l: r.left, t: r.top, r: r.right, bt: r.bottom, ev: getComputedStyle(b).pointerEvents }; });
    await p.evaluate(ev => __isfFx.events(ev, { mode: 'duel' }), EVENTS());
    await p.waitForTimeout(500);
    const first = await snap();
    check(`${name}: a chip names the card that was named, before any card is shown`, !!first && first.chip === 'Naming: Triskelion', first && first.chip);
    // watch it play: never more than one card on the stage, the exile count ticks up, ends on the find
    const seen = []; let maxCards = 0;
    for (let i = 0; i < 120; i++) { const s = await snap(); if (!s) break; maxCards = Math.max(maxCards, s.cards); if (s.cards && !seen.length || (s.cards && s.name !== seen[seen.length - 1].name)) seen.push(s); await p.waitForTimeout(100); }
    const names = seen.map(s => s.name.replace(/\s+/g, ' ').trim());
    check(`${name}: one card at a time`, maxCards === 1, maxCards);
    check(`${name}: the cards come in order, ending on the named card`, names.length >= 8 && /Triskelion/.test(names[names.length - 1]) && /Island/.test(names[0]), names.join(' > '));
    check(`${name}: the exile count ticks up`, seen.some(s => s.count === 'Exiled: 3') && seen.some(s => /^Exiled: 8/.test(s.count)), seen.map(s => s.count).join(' | '));
    check(`${name}: the named card is highlighted when it lands`, seen.length && seen[seen.length - 1].found === true);
    check(`${name}: it is gone afterwards and never took a click`, !(await snap()) && seen.every(s => s.ev === 'none'));
    const rev = await p.evaluate(() => __isfFx.revealed.map(r => r.phase + ':' + r.name));
    check(`${name}: the steps are recorded (name, 8 cards, find)`, rev.length >= 10 && rev[0] === 'name:Triskelion' && rev[rev.length - 1] === 'find:Triskelion', rev.join());
    // it fits on this screen
    await p.evaluate(ev => __isfFx.events(ev, { mode: 'duel' }), EVENTS()); await p.waitForTimeout(900);
    const fit = await snap(); const W = dev.viewport.width, H = dev.viewport.height;
    check(`${name}: the reveal fits the screen`, !!fit && fit.l >= 0 && fit.r <= W && fit.t >= 0 && fit.bt <= H, fit && [fit.l | 0, fit.t | 0, fit.r | 0, fit.bt | 0, W, H].join(','));
    if (shots) await p.screenshot({ path: path.join(shots, name.replace(/ /g, '-') + '.png') });
    await p.waitForTimeout(9000);
    // skipped while a replay is fast-forwarded
    await p.evaluate(ev => { __isfFx.revealed.length = 0; __isfFx.events(ev, { mode: 'duel', skip: true }); }, EVENTS()); await p.waitForTimeout(300);
    check(`${name}: skipped while a game runs at full speed`, !(await snap()) && (await p.evaluate(() => __isfFx.revealed.length)) === 0);
    check(`${name}: no page errors`, errs.length === 0, errs.join(' | '));
    await ctx.close();
  }
  // animations off: the device asks for reduced motion
  const rctx = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block', reducedMotion: 'reduce' });
  await rctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), r => r.abort());
  const rp = await rctx.newPage(); await rp.goto('http://127.0.0.1:8800/'); await rp.waitForTimeout(500);
  await rp.evaluate(ev => __isfFx.events(ev, { mode: 'duel' }), EVENTS()); await rp.waitForTimeout(400);
  check('reduced motion: no reveal is played', !(await rp.$('.fx-consult')) && (await rp.evaluate(() => __isfFx.revealed.length)) === 0);
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
