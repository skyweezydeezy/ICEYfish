// Import deck: the Import button next to the deck box takes a Mana Pool deck link (the only link read directly, in the page) or the file or
// text from any deck site's Export button (Choose file, drop on the box, paste), and fills the box with a clean decklist: commander marked,
// quantities, set and collector number kept, sideboard left out, named for Save. Other sites' links are never fetched: they point to Export.
// The Export files (Moxfield text/MTGO/Arena/CSV, Archidekt text/CSV, Mana Pool, MTGO .dek) are fixtures in tests/fixtures/import, shaped after
// the documented exports (none is a captured real export). The owner's Mana Pool ref is checked on Buy deck and Copy Mana Pool link, with a
// stubbed ref and with the placeholder. No live requests. Needs playwright and a static server on :8800 (node tests/run.js --ui import-deck).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0;
const check = (name, ok, detail) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '   [' + detail + ']' : '')); };
const fx = f => fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'import', f), 'utf8');
const URL0 = 'http://127.0.0.1:8800/';
const MP = 'https://manapool.com/add-deck?deck=MSBBdHJheGEsIFByYWV0b3JzJyBWb2ljZQoxIFNvbCBSaW5nIFtDMjFdIDI2MwozIElzbGFuZA';          // "1 Atraxa, Praetors' Voice / 1 Sol Ring [C21] 263 / 3 Island"
const CORS = { 'access-control-allow-origin': '*' };
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const fresh = async (stubs) => {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { try { localStorage.setItem('isf_sound', JSON.stringify({ bg: false })); const d = JSON.parse(localStorage.getItem('isf_display') || '{}'); d.payChoose = false; localStorage.setItem('isf_display', JSON.stringify(d)); } catch (e) {} });
    await ctx.route(u => /scryfall\.(com|io)$/.test(u.hostname), r => r.fulfill({ status: 200, headers: CORS, contentType: 'application/json', body: JSON.stringify({ data: [], not_found: [] }) }));
    await ctx.route(u => /^(archidekt\.com|api2\.moxfield\.com|tappedout\.net|www\.mtggoldfish\.com|deckstats\.net)$/.test(u.hostname) && !stubs, r => r.abort());          // nothing reaches a real site
    if (stubs) await stubs(ctx);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL0); await p.waitForTimeout(500);
    return { ctx, p };
  };
  const doImport = async (p, link) => { if (!(await p.isVisible('#importRow'))) await p.click('#importDeck'); await p.fill('#importUrl', link); await p.click('#importGo'); await p.waitForTimeout(700); };
  const box = p => p.inputValue('#deckText');
  const msgs = p => p.evaluate(() => document.querySelector('#deckMsgs').textContent);
  const toasts = p => p.evaluate(() => document.querySelector('#toast').textContent);

  // ---- links: Mana Pool imports in the page; any other deck site only points to its Export button (and is never fetched)
  { const hits = [];
    const { ctx, p } = await fresh(async c => { c.on('request', r => { if (/archidekt|moxfield|tappedout|mtggoldfish|deckstats/.test(r.url())) hits.push(r.url()); }); await c.route(u => /archidekt|moxfield|tappedout|mtggoldfish|deckstats/.test(u.hostname), r => r.abort()); });
    check('the Import button is one word, and the sheet starts hidden', (await p.textContent('#importDeck')).trim() === 'Import' && !(await p.isVisible('#importRow')));
    await p.click('#importDeck');
    check('...it opens a box that names Mana Pool links', await p.isVisible('#importUrl') && /Mana Pool deck link/.test(await p.getAttribute('#importUrl', 'placeholder')) && await p.isVisible('#importGo'));
    await doImport(p, MP);
    check('Mana Pool add-deck link: read in the page, printings keep their form, no commander marker', (await box(p)) === "Deck\n1 Atraxa, Praetors' Voice\n1 Sol Ring (C21) 263\n3 Island", JSON.stringify(await box(p)));
    await p.fill('#deckText', ''); await doImport(p, 'https://www.moxfield.com/decks/oEWXWHM5eEGMmopExLWRCA');
    const mm = await msgs(p);
    check('a Moxfield link is not fetched: the box stays empty and the message points to Export and Choose file', (await box(p)) === '' && /Moxfield does not let other web pages read its decks/.test(mm) && /Export/.test(mm) && /Choose file/.test(mm), mm);
    check('...with a link to open the deck', (await p.getAttribute('#deckMsgs a', 'href')) === 'https://www.moxfield.com/decks/oEWXWHM5eEGMmopExLWRCA');
    await p.screenshot({ path: path.join(__dirname, '..', '..', 'docs', 'agents', 'app-import', 'blocked.png'), clip: { x: 0, y: 60, width: 760, height: 700 } });
    await doImport(p, 'https://archidekt.com/decks/27121045/atraxa_incubate');
    check('an Archidekt link: the same message, nothing imported', /Archidekt does not let other web pages/.test(await msgs(p)) && (await box(p)) === '');
    await p.fill('#deckText', 'https://tappedout.net/mtg-decks/some-deck/'); await p.click('#loadDeck'); await p.waitForTimeout(400);
    check('a deck-site link pasted in the deck box and Load deck gets the message too', /TappedOut does not let other web pages/.test(await msgs(p)));
    await p.fill('#deckText', MP); await p.click('#loadDeck'); await p.waitForTimeout(600);
    check('a Mana Pool link pasted in the deck box and Load deck imports it', /^Deck\n1 Atraxa/.test(await box(p)));
    await doImport(p, 'https://example.com/decks/12');
    check('a link from another site: a clear error', /not a deck link I can read/.test(await msgs(p)));
    await doImport(p, 'banana');
    check('text that is not a link or an export: says no cards were found', /No cards found/.test(await msgs(p)));
    await doImport(p, 'https://manapool.com/decks/build');
    check('a Mana Pool page without a list: points to Export', /Mana Pool does not let other web pages/.test(await msgs(p)), await msgs(p));
    check('no request ever went to a deck site', hits.length === 0, hits.join(','));
    await ctx.close(); }

  // ---- an export pasted straight into the deck box and Load deck is cleaned the same way
  { const { ctx, p } = await fresh();
    await p.fill('#deckText', fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'import', 'archidekt.txt'), 'utf8')); await p.click('#loadDeck'); await p.waitForTimeout(600);
    check('Archidekt text pasted in the box + Load: tags and maybeboard gone, commander marked', (await box(p)) === 'Commander\n1 Frodo, Adventurous Hobbit (LTC) 1\n\nDeck\n1 Sol Ring (C21) 263\n2 Island (MH3) 310', JSON.stringify(await box(p)));
    await p.fill('#deckText', 'Commander\n1 Frodo, Adventurous Hobbit\n\nDeck\n1 Sol Ring\n// Specialty\n'); await p.click('#loadDeck'); await p.waitForTimeout(500);
    check('a plain list (with a Specialty line) is left exactly as typed', (await box(p)) === 'Commander\n1 Frodo, Adventurous Hobbit\n\nDeck\n1 Sol Ring\n// Specialty\n');
    await ctx.close(); }

  // ---- the owner's Mana Pool ref: on every outgoing Mana Pool link, never a ref that came in with a pasted link
  { const mpRef = async ref => {
      const { ctx, p } = await fresh(async c => { if (ref) await c.route(u => u.pathname === '/ICEYfish/app.js' || /\/app\.js$/.test(u.pathname), async r => { const resp = await r.fetch(); r.fulfill({ response: resp, body: (await resp.text()).replace('__MANAPOOL_REF__', ref) }); }); });
      await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
      const opened = []; await p.exposeFunction('__opened', u => opened.push(u)); await p.evaluate(() => { window.open = u => { window.__opened(u); }; });
      await doImport(p, MP + '&ref=someoneelse');
      await p.click('#buyDeckMP'); await p.waitForTimeout(200);
      await p.click('#copyMP'); await p.waitForTimeout(300);
      const copied = await p.evaluate(() => navigator.clipboard.readText());
      await ctx.close(); return { opened: opened[0] || '', copied };
    };
    const withRef = await mpRef('testref'), without = await mpRef('');
    check('Buy deck after an import carries the owner\'s ref once, never the pasted link\'s', /add-deck\?deck=[A-Za-z0-9_-]+&ref=testref$/.test(withRef.opened) && !/someoneelse/.test(withRef.opened), withRef.opened);
    check('Copy Mana Pool link copies a link with the owner\'s ref', /^https:\/\/manapool\.com\/add-deck\?deck=[A-Za-z0-9_-]+&ref=testref$/.test(withRef.copied), withRef.copied);
    check('with the placeholder (no ref filled in by the deploy) no ref goes out, and still not the pasted one', /add-deck\?deck=[A-Za-z0-9_-]+$/.test(without.opened) && /add-deck\?deck=[A-Za-z0-9_-]+$/.test(without.copied) && !/ref=/.test(without.opened + without.copied), without.opened);
  }

  // ---- the Export files: Choose file, paste, and drop on the box
  { const { ctx, p } = await fresh();
    const FX = path.join(__dirname, '..', 'fixtures', 'import');
    const CMD = 'Commander\n1 Frodo, Adventurous Hobbit', DECK3 = '\n\nDeck\n1 Sol Ring (C21) 263\n2 Island (MH3) 310';
    const cases = [
      ['moxfield-mtgo.txt', CMD + '\n\nDeck\n1 Sol Ring\n1 Arcane Signet\n97 Island', 'Moxfield MTGO text: the lone sideboard card of a 99-card deck is the commander'],
      ['moxfield-arena.txt', CMD + ' (LTC) 1\n\nDeck\n1 Sol Ring (C21) 263\n2 Island (MH3) 310\n1 Arcane Signet (C21) 297', 'Moxfield Arena text: sections kept, *F* foil mark and the sideboard dropped'],
      ['moxfield.csv', CMD + ' (LTC) 1' + DECK3, 'Moxfield CSV: Tags column marks the commander, Edition + Collector Number kept'],
      ['archidekt.txt', CMD + ' (LTC) 1' + DECK3, 'Archidekt text: [Commander{top}] tag, [category] and ^tags^ stripped, Maybeboard dropped'],
      ['archidekt.csv', CMD + ' (LTC) 1' + DECK3, 'Archidekt CSV: Edition Code + Collector Number, Maybeboard dropped'],
      ['manapool.txt', CMD + ' (LTC) 1' + DECK3.replace('\n\nDeck\n', '\n\nDeck\n'), 'Mana Pool list: "[SET] 123" printings'],
      ['mtgo.dek', CMD + '\n\nDeck\n1 Sol Ring\n97 Island\n1 Arcane Signet', 'MTGO .dek XML: sideboard commander'],
    ];
    for (const [f, want, label] of cases) {
      await p.fill('#deckText', ''); await p.click('#importDeck');
      await p.setInputFiles('#importFile', path.join(FX, f)); await p.waitForTimeout(500);
      const got = await box(p);
      check(label, got === (f === 'manapool.txt' ? 'Deck\n1 Frodo, Adventurous Hobbit (LTC) 1\n1 Sol Ring (C21) 263\n2 Island (MH3) 310' : want), JSON.stringify(got).slice(0, 160));          // a Mana Pool list has no commander marker
      if (f === 'moxfield-mtgo.txt') check('...named from the file name', /Imported "moxfield-mtgo"/.test(await toasts(p)), await toasts(p));
    }
    await p.fill('#deckText', ''); if (!(await p.isVisible('#importRow'))) await p.click('#importDeck');
    await p.fill('#importUrl', fs.readFileSync(path.join(FX, 'archidekt.txt'), 'utf8')); await p.click('#importGo'); await p.waitForTimeout(400);
    check('pasted export text goes through the same cleaning', (await box(p)) === CMD + ' (LTC) 1' + DECK3);
    await p.fill('#deckText', '');
    await p.evaluate(txt => { const dt = new DataTransfer(); dt.items.add(new File([txt], 'My Deck.txt', { type: 'text/plain' })); document.querySelector('#deckText').dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })); }, fs.readFileSync(path.join(FX, 'moxfield-arena.txt'), 'utf8'));
    await p.waitForTimeout(500);
    check('a file dropped on the deck box imports, named from the file', /^Commander\n1 Frodo/.test(await box(p)) && /Imported "My Deck"/.test(await toasts(p)), await toasts(p));
    await p.fill('#deckText', ''); await p.click('#importDeck'); await p.setInputFiles('#importFile', { name: 'x.txt', mimeType: 'text/plain', buffer: Buffer.from('hello there\nnot a deck') }); await p.waitForTimeout(400);
    check('a file with no cards: a clear error, the box stays empty', /No cards found/.test(await msgs(p)) && (await box(p)) === '', await msgs(p));
    await p.click('#importRow .info-tog');
    check('one line on where each site\'s Export is, folded behind the i toggle', await p.isVisible('#importRow .hint') && /Moxfield/.test(await p.textContent('#importRow .hint')) && /Archidekt/.test(await p.textContent('#importRow .hint')) && /Mana Pool/.test(await p.textContent('#importRow .hint')));
    await p.screenshot({ path: path.join(__dirname, '..', '..', 'docs', 'agents', 'app-import', 'sheet.png'), clip: { x: 0, y: 60, width: 760, height: 700 } });
    await ctx.close(); }

  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
