// R15-02: writes goldfish/static/data/art-tags.json: the "art conditions" and toys of the My Little Pony cards.
//   smile / moon / tail: names of cards that have that feature in their printed art. A card not listed has none.
//   toys: the My Little Pony toys a player may own (the "My Little Pony toys you own" setting takes the first N).
//   moonPool: whole card objects of the moon cards Princess Luna may exile (the page has no card database; the list is short).
// How the tags were decided (no art was opened: this session had no access to Scryfall art): by name and type where obvious.
//   tail  = a creature whose type line says Pony, Pegasus, Unicorn, Alicorn (they all have tails), plus Discord (Chimera) and Birds of Paradise (Bird).
//   smile = the Pony cards and Discord (the card art shows them smiling or grinning); no other card of the deck is claimed.
//   moon  = Nightmare Moon // Princess Luna and every nonland card whose name says Moon, Lunar or Luna.
// Fix a wrong tag by editing the file by hand; running this script again rewrites it from these rules.
const fs = require('fs'), path = require('path');
const L = require('./engine/lib.js');
const OUT = path.join(L.ROOT, 'goldfish', 'static', 'data', 'art-tags.json');
const deckNames = L.loadDeck(L.index().decks.find(d => /friendship/.test(d.file))).map(c => c.name);
const all = L.db().all, byName = L.db().byName;
const PONY = n => { const c = byName.get(n) || byName.get(n.split(' // ')[0]); return c && /Creature/.test(c.type_line || '') && /\b(Pony|Pegasus|Unicorn|Alicorn)\b/.test(c.type_line); };
const smile = ['Princess Twilight Sparkle', 'Applejack', 'Fluttershy', 'Pinkie Pie', 'Rainbow Dash', 'Rarity', 'Discord, Lord of Disharmony'];
const tail = [...new Set(deckNames.filter(PONY).concat(['Discord, Lord of Disharmony', 'Birds of Paradise']))];
const rank = new Map((JSON.parse(fs.readFileSync(path.join(L.ROOT, 'goldfish', 'static', 'data', 'top-cards.json'), 'utf8')).cards || []).map(c => [c.name, c.rank]));
const moonAll = [...new Set(all.filter(c => /\b(moon|lunar|luna)\b/i.test(c.name) && !/\bLand\b/.test(c.type_line || '') && !/^(Nightmare Moon|Princess Luna)/.test(c.name) && !c.name.startsWith('A-')).map(c => c.name))].sort((a, b) => (rank.get(a) || 1e9) - (rank.get(b) || 1e9) || a.localeCompare(b));
const moon = ['Nightmare Moon // Princess Luna'].concat(moonAll);
const pool = moonAll.slice(0, 6).map(n => { const c = Object.assign({}, byName.get(n)); delete c.qty; return c; });
const toys = [
  { name: 'Rainbow Dash', colors: ['U'], types: ['Pegasus'], wings: true, horn: false, coat: ['U'], mane: ['R', 'G', 'U'] },
  { name: 'Twilight Sparkle', colors: ['U'], types: ['Alicorn'], wings: true, horn: true, coat: ['W', 'U'], mane: ['U', 'B'] },
  { name: 'Applejack', colors: ['G', 'W'], types: ['Pony'], wings: false, horn: false, coat: ['R', 'W'], mane: ['W'] },
  { name: 'Fluttershy', colors: ['W'], types: ['Pegasus'], wings: true, horn: false, coat: ['W'], mane: ['R', 'W'] },
  { name: 'Rarity', colors: ['W', 'U'], types: ['Unicorn'], wings: false, horn: true, coat: ['W'], mane: ['U', 'B'] },
  { name: 'Pinkie Pie', colors: ['R', 'W'], types: ['Pony'], wings: false, horn: false, coat: ['R', 'W'], mane: ['R'] },
];
const doc = { about: 'Made by tools/build-art-tags.js (R15-02). Names of cards with that feature in their art; a card not listed has none. Edit by hand to correct a tag.', smile, moon, tail, toys, moonPool: pool };
fs.writeFileSync(OUT, JSON.stringify(doc, null, 1) + '\n');
console.log('wrote', OUT, '| smile', smile.length, 'moon', moon.length, 'tail', tail.length, 'toys', toys.length, 'moonPool', pool.map(c => c.name).join(', '));
