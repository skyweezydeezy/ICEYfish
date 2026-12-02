// REVIEW318: six engine findings from the PR #318 review (Endbringer vs ability locks, Mikaeus vs damage prevention, Time Stop in an opponent's turn,
// protection spells' targets, must-attack creatures vs attack taxes, steal-target restrictions). Every case runs in a real two-player match.
const X = require('./ct51-lib.js')(['Endbringer', 'Cursed Totem', 'Mikaeus, the Unhallowed', 'Glacial Chasm', 'Trophy Mage', 'Shivan Dragon', 'Time Stop', 'Shelter', 'Doom Blade', 'Alexios, Deimos of Kosmos', 'Ghostly Prison', 'Grave Titan', "Blue Sun's Twilight", 'Thieving Skydiver', 'Sol Ring', 'Lightning Bolt']);
const { G, check, putOn, T, duel, lands, seated, inst } = X;
const turnOf = (a, b) => { a.activeTurn = true; b.activeTurn = false; };
const declared = ev => { const d = ev.find(e => e.type === 'declare'); return d ? d.attackers.map(p => p.card.name) : []; };
const colorless = (g, n) => { g.floating = []; for (let i = 0; i < n; i++) g.floating.push({ src: null, colors: new Set(['C']), floating: true, eot: true }); };

// 1) Endbringer's defensive activation honours ability locks
T('1 Endbringer: Cursed Totem stops the defender activating it (autopilot defender)', () => {
  const s = duel(); turnOf(s.a, s.b); putOn(s.a, 'Grave Titan'); const en = putOn(s.b, 'Endbringer'); colorless(s.b, 1); putOn(s.a, 'Cursed Totem');
  check('precondition: abilBlocked(Endbringer)', G.abilBlocked(s.b, en, false));
  const ev = G.combat(s.a);
  check('Endbringer stays untapped, mana unspent, Titan attacks', !en.tapped && s.b.floating.length === 1 && declared(ev).includes('Grave Titan'), `${en.tapped} ${s.b.floating.length} ${declared(ev)}`);
});
T('1 Endbringer: Cursed Totem, a seated defender is not even asked', () => {
  const s = duel(); turnOf(s.a, s.b); putOn(s.a, 'Grave Titan'); const en = putOn(s.b, 'Endbringer'); colorless(s.b, 1); putOn(s.b, 'Cursed Totem');
  const qs = seated(s.b, d => (d.kind === 'protect' ? d.options[0] : undefined), () => { G.combat(s.a); });
  check('no protect question, Endbringer untapped', !qs.some(x => x.d.kind === 'protect') && !en.tapped, qs.map(x => x.d.kind).join());
});
T('1 Endbringer: on its controller\'s own turn (stops a blocker) the lock holds too', () => {
  const s = duel(); turnOf(s.b, s.a); putOn(s.b, 'Grave Titan'); putOn(s.a, 'Shivan Dragon'); const en = putOn(s.b, 'Endbringer'); colorless(s.b, 1); putOn(s.a, 'Cursed Totem');
  const ev = G.combat(s.b);
  check('no "can\'t block" note and the mana is unspent (Endbringer itself may attack)', !ev.some(e => e.type === 'note' && /can't block this turn/.test(e.text)) && s.b.floating.length === 1, s.b.floating.length);
  const t = duel(); turnOf(t.b, t.a); putOn(t.b, 'Grave Titan'); putOn(t.a, 'Shivan Dragon'); putOn(t.b, 'Endbringer'); colorless(t.b, 1);
  check('control: without the lock the note appears', G.combat(t.b).some(e => e.type === 'note' && /can't block this turn/.test(e.text)));
});
T('1 Endbringer: without a lock it still works (control)', () => {
  const s = duel(); turnOf(s.a, s.b); putOn(s.a, 'Grave Titan'); const en = putOn(s.b, 'Endbringer'); colorless(s.b, 1);
  const ev = G.combat(s.a); check('control: Endbringer taps, Titan cannot attack', en.tapped && !declared(ev).includes('Grave Titan'));
});

// 2) Mikaeus destroys only Humans that actually dealt damage to the player
T('2 Mikaeus: damage prevented (Glacial Chasm) means no destruction', () => {
  const s = duel(); turnOf(s.a, s.b); putOn(s.b, 'Mikaeus, the Unhallowed'); putOn(s.b, 'Glacial Chasm'); const hu = putOn(s.a, 'Trophy Mage');
  s.a.forceAttackers = [hu.iid]; s.b.forcedBlocks = {}; G.combat(s.a); s.a.forceAttackers = null;
  check('defender still at 40 and the Human survives', s.b.life === 40 && s.a.battlefield.includes(hu), `${s.b.life} ${s.a.battlefield.includes(hu)}`);
});
T('2 Mikaeus: control without prevention still destroys', () => {
  const s = duel(); turnOf(s.a, s.b); putOn(s.b, 'Mikaeus, the Unhallowed'); const hu = putOn(s.a, 'Trophy Mage');
  s.a.forceAttackers = [hu.iid]; s.b.forcedBlocks = {}; G.combat(s.a); s.a.forceAttackers = null;
  check('Human destroyed, life < 40', s.b.life < 40 && !s.a.battlefield.includes(hu), `${s.b.life}`);
});

// 5) must-attack vs an attack tax
T('5 Alexios + Ghostly Prison: declining the tax means no attack, forests untapped', () => {
  const s = duel(); turnOf(s.a, s.b); const al = putOn(s.a, 'Alexios, Deimos of Kosmos'); lands(s.a, 2, 'Forest'); putOn(s.b, 'Ghostly Prison');
  s.a.forceAttackers = []; const ev = G.combat(s.a); s.a.forceAttackers = null;
  check('Alexios does not attack, Forests untapped', !declared(ev).includes(al.card.name) && s.a.battlefield.filter(p => p.card.name === 'Forest').every(p => !p.tapped), `${declared(ev)} ${s.a.battlefield.filter(p => p.tapped).length}`);
});
T('5 Alexios without a tax still must attack (control)', () => {
  const s = duel(); turnOf(s.a, s.b); const al = putOn(s.a, 'Alexios, Deimos of Kosmos'); putOn(s.b, 'Serra Angel');
  s.a.forceAttackers = []; const ev = G.combat(s.a); s.a.forceAttackers = null;
  check('Alexios still attacks', declared(ev).includes(al.card.name), declared(ev));
});
// 3) Time Stop cast in an opponent's turn ends THAT turn
const spare = (g, n) => { const i = inst(g, n); g.hand.push(i); return i; };
T("3 Time Stop: B casts it in A's turn; A can cast nothing more and combat does not happen", () => {
  const s = duel(); turnOf(s.a, s.b); lands(s.a, 3, 'Mountain'); lands(s.b, 4, 'Island'); lands(s.b, 2, 'Plains'); const ts = spare(s.b, 'Time Stop');
  const gt = putOn(s.a, 'Grave Titan');
  G.castCard(s.b, ts, true);
  const bolt = spare(s.a, 'Lightning Bolt'); const life = s.b.life; G.castCard(s.a, bolt);
  check("A's later Lightning Bolt does not resolve", s.b.life === life && s.a.hand.includes(bolt), `${s.b.life} ${s.a.hand.includes(bolt)}`);
  const ev = G.combat(s.a); check('A has no combat this turn', !ev.some(e => e.type === 'declare'));
});
T('3 Time Stop on its own turn still ends it (control)', () => {
  const s = duel(); turnOf(s.a, s.b); lands(s.a, 4, 'Island'); lands(s.a, 2, 'Plains'); const ts = spare(s.a, 'Time Stop'); G.castCard(s.a, ts, true);
  const bolt = spare(s.a, 'Lightning Bolt'); lands(s.a, 1, 'Mountain'); G.castCard(s.a, bolt);
  check('own-turn Time Stop: nothing more resolves', s.a.hand.includes(bolt));
});
// 4) protSpell: the creature is locked as the spell is cast, and checked as it resolves
T('4 protSpell: the target is locked at cast time and the opponent sees it', () => {
  const s = duel(); s.b.activeTurn = true; s.a.activeTurn = false; lands(s.b, 4, 'Plains'); lands(s.b, 2, 'Forest'); const w = putOn(s.b, 'Wurmcoil Engine'); putOn(s.b, 'Serra Angel');
  const ps = spare(s.b, 'Shelter'); let seen = null; lands(s.a, 2, 'Swamp'); spare(s.a, 'Doom Blade');
  s.b.ask = (g, d) => { if (d.kind === 'target') return d.options.find(o => o === w) || undefined; return undefined; };
  s.a.ask = (g, d) => { if (d.kind === 'counter' && !seen) seen = d.targets || []; return undefined; };
  G.castCard(s.b, ps, true); s.a.ask = null; s.b.ask = null;
  check('the opposing player saw Wurmcoil Engine as Shelter\'s target while answering', !!seen && seen.some(t => t.iid === w.iid), JSON.stringify(seen && seen.map(t => t.name)));
});
T('4 protSpell: target removed in response, Shelter does nothing for another creature', () => {
  const s = duel(); s.b.activeTurn = true; s.a.activeTurn = false; lands(s.b, 4, 'Plains'); lands(s.b, 2, 'Forest'); const w = putOn(s.b, 'Wurmcoil Engine'), an = putOn(s.b, 'Serra Angel');
  const ps = spare(s.b, 'Shelter');
  s.b.ask = (g, d) => (d.kind === 'target' ? d.options.find(o => o === w) : undefined);
  // the answer: Wurmcoil Engine leaves before Shelter resolves (the opposing Doom Blade)
  s.a.ask = (g, d) => { if (g.pendingSpell && w && s.b.battlefield.includes(w)) { G.leavePerm(s.b, w, []); } return undefined; };
  G.castCard(s.b, ps, true); s.a.ask = null; s.b.ask = null;
  check('Serra Angel did not gain protection', !(an.protColors && an.protColors.size), an.protColors && [...an.protColors].join());
});
T('4 protSpell: unanswered, the locked creature is protected (control)', () => {
  const s = duel(); s.b.activeTurn = true; s.a.activeTurn = false; lands(s.b, 4, 'Plains'); lands(s.b, 2, 'Forest'); const w = putOn(s.b, 'Wurmcoil Engine'); putOn(s.b, 'Serra Angel');
  const ps = spare(s.b, 'Shelter'); s.b.ask = (g, d) => (d.kind === 'target' ? d.options.find(o => o === w) : d.kind === 'color' ? 'B' : undefined);
  G.castCard(s.b, ps, true); s.b.ask = null;
  check('Wurmcoil Engine gained protection', !!(w.protColors && w.protColors.size), w.protColors && [...w.protColors].join());
});
// 6) steal target lists carry the same restrictions as the autopilot's pick
const offeredTo = (g, play) => { let opts = null; const qs = X.seated(g, (d, q) => { if (d.kind === 'target' && d.what === 'steal' && !opts) { opts = (d.options || []).map(o => o.card.name); return d.options.slice(-1)[0]; } return undefined; }, play); return opts; };
T("6 Blue Sun's Twilight: a seated caster is offered only creatures with mana value X or less", () => {
  const s = duel(); turnOf(s.a, s.b); lands(s.a, 6, 'Island'); putOn(s.b, 'Wurmcoil Engine'); putOn(s.b, 'Llanowar Elves'); putOn(s.b, 'Serra Angel');
  const c = spare(s.a, "Blue Sun's Twilight"); c.extraX = 0;
  const opts = offeredTo(s.a, () => { G.castCard(s.a, c, true); });
  const stolen = s.a.battlefield.filter(p => p.owner === s.b || p.stolen).map(p => p.card.name);
  check('Wurmcoil Engine (mana value 6) and Serra Angel (5) are not offered at X=1', !!opts && opts.length > 0 && !opts.includes('Wurmcoil Engine') && !opts.includes('Serra Angel') && opts.includes('Llanowar Elves'), JSON.stringify(opts));
  check('what is stolen is legal (never Wurmcoil Engine)', !s.a.battlefield.some(p => p.card.name === 'Wurmcoil Engine'), s.a.battlefield.map(p => p.card.name).join());
});
T('6 Thieving Skydiver kicked: a seated caster is offered only artifacts with mana value X or less', () => {
  const s = duel(); turnOf(s.a, s.b); lands(s.a, 5, 'Island'); putOn(s.b, 'Wurmcoil Engine'); putOn(s.b, 'Sol Ring'); putOn(s.b, 'Serra Angel'); putOn(s.b, 'Llanowar Elves');
  const c = spare(s.a, 'Thieving Skydiver'); let X = null;
  const opts = offeredTo(s.a, () => { G.castCard(s.a, c); X = c.kickX; });
  check('only the Sol Ring is offered (an artifact, mana value 1 <= X; no Angel, Elves, or Wurmcoil Engine over X)', !!opts && opts.every(n => n === 'Sol Ring' || (n === 'Wurmcoil Engine' && X >= 6)), JSON.stringify(opts) + ' X=' + X);
});
X.done();
