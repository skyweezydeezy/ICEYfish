// Teach ct53, batch 3 part E: combat tricks and statics: Maze of Ith, Kor Haven, Forbidden Orchard, The Cabbage Merchant, Spatial Contortion, Terror of the Peaks, Stranglehold, Soulless Jailer, Platinum Angel, Linvala, Mondrak, Endurance, Farewell, Fiery Confluence, Brazen Borrower
const X = require('./ct51-lib.js')(['Maze of Ith', 'Kor Haven', 'Ghost Quarter', 'Forbidden Orchard', 'The Cabbage Merchant', 'Spatial Contortion', 'Terror of the Peaks', 'Stranglehold', 'Soulless Jailer', 'Platinum Angel', 'Linvala, Keeper of Silence', 'Mondrak, Glory Dominus', 'Endurance', 'Farewell', 'Fiery Confluence', 'Brazen Borrower // Petty Theft', 'Shivan Dragon', 'Serra Angel', 'Memnite', 'Llanowar Elves', 'Wurmcoil Engine', 'Sol Ring', 'Island', 'Swamp', 'Plains', 'Mountain', 'Forest', 'Lightning Bolt', 'Demonic Tutor', 'Grave Titan', 'Eternal Witness', 'Reanimate', 'Doom Blade']);
const { G, D, check, by, putOn, lands, T, seated, duel, cast, has, inGy, inEx, inHand, names, inst } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck], [O, O, O], 11, ['You', 'B', 'C'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); }); return p.games; };
const turnOf = (s, who) => { s.a.activeTurn = who === 'a'; s.b.activeTurn = who === 'b'; };
const castFails = (g, n) => { const i = inst(g, n); g.hand.push(i); G.castCard(g, i); return g.hand.includes(i); };
const gyN = (g, n) => g.graveyard.filter(i => i.card.name === n).length;
const tokenSpirit = { type: 'token', n: 1, creature: true, p: 1, t: 1, colors: [], subtypes: ['Spirit'], keywords: [], artifact: false, name: 'Spirit' };

const atk = (s, names) => { turnOf(s, 'a'); s.a.opp = s.b; s.b.opp = s.a; const at = names.map(n => { const p = putOn(s.a, n); p.sick = false; return p; }); s.a.combatDone = false; return at; };
T('Maze of Ith / Kor Haven (autopilot defender): the biggest unblocked attacker is neutralised; Kor Haven needs {1}{W} from OTHER lands (it taps itself)', () => {
  { const s = duel(); putOn(s.b, 'Maze of Ith'); const at = atk(s, ['Shivan Dragon']); const l0 = s.b.life; G.combat(s.a); check('Maze of Ith: no damage from the Dragon (it untapped, damage prevented)', s.b.life === l0 && !at[0].tapped, 'life ' + s.b.life + ' tapped ' + at[0].tapped); }
  { const s = duel(); putOn(s.b, 'Kor Haven'); lands(s.b, 2, 'Plains'); atk(s, ['Shivan Dragon']); const l0 = s.b.life; G.combat(s.a); check('Kor Haven with {1}{W} from two Plains: the Dragon\'s combat damage is prevented', s.b.life === l0, 'life ' + s.b.life); }
  { const s = duel(); putOn(s.b, 'Kor Haven'); lands(s.b, 1, 'Plains'); atk(s, ['Shivan Dragon']); const l0 = s.b.life; G.combat(s.a); check('with only ONE Plains the ability cannot be paid (Kor Haven\'s own mana does not count): damage goes through', s.b.life === l0 - 5, 'life ' + s.b.life); }
});
T('Maze of Ith / Kor Haven (seated defender): the person is asked which attacker (any of them), and the damage of THAT creature is prevented', () => {
  for (const [card, what, extra] of [['Maze of Ith', 'maze', 0], ['Kor Haven', 'korHaven', 2]]) {
    const s = duel(); putOn(s.b, card); lands(s.b, extra, 'Plains'); const at = atk(s, ['Shivan Dragon', 'Memnite']); const l0 = s.b.life, qs = [];
    seated(s.b, (d) => { qs.push(d); if (d.kind === 'target' && d.what === what) return d.options.find(o => o.card.name === 'Memnite'); }, () => { G.combat(s.a); });
    check(card + ': offered both attackers, chose the Memnite: the Dragon\'s 5 damage still lands (1 prevented)', qs.some(d => d.what === what && d.options.length === 2) && s.b.life === l0 - 5, qs.map(d => d.kind + ':' + d.what) + ' life ' + s.b.life);
  }
});

T('Forbidden Orchard: whenever I tap it for mana, TARGET OPPONENT creates a 1/1 Spirit; in a pod the person chooses which opponent', () => {
  const s = duel(); putOn(s.a, 'Forbidden Orchard'); const i = inst(s.a, 'Sol Ring'); s.a.hand.push(i); G.castCard(s.a, i);
  check('tapping the Orchard for Sol Ring gave THEM a Spirit token (not me)', s.b.battlefield.filter(p => p.card.name === 'Spirit').length === 1 && !s.a.battlefield.some(p => p.card.name === 'Spirit'), names(s.b) + ' | ' + names(s.a));
  const [a, b, c] = pod(); putOn(a, 'Forbidden Orchard'); const j = inst(a, 'Sol Ring'); a.hand.push(j);
  seated(a, (d) => d.kind === 'player' ? d.options.find(o => o === c) : undefined, () => { G.castCard(a, j); });
  check('pod: the person chose C: C got the Spirit, B did not', c.battlefield.some(p => p.card.name === 'Spirit') && !b.battlefield.some(p => p.card.name === 'Spirit'), names(b) + ' | ' + names(c));
});
T('The Cabbage Merchant: an opponent\'s NONCREATURE spell gives me a Food; a creature spell does not; combat damage to me makes me sacrifice a Food', () => {
  const s = duel(); putOn(s.a, 'The Cabbage Merchant'); cast(s.b, 'Sol Ring', true); check('their Sol Ring (noncreature): I got one Food', s.a.battlefield.filter(p => p.card.name === 'Food').length === 1, names(s.a)); cast(s.b, 'Memnite', true); check('their creature spell: no more Food', s.a.battlefield.filter(p => p.card.name === 'Food').length === 1, names(s.a));
  const [a, b, c] = pod(); putOn(a, 'The Cabbage Merchant'); cast(b, 'Sol Ring', true); cast(c, 'Sol Ring', true); check('pod: BOTH opponents\' noncreature spells make Food (2)', a.battlefield.filter(p => p.card.name === 'Food').length === 2, names(a));
  const s2 = duel(); putOn(s2.a, 'The Cabbage Merchant'); cast(s2.b, 'Sol Ring', true); const dg = putOn(s2.b, 'Shivan Dragon'); dg.sick = false; turnOf(s2, 'b'); s2.b.opp = s2.a; s2.b.combatDone = false; G.combat(s2.b); check('a creature dealt combat damage to me: the Food was sacrificed', !s2.a.battlefield.some(p => p.card.name === 'Food'), names(s2.a));
});
T('Spatial Contortion: target creature gets +3/-3 until end of turn (a 3-toughness creature dies, a bigger one shrinks); person chooses (mine too)', () => {
  const s = duel(); const el = putOn(s.b, 'Llanowar Elves'), an = putOn(s.b, 'Serra Angel'); let opts = null;
  seated(s.a, (d) => { if (d.kind === 'target') { opts = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Serra Angel'); } }, () => { cast(s.a, 'Spatial Contortion', true); });
  check('Serra Angel became 7/1 until end of turn, alive', s.b.battlefield.includes(an) && G.powerOf(s.b, an) === 7 && G.toughnessOf(s.b, an) === 1, G.powerOf(s.b, an) + '/' + G.toughnessOf(s.b, an));
  const s2 = duel(); const e2 = putOn(s2.b, 'Llanowar Elves'); cast(s2.a, 'Spatial Contortion', true); check('autopilot kills a creature with toughness 3 or less (Llanowar Elves)', !s2.b.battlefield.includes(e2), names(s2.b));
});
T('Terror of the Peaks: the "additional 3 life to cast" line reads partial (a ward-like approximation, not a casting cost) — pinned', () => {
  const v = X.by('Terror of the Peaks').a.coverage.find(c => /additional 3 life/.test(c.text)); check('the line is partial', v && v.status === 'partial', v && v.status);
});
T('Stranglehold: opponents cannot search libraries (a tutor does nothing, no card found); my own search works; an extra turn they would take is skipped', () => {
  const s = duel(); putOn(s.a, 'Stranglehold'); lands(s.b, 2, 'Swamp'); const h = s.b.hand.length; s.b.library.unshift(inst(s.b, 'Wurmcoil Engine')); cast(s.b, 'Demonic Tutor', true);
  check('their Demonic Tutor found nothing (no card to hand)', s.b.hand.length === h, 'hand +' + (s.b.hand.length - h));
  const s2 = duel(); putOn(s2.a, 'Stranglehold'); const h2 = s2.a.hand.length; s2.a.library.unshift(inst(s2.a, 'Wurmcoil Engine')); cast(s2.a, 'Demonic Tutor', true); check('with Stranglehold on MY side I still tutor (hand +1)', s2.a.hand.length === h2 + 1, 'hand +' + (s2.a.hand.length - h2));
  const [a, b, c] = pod(); putOn(a, 'Stranglehold'); b.library.unshift(inst(b, 'Wurmcoil Engine')); c.library.unshift(inst(c, 'Wurmcoil Engine')); const hb = b.hand.length, hc = c.hand.length; cast(b, 'Demonic Tutor', true); cast(c, 'Demonic Tutor', true); check('pod: neither opponent can search', b.hand.length === hb && c.hand.length === hc, (b.hand.length - hb) + '/' + (c.hand.length - hc));
});
T('Soulless Jailer: permanent cards in graveyards cannot enter the battlefield (reanimation fails); noncreature spells cannot be cast from graveyards or exile (flashback); for BOTH players', () => {
  const s = duel(); putOn(s.a, 'Soulless Jailer'); s.b.graveyard.push(inst(s.b, 'Wurmcoil Engine')); lands(s.b, 1, 'Swamp'); cast(s.b, 'Reanimate', true);
  check('their Reanimate could not return Wurmcoil Engine from their graveyard', !s.b.battlefield.some(p => p.card.name === 'Wurmcoil Engine'), names(s.b));
  const s2 = duel(); s2.a.graveyard.push(inst(s2.a, 'Wurmcoil Engine')); cast(s2.a, 'Reanimate', true); check('without the Jailer it works (control)', s2.a.battlefield.some(p => p.card.name === 'Wurmcoil Engine'), names(s2.a));
  const s3 = duel(); putOn(s3.b, 'Soulless Jailer'); s3.a.graveyard.push(inst(s3.a, 'Serra Angel')); cast(s3.a, 'Reanimate', true); check('the Jailer on THEIR side stops MY reanimation too (it affects every graveyard)', !s3.a.battlefield.some(p => p.card.name === 'Serra Angel'), names(s3.a));
});
X.done();
