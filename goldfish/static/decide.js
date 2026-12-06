/* ICEYfish - a person's choices in a played game (1v1 and Pod).

   The engine (sim.js) is synchronous and resolves every effect at once; a person's answer is not. So a played game asks first and
   resolves afterwards. An engine call is tried on an exact copy of the game and stops at the first choice the engine would make for the
   person's seat. The page asks, adds the answer to the list and tries again from the start; once a try runs to the end, the same call
   is made on the real game with the same answers. The engine never waits, and nothing changes for simulated games: a game without a
   chooser (g.ask) takes the autopilot's pick everywhere, exactly as before.

   Also here: one turn as a list of steps (untap, upkeep, draw, main, combat, second main, end), so the played game can show the step
   and the log can say in which step a thing happened; and what can be cast at instant speed at the end of another player's turn. */
(function (root) {
  'use strict';
  const G = root.Goldfish || (typeof require !== 'undefined' ? require('./sim.js') : null);
  if (!G) return;

  // ---------- an exact copy of a game in progress ----------
  // Cards, decks and options are data the engine only reads, so the copy shares them. Everything else (zones, permanents, counters,
  // the match record, each player's random generator) is copied, keeping every cross-reference: a permanent's card instance, the
  // attacked player, the players of the match.
  const isCard = v => typeof v.name === 'string' && v.a && typeof v.a === 'object' && 'type_line' in v;
  const isDeck = v => v.tokenCache && Array.isArray(v.unique) && Array.isArray(v.library);
  function copyRnd(f) { const r = G.mulberry32(0); r.state(f.state()); return r; }
  // What the engine read off a card (card.a: its costs, triggers, mana...) is shared data too, and permanents point into it (a land's
  // "produce" is its card's). Those objects are remembered here, so a copy keeps pointing at the same ones.
  const cardData = new WeakSet(), known = new WeakSet();
  function own(card) {
    if (known.has(card)) return; known.add(card);
    const walk = v => { if (v === null || typeof v !== 'object' || cardData.has(v) || isCard(v)) return; cardData.add(v); if (v instanceof Set || v instanceof Map) v.forEach(walk); else for (const k of Object.keys(v)) walk(v[k]); };
    walk(card.a);
  }
  function ownAll(games) {
    for (const g of games) {
      for (const z of [g.library, g.hand, g.battlefield, g.graveyard, g.exile, g.command]) for (const i of z) if (i && i.card) own(i.card);
      if (g.deck) { g.deck.unique.forEach(own); for (const k of Object.keys(g.deck.tokenCache)) own(g.deck.tokenCache[k]); }
    }
  }
  function clonePod(games) {
    const seen = new Map();
    ownAll(games);
    const copy = (v, key) => {
      if (typeof v === 'function') return v.state ? copyRnd(v) : v;
      if (v === null || typeof v !== 'object') return v;
      if (isCard(v)) { own(v); return v; }
      if (key === 'opts' || isDeck(v) || cardData.has(v)) return v;
      const had = seen.get(v); if (had) return had;
      let c;
      if (Array.isArray(v)) { c = new Array(v.length); seen.set(v, c); for (let i = 0; i < v.length; i++) c[i] = copy(v[i]); return c; }
      if (v instanceof Set) { c = new Set(); seen.set(v, c); for (const x of v) c.add(copy(x)); return c; }
      if (v instanceof Map) { c = new Map(); seen.set(v, c); for (const [k, x] of v) c.set(copy(k), copy(x)); return c; }
      c = {}; seen.set(v, c);
      for (const k of Object.keys(v)) c[k] = k === '_bf' ? null : copy(v[k], k);          // _bf is a cache of the battlefield; it is rebuilt on demand
      return c;
    };
    return games.map(g => copy(g));
  }
  // The whole state of a pod as text: two games are in the same state exactly when their dumps are equal (used by the tests).
  // skip: more keys to leave out. SCRATCH: what the engine writes while it works out what a card costs (G.effectiveCost), recomputed
  // before it is used. Looking at a card (can it be cast?) writes them, so two devices showing different cards differ only there.
  const SCRATCH = new Set(['_delve', '_convoke', '_pitch', 'altTap', '_krrik', '_defiler', '_spree', '_af', '_mono', '_warped', '_phyLife', '_phyPick', '_dl']);
  function dump(games, skip) {
    const ids = new Map();
    ownAll(games);
    const walk = (v, key) => {
      if (key === 'opts' || key === '_bf' || key === 'choices' || key === 'ask' || (skip && skip.has(key))) return null;
      if (typeof v === 'function') return v.state ? 'rnd:' + v.state() : 'fn';
      if (v === null || typeof v !== 'object') return v === undefined ? null : v;
      if (isDeck(v)) return 'deck';
      if (isCard(v)) return 'card:' + v.name;
      if (ids.has(v)) return '#' + ids.get(v);
      if (!cardData.has(v) && !(Array.isArray(v) && !v.length)) ids.set(v, ids.size);                    // card data is compared by value; an empty list is not written out, so it takes no number (T-140: a queue created on demand by one path and not by the other made equal games number their objects differently)
      if (Array.isArray(v)) return v.map(x => walk(x));
      if (v instanceof Set) return { set: [...v].map(x => walk(x)).sort() };
      if (v instanceof Map) return { map: [...v].map(([k, x]) => [walk(k), walk(x)]) };
      const o = {};
      for (const k of Object.keys(v).sort()) { const w = walk(v[k], k); if (w !== null && w !== false && w !== 0 && w !== '' && !(Array.isArray(w) && !w.length)) o[k] = w; }
      return o;
    };
    return JSON.stringify(games.map(g => walk(g)));
  }

  // ---------- questions ----------
  const FX_WORDS = { draw: 'draw cards', token: 'make tokens', removal: 'remove a permanent', bounce: 'return a permanent to its owner\'s hand', damage: 'deal damage', burnCreature: 'deal damage to a creature',
    drain: 'drain life', gainLife: 'gain life', loseLife: 'lose life', counters: 'put counters on a creature', tutor: 'search your library', ramp: 'search for lands', pumpAll: 'pump your creatures', pumpOne: 'pump a creature',
    edict: 'an opponent sacrifices a creature', reanimate: 'return a creature from a graveyard', wrath: 'destroy creatures', treasure: 'make Treasure', scry: 'scry', mill: 'mill cards', discardSelf: 'discard', proliferate: 'proliferate',
    untapAll: 'untap permanents', extraTurn: 'take an extra turn', gyReturn: 'return a card from your graveyard', counter: 'counter a spell', loot: 'draw, then discard', food: 'make Food', tempt: 'the Ring tempts you' };
  const num = n => (typeof n === 'number' ? n : n === 'X' ? 'X' : null);
  const cap = w => String(w || '').replace(/^./, c => c.toUpperCase());
  function fxLabel(fx) {
    return (fx || []).map(f => {
      const n = num(f.n);
      switch (f.type) {
        case 'r1902Boost': return 'target Klingon gets +1/+1 and double strike until end of turn';          // R19-02
        case 'r2004Rule': return f.mode === 3 ? 'gain control of target nonland permanent an opponent controls; that opponent draws three cards' : 'target opponent gains control of target nonland permanent you control; if they do, you draw three cards';          // R20-04 Rules of Acquisition
        case 'r2004Pump': return 'target creature gets +X/+X until end of turn';          // R20-04 Captain Archer, Picard
        case 'r2106Reach': return 'target creature with a +1/+1 counter gains reach until end of turn';          // R21-06 Aquastrand Spider
        case 'r1902Rummage': return 'discard a card; if you do, draw two cards';
        case 'r1902Yard': return 'exile up to one target card from a graveyard';
        case 'r1703Untap2': return 'untap target permanent you control, then target player draws 2 cards';          // R18-01: Make It So, mode 1 (a readable label for the mode sheet)
        case 'famGy': return f.dd && f.dd.o && f.dd.o.mvMax === 'X' ? 'return target creature card with mana value X or less from your graveyard to the battlefield' : f.desc ? `return target ${f.desc} from your graveyard` : 'return a card from your graveyard';          // R22-04: Profane Command's mode label
        case 'r906Fear': return 'up to X target creatures gain fear until end of turn';          // R9-06: Profane Command
        case 'draw': return `draw ${n == null ? 'cards' : n + (n === 1 ? ' card' : ' cards')}`;
        case 'shrinkOne': return f.pump != null ? `target creature gets -${f.t === 'X' ? 'X' : (f.perSwamp ? 'N' : f.t)}/-${f.t === 'X' ? 'X' : (f.perSwamp ? 'N' : f.t)} until end of turn` : 'shrink a creature';          // R8-08: Profane Command, Wretched Confluence
        case 'damage': case 'drain': return `${f.type === 'drain' ? 'drain' : 'deal'} ${n == null ? '' : n + ' '}${f.type === 'drain' ? 'life' : 'damage'}`;
        case 'burnCreature': return `deal ${n == null ? '' : n + ' '}damage to a creature`;
        case 'gainLife': return `gain ${n == null ? '' : n + ' '}life`;
        case 'loseLife': return `lose ${n == null ? '' : n + ' '}life`;
        case 'token': return `make ${n == null ? '' : n + ' '}${f.name || (f.subtypes || []).join(' ') || ''} token${n === 1 ? '' : 's'}`.replace(/\s+/g, ' ');
        case 'removal': return `${f.how === 'exile' ? 'exile' : f.how === 'tuck' ? 'put into its owner\'s library' : 'destroy'} ${f.what === 'creature' ? 'a creature' : f.what === 'artifact' ? 'an artifact' : f.what === 'enchantment' ? 'an enchantment' : f.what === 'artOrEnch' ? 'an artifact or enchantment' : f.what === 'artEnchPw' ? 'an artifact, enchantment or planeswalker' : f.what === 'planeswalker' ? 'a planeswalker' : f.what === 'creatureOrPw' ? 'a creature or planeswalker' : f.what === 'nonland' ? 'a nonland permanent' : 'a permanent'}`;
        case 'bounce': return `return ${f.what === 'creature' ? 'a creature' : 'a permanent'} to its owner's hand`;
        case 'counters': return `put ${n == null ? '' : n + ' '}${f.kind || '+1/+1'} counter${n === 1 ? '' : 's'} on ${f.scope === 'each' ? 'each creature' : f.scope === 'self' ? 'this' : 'a creature'}`;
        case 'tutor': return `search your library for ${filterWords(f)}`;
        case 'wrath': return `destroy all ${f.onlyType ? cap(f.onlyType) + ' ' : f.notType ? 'non-' + cap(f.notType) + ' ' : ''}creatures${f.minPower ? ' with power ' + f.minPower + ' or greater' : f.maxPower != null ? ' with power ' + f.maxPower + ' or less' : ''}`;
        case 'sweep': return `destroy all ${f.what === 'artOrEnch' ? 'artifacts and enchantments' : (f.what || 'permanent') + 's'}${f.mvMax != null ? ' with mana value ' + f.mvMax + ' or less' : f.mvMin != null ? ' with mana value ' + f.mvMin + ' or greater' : ''}`;
        case 'edict': return `each opponent sacrifices ${f.what === 'planeswalker' ? 'a planeswalker' : f.what === 'artifact' ? 'an artifact' : f.what === 'enchantment' ? 'an enchantment' : 'a ' + (f.what || 'creature')}`;
        case 'exileYards': return 'exile all graveyards';
        default: return FX_WORDS[f.type] || f.type;
      }
    }).filter(Boolean).join(', then ') || 'no effect the engine plays';
  }
  function filterWords(f) {
    if (f.words) return f.words;                                         // the card's own words (Intuition: "three cards")
    if (f.transmute != null) return `a nonland card with mana value ${f.transmute}`;
    if (f.land) {                                                        // a land search: basic lands, any land, or the land types of a fetch land
      const ls = [].concat(f.land), what = f.land === 'basic' ? 'basic land' : f.land === 'land' ? 'land' : ls.length > 2 ? ls.slice(0, -1).join(', ') + ', or ' + ls[ls.length - 1] : ls.join(' or ');          // "a Plains, Island, Swamp, or Mountain card"
      const n = f.n || 1;
      return n > 1 ? `up to ${n} ${what} cards` : (/^[aeiou]/i.test(what) ? 'an ' : 'a ') + what + ' card';
    }
    const w = (f.filters || []).filter(Boolean);
    let t = w.length ? (/^[aeiou]/.test(w[0]) ? 'an ' : 'a ') + w.join(' or ') + ' card' : 'a card';
    if (f.permanent && !w.length) t = 'a permanent card';
    if (f.maxMv != null) t += ` with mana value ${f.maxMv} or less`;
    return t;
  }
  // the card a choice comes from. A spell's own effects carry no source in the engine: the spell being cast (g.lastCast) stands in for it.
  const srcOf = (d, g) => (d.source && d.source.card ? d.source.card : (d.kind === 'search' || d.kind === 'target' || d.kind === 'mode') && !d.source && g && g.lastCast ? g.lastCast.card : null);
  const ptOf = (o, p) => (G.isCreaturePerm(p) ? `${G.powerOf(o, p)}/${G.toughnessOf(o, p)}` : '');
  // T-072: the targets a spell chose as it was cast (CR 601.2c), as text for the person deciding (g) and as data for the sheet (picture of a card target)
  function targetsOf(d, g, m) {
    const ts = (d.targets || []).map(t => {
      const nm = pid => m && m.names && m.names[pid] != null ? m.names[pid] : 'Opponent';
      if (t.kind === 'player') return { kind: 'player', pid: t.pid, you: t.pid === g.pid, name: t.pid === g.pid ? 'you' : nm(t.pid) };
      return { kind: 'perm', card: t.card, iid: t.iid, owner: t.owner, you: t.owner === g.pid, name: (t.owner === g.pid ? 'your ' : (t.owner != null ? nm(t.owner) + '\'s ' : '')) + t.name };
    });
    return ts.length ? { list: ts, text: 'Targeting ' + ts.map(t => t.name).join(' and ') + '. ' } : null;
  }
  // T-080: "<spell> ... unless that player pays {N}" (Rhystic Study, Smothering Tithe, Mystic Remora, Esper Sentinel, Mana Leak): what happens when you do not pay
  const taxThen = (d, g, m) => String(d.then || 'it takes effect').replace('{who}', d.owner && m && m.names ? m.names[d.owner.pid] : 'The opponent');
  const HOW = { mana: 'counter it: pay its mana cost', free: 'counter it: free', daze: 'counter it: return an Island to your hand', pitch: 'counter it: exile a card from your hand', pitchX: 'counter it: exile a blue card with that mana value', cleave: 'counter it: cleaved', respond: 'in response: it resolves first' };
  // What the engine is about to choose, as plain data the page can show: the options (with the card to draw for each), the autopilot's
  // pick, how many may be chosen. Returns null when there is nothing to choose between.
  // titles and help for the targets of activated abilities (G.abilityMenu): what -> [title, text]
  const TARGET_WORDS = {
    r1902Boost: ['Test of Identity: choose a Klingon', 'Choose the Klingon (any player\'s) that gets +1/+1 and double strike until end of turn. It is chosen as the spell is cast; Cancel backs the cast out. ★ is the autopilot\'s pick: its own best Klingon.'],          // R19-02
    r2004Rule3: ['Rules of Acquisition: choose a nonland permanent', 'Follow the 3rd Rule: choose the nonland permanent an opponent controls that you gain control of; that opponent draws three cards. It is chosen as the spell is cast; Cancel backs the cast out. ★ is the autopilot\'s pick: the permanent that threatens you most.'],          // R20-04
    r2004Rule98: ['Rules of Acquisition: choose a nonland permanent of yours', 'Follow the 98th Rule: choose the nonland permanent you control that the opponent gains control of; if they do, you draw three cards. It is chosen as the spell is cast; Cancel backs the cast out. ★ is the autopilot\'s pick: your cheapest.'],          // R20-04
    r2204Exile: ['Lazotep Quarry: choose a creature card in your graveyard', 'Choose the creature card with mana value X that is exiled from your graveyard; you get a token that is a copy of it, except it is a 4/4 black Zombie. It is chosen as the ability goes on the stack; Cancel backs the activation out. ★ is the autopilot\'s pick: your best creature card.'],          // R22-04
    r2204Copy: ['Lazav: choose a creature card in your graveyard', 'Lazav becomes a copy of the creature card with mana value X, except its name is Lazav, the Multifarious, it is legendary and it keeps this ability. The card stays in your graveyard. It is chosen as the ability goes on the stack; Cancel backs the activation out. ★ is the autopilot\'s pick: your best creature card.'],          // R22-04
    r2204Cost: ['Osgir: choose the artifact card to exile', 'Exile the artifact card with mana value X from your graveyard as the cost (it is not a target); you get two tokens that are copies of it. ★ is the autopilot\'s pick: the best artifact card.'],          // R22-04
    r2004Pump: ['choose the creature that gets +X/+X', 'The creature gets +X/+X until end of turn. It is chosen as the ability goes on the stack; Cancel backs the activation out. ★ is the autopilot\'s pick: your best attacker.'],          // R20-04 Captain Jonathan Archer, Picard
    r2106Reach: ['choose the creature that gains reach', 'The creature must have a +1/+1 counter on it. It gains reach until end of turn. It is chosen as the ability goes on the stack; Cancel backs the activation out. ★ is the autopilot\'s pick: your creature that could then block an attacking flier.'],          // R21-06 Aquastrand Spider
    r2003Tap: ['Escalate: tap an untapped creature you control', 'Each mode beyond the first costs tapping an untapped creature you control. Choose the creature to tap for this extra mode. It is paid as the spell is cast; Cancel backs the cast out and taps nothing. ★ is the autopilot\'s pick: its weakest untapped creature.'],          // R20-03 Collective Effort
    r1902Lands: ['put a land onto the battlefield tapped?', 'You may put up to three land cards from your hand onto the battlefield tapped. Choose one now, or none to stop.'],          // R19-02 Lt. Arex
    r1902Salt: ['Salt Vampire: choose a nonland card', 'You look at the opponent\'s hand. You may choose a nonland card from it: that player exiles it, then draws a card. Choose none to leave their hand alone.'],          // R19-02
    gambitEquip: ["Goldwardens' Gambit: attach which Equipment?", 'For each of the five Rebel tokens you may attach an Equipment you control to it (an Equipment already attached elsewhere moves). Choose the Equipment for this token, or None. ★ is an Equipment that is not on a creature yet.'],          // PRE-W2C
    kynaiosLand: ['put which land onto the battlefield?', 'Kynaios and Tiro of Meletis: each player may put a land card from their hand onto the battlefield; each opponent who does not draws a card. Choose a land, or None (then, if you are an opponent, you draw a card).'],
    enchantLand: ['Trace of Abundance: enchant which land?', 'Enchant land: choose the land this Aura enchants. It has shroud, and whenever it is tapped for mana its controller adds one more mana of any color. ★ is the autopilot\'s pick: your best producer.'],          // PRE-W2C
    exileOpp: ['exile which permanent of this opponent?', 'Desecrate Reality: for each opponent you may exile up to one target permanent that player controls with an even mana value (zero is even). Choose this opponent\'s permanent, or None. The targets are chosen as the spell resolves. ★ is the autopilot\'s pick: their most dangerous permanent.'],
    signpostAtk: ['Misleading Signpost: reselect which attacking creature?', 'Misleading Signpost entered during the declare attackers step: choose one attacking creature; you then choose which player or planeswalker it attacks (never its controller or their permanents). Cancel / None leaves every attacker as it was. ★ is the autopilot\'s pick: the biggest attacker.'],
    signpostPw: ['Misleading Signpost: attack which planeswalker?', 'The creature now attacks this player; choose one of their planeswalkers for it to attack instead, or None to attack the player. ★ is None.'],
    station: ['station: tap which creature?', 'Station (CR 702.184a): tap another untapped creature you control; put charge counters equal to its power on this Spacecraft (Sulu counts his power three times). Choose the creature to tap; Cancel backs out and nothing is tapped. ★ is the autopilot\'s pick: the creature with the most power.'],          // R17-01
    reinforce: ['reinforce: put the counters on which creature?', 'Reinforce X: discard this card from your hand and put X +1/+1 counters on target creature (any creature on the table). The target is chosen now, as you activate it; Cancel keeps the card. ★ is the autopilot\'s pick: its best creature.'],
    kamiWar: ['O-Kagachi: choose a nonland card in their graveyard', 'Whenever O-Kagachi Made Manifest attacks, YOU (the defending player) choose a nonland card in its controller\'s graveyard: it returns to that player\'s hand and O-Kagachi gets +X/+0 until end of turn, X = that card\'s mana value. ★ is the autopilot\'s pick: the lowest mana value (the smallest bonus).'],
    ruseBounce: ['return which creature to your hand?', 'As an additional cost to cast Familiar\'s Ruse you return a creature you control to its owner\'s hand (a token that is returned ceases to exist). Choose it now; Cancel backs out of the cast before anything is paid. ★ is the autopilot\'s pick: the cheapest nontoken creature.'],
    regen: ['regenerate which creature?', 'Regenerate target creature: the next time it would be destroyed this turn, it is tapped and removed from combat instead, and its damage is removed. The target is chosen now, as you activate it. ★ is the autopilot\'s pick.'],
    donate: ['give which permanent?', 'Donate: choose the permanent you control that the target player gains control of. The player is chosen next (you may name yourself). The autopilot only gives away a permanent that is a burden (cumulative upkeep, a lose-life upkeep); ★ is its pick.'],
    devourLand: ['devour: sacrifice which lands?', 'As it enters you may sacrifice any number of lands you control (none is allowed): it enters with its devour number of +1/+1 counters for each land sacrificed. ★ is what the autopilot sacrifices (only the lands beyond what your hand needs).'],
    beamBack: ['beam me up: return which creature?', 'To cast this from your graveyard for its Beam me up cost you also return a creature you control to its owner\'s hand. Choose the creature (Cancel keeps the spell in the graveyard).'],
    ownLand: ['destroy which of your lands?', 'Destroy target land you control. Choose the land (every land you control is listed). A New Planet land token comes after it.'],
    beastbind: ['choose a target', 'Up to one artifact, creature or planeswalker an opponent controls loses all abilities until your next turn; a creature is also a base 2/2. ★ is the autopilot\'s pick; choose none to skip it.'],
    dawnTheirs: ['choose the creature card that returns for them', 'Choose a creature card in an opponent\'s graveyard: it returns to the battlefield under its owner\'s control (if you return both cards).'],
    dawnMine: ['choose the creature card that returns for the other player', 'Choose a creature card in the other player\'s graveyard: it returns to the battlefield under its owner\'s control (if they return both cards).'],
    shield: ['choose the legendary creature to protect', 'Choose the legendary creature: the next 2 damage that would be dealt to it this turn is prevented.'],
    r606Sok: ['choose the creature that gets Sokratic Dialogue', 'Choose the creature: if it would deal combat damage to a player this turn, that damage is prevented, and its controller and that player each draw half that many cards (rounded down).'],
    hostileAura: ['choose the permanent to enchant', 'Choose the permanent this Aura is attached to (a legal one an opponent controls): it is changed as the Aura says for as long as the Aura stays.'],
    channel: ['channel: choose the attacking creature', 'Choose the attacking creature that takes 4 damage (damage is marked: a bigger creature survives it).'],
    redirect: ['choose the new target', 'Choose the new target for the spell or ability (a legal target on the other side of the table).'],
    shrink: ['choose the creature', 'Choose the creature that gets +3/-3 until end of turn. It dies if its toughness drops to 0 or less.'],
    swine: ['choose the creatures to exile', 'Choose up to X target creatures (any player\'s): each is exiled, and its controller creates a 2/2 green Boar. The targets are chosen as the spell is cast.'],
    keepOne: ['choose the permanent to keep', 'Choose the permanent you keep of this type (one permanent may count for two types); you sacrifice every permanent you do not keep.'],
    divide: ['divide the damage: choose the creatures', 'Choose any number of target creatures (any creature on the table): you then choose how the damage is divided among them. The damage is marked on each; what it kills dies.'],
    florian: ['exile which card?', 'Look at the top cards of your library (as many as the life your opponents lost this turn): exile one, you may play it this turn; the rest go to the bottom in a random order.'],
    steal: ['gain control of which creature?', 'Choose a creature an opponent controls with mana value equal to X: you gain control of it (for good). It is chosen as the spell is cast.'],
    gate: ['exile a card from a graveyard', 'Choose a card from any graveyard to exile. Whenever a player plays a land or casts a spell that shares a card type with it, that player takes 2 damage.'],
    needle: ['name a card', 'Choose a nonland card name: activated abilities of sources with that name can\'t be activated. The permanents with an activated ability on the table are listed.'],
    breath: ['attach Breath of Fury to which creature?', 'The enchanted creature is sacrificed: choose another creature you control to enchant. Then untap all your creatures and there is an additional combat phase.'],
    redirect: ['choose the new target', 'Change the target of the spell to another legal target: the spell then does what it says to that permanent.'],
    strive: ['choose the creatures to copy', 'Choose any number of creatures you control: each gets a token copy with haste, exiled at the beginning of the next end step. Each target beyond the first costs {2}{R} more.'],
    tcRole: ['attach the Role to which creature?', 'Choose another creature you control: the Virtuous Role token enchants it (the enchanted creature gets +1/+1 for each enchantment you control). A Role of yours already on it goes to the graveyard.'],
    tcFree: ['cast which spell for free?', 'You have eleven or more cards in hand: you may cast an instant or sorcery spell from your hand without paying its mana cost. Choose none to cast nothing.'],
    tcBreyaDmg: ['3 damage to a planeswalker?', 'Choose a planeswalker to take the 3 damage (it loses that much loyalty), or none to deal it to the player.'],
    tcTap: ['tap which creature?', 'Choose the untapped creature to tap as the cost of the ability.'],
    reveal: ['reveal which card?', 'Choose the card to reveal, from your hand or the top of your library. If it is a creature card, it goes onto the battlefield.'],
    tapUntap: ['tap or untap which permanent?', 'Choose the target: a permanent you control to untap, or a permanent an opponent controls to tap. Only legal targets are listed (hexproof, shroud and protection stop an opponent).'],
    tcShark: ['which Shark gains trample?', 'Choose the Shark that gains trample until end of turn.'],
    tcShrink: ['which creature gets -4/-4?', 'Choose the creature that gets -4/-4 until end of turn: it dies if its toughness drops to 0 or less.'],
    stealArt: ['gain control of which artifact?', 'Choose an artifact an opponent controls (none is allowed): you control it for as long as you control the Saga.'],
    vaultPlay: ['play which exiled card for free?', 'Choose one of the exiled cards to play without paying its mana cost (a land counts as your land drop). Choose none to play nothing.'],
    pre2dCache: ['Cache Grab: put which milled permanent into your hand?', 'Choose a permanent card from among the four milled cards to put into your hand (a Squirrel card, or a Squirrel you control, makes a Food token). Choose none to keep them all in the graveyard.'],          // PRE-W2D
    pre2dHide: ['hideaway: exile which card face down?', 'Look at the top three cards of your library: exile one face down; the rest go to the bottom of your library in a random order. When this creature deals combat damage to a player you may play one of the exiled cards for free.'],
    pre2dExile3: ['exile three cards from your graveyard?', 'You may exile exactly three cards from your graveyard; if you do, you create another Food and may do it again. Choose three cards, or none to stop.'],
    pre2dAcorn: ['which Squirrel gets +2/+2 and trample?', 'Choose the target Squirrel (any Squirrel on the table): it gets +2/+2 and gains trample until end of turn. The Squirrel you tapped is tapped as the cost.'],
    sonicWings: ['return which creature?', 'Choose a creature you control with the greatest mana value: it returns to its owner\'s hand.'],
    rummageUpTo: ['discard up to two cards', 'You may discard up to two cards. If you do, you draw that many cards. Choose none, one or two.'],
    tapReflex: ['tap which creature?', 'The Faeries are created. When you do, tap target creature an opponent controls: choose it.'],
    kikiCopy: ['copy which creature?', 'Choose another nonlegendary creature you control: the token is a copy of it, except it has haste, and it is sacrificed at the beginning of the next end step.'],
    untapTargets: ['untap which permanent?', 'Choose the target(s) of the ability: each chosen permanent is untapped. Only legal targets are listed.'],
    tapCost: ['tap which permanents?', 'Choose the untapped permanents you tap as the cost of the ability.'],
    bounceCost: ['return which permanent to your hand?', 'Choose the permanent you control that returns to its owner\'s hand as the cost of the ability (a token ceases to exist).'],
    tapSeq1: ['first target', 'Choose the first target permanent (tap or untap is decided when it resolves). The second target must be another permanent.'],
    tapSeq2: ['second target', 'Choose the second target: another permanent, not the first one.'],
    animateLands: ['untap and animate which lands?', 'Choose the land(s) you control that untap and become creatures until end of turn (they are still lands). Up to the number the card names.'],
    wakerLand: ['which land gets the counters?', 'Choose the land you control that gets the +1/+1 counters and becomes a 0/0 Elemental creature with haste (it is still a land).'],          // TEACH-411b Waker of the Wilds
    hallCopy: ['choose the creature to copy', 'Choose another creature you control: this creature becomes a copy of it.'],
    cantBlock: ['which creature can\'t block?', 'Choose the creature that can\'t block this turn.'],
    pumpWorker: ['which Assembly-Worker gets +1/+1?', 'Choose the Assembly-Worker creature that gets +1/+1 until end of turn (an animated Mishra\'s Factory is one).'],          // LAND-1: land abilities in a person's menu
    landCopy: ['copy which permanent?', 'Choose the target: this land becomes a copy of it (Hall of Echoes: until end of turn).'],
    pumpWolf: ['which creature gets +X/+0 and trample?', 'Choose the creature that gets +X/+0 and gains trample until end of turn (any player\'s creature).'],
    landPump: ['which legendary creature?', 'Choose the legendary creature that gains hexproof and indestructible until end of turn.'],
    commander: ['which commander goes to your hand?', 'Choose the commander that is put into your hand from the command zone.'],
    landFromHand: ['put which land onto the battlefield?', 'Choose the land card from your hand that is put onto the battlefield (tapped if the ability says so).'],
    korHaven: ['prevent the damage of which attacker?', 'Choose an attacking creature: all combat damage it would deal this turn is prevented. It costs {1}{W} and tapping Kor Haven.'],
    maze: ['untap which attacking creature?', 'Choose an attacking creature: it untaps and all combat damage dealt to and by it is prevented this turn. Tapping the land is the cost (none to keep it untapped).'],
    pre2eHit: ['target which attacking or blocking creature?', 'Choose the creature the spell is aimed at: only attacking (Condemn) or attacking and blocking (Devouring Light) creatures are listed.'],          // PRE-W2E
    warAttack: ['attack with which creatures?', 'Master Warcraft: you choose which of the active player\'s creatures attack this turn (none is allowed, unless one must attack). They still pick which player each attacks.'],          // PRE-W2E
    warBlock: ['block which attacker with this creature?', 'Master Warcraft: you choose how this creature blocks: which attacker it blocks, or none.'],          // PRE-W2E
    ctlAttack: ['attack with which creatures?', "You control this player during this turn: choose which of their creatures attack (none is allowed, unless one must attack)."],
    recon: ['remove which attackers from combat?', 'Choose attacking creatures you control (none is allowed): each is removed from combat and untaps, for {0} each.'],
    evidence: ['collect evidence: exile which cards?', 'Choose cards from your graveyard with total mana value equal to or greater than the number shown: they are exiled as the cost.'],
    tapMany: ['tap which creatures?', 'Choose up to the number of creatures the ability names (none is allowed): each is tapped and the ability\'s other effects (a stun counter, goad) are applied to it. Only legal targets are listed.'],
    untapMany: ['untap which permanents?', 'Choose up to the number of permanents the ability names, none if you like: each is untapped.'],
    demandCost: ['sacrifice an artifact or discard a card', 'Choose what you give up as an additional cost to cast it: an artifact you control, or a card from your hand.'],
    putPerm: ['put a permanent onto the battlefield?', 'Choose a permanent card from your hand with mana value X or less (lands count): it enters the battlefield tapped. None is allowed.'],
    lookBf: ['put a creature onto the battlefield?', 'Choose a creature card from the cards you looked at: it enters the battlefield, and the rest go to the bottom of your library in a random order.'],
    sozin: ['put which creature cards onto the battlefield?', 'Choose creature cards from that player\'s graveyard with total mana value up to what you can pay for {X}: each enters the battlefield under your control.'],
    sacMany: ['sacrifice which creatures?', 'Choose any number of creatures you control to sacrifice (none is allowed): you then search your library and/or graveyard for a creature card with mana value up to the number you sacrificed.'],
    phaseMany: ['phase out which creatures?', 'Choose any number of other creatures you control (none is allowed): each phases out, with everything attached to it, and phases in during your next untap step.'],
    bounceMany: ['return which permanents?', 'Choose up to three artifacts and/or creatures (yours or an opponent\'s): each returns to its owner\'s hand.'],
    airbendMany: ['airbend which permanents?', 'Choose any number of other nonland permanents you control (none is allowed): each is exiled, and while it is exiled you may cast it for {2} rather than its mana cost.'],
    goad: ['goad which creature?', 'Choose the creature an opponent controls that is goaded: until your next turn it attacks each combat if able.'],
    yardExile: ['exile which card?', 'Choose a card from a graveyard to exile (or none).'],
    yardBottomAll: ['whose graveyard goes to the bottom?', 'Choose up to one player: that player puts all the cards from their graveyard on the bottom of their library in a random order.'],
    exileOwn: ['exile which creatures?', 'Choose which of your own creatures (or permanents) to exile (none is allowed): each comes back, with its enters triggers, when the card that exiled it leaves the battlefield.'],
    landsToHand: ['return which land cards?', 'Choose up to three land cards in your graveyard (none is allowed): they are the targets of Life from the Loam and return to your hand. Cancel backs the cast out.'],
    pre2hRecon: ['return which card?', 'Reconstruct History: choose up to one card of this type in your graveyard (none is allowed): it is a target, chosen as you cast the spell, and returns to your hand. Cancel backs the cast out.'],          // PRE-W2H
    destroyMany: ['destroy which permanents?', 'Choose any number of the permanents the card names (none is allowed): each is destroyed. Terastodon: up to three noncreature permanents, and each one destroyed gives its controller a 3/3 Elephant. Rampaging Yao Guai: artifacts and/or enchantments whose mana values add up to no more than X (a pick that would go over is left out).'],
    bounceMany: ['return which permanents?', 'Choose up to the number of other nonland permanents the card names (none is allowed): each returns to its owner\'s hand.'],
    mirrorCopy: ['copy which creature?', 'Choose the creature on the battlefield it becomes a copy of until end of turn (it has haste), or none.'],
    tc5Blue: ['make which creature a blue artifact?', 'Choose the creature you control that becomes a blue artifact in addition to its other colors and types until end of turn (Unctus gives other artifact creatures +1/+1 and other blue creatures a loot when they tap).'],
    tc5Transform: ['transform which double-faced artifact?', 'Choose up to one other double-faced artifact you control to transform, or none.'],
    tc5CraftFodder: ['exile which artifact for the craft?', 'Craft with six artifacts: choose an artifact from among your other permanents and/or your graveyard to exile with this card. Six are needed, one choice at a time.'],
    jelevaCast: ['cast which spell for free?', 'Cast an instant or sorcery card from among the cards exiled with Jeleva without paying its mana cost (other costs are still paid), or none: it stays exiled.'],
    topCounterCreature: ['remove a counter from which creature?', 'Cast it from the top of your library by removing a counter from a creature you control, in addition to paying its other costs. Choose the creature (the counter comes next if it has more than one kind), or none to not cast it.'],
    tc5Counters: ['remove a counter from which creature?', 'Choose a creature you control to remove one counter from. The cost removes the counters one at a time; keyword counters go before +1/+1 counters unless you choose otherwise.'],
    becomeArtifact: ['make which permanent an artifact?', 'Choose the permanent that becomes an artifact in addition to its other types until end of turn.'],
    yardBottom: ['put which card on the bottom?', 'Choose a card from your graveyard to put on the bottom of your library.'],
    airbend: ['airbend which permanent?', 'Choose the permanent to exile. While it is exiled, its owner may cast it for {2} rather than its mana cost (a token is gone for good).'],
    firebend: ['give firebending to which creature?', 'Choose the creature that gains firebending until end of turn: when it attacks it adds red mana that lasts until end of combat.'],
    bounceLand: ['return which land?', 'Choose a land you control to return to its owner\'s hand (it may be the land that just entered).'],
    tapCost: ['tap which permanent?', 'Choose the untapped permanent you tap as part of the cost of this mana ability.'],
    return: ['return a creature to your hand', 'Choose a creature you control to return to its owner\'s hand.'],          // Whitemane Lion, Shrieking Drake
    bolster: ['bolster: choose a creature', 'Bolster: choose one of the creatures you control with the least toughness. It gets the +1/+1 counters.'],          // R4-04
    skate: ['double the counters', 'Choose any number of your permanents with counters: each kind of counter on them is doubled.'],
    flickerwisp: ['exile another permanent', 'Choose a permanent to exile. A card of yours returns at the beginning of the next end step; a token is gone for good.'],
    proliferate: ['proliferate', 'Choose any number of permanents and players with counters (none is fine): each gets another counter of each kind already there. The kinds on one permanent or player can\'t be split: all of them grow.'],
    untap: ['untap what?', 'Choose the permanent to untap.'],
    tap: ['tap what?', 'Choose the permanent to tap.'],
    exileGift: ['exile which creature?', 'Choose up to one creature that is not a Salamander. It is exiled, and its controller creates a 4/3 blue Salamander Warrior token.'],
    technoReturn: ['return which creature card?', 'Choose the creature card with power X or less in your graveyard that returns to the battlefield.'],
    fiendhunter: ['exile which creature?', 'Choose the creature to exile until Fiend Hunter leaves the battlefield.'],
    hostage: ['exile which creature or artifact?', 'Choose the creature or artifact to exile until it leaves the battlefield. You may cast that card while it stays exiled, with mana of any type.'],
    okoTheirs: ['take which creature?', 'Oko, Thief of Crowns: choose the creature with power 3 or less an opponent controls. You gain control of it and they gain control of your artifact or creature.'],
    okoMine: ['give which permanent?', 'Oko, Thief of Crowns: choose the artifact or creature you control that they gain control of in the exchange.'],
    drake: ['exchange for which creature?', 'Choose the creature of theirs you gain control of; they gain control of this creature.'],
    threaten: ['gain control of which creature?', 'Choose the creature you gain control of until end of turn. It untaps and gains haste.'],
    astral: ['copy which permanent?', 'Choose the noncreature permanent: you create two tokens that are copies of it, 3/3 flying Dragon creatures as well.'],
    distribute: ['put a +1/+1 counter on which creature?', 'Choose up to three target creatures, one at a time (choose none to stop). The three +1/+1 counters are distributed among them, each getting at least one, and they gain vigilance until end of turn.'],
    distributeExtra: ['which creature gets the extra counter?', 'With fewer than three targets, the remaining +1/+1 counters are distributed among them.'],
    oath: ['exile which permanent?', 'Choose another permanent of yours to exile. It returns to the battlefield at the beginning of the next end step.'],
    fangs: ['choose a creature', 'Choose the creature that gets a +1/+1 counter; then its +1/+1 counters are doubled.'],
    tide: ['keep which permanent?', 'Choose the nonland permanent you keep. Every other nonland permanent (yours and theirs) that was not chosen returns to its owner\'s hand.'],
    abdel: ['exile which permanents?', 'Choose any number of your other nonland permanents to exile until Abdel Adrian leaves the battlefield. You create a 1/1 white Soldier creature token for each one.'],
    flickerAll: ['flicker which creatures?', 'Choose any number of your creatures to exile. They return to the battlefield at the beginning of the next end step (a token does not come back, so tokens are left alone).'],
    animate: ['choose an artifact', 'Choose the noncreature artifact that becomes an artifact creature.'],
    pump: ['choose a creature', 'Choose the creature that gets the bonus until end of turn.'],
    double: ['choose a creature', 'Choose the creature whose power is doubled.'],
    fight: ['choose what it fights', 'Choose the creature it fights: each deals damage equal to its power to the other.'],
    uncounter: ['choose a target', 'Choose the permanent that loses its counters.'],
    stackAbility: ['choose the ability to counter', 'Choose the activated or triggered ability on the stack to counter (R8-03: the ability itself, not the permanent it came from). ★ is the autopilot\'s pick: the topmost one that is not yours.'],
    copy: ['copy what?', 'Choose the permanent to copy.'],
    equip: ['equip which creature?', 'Choose the creature to attach it to.'],
    deathReturn: ['choose a creature', 'Choose the creature that returns to the battlefield when it dies this turn.'],
    flickerTwo: ['flicker which permanents?', 'Choose up to two of your permanents to exile and return to the battlefield (their enter effects happen again).'],
    flood: ['choose a land', 'Choose the land that gets the flood counter. It is an Island in addition to its other types as long as it has the counter.'],
    earthbend: ['choose a land', 'Choose the land that becomes a 0/0 creature with haste and gets the +1/+1 counters.'],
    flicker: ['flicker which creature?', 'Choose the creature to exile and return to the battlefield (it comes back untapped, its enter effects happen again).'],
  };
  // ENG-LOOK: the one question for every card that arranges cards you look at (kind 'arrange'). options are the cards as they lie (top first);
  // ordered: the picks are the order they go back in (the first pick is the top card); rest: where the cards you do not pick go.
  const ARRANGE_WORDS = {
    order: ['put the cards back in any order', 'Tap the cards in the order they go back on top of your library: the first one you tap is the top card, the one you draw next.'],
    scry: ['scry: which cards stay on top?', 'Tap the cards that stay on top of your library, in the order you want them (the first one you tap is the top card). Every card you do not tap goes to {rest}. Tap none to put all of them there.'],
    surveil: ['surveil: which cards stay on top?', 'Tap the cards that stay on top of your library, in the order you want them (the first one you tap is the top card). Every card you do not tap goes to {rest}. Tap none to put all of them there.'],
    putBack: ['put cards from your hand on top of your library', 'Choose {n} card(s) from your hand and tap them in the order they go on top of your library: the first one you tap is the top card, the one you draw next.'],
    putBottom: ['put any number of cards from your hand on the bottom of your library', 'Tap any number of cards from your hand (none is allowed). They go on the bottom of your library, then you draw that many cards plus one.'],
    bottom: ['put the rest on the bottom in any order', 'Tap the cards in the order they go on the bottom of your library: the first one you tap is the highest of them, the last one you tap is the very bottom card.'],
    ontop: ['which card goes on top?', 'Tap the card that goes on top of your library, the one you draw next. The other one goes on the bottom of your library.'],
    take: ['choose the cards for your hand', 'Choose {n} of the cards you looked at to put into your hand. The rest go to {rest}.'],
    put: ['put which cards onto the battlefield?', 'Choose up to {n} of the cards you looked at to put onto the battlefield (none is allowed). The rest go to {rest}.'],
  };
  function question(g, d) {
    const opts = d.options || [], multi = !!d.multi, m = g.match;
    if (!opts.length && !d.always) return null;          // always: asked with nothing to pick too (a spell on the stack: "does it resolve?")
    const defs = multi ? (d.def || []) : (d.def == null ? [] : [d.def]);
    const optional = !multi && (!!d.optional || d.def == null);
    let min = 1, max = 1;
    if (multi) {
      if (typeof d.pick === 'number') { max = Math.min(d.pick, opts.length); min = d.upTo ? 0 : max; if (opts.length <= d.pick && !d.upTo && !(d.ordered && opts.length > 1)) return null;  if (d.min != null) min = Math.min(d.min, max); }
      else { max = opts.length; min = defs.length ? 1 : 0; }
    } else if (opts.length === 1 && !optional && !d.pain) return null;          // d.pain: a person always chooses the mana of a pain land, even with one
    const src = srcOf(d, g), sn = src ? src.name : null, owner = p => (m && m.players ? m.players.find(x => x.battlefield.includes(p)) : null) || g;
    const q = { kind: d.kind, what: d.what || null, seat: d.seatPid != null ? d.seatPid : g.pid, multi, min, max, optional, source: src, none: null, title: '', text: '', options: [], def: [], ordered: !!d.ordered, rest: d.rest || null };
    if (d.cancel) q.cancel = String(d.cancel);          // cancel-cast: asked while a person casts (or activates): the sheet offers Cancel, which aborts the whole action before anything is changed (the name of the card)
    opts.forEach((o, k) => {
      const item = { k, name: '', card: null, iid: null, note: '', owner: null, def: defs.includes(o), smart: !!(d.smart && d.smart.includes(o)) };
      if (d.kind === 'pay') {                                                                             // T-089: one (source, role) pair of a payment
        const u = d.units[o.u], same = d.units.filter((x, i) => i < o.u && x.src === u.src && x.src).length, sn2 = u.src && u.src.card ? u.src.card.name : (u.floating ? 'Floating mana' : 'Mana');
        item.name = sn2 + (same ? ' #' + (same + 1) : '') + ' → ' + (o.role === 'generic' ? 'generic' : (G.COLOR_NAME[o.role] || (o.role === 'C' ? 'colorless' : o.role))); item.iid = u.src && u.src.iid != null ? u.src.iid : null; item.card = u.src && u.src.card ? u.src.card : null;
        item.note = d.side(u).join(' · '); item.u = o.u; item.role = o.role;
      } else if (d.kind === 'mode' && d.spree) { item.name = String(o.text || fxLabel(o.mode)).replace(/^\+\s*/, ''); const c = o.cost || {}, n = (c.generic || 0) + (c.pips || []).length; item.note = d.split ? `costs ${n} mana` : `costs ${n} more mana`; }
      else if (d.kind === 'mode' && o.text) { item.name = o.text; }
      else if (d.kind === 'mode') { item.name = fxLabel(o.mode); const same = opts.filter(x => fxLabel(x.mode) === item.name); if (same.length > 1) item.name += ` (mode ${(d.f && d.f.modes ? d.f.modes.indexOf(o.mode) : k) + 1} on the card)`; }
      else if (d.kind === 'explore') { item.name = o ? 'Put it into your graveyard' : 'Keep it on top of your library'; item.note = o ? 'mill it: you draw something else next' : 'you draw it next'; }
      else if (o && o.ability) { item.name = `${o.card.name}: ${o.label}`; item.card = o.card; item.iid = o.iid; item.note = 'in response: activate' + (o.cost ? ` (${o.cost})` : ''); item.ability = true; }          // one of your permanents' abilities, used in response
      else if (d.kind === 'counter') { item.name = o.c.card.name; item.card = o.c.card; item.iid = o.c.iid; item.note = o.how === 'pitchX' ? `counter it (X is its mana value): exile ${o.pitch.card.name}` : o.how === 'pitch' ? `counter it: exile ${o.pitch.card.name}${o.c.card.a.pitch.life ? ' and pay ' + o.c.card.a.pitch.life + ' life' : ''}` : o.how === 'pitch2' ? `counter it (and gain control of it): exile ${o.pitch.map(x => x.card.name).join(' and ')}` : o.how === 'foil' ? `counter it: discard ${o.pitch.map(x => x.card.name).join(' and ')}` : (HOW[o.how] || '') + (o.bounce ? ` and return ${o.bounce.card.name} to its owner's hand` : '') + (o.free && o.how === 'respond' ? ' (free: you control a commander)' : ''); }
      else if (d.kind === 'resolve') { item.name = o.card.name; item.card = o.card; item.iid = o.iid; item.note = HOW.respond; }
      else if (d.kind === 'protect' || d.kind === 'counterKind') { item.name = o; }
      else if (d.kind === 'vote' && !(o && o.card)) { item.name = d.labels && d.labels[o] != null ? d.labels[o] : String(o); item.note = d.notes && d.notes[o] ? d.notes[o] : ''; }          // CT-PZ3: a vote (Plea for Power, Sail into the West, Tivit...) or a secret number (Wheel of Misfortune)
      else if (d.kind === 'combo') { item.name = o.label; item.note = o.note || ''; item.id = o.id; }
      else if (d.kind === 'shock') { item.name = o === 'pay' ? `Pay ${d.life} life` : 'Enter tapped'; item.note = o === 'pay' ? `it enters untapped · you go to ${g.life - d.life} life` : 'no life paid · it can\'t tap for mana this turn'; }
      else if (d.kind === 'tax') { item.name = o === 'pay' ? `Pay {${d.cost}}` : 'Do not pay'; item.note = o === 'pay' ? `you have ${G.allUnits(g).length} untapped mana` : taxThen(d, g, m); }          // T-080: "unless that player pays"
      else if (d.kind === 'may') { item.name = o === 'yes' ? d.yes || 'Yes' : d.no || 'No'; if (o === 'yes' && d.yesWhy) { item.disabled = true; item.note = d.yesWhy; } }          // T-090: a plain "you may" (Sylvan Library)
      else if (d.kind === 'color' && d.pain) { item.name = o === 'C' ? 'Colorless {C}' : (G.COLOR_NAME[o] || o) + ' {' + o + '}'; item.note = d.pain.cols.has(o) ? (d.pain.life ? `pay ${d.pain.dmg} life` : `${d.pain.dmg} damage to you`) : 'no damage'; if (o === d.def) item.note += ' · the autopilot\'s pick'; }          // a pain land: which mana
      else if (d.kind === 'color') { item.name = d.basic ? { W: 'Plains', U: 'Island', B: 'Swamp', R: 'Mountain', G: 'Forest' }[o] + ' (' + (G.COLOR_NAME[o] || o) + ')' : G.COLOR_NAME[o] || o; const n = (d.counts || {})[o] || 0; item.note = `${n} card${n === 1 ? '' : 's'} left in your library and hand`; }
      else if (d.kind === 'player') { item.name = o === g ? 'You' : m && m.names ? m.names[o.pid] : 'Opponent'; item.owner = o.pid; item.note = `${o.life} life · ${o.hand.length} card${o.hand.length === 1 ? '' : 's'} in hand · ${o.battlefield.filter(p => G.isCreaturePerm(p)).length} creatures`; }
      else if (d.kind === 'x' && d.what === 'replicate') { item.name = o ? `Pay replicate ${o === 1 ? 'once' : o + ' times'}` : 'Don\'t pay replicate'; item.note = o ? `${o} cop${o === 1 ? 'y' : 'ies'} of it` : 'just the spell'; }
      else if (d.kind === 'x' && d.what === 'squad') { item.name = o ? `Pay squad ${o === 1 ? 'once' : o + ' times'}` : 'Don\'t pay squad'; item.note = o ? `${o} token cop${o === 1 ? 'y' : 'ies'} of it as it enters` : 'just the card'; }
      else if (d.kind === 'x' && d.what === 'amount') { item.name = o === 0 ? 'None' : o + ' ' + (d.unit === 'life' ? 'life' : d.unit || ''); item.note = o === opts[opts.length - 1] ? 'the most you can' : ''; }          // T-145 CT35: "any amount / any number"
      else if (d.kind === 'x' && d.what === 'prelate') { item.name = 'Number ' + o; item.note = 'noncreature spells with mana value ' + o + ' can\'t be cast'; }
      else if (d.kind === 'x') { item.name = 'X = ' + o; item.note = o === opts[opts.length - 1] ? 'all the mana you can pay' : ''; }
      else if (d.kind === 'tribe') { item.name = o; const n = (d.counts || {})[o] || 0; item.note = (o === d.learned ? (d.spellAsk ? 'the autopilot\'s pick · ' : 'learned · ') : '') + (n ? `${n} creature card${n === 1 ? '' : 's'}${d.spellAsk ? ' in your graveyard' : ''}` : 'named by your cards'); }
      else if (o && o.stackItem) { item.name = `${o.card.name}: ${String(o.text || 'ability').replace(/~/g, o.card.name)}`; item.card = o.card; item.iid = o.iid; item.owner = o.by ? o.by.pid : null; item.note = `an ability on the stack, controlled by ${o.by === g ? 'you' : m && m.names && o.by ? m.names[o.by.pid] : 'the opponent'}`; }          // R8-03: a stack item (an activated or triggered ability), not its source permanent
      else if (o && o.facePlayer) { const P = o.facePlayer; item.name = P === g ? 'You' : m && m.names ? m.names[P.pid] : 'Opponent'; item.owner = P.pid; item.note = `a player: ${P.life} life`; }          // R5-05: a player as the new target of a spell or ability
      else if (d.what === 'proliferate' && o && o.prolPlayer) { item.name = o.o === g ? 'You' : o.o && m && m.names ? m.names[o.o.pid] : 'Opponent'; item.note = o.kinds.map(([k, n]) => k + ' ×' + n).join(' · '); item.owner = o.o && o.o !== g ? o.o.pid : null; }          // T-128: a player's counters
      else {
        item.name = o.card.name; item.card = o.card; item.iid = o.iid;
        if (d.what === 'proliferate') { const w = owner(o), cl = []; if (o.counters) cl.push((o.counters > 0 ? '+1/+1' : '-1/-1') + ' ×' + Math.abs(o.counters)); if (o.loyalty > 0) cl.push('loyalty ×' + o.loyalty); for (const k of Object.keys(o.other || {})) if (o.other[k]) cl.push(k + ' ×' + o.other[k]); item.owner = w.pid; item.note = [w !== g && m && m.names ? m.names[w.pid] : '', cl.join(' · ')].filter(Boolean).join(' · '); }
        else
        if (d.what === 'graveyard') { item.note = [d.theirs && d.theirs.has(o) ? "in another player's graveyard" : '', (o.card.type_line || '').split(' — ')[0]].filter(Boolean).join(' · '); }
        else if (d.kind === 'target' || d.kind === 'sacrifice' || d.kind === 'legend') { const w = owner(o); item.owner = w.pid; item.note = [w !== g && m && m.names ? m.names[w.pid] : '', ptOf(w, o), o.counters ? (o.counters > 0 ? '+' : '') + o.counters + ' counters' : '', o.token ? 'token' : '', d.kind === 'target' && !g.battlefield.includes(o) && o.card.a && o.card.a.statics && o.card.a.statics.kopalaSelfLife && !/^(equip|counters|graveyard|tapCost)$/.test(d.what || '') ? 'costs you ' + o.card.a.statics.kopalaSelfLife + ' life to target' : ''].filter(Boolean).join(' · '); }
      }
      if (item.def) q.def.push(k);
      q.options.push(item);
    });
    if (d.ordered) q.def = defs.map(o => opts.indexOf(o)).filter(k => k >= 0);          // ENG-LOOK: the autopilot's order, top first
    const by = d.by && m && m.names ? m.names[d.by.pid] : 'An opponent';
    if (d.kind === 'search') {
      const f = d.f || {}, tapped = f.tapped ? ', tapped' : '';
      const where = f.dest === 'exile' ? 'into exile (you may play it this turn)' : f.dest === 'intuition' ? 'to an opponent, who chooses one for your hand; the rest go into your graveyard' : f.dest === 'graveyard' ? 'into your graveyard' : f.dest === 'top' ? 'on top of your library' : f.dest === 'battlefield' ? 'onto the battlefield' + tapped : f.dest === 'split' ? `${f.bf === 1 ? 'one goes' : f.bf + ' go'} onto the battlefield${f.tapped ? ' tapped' : ''} and the other${f.hand === 1 ? '' : 's'} into your hand` : 'into your hand';
      q.dest = f.dest === 'intuition' ? 'Revealed: an opponent picks one for your hand' : f.dest === 'graveyard' ? 'Your graveyard' : f.dest === 'top' ? 'Top of your library (after the shuffle)' : f.dest === 'battlefield' ? 'Battlefield' + (f.tapped ? ', tapped' : '') : f.dest === 'split' ? `${f.bf} to the battlefield${tapped}, ${f.hand} to your hand` : 'Your hand';
      if (d.what === 'battlefield') { q.title = `${sn || 'Search'}: which land goes onto the battlefield?`; q.text = `Choose ${f.bf === 1 ? 'the land' : f.bf + ' lands'} to put onto the battlefield${tapped}; the rest go into your hand.`; }
      else { q.title = `${sn || 'Search'}: search your ${f.land ? 'library for ' + (f.land === 'basic' ? 'basic lands' : 'a land') : 'library'}`; q.text = `Choose ${filterWords(f)}. ${f.dest === 'split' ? 'Then ' + where.replace(/^one goes/, 'you choose which one goes') : (f.n > 1 ? 'They go ' : 'It goes ') + where}; your library is shuffled.`; }
      if (f.slot) { q.title = `${sn || 'Search'}: search for ${filterWords(f)} (${f.slot} of ${f.of})`; q.text = `Choose ${filterWords(f)}. It goes ${where}${f.slot < f.of ? '; the next search follows' : '; your library is then shuffled'}.`; }
      if (d.optional) q.none = 'Find nothing';                            // a search of a hidden zone may come up empty
      q.fan = true;
    } else if (d.kind === 'target') {
      const f = d.f || {};
      if (d.what === 'removal') { q.title = `${sn || 'Removal'}: choose a target`; q.text = `Choose the permanent to ${f.how === 'exile' ? 'exile' : f.how === 'tuck' ? 'put into its owner\'s library' : 'destroy'}.`; q.none = 'No target (nothing happens)'; }
      else if (d.what === 'graveyard') { q.title = `${sn || 'Effect'}: choose a card in ${d.theirs && d.theirs.size ? 'a' : 'your'} graveyard`; q.text = `Choose the card that ${d.dest === 'flashback' ? 'gains flashback: you cast it now from your graveyard, paying its mana cost, and then it is exiled' : d.dest === 'yardCast' ? 'you may cast from your graveyard this turn (an instant or sorcery is exiled afterwards)' : d.dest === 'kaervek' ? 'is exiled and copied: you may cast the copy by paying its mana cost, and if you do you lose 2 life' : 'returns ' + (d.dest === 'battlefield' ? 'to the battlefield' : d.dest === 'top' ? 'to the top of your library' : 'to your hand')}. Only the cards it can take are listed.`; q.none = d.dest === 'yardCast' || d.dest === 'kaervek' ? 'None (cast nothing)' : 'No target (nothing returns)'; q.fan = true; }
            else if (d.what === 'bounce') { q.title = `${sn || 'Bounce'}: choose a target`; q.text = 'Choose the permanent to return to its owner\'s hand.'; q.none = 'No target (nothing happens)'; }
      else if (d.what === 'burn') { q.title = `${sn || 'Damage'}: ${d.n} damage`; q.text = `Choose a creature this kills${d.face ? ', or deal the damage to a player' : ''}. Only creatures the damage would kill are listed: the engine does not keep damage on a creature that survives.`; q.none = d.face ? 'Deal it to a player' : 'No target (nothing happens)'; }
      else if (d.what === 'counters' && multi) { q.title = `${sn || 'Counters'}: choose up to ${max === 1 ? 'one creature' : max + ' creatures'}`; q.text = `Choose up to ${max} creature${max === 1 ? '' : 's'}: each gets ${typeof d.n === 'number' ? d.n + ' ' : ''}${f.kind || '+1/+1'} counter${d.n === 1 ? '' : 's'}.`; }
      else if (d.what === 'counters') { q.title = `${sn || 'Counters'}: choose a creature`; q.text = `Choose the creature that gets ${typeof d.n === 'number' ? d.n + ' ' : ''}${f.kind || '+1/+1'} counter${d.n === 1 ? '' : 's'}.`; }
      else if (d.what === 'explore') { q.title = `${sn || 'Explore'}: choose a creature`; q.text = 'Choose the creature that explores: you reveal the top card of your library; a land goes to your hand, otherwise the creature gets a +1/+1 counter.'; }
      else if (d.what === 'attachEq') { q.title = `${sn || 'Equipment'}: choose an Equipment`; q.text = 'Choose the Equipment you control to attach.'; }          // R8-09b: Blacksmith's Talent
      else if (d.what === 'attachTo') { const en = d.f && d.f.equip ? d.f.equip.card.name : 'the Equipment'; q.title = `${sn || 'Equipment'}: attach ${en}`; q.text = `Choose the creature you control to attach ${en} to, or none.`; q.none = 'No creature (nothing is attached)'; }
      else if (d.what === 'aura') { q.title = `${sn || 'Aura'}: choose a creature`; q.text = 'Choose the creature it enchants.'; }
      else if (d.what === 'biter' || d.what === 'fighter') { q.title = `${sn || 'Fight'}: choose your creature`; q.text = d.what === 'biter' ? 'Choose your creature: it deals damage equal to its power to a creature you choose next.' : 'Choose your creature: it fights a creature you choose next (each deals damage equal to its power to the other).'; }
      else if (d.what === 'bitten' || d.what === 'fought') { const fn = d.fighter ? d.fighter.card.name : 'your creature'; q.title = `${sn || 'Fight'}: choose what ${fn} ${d.what === 'bitten' ? 'damages' : 'fights'}`; if (d.what === 'bitten' && d.face) q.none = 'Deal it to the players'; q.text = d.what === 'bitten' ? `${fn} deals damage equal to its power to ${d.face ? 'any target you choose: a creature or planeswalker below, or the players' : 'the creature or planeswalker you choose'}.` : `${fn} and the creature you choose each deal damage equal to their power to the other.`; }
      else if (d.what === 'pumpAttacker') { const f = d.f || {}; q.title = `${sn || 'Attack'}: choose an attacking creature`; q.text = `Choose the attacking creature that gets +${f.p || 0}/+${f.t || 0}${(f.kw || []).length ? ' and gains ' + f.kw.join(', ') : ''} until end of turn.`; }
      else if (d.what === 'tapCost' && multi && d.f && d.f.what) { const w = String(d.f.what).replace(/^type:/, ''), pl = /s$/.test(w) ? w : w === 'merfolk' ? w : w + 's', nm = pl.charAt(0).toUpperCase() + pl.slice(1); q.title = `${sn || 'Ability'}: choose which ${nm} to tap`; q.text = `Choose ${max === 1 ? 'the untapped ' + w : max + ' untapped ' + pl} you tap as the cost of the ability. They are tapped now, before the ability goes on the stack.`; }          // "Tap N untapped X you control" (Kumena, Devout Chaplain, Baylen...): which ones is the person's choice
      else if (d.what === 'fire1' || d.what === 'fire2') { q.title = `${sn || 'Fire'}: choose the ${d.what === 'fire1' ? 'first' : 'second'} target`; q.text = `Choose a creature, planeswalker or battle (any player's) to deal ${d.what === 'fire1' ? 'damage to' : 'the second damage to'}, or choose a player instead. ★ is the autopilot's pick.`; q.none = 'Hit a player instead'; }          // TEACH-379: Fire // Ice
      else if (d.what === 'tapAny') { q.title = `${sn || 'Ice'}: choose the permanent to tap`; q.text = 'Choose any permanent: it becomes tapped (yours too). ★ is the autopilot\'s pick: their best untapped blocker, else their best mana source.'; }
      else if (TARGET_WORDS[d.what]) { const [t, x] = TARGET_WORDS[d.what]; q.title = `${sn || 'Ability'}: ${t}`; q.text = x; if (d.what === 'lookBf') q.none = 'Put none of them onto the battlefield'; if (d.what === 'putPerm') q.none = 'Put no permanent onto the battlefield'; }          // the activated abilities' targets (G.abilityMenu)
      else if (d.what === 'equip') { q.title = `${sn || 'Equipment'}: attach to which creature?`; q.text = 'Choose the creature it is attached to. Only creatures it can legally be attached to are listed.'; }          // R4-10: "When ~ enters, attach it to target creature you control"
      else { q.title = `${sn || 'Effect'}: choose a creature`; q.text = 'Choose the creature that gets the bonus.'; }
    } else if (d.kind === 'mode' && d.spree) {                                                            // spree: a mode is paid for as the spell is cast, more may be added
      q.title = d.spree === 'first' && d.split ? `${sn || 'Split card'}: which half do you cast?` : d.spree === 'first' ? `${sn || 'Spree'}: choose a mode to cast it with` : `${sn || 'Spree'}: add another mode?`;
      q.text = d.spree === 'first' && d.split ? 'A split card is cast as one half only; you pay that half\'s mana cost. Only the halves you can pay for are listed.' : d.spree === 'first' ? 'Spree: you pay for at least one mode as you cast it. Only the modes you can pay for are listed; more can be added next.' : 'You can pay for another mode. Choose it, or cast the spell as it is.';
      if (d.spree === 'more') q.none = 'No more modes';
      if (src) { q.spell = src; q.spellNote = 'being cast'; }
    } else if (d.kind === 'mode' && d.will) {                                                              // Jeska's Will: you control a commander
      q.title = `${sn || 'Spell'}: choose one or both`; q.text = 'You control a commander, so you may choose both modes.';
    } else if (d.kind === 'mode' && d.paw) {                                                              // R5-09: {P} modes (Season cycle): one more mode per question, only those that still fit in the five {P}
      q.title = d.title || 'Choose a mode'; q.text = 'Choose up to five {P} worth of modes in all; the same mode may be chosen again. Only the modes that still fit and have something to do are listed.'; q.none = 'No more modes';
    } else if (d.kind === 'mode') {
      q.title = d.title || `${sn || 'Spell'}: choose ${typeof d.pick === 'number' ? (d.pick === 1 ? 'one' : d.pick === 2 ? 'two' : d.pick) : 'one or more'}`;
      q.text = d.text || 'Only the modes the engine can play are listed.';          // R6-08: a sheet may carry its own rule line ("Each mode must target a different player")
    } else if (d.kind === 'land') {                                                                        // Hakbal: a land from your hand, or a card
      q.title = `${sn || 'Effect'}: put a land onto the battlefield?`;
      q.text = 'Choose a land card from your hand to put onto the battlefield. If you do not, you draw a card.';
      q.none = 'Draw a card instead';
    } else if (d.kind === 'arrange') {                                                                    // ENG-LOOK: cards you look at: put them in order, keep some on top, take some (Ponder, Brainstorm, scry, surveil, Impulse, Collected Company)
      const w = ARRANGE_WORDS[d.what] || ARRANGE_WORDS.order, restW = d.rest === 'graveyard' ? 'the graveyard' : d.rest === 'exile' ? 'exile' : 'the bottom of your library';
      q.title = `${sn || 'Look at the top'}: ${w[0]}`; q.text = w[1].replace('{rest}', restW).replace('{n}', max); if (d.seen) q.text += ` You looked at: ${d.seen}.`;
      if (src) { q.spell = src; q.spellNote = 'yours'; }
    } else if (d.kind === 'may') {                                                                        // a plain yes/no: the title and text come with the question
      q.title = d.title || `${sn || 'Choose'}?`; q.text = d.text || '';
      if (src) { q.spell = src; q.spellNote = 'yours'; }
    } else if (d.kind === 'discard' && d.sylvan) {                                                        // Sylvan Library: which two cards drawn this turn, and which goes on top
      if (d.sylvan === 'choose') { q.title = `${sn}: choose ${max === 1 ? 'a card' : max + ' cards'} drawn this turn`; q.text = 'For each card you choose, pay 4 life or put it on top of your library. The cards you do not choose stay in your hand for free.'; }
      else { q.title = `${sn}: which card goes on top?`; q.text = 'You put two cards back. The one you choose goes on top of your library, so you draw it next.'; }
    } else if (d.kind === 'discard') {
      if (d.rack) { q.title = `${sn}: which cards go on top of your library?`; q.text = 'Choose any number of cards from your hand. They go on top of your library, and you take that many cards from the top first.'; }
      else if (d.reveal) { q.title = `${sn || 'Spell'}: reveal which card from your hand?`; q.text = 'As an additional cost, reveal a colorless creature card from your hand. The spell uses the revealed card\'s ' + (/mana value/i.test(String(src && src.oracle_text || '')) ? 'mana value.' : 'power.'); q.none = 'Do not cast it'; }
      else if (d.exileYard) { q.title = d.why || `${sn || 'Spell'}: exile ${max === 1 ? 'a card' : max + ' cards'} from your graveyard`; q.text = `Choose ${max === 1 ? 'the card' : max + ' cards'} to exile from your graveyard as an additional cost.`; q.none = 'Do not cast it'; }
      else if (d.pitchAlt) { q.title = `${sn || 'Spell'}: exile which card from your hand?`; q.text = `Choose the card you exile from your hand rather than paying ${sn ? sn + "'s" : 'its'} mana cost.`; q.none = 'Do not cast it'; }
      else if (d.putBf) { q.title = `${sn || 'Spell'}: put a creature card from your hand onto the battlefield?`; q.text = 'You may put a creature card from your hand onto the battlefield.'; q.none = 'Put none'; }          // R11-05: Wumpus Aberration
      else if (d.manifest) { q.title = `${sn || 'Manifest'}: manifest which card from your hand?`; q.text = 'It goes onto the battlefield face down as a 2/2 creature. A creature card can be turned face up any time for its mana cost; any other card stays a 2/2.'; }
      else {
      q.title = d.cost ? `${sn}: discard ${max === 1 ? 'a card' : max + ' cards'} to cast it` : d.cleanup ? `End of turn: discard down to ${d.cleanup.max}` : 'Discard a card';
      q.text = d.cleanup ? `Your hand is over its maximum size of ${d.cleanup.max}. Choose a card to discard (${d.cleanup.left} to go).` : max === 1 ? 'Choose the card to discard.' : `Choose ${max} cards to discard.`; }
    } else if (d.kind === 'imprint') {                                                                      // T-086: Chrome Mox, Isochron Scepter, Semblance Anvil, Ugin's Labyrinth, Extraplanar Lens, Mimic Vat
      const zone = /died/.test(d.what) ? 'graveyard' : /land you control/.test(d.what) ? 'battlefield' : /from a graveyard/.test(d.what) ? 'anygrave' : 'hand';
      q.title = `${sn || 'Imprint'}: ${zone === 'graveyard' ? 'exile the creature that died?' : zone === 'anygrave' ? 'exile which creature card from a graveyard?' : 'imprint which card?'}`;
      q.text = zone === 'anygrave' ? 'Exile a creature card from a graveyard (yours or an opponent\'s) as it comes in. Until end of turn it can become a copy of that card.' : zone === 'graveyard' ? 'You may exile the creature card that just died. If you do, the card already exiled with it returns to its owner\'s graveyard.' : `You may exile ${/^a[n]? /.test(d.what) ? d.what : 'a card'} ${zone === 'battlefield' ? '' : 'from your hand '}as it comes in. Only the cards its text allows are listed.`.replace(/ +/g, ' ');
      q.none = 'Don\'t imprint';
      if (d.title) q.title = d.title; if (d.text) q.text = d.text; if (d.none) q.none = d.none;          // CT57: Panoptic Mirror words its own two questions (exile with {X}; copy at upkeep)
    } else if (d.kind === 'sacrifice') {
      const w = d.what || 'creature';                                                                     // what: 'land' (Crop Rotation)
      q.title = d.title ? d.title : d.ability ? `${d.ability}: sacrifice ${/^[aeiou]/i.test(w) ? 'an' : 'a'} ${w}` : d.cost ? `${sn}: sacrifice a ${w} to cast it` : d.by ? `${by} makes you sacrifice a ${w}` : `${sn || 'Effect'}: sacrifice a ${w}`;          // no by: your own card's effect (Roiling Regrowth)
      q.text = d.text ? d.text : `Choose the ${w} to sacrifice.` + (d.cost && d.def == null ? ' The autopilot would not cast this: it has nothing it wants to give up.' : '');
      q.none = d.ability ? 'Cancel' : 'Do not cast it';
    } else if (d.kind === 'legend') {                                                                       // the legend rule (state-based action)
      q.title = `Legend rule: you control ${opts.length} ${d.what}`;
      q.text = 'Only one legendary permanent with the same name can stay. Choose the one you keep; the others go to the graveyard.';
    } else if (d.kind === 'instant') {
      const who = d.caster && m && m.names ? m.names[d.caster.pid] : 'An opponent';
      q.step = d.step;
      q.title = d.step === 'end' ? `End of ${who}'s turn: cast an instant?` : `${who} attacks: cast an instant?`;
      q.text = d.step === 'end' ? 'You may cast an instant or a card with flash now with the mana you left untapped (only the ones you can pay for are listed).' : 'Attackers are declared. You may cast an instant or a card with flash now (only the ones you can pay for are listed); then combat goes on.';
      q.none = 'Not now';
    } else if (d.kind === 'priority') {                                                                    // T-127 stage 1 (docs/PRIORITY-DESIGN.md): you hold priority at a step; the default is to pass
      const lab = { stack: 'Ability on the stack', upkeep: 'Upkeep', draw: 'Draw step', main: 'Main phase', beginCombat: 'Beginning of combat', blockers: 'Blockers declared', damage: 'Combat damage', endCombat: 'End of combat', combat: 'Attackers declared', end: 'End step' }[d.step] || d.step;
      const own = d.active && d.active === g;
      q.step = d.step; q.stepName = lab; q.turnOf = own ? 'You' : (m && m.names && d.active ? m.names[d.active.pid] : 'Opponent');          // T-130: the priority sheet (choices.js) writes its own one-line context from these
      if (d.step === 'stack') { q.title = `${d.topCard ? d.topCard.name : 'An ability'} is on the stack: respond?`; q.text = (d.top ? d.top + ' ' : '') + 'You have priority before it resolves. Cast an instant or a card with flash, or use an ability, or pass.'; q.none = 'Pass'; }
      else {
        q.title = `${lab}${own ? '' : ' (' + (m && m.names && d.active ? m.names[d.active.pid] : 'their') + ' turn)'}: cast an instant or use an ability?`;
        q.text = 'You have priority. Cast an instant or a card with flash, or use an ability, or pass (only what you can pay for is listed).';
        q.none = 'Pass';
      }
    } else if (d.kind === 'ringbearer') {
      const lv = Math.min(4, d.n || 1), ord = ['', 'first', 'second', 'third', 'fourth'][d.n] || d.n + 'th';
      q.title = `💍 The Ring tempts you (${ord} time): choose your Ring-bearer`;
      q.text = `Your Ring-bearer has: ${G.RING_TEXT.slice(0, lv).map((t, i) => (i + 1) + '. ' + t.replace(/^Your Ring-bearer /, '').replace(/^Whenever your Ring-bearer /, 'whenever it ')).join(' ')}`;
    } else if (d.kind === 'x' && d.what === 'replicate') {                                               // FAM-4: replicate: pay the extra cost any number of times
      const cm = String(src && src.oracle_text || '').match(/^Replicate ((?:\{[^}]+\})+)/m), cs = cm ? cm[1] : null;
      q.title = `${sn}: pay replicate how many times?`;
      q.text = `Replicate${cs ? ' ' + cs : ''}: when you cast it, copy it for each time you paid it. Up to ${opts[opts.length - 1]} with the mana you have.`;
      q.spell = src; q.spellNote = 'being cast';
    } else if (d.kind === 'x' && d.what === 'squad') {                                                    // squad: pay the extra cost any number of times
      const cm = String(src && src.oracle_text || '').match(/^Squad ((?:\{[^}]+\})+)/m), cs = cm ? cm[1] : null;
      q.title = `${sn}: pay squad how many times?`;
      q.text = `Squad${cs ? ' ' + cs : ''}: each time you pay it, a token copy of it enters with it. Up to ${opts[opts.length - 1]} with the mana you have.`;
      q.spell = src; q.spellNote = 'being cast';
    } else if (d.kind === 'x' && d.what === 'amount') {                                                   // T-145 CT35: "any amount of life" / "any number of cards"
      q.title = d.why || `${sn}: choose a number`; q.text = 'Choose any number, including none.';
    } else if (d.kind === 'x' && d.what === 'yardX') {                                                    // R7-05: Flashback "exile X cards from your graveyard": X is chosen as it is cast
      q.title = `${sn}: exile how many cards from your graveyard (X)?`; q.text = `X is the number of cards you exile from your graveyard as an additional cost (1 to ${opts[opts.length - 1]}). It is also the X of the spell.`; q.spell = src; q.spellNote = 'being cast';
    } else if (d.kind === 'x' && d.what === 'prelate') {
      q.title = `${sn}: choose a number`; q.text = 'Noncreature spells with mana value equal to the chosen number can\'t be cast.';
    } else if (d.kind === 'x') {
      q.title = `${sn}: choose X`;
      q.text = `X can be up to ${opts[opts.length - 1]} with the mana you have${d.less ? ` (your first X spell this turn costs {${d.less}} less)` : ''}.`;
      q.spell = src; q.spellNote = 'being cast';
    } else if (d.kind === 'explore') {
      const pn = src ? src.name : 'Your creature';
      q.title = `${pn} explores: ${d.reveal.card.name}`;
      q.text = `The revealed card is not a land, so ${pn} gets a +1/+1 counter. Keep ${d.reveal.card.name} on top of your library, or put it into your graveyard?`;
      q.spell = d.reveal.card; q.spellNote = 'revealed';
    } else if (d.kind === 'counter') {
      const who = d.caster && m && m.names ? m.names[d.caster.pid] : 'An opponent';
      const nc = opts.filter(o => o.how !== 'respond' && o.how !== 'ability').length, nr = opts.length - nc;
      q.title = `${who} casts ${d.spell.card.name}: does it resolve?`;
      const tg = targetsOf(d, g, m); if (tg) q.targets = tg.list;
      q.text = (tg ? tg.text : '') + (d.unc ? 'It cannot be countered. ' : '') + (!opts.length ? 'You have no counterspell, instant, card with flash or ability you can pay for: let it resolve.' : `You may ${nc ? 'counter it' : ''}${nc && nr ? ', or ' : ''}${nr ? 'respond with an instant, a card with flash or an ability of one of your permanents (it resolves first; then you are asked again)' : ''}. Only what you can pay for is listed.`);
      q.none = 'Let it resolve';
      q.spell = d.spell.card; q.spellNote = 'on the stack';
    } else if (d.kind === 'tribe') {                                                                      // Metallic Mimic, Cavern of Souls, Kindred Discovery: "As ~ enters, choose a creature type"
      q.title = `${sn || 'This permanent'}: choose a creature type`;
      const spell = (src && /\b(Instant|Sorcery)\b/.test(src.type_line || '')) || d.spellAsk;
      q.text = d.spellAsk ? `It names a creature type: the creature cards of that type in your graveyard return to the battlefield. The types in your graveyard are listed; ★ is the autopilot's pick (${d.learned}), the type worth the most.`
        : `${spell ? 'As it resolves it names a creature type for what it does' : 'As it enters it names a creature type, and plays as that type from now on'}. The types of your deck's creatures are listed; ★ is the learned type (${d.learned}), the one the autopilot names.`;
      if (src) { q.spell = src; q.spellNote = spell ? 'resolving' : 'entering'; }
    } else if (d.kind === 'player') {                                                                     // a pod: "target opponent"
      q.title = d.what === 'signpostDef' ? `${sn || 'Misleading Signpost'}: which player does it attack?` : d.what === 'gift' ? d.why : d.what === 'fire' ? `${sn || 'Fire'}: choose a player` : d.what === 'protector' ? d.why : d.what === 'diffMode' ? d.title : d.what === 'yardBottom' || d.what === 'draw' || d.what === 'mill' || d.what === 'truce' || d.what === 'r2003Each' ? `${sn || 'Endurance'}: choose a player` : `${sn || 'Spell'}: choose an opponent`;
      q.text = d.what === 'signpostDef' ? 'Reselect what the chosen attacking creature attacks: any player except its controller (you may keep it on you). If that player controls planeswalkers you may then pick one. ★ is the autopilot\'s pick: the player with the most life.' : d.what === 'protector' ? 'As a Siege enters you choose an opponent to protect it: that player blocks for it when you attack it, and defends it. ★ is the autopilot\'s pick (the opponent you are facing).' : d.what === 'diffMode' ? 'Choose the player this mode targets. Each mode must target a different player; players already chosen are not listed. ★ is the autopilot\'s pick.' : d.what === 'yardBottom' ? 'Up to one target player puts all the cards from their graveyard on the bottom of their library in a random order (you may choose yourself, or nobody).'
        : d.what === 'truce' ? 'Target player creates a 1/1 white and black Inkling with flying: you or an opponent. Then, if an opponent controls more creatures than you, it becomes prepared (you may cast a copy of its spell). ★ is the autopilot\'s pick.'
        : d.what === 'mill' ? `Target player mills ${d.n} card${d.n === 1 ? '' : 's'} (R8-03): you or an opponent. ★ is you (the autopilot's pick).`
        : d.what === 'r2003Each' ? 'Each creature the target player controls gets a +1/+1 counter: you or an opponent (R20-03). ★ is you (the autopilot\'s pick).'
        : d.what === 'draw' ? `Target player draws ${d.n} card${d.n === 1 ? '' : 's'}: you or an opponent. ★ is you (the autopilot's pick).`
        : d.what === 'gift' ? 'You promise a gift to an opponent as you cast this spell (it is not a target): that opponent gets it before the spell does anything else. ★ is the autopilot\'s pick: the opponent you are facing.'
        : d.what === 'fire' ? `Choose the player Fire deals damage to (you may choose yourself, or any opponent who can be targeted). ★ is the autopilot's pick.`
        : d.what === 'donate' ? 'Donate: the player who gains control of the permanent. You may choose yourself (nothing changes). ★ is the autopilot\'s pick: the opponent with the most life.'
        : d.what === 'cmdrHome' ? 'Target player returns each commander they control from the battlefield to the command zone. ★ is the autopilot\'s pick: the opponent whose commanders are worth most.'
        : d.what === 'face' ? `${d.loss ? `They lose ${d.n} life` : `${d.n} damage`}: it targets ONE player. Only opponents who can be targeted are listed. ★ is the autopilot's pick: an opponent it kills, else the one you are facing this turn.`
        : 'It targets an opponent. ★ is the player you are facing this turn (the autopilot\'s pick).';
      if (src) { q.spell = src; q.spellNote = 'resolving'; }
    } else if (d.kind === 'color' && d.pain) {                                                            // a pain land, a Talisman: which mana is made (colorless costs nothing)
      q.title = `${sn || 'This land'}: which mana?`;
      q.text = `Tapping it for colorless mana costs nothing; for a color it ${d.pain.life ? 'costs you ' + d.pain.dmg + ' life' : 'deals ' + d.pain.dmg + ' damage to you'}. ★ is the autopilot's pick.`;
    } else if (d.kind === 'color') {                                                                      // "As ~ enters, choose a color": Caged Sun, Utopia Sprawl, the Thriving lands
      q.title = d.basic ? `${sn || 'This land'}: choose a basic land type` : `${sn || 'This permanent'}: choose a color`;
      q.text = d.basic ? 'As it enters you choose a basic land type. The land is that type, so it taps for that color (and only that color).' : 'As it enters it names a color, and plays with that color from now on. ★ is the autopilot\'s pick: the color most of your remaining cards have.';
      if (src) { q.spell = src; q.spellNote = 'entering'; }
    } else if (d.kind === 'combo') {                                                                      // T-061: an assembled combo, and what to do with it
      const cb = d.combo || {};
      q.title = `Combo assembled: ${cb.name}${cb.cards && cb.cards.length ? ' (' + cb.cards.join(' + ') + ')' : ''}`;
      q.text = { mana: 'It makes mana without end. Say how much you want: ∞ is as much as you like.', mill: 'It can mill a whole library.', draw: 'It draws your whole library.', tokens: 'It makes as many hasty attackers as you like.', damage: 'It deals damage or drains every opponent as often as you like.' }[cb.outcome] + (opts.some(o => o.id === 'win') ? ' ★ is the autopilot\'s pick: play it out to the win.' : '');
      q.combo = { name: cb.name, cards: cb.cards || [], outcome: cb.outcome };
    } else if (d.kind === 'tax') {                                                                        // "...unless that player pays {N}": the player the tax is aimed at chooses
      q.title = `${sn || 'Tax'}: pay {${d.cost}}, or ${taxThen(d, g, m)}?`;
      q.text = `${d.why || 'You may pay'} Pay {${d.cost}} and nothing happens, or do not pay and ${taxThen(d, g, m)}. You can spend ${G.allUnits(g).length} mana now. ★ is the autopilot's pick: it pays only with spare mana (what is left after its turn's plan, or after the instants it holds).`;
      if (src) { q.spell = src; q.spellNote = 'it taxes you'; }
    } else if (d.kind === 'pay') {                                                                        // T-089: pay a cost with the sources you choose
      const c = d.cost, sym = x => (/^[WUBRGC]$/.test(x) ? x : '?'), ctext = (c.generic ? '{' + c.generic + '}' : '') + c.pips.map(p => '{' + p.map(sym).join('/') + '}').join('');
      q.title = `${sn ? sn + ': pay ' : 'Pay '}${ctext || 'nothing'}`;
      q.text = 'Choose the sources that pay, and the colour a many-coloured source makes. Confirm is on once the choice pays the cost exactly; "Pay automatically" is the payment that wastes no mana.';
      if (src && src.type_line) { q.spell = src; q.spellNote = 'being paid for'; }
      q.pay = { cost: { generic: c.generic, pips: c.pips.map(p => p.slice()) }, n: c.generic + c.pips.length, text: ctext, units: d.units.map((u, i) => ({ u: i, name: u.src && u.src.card ? u.src.card.name : (u.floating ? 'Floating' : 'Mana'), card: u.src && u.src.card ? u.src.card : null, colors: [...u.colors].filter(x => d.options.some(o => o.u === i && o.role === x)), side: d.side(u), floating: !!u.floating, used: d.options.some(o => o.u === i) })).filter(x => x.used),
        // sel: [{ u, force }]: the option numbers of a payment that pays exactly, or null
        smart: d.smart ? d.smart.map(o => d.options.indexOf(o)).filter(k => k >= 0) : null,
        // T-099: what a selection (unit numbers) leaves floating: [{ name, made, left }]
        waste: sel => G.payWaste(d.units, new Set(sel)).map(w => ({ name: w.name, made: w.made, left: w.left })),
        solve: sel => { const roles = G.payAssign(d.cost, d.units, sel.map(x => ({ i: x.u, force: x.force || null }))); if (!roles) return null; const ks = sel.map((x, j) => d.options.findIndex(o => o.u === x.u && o.role === roles[j])); return ks.some(k => k < 0) ? null : ks.sort((x, y) => x - y); } };
    } else if (d.kind === 'shock') {                                                                      // shock lands: "you may pay 2 life. If you don't, it enters tapped"
      q.title = `${sn || 'Land'}: pay ${d.life} life?`;
      q.text = `As it enters, you may pay ${d.life} life. If you don't, it enters tapped.`;
      if (src) { q.spell = src; q.spellNote = 'entering'; }
    } else if (d.kind === 'vote') {                                                                       // CT-PZ3: each player votes in turn order starting with the caster; a secret vote is shown together at the end
      if (d.what === 'luna') { q.title = d.why; q.text = 'Princess Luna: choose up to six cards you own from outside the game with a moon in their art. They are exiled and you may cast them for as long as they stay there. ★ marks the autopilot\'s pick: the six cheapest.'; if (src) { q.spell = src; q.spellNote = 'transforming'; } } else {
      q.title = `${d.why || sn || 'Vote'}: ${d.perm ? 'vote for a creature' : d.options.every(x => typeof x === 'number') ? 'choose a number' : d.again ? 'your extra vote' : 'cast your vote'}`;
      q.text = (d.secret ? 'A secret choice: nobody sees it until every player has chosen, then all are revealed together. ' : 'Players vote in turn order, starting with the caster' + (d.round ? ` (this is vote ${d.round} of ${d.of})` : '') + '. ') + (d.soFar && d.soFar.length ? 'So far: ' + d.soFar.join('; ') + '. ' : '') + 'The other players vote by the autopilot\'s rule for this card. ★ is the autopilot\'s pick for you.';
      if (src) { q.spell = src; q.spellNote = 'voting'; }
      }
    } else if (d.kind === 'counterKind') {          // CT40 Falco Spara: which kind of counter to remove from the creature you chose
      q.title = `${sn || 'Cost'}: remove which counter from ${d.perm && d.perm.card ? d.perm.card.name : 'that creature'}?`;
      q.text = 'The additional cost removes one counter of any kind from a creature you control. This creature has more than one kind: choose which one is removed.';
      if (d.perm && d.perm.card) { q.spell = d.perm.card; q.spellNote = 'removing a counter'; }
    } else if (d.kind === 'protect') {                                                                    // an answer the autopilot would give for you: Heroic Intervention, Spellskite, Cursecatcher, Teferi at their end step
      q.title = `${d.why}: respond?`;
      q.text = d.def == null ? 'You can answer it this way; the autopilot would let it happen. Choose it, or "Not now".' : 'The autopilot would answer it this way. Choose it, or "Not now" to let it happen.';
      q.none = 'Not now';
      if (d.target && d.target.card) { q.spell = d.target.card; q.spellNote = 'yours'; }
    } else if (d.kind === 'resolve') {
      q.title = `You cast ${d.spell.card.name}: does it resolve?`;
      const tg = targetsOf(d, g, m); if (tg) q.targets = tg.list;
      q.text = (tg ? tg.text : '') + `It is on the stack. ${opts.length ? 'You may respond to your own spell first with an instant, a card with flash or an ability (it resolves first). ' : ''}When you pass, the other players answer: they counter it or let it resolve.`;
      q.none = 'Pass';
      q.spell = d.spell.card; q.spellNote = 'on the stack';
    }
    { const st = G.stackView ? G.stackView(g) : [];          // what waits on the stack while you choose (newest first)
      if (st.length) q.stack = st.map(x => ({ name: x.card ? x.card.name : 'An ability', card: x.card, kind: x.kind, text: x.text || '', who: x.pid === g.pid ? 'You' : (m && m.names ? m.names[x.pid] : 'Opponent') })); }
    if (!q.optional) q.none = null;
    // every option the same card (two Swamps for Cultivate's battlefield half, five identical Soldier tokens): there is nothing to choose
    if (!d.pain && !q.optional && q.min === q.max && new Set(q.options.map(o => [o.name, o.note, o.owner].join('|'))).size === 1) return null;
    q.sig = [d.kind, d.what || '', min, max, q.options.map(o => o.name + (o.iid == null ? '' : '#' + o.iid)).join('|')].join('/');
    return q;
  }
  // an answer is { sig, pick }: pick is 'auto' (the autopilot decides), 'none', an option number, or a list of option numbers
  function take(d, q, a, c) {
    if (!a || a.sig !== q.sig) { c.mismatch = (c.mismatch || 0) + 1; return d.def; }          // not the question that was answered: the autopilot's pick
    if (a.pick === 'auto' || a.pick == null) return d.def;
    if (a.pick === 'smart') return d.smart || d.def;          // T-099: a person's "Pay automatically": the payment that wastes no mana
    if (q.multi) {
      const ks0 = [...new Set([].concat(a.pick))].filter(k => Number.isInteger(k) && k >= 0 && k < d.options.length), ks = d.ordered ? ks0 : ks0.sort((x, y) => x - y);          // ENG-LOOK: an ordered pick keeps the order it was made in
      if (!(ks.length >= q.min && ks.length <= q.max)) return d.def;
      const list = ks.map(k => d.options[k]);
      return d.valid && !d.valid(list) ? d.def : list;          // a payment (T-089) must pay the cost exactly
    }
    if (d.kind === 'combo' && a.pick && typeof a.pick === 'object' && Number.isInteger(a.pick.mana) && a.pick.mana > 0 && d.options.some(o => o.id === 'mana:inf')) { const n = a.pick.mana; return n > 99 ? d.options.find(o => o.id === 'mana:inf') : { id: 'mana:' + n, label: `${n} mana`, note: '' }; }          // "[number] mana": any amount typed
    if (a.pick === 'none') return q.optional ? null : d.def;
    return Number.isInteger(a.pick) && a.pick >= 0 && a.pick < d.options.length ? d.options[a.pick] : d.def;          // an option may itself be false (explore: "keep it on top")
  }
  const PENDING = { pending: true };
  // cancel-cast: the pick 'cancel' answers a question marked q.cancel; resolve() then gives CANCEL back and the real call is never made
  // (every question is asked on a copy of the game, so nothing was spent, tapped or moved: the person is back where they were).
  const CANCEL = Object.freeze({ castCancelled: true });
  const cancels = (q, pick) => pick === 'cancel' && !!q.cancel;
  // the chooser of a seat a person plays. It keeps nothing itself: the answers and the place in them live on the game (g.choices),
  // so a copy of the game carries its own.
  function ask(g, d) {
    const c = g.choices;
    if (!c || !c.on) return d.def;
    const q = question(g, d);
    if (!q) return d.def;
    c.asked = (c.asked || 0) + 1;
    if (c.i < c.answers.length) return take(d, q, c.answers[c.i++], c);
    if (c.probe) { c.pending = q; throw PENDING; }
    return d.def;
  }
  function seat(g) { g.ask = ask; g.choices = { on: false }; return g; }

  // Try a call with the answers so far. run(games) makes the engine call on the games it is given (the real ones or a copy) and returns
  // its result. { done: true, result } when the call went through on the real game; { done: false, ask, view } when a question is
  // still open: ask is the question, view is the copy of the game as it stands at that moment (what the table looks like right now).
  function attempt(games, pid, run, answers) {
    const copy = clonePod(games);
    copy[pid].choices = { on: true, probe: true, answers, i: 0 };
    try { run(copy); } catch (e) { if (e !== PENDING) throw e; return { done: false, ask: copy[pid].choices.pending, view: copy }; }
    const me = games[pid], c = me.choices = { on: true, probe: false, answers, i: 0 };
    try { return { done: true, result: run(games), asked: c.i, mismatch: c.mismatch || 0 }; } finally { me.choices = { on: false }; }
  }
  // choose(question, view) gives the answer's pick ('auto', 'none', a number, a list of numbers), now or later
  async function resolve(games, pid, run, choose) {
    const answers = [];
    for (;;) {
      const r = attempt(games, pid, run, answers);
      if (r.done) return r.result;
      const pick = await choose(r.ask, r.view); if (cancels(r.ask, pick)) return CANCEL;
      answers.push({ sig: r.ask.sig, pick });
    }
  }
  // The same with several seats played by people at once (a game between two people: your removal spell asks you for its target, and
  // asks the other player whether to counter it). answers: seat -> list. The probe stops at the first question of any of them; q.seat
  // says whose it is.
  function attemptSeats(games, pids, run, answers) {
    const copy = clonePod(games);
    pids.forEach(p => { copy[p].choices = { on: true, probe: true, answers: answers[p] || [], i: 0 }; });
    try { run(copy); } catch (e) { if (e !== PENDING) throw e; const p = pids.find(x => copy[x].choices.pending); return { done: false, ask: copy[p].choices.pending, view: copy }; }
    const cs = pids.map(p => (games[p].choices = { on: true, probe: false, answers: answers[p] || [], i: 0 }));
    try { return { done: true, result: run(games), mismatch: cs.reduce((t, c) => t + (c.mismatch || 0), 0) }; } finally { pids.forEach(p => { games[p].choices = { on: false }; }); }
  }
  async function resolveSeats(games, pids, run, choose) {
    const answers = {};
    for (;;) {
      const r = attemptSeats(games, pids, run, answers);
      if (r.done) return r.result;
      const pick = await choose(r.ask, r.view); if (cancels(r.ask, pick)) return CANCEL;
      (answers[r.ask.seat] = answers[r.ask.seat] || []).push({ sig: r.ask.sig, pick });
    }
  }
  function resolveSync(games, pid, run, choose) {
    const answers = [];
    for (;;) {
      const r = attempt(games, pid, run, answers);
      if (r.done) return r.result;
      const pick = choose(r.ask, r.view); if (cancels(r.ask, pick)) return CANCEL;
      answers.push({ sig: r.ask.sig, pick });
    }
  }

  // ---------- one turn, step by step ----------
  const STEPS = ['untap', 'upkeep', 'draw', 'main1', 'combat', 'main2', 'end'];
  const STEP_NAME = { untap: 'Untap', upkeep: 'Upkeep', draw: 'Draw', main1: 'Main', combat: 'Combat', main2: 'Second main', end: 'End' };
  const turn = {
    begin(g, target) { G.podFocus(g, target); return G.beginTurn(g); },                                  // untap, upkeep and draw: split them with beginSteps
    main1(g) { const ev = [], le = G.matchOver(g) ? null : G.landStep(g); if (le) ev.push(le, ...le.ev); G.comboLines(g, ev); ev.push(...G.castPhase(g).ev); G.comboLines(g, ev); return ev; },
    declare(g) { return G.matchOver(g) ? null : G.previewAttack(g); },                                   // beginning of combat: who would attack
    // force = { attackers: [iid], blocks: { attackerIid: [blockerIid] } } when a person chose them
    combat(g, force) {
      if (G.matchOver(g)) return [];
      if (!force) return G.combat(g);
      const d = g.opp;
      if (force.attackers) g.forceAttackers = force.attackers;
      if (force.blocks && d) d.forcedBlocks = force.blocks;
      try { return G.combat(g); } finally { g.forceAttackers = null; if (d) d.forcedBlocks = null; }
    },
    main2(g) { return G.matchOver(g) ? [] : G.postCombat(g); },
    main2Mine(g) { return G.matchOver(g) ? [] : G.postCombatTriggers(g); },          // a person's second main phase: its triggers only; casting is theirs
    end(g) { return G.endTurn(g); },
    out(g) { const ev = []; if (g.match.winner == null && !g.dead && g.library.length === 0 && g.hand.length === 0) G.eliminate(g, null, ev, 'empty'); return ev; },
  };
  // The events of the beginning of a turn, by step (the engine marks where each step starts: g.stepMarks).
  function beginSteps(g, ev) {
    const mk = g.stepMarks || {}, u = mk.upkeep == null ? ev.length : mk.upkeep, dr = mk.draw == null ? ev.length : mk.draw, mn = mk.main == null ? ev.length : mk.main;
    return [['untap', ev.slice(0, u)], ['upkeep', ev.slice(u, dr)], ['draw', ev.slice(dr, mn)], ['main1', ev.slice(mn)]];
  }
  // The turn of an autopilot seat as a list of steps to play in order: the same turn as podTurn, cut where a person may have to answer
  // and where the page pauses. Each item is { step, run(games, force) }; run plays that step on the games it is given and returns its
  // events ('declare' returns the attack preview, or null). The generator looks at the real games between steps.
  function* turnPlan(games, pid, target) {
    const g = games[pid], m = g.match;
    if (g.dead || m.winner != null) return;
    for (let k = 0; ; k++) {
      yield { step: 'begin', run: gs => turn.begin(gs[pid], k === 0 && target != null ? gs[target] : undefined) };
      yield { step: 'main1', run: gs => turn.main1(gs[pid]) };
      yield { step: 'declare', run: gs => turn.declare(gs[pid]) };
      yield { step: 'combat', run: (gs, force) => turn.combat(gs[pid], force) };
      yield { step: 'main2', run: gs => turn.main2(gs[pid]) };
      yield { step: 'end', run: gs => turn.end(gs[pid]) };
      if (!(g.extraTurns > 0 && k < 3 && m.winner == null && !g.dead)) break;
      g.extraTurns--;                                                                                    // an extra turn: at most three in a row, as in podTurn
    }
    yield { step: 'out', run: gs => turn.out(gs[pid]) };
  }
  // A whole turn played from the plan with nobody asked (the tests compare this with podTurn). preview: also look at the attack first.
  function playPlan(games, pid, target, preview) {
    const ev = [];
    for (const it of turnPlan(games, pid, target)) { if (it.step === 'declare') { if (preview) it.run(games); continue; } ev.push(...it.run(games)); }
    return ev;
  }

  // ---------- the log ----------
  // What happened, as short lines: the engine's own summary plus what a person chose or had done to them (searches, targets, discards,
  // sacrifices, counterspells). A card another player searched for and did not show stays unnamed.
  const EXTRA = /^(Sylvan Library: |Proliferate: |Tutored |Destroyed |Exiled |Returned |Discarded |Sacrificed |The opponent sacrifices |\d+ damage kills |Searched the library|Cleanup: |In response to )| counters |'s controller pays | explores: /;
  function summary(g, ev, viewer) {
    const base = G.turnSummary(g, ev), mine = viewer == null || g.pid === viewer, out = base.slice();
    for (const e of ev) {
      if (e.type === 'tutor' && e.inst) out.push(mine ? `searched for ${e.inst.card.name}` : 'searched their library for a card');
      else if (e.type === 'pw' && e.perm) out.push(`${e.perm.card.name.split(' // ')[0]} ${e.x ? '−X' : e.cost > 0 ? '+' + e.cost : e.cost < 0 ? '−' + (-e.cost) : '0'}: ${String(e.text || '').replace(/^[+−-]?(?:\d+|x|X):\s*/, '')}`);          // a loyalty ability
      else if (e.type === 'trigger' && e.source && e.source.card && /^Eminence\b/i.test(e.text || '')) out.push(`${e.source.card.name.split(',')[0]}'s Eminence triggers${g.command.includes(e.source) ? ' from the command zone' : ''}`);          // the log shows a command-zone ability working (owner: "is there a check for Eminence from the command zone in duel?")
      else if (e.type === 'tempt') out.push(`💍 the Ring tempts ${mine ? 'you' : 'them'} (${e.n}${e.n === 1 ? 'st' : e.n === 2 ? 'nd' : e.n === 3 ? 'rd' : 'th'} time)${e.bearer ? ': ' + e.bearer.card.name + ' is the Ring-bearer' : ''}`);
      else if (e.type === 'note' && e.text && !e.explained && EXTRA.test(e.text) && !base.includes(e.text)) out.push(!mine && e.pub ? e.pub : !mine && /^Tutored .* to the top/.test(e.text) ? 'searched their library and put a card on top' : e.text);          // e.pub: the version without card names for another player
    }
    return out;
  }

  // the Oracle lines the engine applied or did not apply in these events ('Oracle: <line> → <result>'), one string each. Another seat's result is the
  // public part only (zone sizes, life), never a card name from their hand or library.
  function oracleLines(g, ev, viewer) {
    const mine = viewer == null || g.pid === viewer, out = [];
    for (const e of ev || []) if (e.type === 'oracle') out.push(mine || !e.applied ? G.oracleText(e) : 'Oracle: ' + e.line + ' → ' + e.pub);
    return out;
  }

  // ---------- a planeswalker's loyalty abilities: the menu ----------
  // Opened by clicking your planeswalker when you have priority (your main phase, nothing else waiting). One tile per ability with its
  // cost (+1, 0, −3, −X); an ability that cannot be used now is shown but cannot be picked, with the reason (not enough loyalty, already
  // used this turn, the engine does not play it). The autopilot's pick is marked; "Not now" closes the menu. Returns null for no planeswalker.
  // active: the player whose turn it is, on another player's turn (Teferi, Master of Time).
  function loyaltyQuestion(g, p, active) {
    if (!p || !p.card || !p.card.a.isPlaneswalker) return null;
    const st = G.loyaltyState(g, p, active);
    if (!st.list.length) return null;
    const options = st.list.map((it, k) => ({ k, i: it.i, label: it.label, name: `${it.label}: ${it.text}`, note: it.ok ? (it.x ? 'the autopilot picks X' : '') : it.why, disabled: !it.ok, def: false }));
    const dk = st.auto ? st.list.findIndex(it => it.ab === st.auto) : -1;
    if (dk >= 0) options[dk].def = true;
    const left = st.allowed - st.used;
    const q = { kind: 'loyalty', what: null, seat: g.pid, multi: false, min: 1, max: 1, optional: true, none: 'Not now', source: p.card, options, def: dk >= 0 ? [dk] : [],
      spell: p.card, spellNote: `loyalty ${p.loyalty}`, blocked: st.why,
      title: `${p.card.name.split(' // ')[0]}: loyalty abilities`,
      text: st.why ? `Not now: ${st.why}.` : `Loyalty ${p.loyalty}. Choose one${st.other ? " (on another player's turn, once each turn)" : left > 1 ? ` (${left} activations left this turn)` : ' (once a turn)'}.` };
    q.sig = 'loyalty/' + p.iid + '/' + options.map(o => o.name).join('|');
    return q;
  }

  // ---------- a permanent's activated abilities ----------
  // Opened by clicking a permanent of yours that has one (a Food, Gilded Goose, Ashnod's Altar, Walking Ballista...) whenever you have
  // priority: your turn, or a response on another player's turn. One tile per ability with its cost; one that cannot be used now is shown
  // with the reason. Returns null when the permanent has none.
  function abilityQuestion(g, p) {
    const list = p && p.card ? G.abilityMenu(g, p) : [];
    if (!list.length) return null;
    const options = list.map((it, k) => ({ k, i: k, name: it.label + (it.cost ? ` (${it.cost})` : ''), note: it.ok ? '' : it.why, disabled: !it.ok, def: false }));
    const q = { kind: 'ability', what: null, seat: g.pid, multi: false, min: 1, max: 1, optional: true, none: 'Not now', source: p.card, options, def: [],
      spell: p.card, spellNote: '', title: `${p.card.name}: activate an ability`, text: 'Choose one. These can be used any time you have priority: on your turn, or in a response.' };
    q.sig = 'ability/' + p.iid + '/' + options.map(o => o.name).join('|');
    return q;
  }

  // ---------- a two-faced card: which face is cast ----------
  // Esika, Queen of the Hollows // The Prismatic Bridge, Jennifer Walters // The Sensational She-Hulk: the face is chosen as it is cast.
  // The question lists the faces you can pay for right now (as card pictures, each face with its cost and type); the default is the
  // deck's face setting for that card (Simulation tab), else the front. Returns null when neither face can be cast; q.only when one can.
  function faceQuestion(g, inst) {
    const c = inst && inst.card;
    if (!c || c.layout !== 'modal_dfc' || !c.a.backCard || c.a.isLand) return null;
    const bc = c.a.backCard, half = (s, i) => String(s || '').split(' // ')[i] || '';
    const front = G.canPay(G.effectiveCost(g, inst), G.allUnits(g)), back = G.canCastBack(g, inst);
    if (!front && !back) return null;
    const set = G.faceChoice(g, c), options = [];
    if (front) options.push({ face: 0, name: half(c.name, 0), card: c, note: [half(c.mana_cost, 0), half(c.type_line, 0)].filter(Boolean).join(' · ') });
    if (back) options.push({ face: 1, name: bc.name || half(c.name, 1), card: c, note: [bc.mana_cost, bc.type_line || half(c.type_line, 1)].filter(Boolean).join(' · ') });
    options.forEach((o, k) => { o.k = k; o.def = false; });
    const d = options.find(o => o.face === (set === 'back' ? 1 : 0)) || options[0]; d.def = true;
    const q = { kind: 'face', what: null, seat: g.pid, multi: false, min: 1, max: 1, optional: false, none: null, source: c, options, def: [d.k], only: options.length === 1, cancel: half(c.name, 0),
      title: `${half(c.name, 0)}: which face do you cast?`,
      text: `A two-faced card: you choose the face as you cast it. ${options.length < 2 ? '' : 'Both faces can be paid for now. '}The starting pick is ${set === 'auto' ? 'the front face' : 'the face set for this card on the Simulation tab'}.` };
    q.sig = 'face/' + options.map(o => o.name).join('|');
    return q;
  }

  // ---------- the end of another player's turn ----------
  // Instants, cards with flash and spells a permanent lets you cast as though they had flash (Leyline of Anticipation, Vedalken Orrery,
  // Teferi, Time Raveler's +1), cast with the mana that is still untapped. Counterspells are not offered here: they are asked when a
  // spell is cast.
  const instantSpeed = card => /\bInstant\b/.test(card.type_line || '') || (card.keywords || []).includes('Flash');
  function instants(g) {
    return g.hand.concat(g.command).filter(i => !i.card.a.isLand && !i.card.a.counter && G.instantSpeedFor(g, i.card) && (G.canPay(G.effectiveCost(g, i), G.allUnits(g)) || G.altWays(g, i).length));          // CT54: an alternative cost (Force of Vigor, Fury...) counts
  }
  // planeswalkers that may activate a loyalty ability now, on another player's turn (Teferi, Master of Time; every walker you control with the Teferi, Temporal Archmage -10 emblem)
  function otherTurnWalkers(g, active) {
    return g.battlefield.filter(p => p.card.a.isPlaneswalker && G.otherTurnPw(g, p, active) && G.loyaltyState(g, p, active).list.some(it => it.ok));
  }
  // the autopilot's ability pass without what can only be done at sorcery speed (loyalty abilities, equipping)
  function instantAbilities(g) {
    const ev = [];
    g.instantOnly = true;
    try { for (let k = 0; k < 12; k++) { const e = G.useAbilities(g); if (!e.length) break; ev.push(...e); } } finally { g.instantOnly = false; }
    return ev;
  }
  // does anything happen at the beginning of this player's combat (a trigger, a crewed vehicle)? Looked up on a copy.
  function quietBeginCombat(games, pid) {
    const copy = clonePod(games);
    try { const pv = turn.declare(copy[pid]); return !pv || !pv.ev.length; } catch (e) { return false; }
  }
  // would that pass do anything right now? (looked up on a copy, so nothing happens)
  function wouldUseAbilities(games, pid) {
    const copy = clonePod(games);
    try { return instantAbilities(copy[pid]).filter(e => e.type !== 'note' || e.source).length > 0; } catch (e) { return false; }
  }

  const api = { CANCEL, loyaltyQuestion, abilityQuestion, faceQuestion, filterWords, clonePod, dump, question, ask, seat, attempt, resolve, resolveSync, attemptSeats, resolveSeats, SCRATCH, PENDING, STEPS, STEP_NAME, turn, beginSteps, turnPlan, playPlan, summary, oracleLines, fxLabel, instantSpeed, instants, otherTurnWalkers, instantAbilities, wouldUseAbilities, quietBeginCombat };
  root.Decide = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof self !== 'undefined' ? self : this);
