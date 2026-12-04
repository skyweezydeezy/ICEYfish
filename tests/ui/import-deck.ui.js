// Import deck: the Import button next to the deck box takes a link from Moxfield, Archidekt or Mana Pool (and TappedOut, MTGGoldfish,
// Deckstats through the local server), and fills the box with the decklist: commander marked, quantities, set and collector number kept,
// sideboard left out, named from the deck's title for Save. The network is stubbed with saved fixtures in tests/fixtures/import (no live
// requests). The sites' Export files (Moxfield text/MTGO/Arena/CSV, Archidekt text/CSV, Mana Pool, MTGO .dek) are fixtures shaped after the documented exports (none is a captured real export). A site that blocks browsers gets the fallback (open the deck, copy its text); a bad link gets a clear error.
// Needs playwright and a static server on :8800 (node tests/run.js --ui import-deck starts it). Card data (Scryfall) is stubbed empty.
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

  // ---- the static site: Archidekt allows the browser (stub sends the allow header), Moxfield does not
  { const { ctx, p } = await fresh(async c => {
      await c.route('https://archidekt.com/api/decks/27121045/', r => r.fulfill({ status: 200, headers: CORS, contentType: 'application/json', body: fx('archidekt-atraxa.json') }));
      await c.route('https://api2.moxfield.com/**', r => r.abort());
    });
    check('the Import button is one word, and the link row starts hidden', (await p.textContent('#importDeck')).trim() === 'Import' && !(await p.isVisible('#importRow')));
    await p.click('#importDeck');
    check('...it opens a link box', await p.isVisible('#importUrl') && await p.isVisible('#importGo'));
    await p.screenshot({ path: path.join(__dirname, '..', '..', 'docs', 'agents', 'app-import', 'button.png'), clip: { x: 0, y: 60, width: 760, height: 520 } });
    await p.fill('#importUrl', 'https://archidekt.com/decks/27121045/atraxa_incubate'); await p.click('#importGo'); await p.waitForTimeout(800);
    const t = await box(p);
    check('Archidekt link: the commander is in a Commander section', /^Commander\n1 Atraxa, Praetors' Voice \(MUL\) 33\n\nDeck\n/.test(t), t.slice(0, 60));
    check('...quantities, set codes and collector numbers are kept', /^\d+ [^\n]+ \([A-Z0-9]+\) \S+$/m.test(t.split('Deck\n')[1]));
    check('...the sideboard is left out', !/Rhystic Study/.test(t));
    check('...the box holds every card of the deck (103 in the fixture, commander included)', t.split('\n').filter(l => /^\d+ /.test(l)).reduce((s, l) => s + +l.split(' ')[0], 0) === 103);
    check('...and says what to do next', /Imported "Atraxa Incubate"/.test(await toasts(p)) && /Save/.test(await toasts(p)), await toasts(p));
    check('...the link row closes', !(await p.isVisible('#importRow')));
    p.once('dialog', d => { check('Save offers the deck\'s title as the name', d.defaultValue() === 'Atraxa Incubate', d.defaultValue()); d.accept(d.defaultValue()); });
    await p.click('#saveDeck'); await p.waitForTimeout(300);
    check('...and saves under it', !!(await p.evaluate(() => JSON.parse(localStorage.getItem('gf_decks') || '{}')))['Atraxa Incubate']);
    await p.screenshot({ path: path.join(__dirname, '..', '..', 'docs', 'agents', 'app-import', 'imported.png'), clip: { x: 0, y: 60, width: 760, height: 620 } });

    await p.fill('#deckText', ''); await doImport(p, 'https://www.moxfield.com/decks/oEWXWHM5eEGMmopExLWRCA');
    check('Moxfield blocked: the box stays empty', (await box(p)) === '');
    const mm = await msgs(p);
    check('...and the fallback says where to find the text', /Moxfield does not let other web pages read its decks/.test(mm) && /Export/.test(mm) && /paste the list here/.test(mm) && /Choose file/.test(mm), mm);
    check('...with a link to open the deck', (await p.getAttribute('#deckMsgs a', 'href')) === 'https://www.moxfield.com/decks/oEWXWHM5eEGMmopExLWRCA');
    await p.screenshot({ path: path.join(__dirname, '..', '..', 'docs', 'agents', 'app-import', 'blocked.png'), clip: { x: 0, y: 60, width: 760, height: 620 } });

    await doImport(p, MP);
    const m = await box(p);
    check('Mana Pool add-deck link: read in the page, no request; printings keep their form', m === "1 Atraxa, Praetors' Voice\n1 Sol Ring (C21) 263\n3 Island", JSON.stringify(m));
    await p.fill('#deckText', 'https://archidekt.com/decks/27121045/atraxa_incubate'); await p.click('#loadDeck'); await p.waitForTimeout(800);
    check('a deck link pasted in the deck box and Load deck imports it too', /^Commander\n1 Atraxa/.test(await box(p)));
    await doImport(p, 'https://example.com/decks/12');
    check('a link from another site: a clear error', /not a deck link I can import/.test(await msgs(p)) && (await box(p)).startsWith('Commander'));
    await doImport(p, 'banana');
    check('text that is not a link or an export: says no cards were found', /No cards found/.test(await msgs(p)));
    await doImport(p, 'https://manapool.com/decks/build');
    check('a Mana Pool page without a list: says to copy the list as text', /does not carry a deck list/.test(await msgs(p)), await msgs(p));
    await ctx.close(); }

  // ---- the local server fetches for the page (stub of /api/import with fixtures)
  { const { ctx, p } = await fresh(async c => {
      await c.route('**/api/status', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, root: 'x', names: 1, images: false, table: 't' }) }));
      await c.route('**/api/import?*', r => {
        const u = new URL(r.request().url()).searchParams.get('url');
        if (/moxfield/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ site: 'moxfield', json: JSON.parse(fx('moxfield-v3.json')) }) });
        if (/tappedout/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ site: 'tappedout', text: '1 Sol Ring\n1 Island' }) });
        return r.fulfill({ status: 502, contentType: 'application/json', body: JSON.stringify({ error: 'archidekt answered 404 (a private deck, a wrong link, or the site is blocking this computer).' }) });
      });
      await c.route('**/api/search*', r => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    });
    await doImport(p, 'https://moxfield.com/decks/abcDEF_123');
    const t = await box(p);
    check('local server, Moxfield: commander, mainboard with printings, no sideboard', t === 'Commander\n1 Frodo, Adventurous Hobbit (LTC) 1\n\nDeck\n1 Sol Ring (C21) 263\n2 Island (MH3) 310\n1 Arcane Signet', JSON.stringify(t));
    check('...named from the deck\'s title', /Imported "Frodo Test Deck"/.test(await toasts(p)), await toasts(p));
    await doImport(p, 'https://tappedout.net/mtg-decks/some-deck-name/');
    check('local server, a text export (TappedOut): the list goes in the box', (await box(p)) === '1 Sol Ring\n1 Island');
    await doImport(p, 'https://archidekt.com/decks/5/x');
    check('local server, the site refuses (private deck): the reason is shown, the box is kept', /Could not get that deck: archidekt answered 404/.test(await msgs(p)) && (await box(p)) === '1 Sol Ring\n1 Island', await msgs(p));
    await ctx.close(); }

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
