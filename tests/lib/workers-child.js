// The worker of tests/lib/workers.js: plays one part (runPart) of a tune.js job and sends the part's result back. Decks are built once per list.
process.on('disconnect', () => process.exit(0));
const G = require('../../goldfish/static/sim.js'), T = require('../../goldfish/static/tune.js');
const decks = new Map();
process.on('message', m => {
  try {
    const j = m.job; let d = decks.get(m.key);
    if (!d) { if (decks.size > 60) decks.clear(); d = G.buildDeck(j.cards, j.tokens, j.tribe); decks.set(m.key, d); }
    process.send({ id: m.id, r: T.runPart(G, Object.assign({}, j, { deck: d }), m.from, m.to, null) });
  } catch (e) { process.send({ id: m.id, error: String(e && e.stack || e) }); }
});
