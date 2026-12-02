// NL-UW (TEACH): neutral-queue lines U-V-W, oracle-probe leftovers, Geometer's Arthropod (look at the top X), Harmonized Trio, Dermotaxi.
const X = require('./ct51-lib.js')(["Geometer's Arthropod", 'Fireball', 'Gitaxian Probe', 'Opt', 'The One Ring', 'Etali, Primal Conqueror // Etali, Primal Sickness', 'Ugin, Eye of the Storms', 'Harmonized Trio // Brainstorm', 'Dermotaxi', 'Grave Titan', 'Doom Blade', 'Lightning Bolt']);
const { G, D, check, inst, putOn, lands, T, duel, bare, cast, inHand } = X;

T("Geometer's Arthropod: casting a spell with {X} looks at the top X cards and puts one into the hand", () => {
  const g = bare(); lands(g, 6, 'Mountain'); putOn(g, "Geometer's Arthropod");
  g.library.length = 0; for (let i = 0; i < 12; i++) g.library.push(inst(g, 'Plains')); g.library[2] = inst(g, 'Grave Titan');
  const lib0 = g.library.length, h0 = g.hand.length;
  const i = inst(g, 'Fireball'); g.hand.push(i); G.setOracleLog && G.setOracleLog(true);
  i.extraX = 2;          // X = 3: the Grave Titan third from the top is within reach
  const ev = G.castCard(g, i, true) || []; G.flushLeaves && G.flushLeaves(g, ev);
  check('exactly one card of the top three went to the hand (library lost one, never NaN)', g.library.length === lib0 - 1, 'lib ' + lib0 + '->' + g.library.length);
  check('the best of the three (Grave Titan) is the card taken', inHand(g, 'Grave Titan'), g.hand.map(x => x.card.name).join());
  check('the rest went to the bottom', g.library.slice(-2).every(x => x.card.name === 'Plains'));
});
X.done();
