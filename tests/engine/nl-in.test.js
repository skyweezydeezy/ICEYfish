// NL-IN (TASK, neutral-queue lines of cards named I, K, L, M, N): each line is played in a linked 1v1 (and a seated person where a choice exists)
// and the effect is checked in the game state, not in the log text. Scenes: tests/engine/ct51-lib.js.
const X = require('./ct51-lib.js')(['Ichorclaw Myr', 'Imposter Mech', "Innkeeper's Talent", 'Inscription of Abundance', 'Ixhel, Scion of Atraxa', 'Kaya the Inexorable', "Kenrith's Transformation", 'Kismet', 'Knacksaw Clique', "Kraum, Ludevic's Opus", "Legolas's Quick Reflexes", 'Leonin Relic-Warder', 'Lethal Scheme', 'Liliana of the Veil', 'Liliana, the Last Hope', 'Maha, Its Feathers Night', 'March of Otherworldly Light', 'Merfolk Trickster', 'Mnemonic Betrayal', 'Monologue Tax', 'Mystic Confluence', 'Nicol Bolas, Dragon-God', 'Null Elemental Blast', 'Nazgûl', 'Grave Titan', 'Shivan Dragon', 'Memnite']);
const { G, D, check, inst, putOn, lands, T, duel, cast, names, seated, has, inGy, inEx, inHand } = X;
const tx = ev => (ev || []).map(e => e.text || '').filter(Boolean).join(' | ');

// ---- Mystic Confluence: three modes of bounce / draw (it used to read Fiery Confluence's "2 damage to each opponent")
T('Mystic Confluence (cast): modes return their creatures or draw, and deal no damage', () => {
  const s = duel(); lands(s.a, 5, 'Island'); const w = putOn(s.b, 'Serra Angel'), l0 = s.b.life, h0 = s.a.hand.length;
  const r = cast(s.a, 'Mystic Confluence', true);
  check('their Serra Angel went back to their hand', !has(s.b, w) && inHand(s.b, 'Serra Angel'), names(s.b));
  check('the unused modes drew cards (three modes in all)', s.a.hand.length - h0 >= 2, 'hand ' + h0 + '->' + s.a.hand.length);
  check('no damage to the opponent (it is not Fiery Confluence)', s.b.life === l0, 'life ' + l0 + '->' + s.b.life + ' ' + tx(r.ev));
});
T('Mystic Confluence (seated person): three mode questions, the person bounces two creatures and draws one', () => {
  const s = duel(); lands(s.a, 5, 'Island'); const w1 = putOn(s.b, 'Serra Angel'), w2 = putOn(s.b, 'Wurmcoil Engine'), h0 = s.a.hand.length; let n = 0;
  const qs = seated(s.a, (d) => { if (d.kind === 'mode') { n++; return n <= 2 ? d.options.find(o => o.mode === 'bounce') : d.options.find(o => o.mode === 'draw'); } if (d.kind === 'target') return d.options.find(o => o.card && o.card === (n === 1 ? w1.card : w2.card)) || d.options[0]; }, () => { cast(s.a, 'Mystic Confluence', true); });
  check('asked the mode three times', qs.filter(q => q.d.kind === 'mode').length === 3, qs.map(q => q.d.kind).join());
  check('both creatures are back in their hand and exactly one card was drawn', !has(s.b, w1) && !has(s.b, w2) && inHand(s.b, 'Serra Angel') && inHand(s.b, 'Wurmcoil Engine') && s.a.hand.length - h0 === 1, names(s.b) + ' hand ' + h0 + '->' + s.a.hand.length);
});

// ---- Liliana of the Veil -6: the caster separates, the target player chooses the pile (both seats: autopilot or a seated person)
function piles(o) {
  const s = duel(); const l = putOn(s.a, 'Liliana of the Veil'); l.loyalty = 6; const ps = ['Shivan Dragon', 'Serra Angel', 'Llanowar Elves', 'Memnite'].map(n => putOn(s.b, n));
  const i = G.loyaltyState(s.a, l).list.findIndex(x => /two piles/i.test(x.text)); const asked = [];
  const run = () => G.useLoyalty(s.a, l, i);
  const hook = (g, fn) => { g.ask = (gg, d) => { const q = D.question(gg, d); asked.push(d.kind + ':' + d.what); return fn(d, q); }; };
  if (o.caster) hook(s.a, o.caster); if (o.target) hook(s.b, o.target);
  try { run(); } finally { s.a.ask = null; s.b.ask = null; }
  return { s, ps, asked, left: s.b.battlefield.map(p => p.card.name) };
}
T('Liliana of the Veil -6 (autopilots both seats): one pile of their permanents is sacrificed, nobody is asked', () => {
  const r = piles({}); check('some permanents but not all are gone', r.left.length > 0 && r.left.length < 4, r.left.join()); check('nobody was asked', r.asked.length === 0);
});
T('Liliana of the Veil -6 (seated caster): the caster splits the piles, the autopilot target gives up one whole pile', () => {
  const r = piles({ caster: (d) => (d.kind === 'sacrifice' && d.what === 'pile' ? d.options.filter(o => /Shivan/.test(o.card.name)) : undefined) });
  check('the caster was asked to separate', r.asked.includes('sacrifice:pile'), r.asked.join());
  check('exactly one of the caster\'s piles was sacrificed: either the Dragon alone or the other three', (r.left.length === 1 && r.left[0] === 'Shivan Dragon') || (r.left.length === 3 && !r.left.includes('Shivan Dragon')), r.left.join());
});
T('Liliana of the Veil -6 (seated target): the target player chooses which pile to sacrifice', () => {
  let offered = null; const r = piles({ target: (d) => { if (d.kind === 'mode' && d.what === 'piles') { offered = d.options.map(o => o.text); return d.options[0]; } } });
  check('the target was offered two piles', offered && offered.length === 2, String(offered));
  check('the pile they picked (pile 1) is gone, the other stays', r.left.length > 0 && r.left.length < 4 && !offered[0].split(': ')[1].split(', ').some(n => r.left.includes(n)), offered && offered[0] + ' | left ' + r.left.join());
});

X.done();
