// Teach ct51 (owner: "Cards with neutral lines need to be tested and implemented correctly"), batch 1 of docs/teach/neutral-queue.txt, part A (destroy, exile, damage).
// Every line here reads 'neutral' (nothing happens in a solo goldfish) but must be BUILT and TESTED in a two-player match: real casts through G.castCard, an opponent board, and a seated person (g.ask) where the caster has choices.
const X = require('./ct51-lib.js')(['Abrade','Cut Down','Infernal Grasp','Feed the Swarm','Mortify','Fateful Absence','Hagra Mauling // Hagra Broodpit','Deadly Rollick',"Sandbenders' Storm",'Scour from Existence',"Bloodchief's Thirst",'Rapid Hybridization','Pongify',"Assassin's Trophy",'Krosan Grip',"Nature's Claim",'Sundering Growth','Despark']);
const { G, D, check, by, bare, inst, putOn, lands, T, seated, duel, cast, has, inGy, inEx, inHand, names, isC, offered, big, small, angel } = X;

T('Abrade: 3 damage to a creature OR destroy an artifact (a mode choice); the opponent keeps what is not hit', () => {
  { const s = duel(); lands(s.a, 4, 'Mountain'); const e = small(s.b), ring = putOn(s.b, 'Sol Ring'); cast(s.a, 'Abrade', true); check('Abrade: the autopilot hits the creature or the artifact, not both', (has(s.b, e) ? 1 : 0) + (has(s.b, ring) ? 1 : 0) === 1, names(s.b)); }
  { const s = duel(); lands(s.a, 4, 'Mountain'); const a4 = angel(s.b); cast(s.a, 'Abrade', true); check('Abrade: 3 damage does not kill a 4-toughness Serra Angel', has(s.b, a4)); }
  { const s = duel(); lands(s.a, 4, 'Mountain'); const e = small(s.b); const qs = seated(s.a, d => (d.kind === 'mode') ? [d.options[0]] : undefined, () => { cast(s.a, 'Abrade', true); }); check('Abrade: a person is asked which mode', qs.some(x => x.d.kind === 'mode'), qs.map(x => x.d.kind).join()); check('Abrade (person, damage mode): the Elves die', !has(s.b, e), names(s.b)); }
});
T('Cut Down: total power and toughness 5 or less only (Elves 1+1 dies, Angel 4+4 does not)', () => {
  { const s = duel(); lands(s.a, 2, 'Swamp'); const e = small(s.b), a4 = angel(s.b); cast(s.a, 'Cut Down', true); check('Cut Down kills the Elves and leaves the Angel', !has(s.b, e) && has(s.b, a4), names(s.b)); }
  { const s = duel(); const a4 = angel(s.b); cast(s.a, 'Cut Down', true); check('Cut Down with only an Angel out: nothing dies', has(s.b, a4)); }
  { const s = duel(); small(s.b); angel(s.b); const o = offered(s.a, 'Cut Down'); check('Cut Down (person): only the Elves are legal targets', o && o.length === 1 && o[0] === 'Llanowar Elves', o && o.join()); }
});
T('Infernal Grasp: destroys the creature and its caster loses 2 life', () => { const s = duel(); const a4 = angel(s.b); const l = s.a.life; cast(s.a, 'Infernal Grasp', true); check('Angel dies, caster -2, the opponent loses nothing', !has(s.b, a4) && s.a.life === l - 2 && s.b.life === 40, names(s.b) + ' ' + (s.a.life - l)); });
T('Feed the Swarm: opp creature or enchantment only; the caster loses life equal to its mana value', () => {
  { const s = duel(); const a4 = angel(s.b); const l = s.a.life; cast(s.a, 'Feed the Swarm', true); check('Angel (MV 5) dies, caster loses 5', !has(s.b, a4) && s.a.life === l - 5, (s.a.life - l)); }
  { const s = duel(); const mine = putOn(s.a, 'Llanowar Elves'), rs = putOn(s.b, 'Rhystic Study'); cast(s.a, 'Feed the Swarm', true); check('Feed the Swarm: my own Elves are not targeted; the opponent enchantment goes', has(s.a, mine) && !has(s.b, rs), names(s.a) + '/' + names(s.b)); }
  { const s = duel(); putOn(s.a, 'Llanowar Elves'); putOn(s.b, 'Sol Ring'); const o = offered(s.a, 'Feed the Swarm'); check('Feed the Swarm (person): nothing legal (my Elves and their artifact)', !o || o.length === 0, o && o.join()); }
});
T('Mortify / Fateful Absence / Bloodchief\'s Thirst / Sandbenders\' Storm / Hagra Mauling / Deadly Rollick / Scour from Existence', () => {
  { const s = duel(); const rs = putOn(s.b, 'Rhystic Study'); cast(s.a, 'Mortify', true); check('Mortify destroys an enchantment', !has(s.b, rs)); }
  { const s = duel(); putOn(s.b, 'Sol Ring'); const o = offered(s.a, 'Mortify'); check('Mortify (person): an artifact is not a legal target', !o || !o.includes('Sol Ring'), o && o.join()); }
  { const s = duel(); const a4 = angel(s.b); cast(s.a, 'Fateful Absence', true); check('Fateful Absence: destroyed, its CONTROLLER investigates (the Clue is theirs)', !has(s.b, a4) && s.b.battlefield.some(p => p.token && /Clue/.test(p.card.name)) && !s.a.battlefield.some(p => p.token), names(s.b) + '/' + names(s.a)); }
  { const s = duel(); const e = small(s.b), a4 = angel(s.b); cast(s.a, "Bloodchief's Thirst", true); check("Bloodchief's Thirst unkicked: only MV 2 or less (Elves), not the Angel", !has(s.b, e) && has(s.b, a4), names(s.b)); }
  { const s = duel(); small(s.b); angel(s.b); const o = offered(s.a, "Bloodchief's Thirst"); check("Bloodchief's Thirst (person): only the Elves are offered unkicked", o && o.length === 1 && o[0] === 'Llanowar Elves', o && o.join()); }
  { const s = duel(); lands(s.a, 6, 'Swamp'); const a4 = angel(s.b); const qs = seated(s.a, d => (d.kind === 'protect' && /Kick/.test(String(d.options && d.options[0])) ? d.options[0] : undefined), () => { cast(s.a, "Bloodchief's Thirst"); }); check("Bloodchief's Thirst: a person is offered the kicker", qs.some(x => x.d.kind === 'protect' && /Kick/.test(String(x.d.options[0]))), qs.map(x => x.d.kind).join()); check("Bloodchief's Thirst kicked: any creature, so the Angel dies", !has(s.b, a4), names(s.b)); }
  { const s = duel(); const e = small(s.b), w = big(s.b); cast(s.a, "Sandbenders' Storm", true); check("Sandbenders' Storm: power 4+ only (Wurmcoil dies, Elves live)", !has(s.b, w) && has(s.b, e), names(s.b)); }
  { const s = duel(); const e = small(s.b); cast(s.a, "Sandbenders' Storm", true); check("Sandbenders' Storm with only a 1-power creature: nothing dies", has(s.b, e)); }
  { const s = duel(); const a4 = angel(s.b); cast(s.a, 'Hagra Mauling // Hagra Broodpit', true); check('Hagra Mauling destroys the creature', !has(s.b, a4)); }
  { const s = duel(); lands(s.a, 4, 'Swamp'); lands(s.b, 1, 'Swamp'); const c = G.effectiveCost(s.a, inst(s.a, 'Hagra Mauling // Hagra Broodpit')); const s2 = duel(); putOn(s2.b, 'Sol Ring'); const c2 = G.effectiveCost(s2.a, inst(s2.a, 'Hagra Mauling // Hagra Broodpit')); const n = x => x.generic + x.pips.length; check('Hagra Mauling costs {1} less only if an opponent controls no basic lands', n(c) === n(c2) + 1, n(c) + ' vs ' + n(c2)); }
  { const s = duel(); const a4 = angel(s.b); cast(s.a, 'Deadly Rollick', true); check('Deadly Rollick exiles the creature', !has(s.b, a4) && inEx(s.b, 'Serra Angel'), names(s.b)); }
  { const s = duel(); const sr = putOn(s.b, 'Sol Ring'); cast(s.a, 'Scour from Existence', true); check('Scour from Existence exiles any permanent', !has(s.b, sr) && inEx(s.b, 'Sol Ring')); }
});
X.done();
