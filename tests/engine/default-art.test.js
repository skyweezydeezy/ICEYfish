// ART-PRICE: the default picture of a card with no printing chosen (owner, 2026-12-06: "change default art for cards to most expensive non foil in the
// past 15 years" and "if card is older use orignal art"). Two parts, no network (fetch is mocked):
//   1. tools/default-art.js build(): the rule for each card (priciest non-foil printing since the cutoff; else the original printing; skips).
//   2. source.js loadDeck(): a name-only line asks for the table's printing; an explicit "(SET) n" line keeps its printing (this is also what a
//      printing picked in the viewer is: savePrinting writes it on the line); a card missing from the table, or whose printing fails, is looked
//      up by name as before; the engine's card (every oracle field) is the same whichever printing is shown.
const Source = require('../../goldfish/static/source.js');
const { build, sinceOf } = require('../../tools/default-art.js');
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };

// ---- 1. the table ----
const P = (name, set, cn, released_at, usd, o) => Object.assign({ object: 'card', lang: 'en', name, layout: 'normal', games: ['paper'], released_at, set, collector_number: String(cn), prices: { usd, usd_foil: '999.00' } }, o);
const TODAY = '2026-12-06';
check('the window starts 15 years before the build date', sinceOf(TODAY) === '2011-12-06', sinceOf(TODAY));
const t = build([
  P('Opt Card', 'old', 1, '2012-01-01', '1.00'), P('Opt Card', 'mid', 5, '2019-05-05', '9.50'), P('Opt Card', 'new', 7, '2024-01-01', '2.00'),      // priciest in the window
  P('Opt Card', 'ancient', 3, '2001-01-01', '300.00'),                                                                                             // pricier but older than the window
  P('Tie Card', 'aaa', 10, '2015-01-01', '4.00'), P('Tie Card', 'bbb', 20, '2020-01-01', '4.00'),                                                    // tie: newest
  P('Tie Card', 'ccc', 2, '2020-01-01', '4.00'),                                                                                                      // same day, same price: lowest number
  P('Old Card', 'lea', 5, '1993-08-05', '50.00'), P('Old Card', 'ced', 5, '1993-12-01', '60.00'), P('Old Card', 'm05', 9, '2005-07-01', '0.10'),      // newest is 2005: original printing
  P('Old Same Day', 'zzz', 40, '1999-01-01', '1'), P('Old Same Day', 'yyy', 7, '1999-01-01', '1'),                                                   // original ties: lowest number
  P('Unpriced Card', 'u1', 3, '2005-01-01', '2.00'), P('Unpriced Card', 'u2', 4, '2020-01-01', null),                                                // in window but no USD price: original
  P('Digital Card', 'ddd', 1, '2022-01-01', '90.00', { digital: true, games: ['mtgo'] }), P('Digital Card', 'eee', 2, '2021-01-01', '1.00'),
  P('Big Card', 'ovr', 1, '2022-01-01', '80.00', { oversized: true }), P('Big Card', 'bbb', 2, '2021-01-01', '1.00'),
  P('Art Card', 'art', 1, '2022-01-01', '80.00', { layout: 'art_series' }), P('Art Card', 'cmm', 2, '2021-01-01', '3.00'),
  P('Online Only', 'ol', 1, '2022-01-01', '5.00', { games: ['mtgo'] }),
  P('Foreign Card', 'jp', 1, '2022-01-01', '70.00', { lang: 'ja' }), P('Foreign Card', 'en', 2, '2021-01-01', '1.00'),
  P('Front Face // Back Face', 'dfc', 4, '2022-02-02', '3.00', { layout: 'transform' }),
  P('Legal Card', 'mh2', 3, '2021-06-01', '2.00'), P('Legal Card', '30a', 9, '2022-04-01', '90.00', { set_type: 'memorabilia' }), P('Legal Card', 'wcd', 4, '2020-01-01', '40.00', { border_color: 'gold' }), P('Legal Card', 'slx', 5, '2022-01-01', '30.00', { border_color: 'silver' }),
  P('Lair Card', 'mh2', 3, '2021-06-01', '2.00'), P('Lair Card', 'sld', 8, '2022-01-01', '25.00', { set_type: 'box' }), P('Lair Card', 'plst', 'X-1', '2023-01-01', '20.00', { set_type: 'masterpiece' }),
  P('Only Memorabilia', '30a', 1, '2022-04-01', '9.00', { set_type: 'memorabilia' }),
  P('Promo Card', 'slp', 'ELD-291', '2021-03-03', '12.00'),
], TODAY);
const at = k => t.c[k];
check('table: the priciest non-foil printing in the window (not the pricier ancient one)', at('opt card') === 'mid/5', at('opt card'));
check('table: a price tie goes to the newest printing, then the lowest number', at('tie card') === 'ccc/2', at('tie card'));
check('table: a card whose newest printing is from 2005 gets its FIRST printing', at('old card') === 'lea/5', at('old card'));
check('table: original printings on one day: lowest collector number', at('old same day') === 'yyy/7', at('old same day'));
check('table: in the window but no USD price -> original printing', at('unpriced card') === 'u1/3', at('unpriced card'));
check('table: digital, oversized, art series, mtgo-only and non-English printings are skipped', at('digital card') === 'eee/2' && at('big card') === 'bbb/2' && at('art card') === 'cmm/2' && at('online only') === undefined && at('foreign card') === 'en/2',
  [at('digital card'), at('big card'), at('art card'), at('online only'), at('foreign card')].join(' '));
check('table: a two-faced card is listed by its full name (source.js adds the front name)', at('front face // back face') === 'dfc/4' && at('front face') === undefined);
Source.setDefaultArt(t);
check('lookup: the front name of a two-faced card finds it', Source.defaultPrinting('Front Face').set === 'dfc' && Source.defaultPrinting('front face // back face').cn === '4');
check('table: letters in a collector number survive', at('promo card') === 'slp/ELD-291', at('promo card'));
check('table: a 30th Anniversary (memorabilia), gold-bordered or silver-bordered printing is never the default (Sol Ring-style)', at('legal card') === 'mh2/3', at('legal card'));
check('table: Secret Lair and other non-memorabilia printings still win on price', at('lair card') === 'sld/8', at('lair card'));
check('table: a card printed only as memorabilia is left out (the old lookup answers)', at('only memorabilia') === undefined);
check('table: n matches the entries, built and since are recorded', t.n === Object.keys(t.c).length && t.built === TODAY && t.since === '2011-12-06');
const t2 = build([P('Edge Card', 'x', 1, '2011-12-06', '2.00'), P('Edge Card', 'y', 2, '2011-12-05', '8.00')], TODAY);
check('table: the cutoff day itself is in the window, the day before is not', t2.c['edge card'] === 'x/1', t2.c['edge card']);

// ---- 2. loadDeck ----
// a fake Scryfall: three cards, each with printings that differ in picture only
const mk = (name, set, cn, extra) => Object.assign({ object: 'card', id: `${set}-${cn}`, name, set, collector_number: String(cn), layout: 'normal', rarity: 'rare', mana_cost: '{1}{G}', cmc: 2, type_line: 'Creature — Elf', oracle_text: name + ' text', power: '2', toughness: '2', colors: ['G'], color_identity: ['G'], keywords: [], legalities: { commander: 'legal' },
  image_uris: { normal: `https://img/${set}/${cn}.jpg` } }, extra);
const DB = [mk('Alpha Elf', 'aa1', 1), mk('Alpha Elf', 'aa2', 9), mk('Beta Elf', 'bb1', 3), mk('Beta Elf', 'bb2', 4), mk('Gamma Elf', 'gg1', 5), mk('Gamma Elf', 'gg2', 6)];
const DEFAULT_OF = { 'alpha elf': 'aa1', 'beta elf': 'bb1', 'gamma elf': 'gg1' };          // what the mocked name lookup (Scryfall's own default) returns
const TABLE = { v: 1, c: { 'alpha elf': 'aa2/9', 'beta elf': 'bb2/4', 'ghost elf': 'zz9/1' } };          // gamma is not in it; ghost's printing does not exist
let calls = [];
global.fetch = async (url, o) => {
  const u = String(url);
  if (!/\/cards\/collection$/.test(u)) { calls.push('other:' + u); return { ok: false, status: 404, json: async () => ({}) }; }
  const ids = JSON.parse(o.body).identifiers; calls.push(ids);
  const data = [], not_found = [];
  for (const i of ids) {
    const c = i.set ? DB.find(x => x.set === i.set && x.collector_number === String(i.collector_number)) : DB.find(x => x.name.toLowerCase() === i.name.toLowerCase() && x.set === DEFAULT_OF[x.name.toLowerCase()]);
    c ? data.push(c) : not_found.push(i);
  }
  return { ok: true, status: 200, json: async () => ({ data, not_found }) };
};
const run = async (text, table) => { calls = []; Source.setDefaultArt(table === undefined ? TABLE : table); return Source.loadDeck(text); };
const one = (r, name) => r.cards.find(c => c.name === name);
const ORACLE = ['name', 'layout', 'mana_cost', 'cmc', 'type_line', 'full_type_line', 'oracle_text', 'front_oracle', 'power', 'toughness', 'loyalty', 'colors', 'color_identity', 'produced_mana', 'keywords', 'legal_commander', 'faces', 'token_refs'];

(async () => {
  let r = await run('1 Alpha Elf\n1 Beta Elf');
  check('a name-only line shows the table\'s printing', one(r, 'Alpha Elf').set === 'aa2' && one(r, 'Beta Elf').set === 'bb2', r.cards.map(c => c.set + '/' + c.cn).join(' '));
  check('... and its picture is that printing\'s', one(r, 'Alpha Elf').remote_images[0] === 'https://img/aa2/9.jpg', one(r, 'Alpha Elf').remote_images[0]);
  check('... asked by set + number, one request, no name lookups', calls.length === 1 && calls[0].every(i => i.set && !i.name), JSON.stringify(calls));
  check('qty, input name and the missing list are unchanged', one(r, 'Alpha Elf').qty === 1 && one(r, 'Alpha Elf').input_name === 'Alpha Elf' && r.missing.length === 0);

  r = await run('1 Alpha Elf (AA1) 1');
  check('an explicit "(SET) n" line keeps its printing', one(r, 'Alpha Elf').set === 'aa1' && one(r, 'Alpha Elf').cn === '1', one(r, 'Alpha Elf').set);
  r = await run('1 Alpha Elf (AA1) 1\n2 Alpha Elf');
  check('the same card on two lines: the picked printing and the default sit side by side, each as written', r.cards[0].set === 'aa1' && r.cards[1].set === 'aa2' && r.cards[1].qty === 2, r.cards.map(c => c.set).join(','));

  // a printing picked in the viewer is written on the line (savePrinting/pinInText) or kept in isf_biart and written on the line at open: both reach loadDeck as an explicit line
  r = await run('1 Beta Elf (BB1) 3\n1 Alpha Elf');
  check('a user-picked printing wins over the table, the other card still takes the table', one(r, 'Beta Elf').set === 'bb1' && one(r, 'Alpha Elf').set === 'aa2');
  // "Default art" = the line without the pin: back to the table's printing
  r = await run('1 Beta Elf');
  check('"Default art" (the pin taken off the line) returns to the table\'s printing', one(r, 'Beta Elf').set === 'bb2', one(r, 'Beta Elf').set);

  r = await run('1 Gamma Elf');
  check('a card missing from the table falls back to the old name lookup', one(r, 'Gamma Elf').set === 'gg1' && calls[0][0].name === 'Gamma Elf', JSON.stringify(calls[0]));
  r = await run('1 Ghost Elf\n1 Beta Elf');
  check('a table printing that Scryfall cannot find falls back to the name (here: no such card, so it is reported missing, the rest loads)', r.missing.length === 1 && r.missing[0].name === 'Ghost Elf' && one(r, 'Beta Elf').set === 'bb2');
  const T2 = { v: 1, c: { 'gamma elf': 'nope/1' } };
  r = await run('1 Gamma Elf', T2);
  check('a table printing that does not exist falls back to the old lookup', one(r, 'Gamma Elf').set === 'gg1' && r.missing.length === 0, one(r, 'Gamma Elf') && one(r, 'Gamma Elf').set);
  r = await run('1 Alpha Elf', null);
  check('no table at all (offline, Node tools): the old name lookup, as before', one(r, 'Alpha Elf').set === 'aa1' && calls[0][0].name === 'Alpha Elf', one(r, 'Alpha Elf').set);

  // the engine sees the same card: every field it reads is identical whichever printing is shown
  const a = (await run('1 Alpha Elf', null)).cards[0], b = (await run('1 Alpha Elf')).cards[0];
  check('the engine\'s card is the same: every oracle field is identical (only id, set, number and picture differ)', ORACLE.every(k => JSON.stringify(a[k]) === JSON.stringify(b[k])) && a.id !== b.id && a.remote_images[0] !== b.remote_images[0]);

  // names: case, curly apostrophes and " / " in the line still find the table
  Source.setDefaultArt({ v: 1, c: { "alpha's elf": 'aa2/9', 'front elf // back elf': 'aa2/9' } });
  check('lookup is case-insensitive, takes a curly apostrophe and "/" for "//"', ['ALPHA’S ELF', "alpha's elf"].every(n => Source.defaultPrinting(n).set === 'aa2') && Source.defaultPrinting('Front Elf / Back Elf').cn === '9');
  check('a name not in the table gives null', Source.defaultPrinting('Nobody') === null);
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
