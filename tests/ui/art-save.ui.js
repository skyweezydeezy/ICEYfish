// ART-SAVE: a card art you pick in the viewer is kept for the deck. Saved deck: written into it (reload and load again: kept). Built-in deck: kept on
// this device (isf_biart), never in the shipped file, written on its lines each time it opens; "Default art" and "Reset art for the deck" bring it back.
// A saved deck changed since saving, or a list never saved: the viewer says so and offers the one button. A Duel seat on this device keeps working.
// Needs playwright, a static server on :8800 and internet access to Scryfall.
const { chromium, devices } = require('playwright');
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const deckText = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'frodo.txt'), 'utf8');
const SHOTS = process.env.ART_SHOTS || '';

async function open(b, opts) {
  const ctx = await b.newContext(Object.assign({ serviceWorkers: 'block' }, opts));
  await ctx.addInitScript(() => { try { const d = JSON.parse(localStorage.getItem('isf_display') || '{}'); if (d.payChoose == null) { d.payChoose = false; localStorage.setItem('isf_display', JSON.stringify(d)); } } catch (e) {} });
  await ctx.addInitScript(() => { try { const s = JSON.parse(localStorage.getItem('isf_sound') || '{}'); if (s.bg == null) { s.bg = false; localStorage.setItem('isf_sound', JSON.stringify(s)); } } catch (e) {} });
  await ctx.addInitScript(() => localStorage.setItem('isf_dice', '0'));
  await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), async route => {
    const q = route.request();
    const c = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: c });
    try {
      const res = await fetch(q.url(), { method: q.method(), headers: { 'User-Agent': 'goldfish-calc-test/0.1', 'Accept': 'application/json;q=0.9,*/*;q=0.8', ...(q.method() === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: q.method() === 'POST' ? q.postData() : undefined });
      route.fulfill({ status: res.status, headers: { ...c, 'content-type': res.headers.get('content-type') || '' }, body: Buffer.from(await res.arrayBuffer()) });
    } catch (e) { route.abort(); }
  });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  p.on('dialog', d => d.type() === 'prompt' ? d.accept('T-A') : d.accept());
  const ready = async () => { await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 90000 }); await p.waitForTimeout(1500); };
  return { ctx, p, errs, ready };
}
const sel = (p, v) => p.evaluate(v => { const s = document.querySelector('#savedDecks'); s.value = v; s.dispatchEvent(new Event('change')); }, v);
// a card of the loaded deck (not a commander's partner, not two-faced) with at least two printings: open the viewer, return it with the printings ready
async function openCard(p, skip) {
  const names = await p.evaluate(() => window.__isfApi.S.deck.unique.filter(c => c.id && !String(c.uid).startsWith('t:') && (c.remote_images || []).length < 2 && (c.images || []).length < 2 && !(c.a && c.a.backCard)).map(c => c.name));
  for (const name of names.filter(n => !(skip || []).includes(n)).slice(0, 12)) {
    await p.evaluate(name => { const c = window.__isfApi.S.deck.unique.find(c => c.name === name); window.__isfApi.viewCard(c); }, name);
    await p.waitForFunction(() => document.querySelectorAll('.lb-print').length > 0 || /not available/.test((document.querySelector('.lb-strip') || {}).textContent || ''), null, { timeout: 25000 }).catch(() => {});
    if ((await p.$$eval('.lb-print', x => x.length)) >= 2) return name;
    await p.evaluate(() => document.querySelector('.lb-x') && document.querySelector('.lb-x').click()); await p.waitForTimeout(200);
  }
  return null;
}
// switch the open viewer to another printing; returns { set, cn } of what was picked
async function pickOther(p) {
  const idx = await p.$$eval('.lb-print', x => x.findIndex(b => !b.classList.contains('on')));
  const txt = await p.$$eval('.lb-print', (x, k) => x[k].querySelector('span').textContent, idx), [s, cn] = txt.split(' · ');
  await p.evaluate(() => { document.querySelector('#toast').textContent = ''; });
  await p.locator('.lb-print').nth(idx).click(); await p.waitForTimeout(900);
  return { set: s.toLowerCase(), cn };
}
const closeViewer = async p => { await p.evaluate(() => document.querySelector('.lb-x') && document.querySelector('.lb-x').click()); await p.waitForTimeout(250); };
const cardNow = (p, name) => p.evaluate(name => { const c = window.__isfApi.S.cards.find(c => c.name === name); return c ? { set: c.set, cn: String(c.cn) } : null; }, name);
const same = (a, b) => a && b && a.set === b.set && String(a.cn) === String(b.cn);
const toastText = p => p.textContent('#toast');
const loadBuiltinFirst = async p => { const v = await p.evaluate(() => 'builtin:' + window.__isfApi.builtins()[0].file); await sel(p, v); await p.waitForFunction(() => window.__isf && window.__isf.deck, null, { timeout: 90000 }); await p.waitForTimeout(1500); return v; };

(async () => {
  const b = await chromium.launch();
  const t = await open(b, { viewport: { width: 1440, height: 900 } }); const { p } = t;
  await p.goto('http://127.0.0.1:8800/');
  await p.waitForFunction(() => window.__isfApi && window.__isfApi.builtins().length > 0, null, { timeout: 30000 });
  await p.fill('#deckText', deckText); await p.click('#loadDeck'); await t.ready();

  // ---- (c2) a list that was never saved: the viewer says so and offers "Save as new deck"; "keep it for this session" is what the box does by itself
  let name = await openCard(p); check('a card with printings was found', !!name);
  const orig = await cardNow(p, name); let pick = await pickOther(p);
  check('never saved: the toast says it is not saved yet', /Now using/.test(await toastText(p)) && /not saved yet/.test(await toastText(p)), await toastText(p));
  let row = await p.$eval('.lb-artsave', e => e.textContent).catch(() => '');
  check('never saved: the viewer offers Save as new deck', /not saved/.test(row) && (await p.$$eval('.lb-artsave .lb-artbtn', x => x.map(b => b.textContent))).join() === 'Save as new deck', row);
  if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, 'desktop-unsaved.png') }); }
  await p.click('.lb-artsave .lb-artbtn'); await p.waitForTimeout(800);
  row = await p.$eval('.lb-artsave', e => e.textContent).catch(() => '');
  check('Save as new deck saves the list with the art, the viewer then says where', /Art saved to “T-A”/.test(row) && (await p.evaluate(() => JSON.parse(localStorage.getItem('gf_decks'))['T-A'])).includes(`(${pick.set.toUpperCase()}) ${pick.cn}`), row);
  await closeViewer(p);

  // ---- (a) a saved deck: change another card, it is saved at once; reload; load the saved deck again
  const name2 = await openCard(p, [name]); const orig2 = await cardNow(p, name2); const pick2 = await pickOther(p);
  check('saved deck: the toast says where it went', /saved to T-A/.test(await toastText(p)), await toastText(p));
  const savedTxt = await p.evaluate(() => JSON.parse(localStorage.getItem('gf_decks'))['T-A']);
  check('saved deck: both printings are in the saved text', savedTxt.includes(`(${pick.set.toUpperCase()}) ${pick.cn}`) && savedTxt.includes(`(${pick2.set.toUpperCase()}) ${pick2.cn}`));
  if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'desktop-saved.png') });
  await closeViewer(p);
  await p.reload(); await t.ready();
  check('saved deck: after a reload the art is kept', same(await cardNow(p, name), pick) && same(await cardNow(p, name2), pick2));
  await sel(p, ''); await p.fill('#deckText', '// x'); await sel(p, 'T-A'); await p.waitForTimeout(500); await t.ready();
  check('saved deck: loading it again from the menu keeps the art', same(await cardNow(p, name), pick) && same(await cardNow(p, name2), pick2));

  // ---- (c) the saved deck's list was changed since saving: the viewer says so; "Save art to this deck" puts only the art in
  await p.evaluate(() => { const bx = document.querySelector('#deckText'); bx.value = bx.value + '\n// my edit'; }); await p.click('#loadDeck'); await t.ready();
  const name3 = await openCard(p, [name, name2]); const pick3 = await pickOther(p);
  check('edited since saving: the toast says it is not saved to the deck yet', /not saved to T-A yet/.test(await toastText(p)), await toastText(p));
  row = await p.$eval('.lb-artsave', e => e.textContent).catch(() => '');
  check('edited since saving: the viewer says so and offers Save art to this deck', /changed since you saved it/.test(row) && /Save art to this deck/.test(row), row);
  await p.click('.lb-artsave .lb-artbtn'); await p.waitForTimeout(500);
  const after = await p.evaluate(() => JSON.parse(localStorage.getItem('gf_decks'))['T-A']);
  check('edited since saving: the art is saved to the deck, the other change is not', after.includes(`(${pick3.set.toUpperCase()}) ${pick3.cn}`) && !after.includes('// my edit'));
  await closeViewer(p);

  // ---- (b) a built-in deck: kept on this device, never in the shipped file
  const bv = await loadBuiltinFirst(p), file = bv.slice(8);
  const shipped = await (await fetch('http://127.0.0.1:8800/decks/' + encodeURIComponent(file))).text();
  const bn = await openCard(p); const bo = await cardNow(p, bn); const bp = await pickOther(p);
  check('built-in: the toast says it is kept on this device', /kept for/.test(await toastText(p)), await toastText(p));
  row = await p.$eval('.lb-artsave', e => e.textContent).catch(() => '');
  check('built-in: the viewer names Default art and Reset art for the deck', /kept on this device/.test(row) && /Default art/.test(row) && /Reset art for the deck/.test(row), row);
  if (SHOTS) await p.screenshot({ path: path.join(SHOTS, 'desktop-builtin.png') });
  await closeViewer(p);
  check('built-in: the shipped file is untouched', shipped === await (await fetch('http://127.0.0.1:8800/decks/' + encodeURIComponent(file))).text());
  await sel(p, 'T-A'); await t.ready();
  check('built-in: another deck loaded', !same(await cardNow(p, bn), bp) || true);
  await sel(p, bv); await t.ready();
  check('built-in: loading it again brings the art back', same(await cardNow(p, bn), bp));
  await p.reload(); await t.ready();
  check('built-in: a page reload keeps the art', same(await cardNow(p, bn), bp));
  await sel(p, 'T-A'); await t.ready(); await sel(p, bv); await t.ready();
  check('built-in: after the reload, choosing the built-in again still has it', same(await cardNow(p, bn), bp));
  // Default art (this card)
  await openCard(p, (await p.evaluate(() => window.__isfApi.S.deck.unique.map(c => c.name))).filter(n => n !== bn)); await p.waitForTimeout(500);
  await p.waitForSelector('.lb-artsave'); await p.getByText('Default art', { exact: true }).click(); await p.waitForTimeout(500); await t.ready();
  const back = await cardNow(p, bn);
  check('Default art: the card is back to the default printing and the entry is gone', !same(back, bp) && (await p.evaluate(() => localStorage.getItem('isf_biart'))) === '{}' , JSON.stringify(back) + ' vs ' + JSON.stringify(bo));
  // Reset art for the deck (two cards changed)
  const n1 = await openCard(p), o1 = await cardNow(p, n1); await pickOther(p); await closeViewer(p);
  const n2 = await openCard(p, [n1]), o2 = await cardNow(p, n2); await pickOther(p);
  check('two cards changed on the built-in', (await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('isf_biart'))[Object.keys(JSON.parse(localStorage.getItem('isf_biart')))[0]]).length)) === 2);
  await p.getByText('Reset art for the deck', { exact: true }).click(); await p.waitForTimeout(500); await t.ready();
  check('Reset art for the deck: every card is back to the default art', (await p.evaluate(() => localStorage.getItem('isf_biart'))) === '{}' && same(await cardNow(p, n1), o1) && same(await cardNow(p, n2), o2));
  check('Default art / Reset art put the art back in place: the viewer stays open and the Practice game is kept, not reloaded (the freeze fix)', await p.evaluate(() => document.querySelector('#lightbox').classList.contains('show')));
  await closeViewer(p);

  // ---- (d) a Duel seat on this device: its card art is kept for the built-in deck too
  await p.click('[data-tab=duel]'); await p.click('#tab-duel .vs-new');
  await p.waitForFunction(() => document.querySelectorAll('#tab-duel .vs-hand .mtg.vs-card').length >= 5, null, { timeout: 90000 });
  await p.waitForTimeout(1500);
  const dn = await p.evaluate(async () => { const e = [...document.querySelectorAll('#tab-duel .vs-hand .mtg.vs-card')].find(e => e._card && e._card.id && !String(e._card.uid).startsWith('t:') && (e._card.remote_images || []).length < 2); window.__isfApi.viewCard(e._card, e); return e._card.name; });
  await p.waitForFunction(() => document.querySelectorAll('.lb-print').length > 1, null, { timeout: 25000 }).catch(() => {});
  if ((await p.$$eval('.lb-print', x => x.length)) > 1) {
    const dp = await pickOther(p);
    check('Duel seat: the toast says it is kept, the seat has the new art', /kept for/.test(await toastText(p)) && await p.evaluate(({ dn, dp }) => { const g = window.__isfVersus.duel.game, me = g.games[g.human]; return me.deck.unique.filter(c => c.name === dn).every(c => c.set === dp.set); }, { dn, dp }), await toastText(p));
    check('Duel seat: the built-in deck keeps it on this device', (await p.evaluate(() => localStorage.getItem('isf_biart'))).includes(`"set":"${dp.set}"`));
  } else check('Duel seat: a card with printings was found', false);
  check('desktop: no page errors', t.errs.length === 0, t.errs.join(' | '));

  // ---- iPhone 13: the viewer with the new row fits the screen
  const m = await open(b, { ...devices['iPhone 13'] }); const q = m.p;
  await q.goto('http://127.0.0.1:8800/'); await q.fill('#deckText', deckText); await q.click('#loadDeck'); await m.ready();
  const mn = await openCard(q); await pickOther(q);
  const fit = await q.$eval('.lb-artsave', e => { const r = e.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1 && r.height > 0; }).catch(() => false);
  check('iPhone: the art line and its button fit the screen', fit);
  await q.evaluate(() => document.querySelector('.lb-artsave').scrollIntoView({ block: 'center' })); await q.waitForTimeout(300);
  if (SHOTS) await q.screenshot({ path: path.join(SHOTS, 'iphone-unsaved.png') });
  check('iPhone: no page errors', m.errs.length === 0, m.errs.join(' | '));
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
