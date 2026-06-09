/* Yu-Gi-Oh! Classic Duel — game engine.
 * Pure game logic, no DOM. Works in the browser (window.YGO) and Node (module.exports).
 * Implements a classic-era subset of the original TCG rules:
 * 8000 LP, normal/tribute/flip summons, battle positions, flip effects,
 * classic spells & traps with response windows. Some card effects are
 * simplified; simplifications are noted in card text.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.YGO = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------------------------------------------------------------- cards
  const M = (name, level, attribute, race, atk, def, text, effect) =>
    ({ name, type: 'monster', level, attribute, race, atk, def, text: text || '', effect: effect || null });
  const S = (name, text, effect) => ({ name, type: 'spell', text, effect });
  const T = (name, text, effect) => ({ name, type: 'trap', text, effect });

  const CARDS = {
    // --- monsters
    blue_eyes:        M('Blue-Eyes White Dragon', 8, 'LIGHT', 'Dragon', 3000, 2500,
                        'This legendary dragon is a powerful engine of destruction.'),
    dark_magician:    M('Dark Magician', 7, 'DARK', 'Spellcaster', 2500, 2100,
                        'The ultimate wizard in terms of attack and defense.'),
    red_eyes:         M('Red-Eyes Black Dragon', 7, 'DARK', 'Dragon', 2400, 2000,
                        'A ferocious dragon with a deadly attack.'),
    gaia:             M('Gaia The Fierce Knight', 7, 'EARTH', 'Warrior', 2300, 2100,
                        'A knight whose horse travels faster than the wind.'),
    summoned_skull:   M('Summoned Skull', 6, 'DARK', 'Fiend', 2500, 1200,
                        'A fiend with dark powers for confusing the enemy.'),
    judge_man:        M('Judge Man', 6, 'EARTH', 'Warrior', 2200, 1500,
                        'This club-wielding warrior battles to the end.'),
    curse_of_dragon:  M('Curse of Dragon', 5, 'DARK', 'Dragon', 2000, 1500,
                        'A wicked dragon that taps into dark forces.'),
    gemini_elf:       M('Gemini Elf', 4, 'EARTH', 'Spellcaster', 1900, 900,
                        'Elf twins that alternate their attacks.'),
    vorse_raider:     M('Vorse Raider', 4, 'DARK', 'Beast-Warrior', 1900, 1200,
                        'A wicked beast-warrior that does every cruel thing it can.'),
    la_jinn:          M('La Jinn the Mystical Genie of the Lamp', 4, 'DARK', 'Fiend', 1800, 1000,
                        'A genie of the lamp that does its master’s bidding.'),
    seven_colored_fish: M('7 Colored Fish', 4, 'WATER', 'Fish', 1800, 800,
                        'A rare rainbow fish that has never been caught by mortal man.'),
    harpie_brother:   M('Harpie’s Brother', 4, 'WIND', 'Winged Beast', 1800, 600,
                        'A bird-man and fighter that soars through the sky.'),
    battle_ox:        M('Battle Ox', 4, 'EARTH', 'Beast-Warrior', 1700, 1000,
                        'A monster with tremendous power.'),
    celtic_guardian:  M('Celtic Guardian', 4, 'EARTH', 'Warrior', 1400, 1200,
                        'An elf who learned to wield a sword.'),
    winged_dragon:    M('Winged Dragon, Guardian of the Fortress', 4, 'WIND', 'Dragon', 1400, 1200,
                        'A dragon commonly found guarding mountain fortresses.'),
    feral_imp:        M('Feral Imp', 4, 'DARK', 'Fiend', 1300, 1400,
                        'A playful little fiend that lurks in the dark.'),
    beaver_warrior:   M('Beaver Warrior', 4, 'EARTH', 'Beast-Warrior', 1200, 1500,
                        'What this creature lacks in size it makes up for in defense.'),
    mystical_elf:     M('Mystical Elf', 4, 'LIGHT', 'Spellcaster', 800, 2000,
                        'A delicate elf that lacks offense, but has a terrific defense.'),
    giant_soldier:    M('Giant Soldier of Stone', 3, 'EARTH', 'Rock', 1300, 2000,
                        'A giant warrior made of stone.'),
    man_eater_bug:    M('Man-Eater Bug', 2, 'EARTH', 'Insect', 450, 600,
                        'FLIP: Destroy 1 monster on the field.', 'flip_destroy'),
    hane_hane:        M('Hane-Hane', 2, 'EARTH', 'Beast', 450, 500,
                        'FLIP: Return 1 monster on the field to its owner’s hand.', 'flip_bounce'),

    // --- spells
    dark_hole:        S('Dark Hole', 'Destroy all monsters on the field.', 'dark_hole'),
    raigeki:          S('Raigeki', 'Destroy all monsters your opponent controls.', 'raigeki'),
    pot_of_greed:     S('Pot of Greed', 'Draw 2 cards.', 'pot_of_greed'),
    graceful_charity: S('Graceful Charity', 'Draw 3 cards, then discard 2 cards.', 'graceful_charity'),
    monster_reborn:   S('Monster Reborn', 'Special Summon 1 monster from either graveyard to your field.', 'monster_reborn'),
    fissure:          S('Fissure', 'Destroy the 1 face-up monster your opponent controls with the lowest ATK.', 'fissure'),
    change_of_heart:  S('Change of Heart', 'Take control of 1 monster your opponent controls until the End Phase.', 'change_of_heart'),
    swords:           S('Swords of Revealing Light', 'Your opponent cannot declare attacks for their next 3 turns. (Simplified: does not flip face-down monsters.)', 'swords'),
    dian_keto:        S('Dian Keto the Cure Master', 'Gain 1000 Life Points.', 'dian_keto'),
    ookazi:           S('Ookazi', 'Inflict 800 damage to your opponent.', 'ookazi'),
    tribute_doomed:   S('Tribute to the Doomed', 'Discard 1 card, then destroy 1 monster on the field.', 'tribute_doomed'),
    axe_of_despair:   S('Axe of Despair', 'Equip only to a face-up monster you control. It gains 1000 ATK.', 'equip'),
    malevolent_nuzzler: S('Malevolent Nuzzler', 'Equip only to a face-up monster you control. It gains 700 ATK.', 'equip'),
    book_of_secret_arts: S('Book of Secret Arts', 'Equip only to a face-up Spellcaster you control. It gains 300 ATK and DEF.', 'equip'),

    // --- traps
    trap_hole:        T('Trap Hole', 'When your opponent Normal Summons a monster with 1000 or more ATK: destroy it.', 'trap_hole'),
    mirror_force:     T('Mirror Force', 'When an opponent’s monster declares an attack: destroy all Attack Position monsters your opponent controls.', 'mirror_force'),
    magic_cylinder:   T('Magic Cylinder', 'When an opponent’s monster declares an attack: negate the attack, and inflict damage to your opponent equal to its ATK.', 'magic_cylinder'),
    waboku:           T('Waboku', 'When an opponent’s monster declares an attack: you take no battle damage this turn.', 'waboku'),
    reinforcements:   T('Reinforcements', 'When an opponent’s monster attacks your face-up monster: it gains 500 ATK until the end of this turn.', 'reinforcements'),
  };

  const EQUIP_BONUS = {
    axe_of_despair: { atk: 1000, def: 0 },
    malevolent_nuzzler: { atk: 700, def: 0 },
    book_of_secret_arts: { atk: 300, def: 300 },
  };

  // ---------------------------------------------------------------- decks
  const x = (id, n) => Array(n).fill(id);
  const DECKS = {
    dragon: {
      name: "Dragon's Roar",
      blurb: 'Overwhelm with Blue-Eyes White Dragon and brutal beatsticks.',
      cover: 'blue_eyes',
      cards: [].concat(
        x('blue_eyes', 3), x('summoned_skull', 2), x('judge_man', 1), x('curse_of_dragon', 2),
        x('vorse_raider', 3), x('battle_ox', 2), x('la_jinn', 3), x('winged_dragon', 2),
        x('giant_soldier', 2), x('man_eater_bug', 2),
        x('pot_of_greed', 1), x('graceful_charity', 1), x('monster_reborn', 1), x('dark_hole', 1),
        x('fissure', 2), x('ookazi', 2), x('swords', 1), x('axe_of_despair', 2), x('dian_keto', 1),
        x('trap_hole', 2), x('mirror_force', 1), x('waboku', 2), x('magic_cylinder', 1)
      ),
    },
    magic: {
      name: 'Dark Magic',
      blurb: 'Control the duel with Dark Magician and crafty spellcraft.',
      cover: 'dark_magician',
      cards: [].concat(
        x('dark_magician', 3), x('gaia', 2), x('summoned_skull', 2), x('curse_of_dragon', 2),
        x('celtic_guardian', 3), x('mystical_elf', 2), x('feral_imp', 2), x('beaver_warrior', 2),
        x('giant_soldier', 2), x('hane_hane', 2),
        x('pot_of_greed', 1), x('graceful_charity', 1), x('monster_reborn', 1), x('dark_hole', 1),
        x('change_of_heart', 1), x('swords', 1), x('book_of_secret_arts', 2), x('fissure', 1),
        x('dian_keto', 2), x('tribute_doomed', 1),
        x('mirror_force', 1), x('magic_cylinder', 1), x('trap_hole', 2), x('waboku', 1), x('reinforcements', 1)
      ),
    },
    beatdown: {
      name: 'Beatdown',
      blurb: 'Pure aggression: big level-4 attackers and removal.',
      cover: 'red_eyes',
      cards: [].concat(
        x('gemini_elf', 3), x('vorse_raider', 3), x('seven_colored_fish', 3), x('la_jinn', 3),
        x('harpie_brother', 3), x('summoned_skull', 3), x('red_eyes', 2),
        x('raigeki', 1), x('dark_hole', 1), x('pot_of_greed', 1), x('graceful_charity', 1),
        x('monster_reborn', 1), x('axe_of_despair', 2), x('malevolent_nuzzler', 2),
        x('fissure', 2), x('ookazi', 2),
        x('trap_hole', 3), x('mirror_force', 1), x('magic_cylinder', 1), x('waboku', 1), x('reinforcements', 1)
      ),
    },
  };

  // ---------------------------------------------------------------- helpers
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function log(state, msg) {
    state.log.push(msg);
    if (state.log.length > 200) state.log.shift();
  }

  function getAtk(m) {
    let a = CARDS[m.cardId].atk + (m.tempAtk || 0);
    for (const eq of m.equips) a += EQUIP_BONUS[eq.cardId].atk;
    return Math.max(0, a);
  }
  function getDef(m) {
    let d = CARDS[m.cardId].def;
    for (const eq of m.equips) d += EQUIP_BONUS[eq.cardId].def;
    return Math.max(0, d);
  }

  function tributesNeeded(level) {
    if (level >= 7) return 2;
    if (level >= 5) return 1;
    return 0;
  }

  function firstEmpty(zones) {
    for (let i = 0; i < zones.length; i++) if (!zones[i]) return i;
    return -1;
  }

  // Remove a monster from the field; equips go to their owners' graves.
  // Returns the monster object (caller decides where the card itself goes).
  function liftMonster(state, p, zone) {
    const m = state.players[p].monsters[zone];
    state.players[p].monsters[zone] = null;
    for (const eq of m.equips) state.players[eq.owner].grave.push(eq.cardId);
    m.equips = [];
    return m;
  }

  function destroyMonster(state, p, zone) {
    const m = liftMonster(state, p, zone);
    state.players[m.owner].grave.push(m.cardId);
    return m;
  }

  function bounceMonster(state, p, zone) {
    const m = liftMonster(state, p, zone);
    state.players[m.owner].hand.push(m.cardId);
    return m;
  }

  function setWinner(state, w, reason) {
    if (state.winner === null) { state.winner = w; state.winReason = reason; log(state, `${state.players[w].name} wins! (${reason})`); }
  }

  function damage(state, p, amount, source) {
    if (amount <= 0 || state.winner !== null) return;
    const pl = state.players[p];
    pl.lp = Math.max(0, pl.lp - amount);
    log(state, `${pl.name} takes ${amount} damage${source ? ' (' + source + ')' : ''} — ${pl.lp} LP.`);
    if (pl.lp <= 0) setWinner(state, 1 - p, 'Life Points reduced to 0');
  }

  function drawCards(state, p, n) {
    const pl = state.players[p];
    for (let i = 0; i < n; i++) {
      if (state.winner !== null) return;
      if (pl.deck.length === 0) { setWinner(state, 1 - p, `${pl.name} cannot draw (deck out)`); return; }
      pl.hand.push(pl.deck.pop());
    }
  }

  function newMonster(cardId, owner, faceUp, position, turn) {
    return { cardId, owner, faceUp, position, hasAttacked: false, summonedTurn: turn, posChangedTurn: 0, equips: [], tempAtk: 0, stolenFrom: null };
  }

  // set traps usable in the given response window
  function eligibleTraps(state, defP, ctx) {
    const out = [];
    const def = state.players[defP];
    def.spellTraps.forEach((st, i) => {
      if (!st || st.faceUp || st.setTurn >= state.turn) return;
      const eff = CARDS[st.cardId].effect;
      if (ctx.kind === 'battle') {
        if (eff === 'mirror_force' || eff === 'magic_cylinder' || eff === 'waboku') out.push(i);
        else if (eff === 'reinforcements') {
          const t = ctx.targetZone !== null ? def.monsters[ctx.targetZone] : null;
          if (t && t.faceUp) out.push(i);
        }
      } else if (ctx.kind === 'summon') {
        if (eff === 'trap_hole') out.push(i);
      }
    });
    return out;
  }

  // ---------------------------------------------------------------- new game
  function newGame(names, deckKeys, firstPlayer) {
    const state = {
      turn: 1,
      active: firstPlayer,
      phase: 'main1',
      pending: null,
      winner: null,
      winReason: null,
      log: [],
      players: deckKeys.map((dk, i) => ({
        name: names[i],
        deckKey: dk,
        lp: 8000,
        deck: shuffle(DECKS[dk].cards.slice()),
        hand: [],
        monsters: [null, null, null, null, null],
        spellTraps: [null, null, null, null, null],
        grave: [],
        normalSummoned: false,
        swordsLock: 0,
        wabokuTurn: 0,
      })),
    };
    log(state, `Duel start! ${names[0]} (${DECKS[deckKeys[0]].name}) vs ${names[1]} (${DECKS[deckKeys[1]].name}).`);
    log(state, `${names[firstPlayer]} goes first.`);
    drawCards(state, 0, 5);
    drawCards(state, 1, 5);
    drawCards(state, firstPlayer, 1); // first player's Draw Phase
    log(state, `Turn 1 — ${names[firstPlayer]}'s turn.`);
    return state;
  }

  // ---------------------------------------------------------------- battle
  function resolveBattle(state, atkP, atkZone, targetZone) {
    const att = state.players[atkP];
    const def = state.players[1 - atkP];
    const a = att.monsters[atkZone];
    if (!a) return; // attacker destroyed by a trap; attack fizzles
    a.hasAttacked = true;
    const aCard = CARDS[a.cardId];

    if (targetZone === null) {
      const dmg = getAtk(a);
      log(state, `${aCard.name} attacks ${def.name} directly!`);
      if (def.wabokuTurn === state.turn) log(state, 'Waboku reduces the battle damage to 0.');
      else damage(state, 1 - atkP, dmg, 'direct attack');
      return;
    }

    const t = def.monsters[targetZone];
    if (!t) return;
    const tCard = CARDS[t.cardId];
    let flipEffect = null;
    if (!t.faceUp) {
      t.faceUp = true;
      log(state, `${tCard.name} is flipped face-up! (${tCard.atk}/${tCard.def})`);
      if (tCard.effect === 'flip_destroy' || tCard.effect === 'flip_bounce') flipEffect = tCard.effect;
    }
    log(state, `${aCard.name} (${getAtk(a)} ATK) attacks ${tCard.name}.`);

    const atkVal = getAtk(a);
    if (t.position === 'ATK') {
      const tAtk = getAtk(t);
      if (atkVal > tAtk) {
        destroyMonster(state, 1 - atkP, targetZone);
        log(state, `${tCard.name} is destroyed.`);
        if (def.wabokuTurn === state.turn) log(state, 'Waboku reduces the battle damage to 0.');
        else damage(state, 1 - atkP, atkVal - tAtk, 'battle');
      } else if (atkVal < tAtk) {
        destroyMonster(state, atkP, atkZone);
        log(state, `${aCard.name} is destroyed.`);
        damage(state, atkP, tAtk - atkVal, 'battle');
      } else {
        destroyMonster(state, 1 - atkP, targetZone);
        destroyMonster(state, atkP, atkZone);
        log(state, 'Both monsters are destroyed.');
      }
    } else {
      const tDef = getDef(t);
      if (atkVal > tDef) {
        destroyMonster(state, 1 - atkP, targetZone);
        log(state, `${tCard.name} is destroyed.`);
      } else if (atkVal < tDef) {
        log(state, `${tCard.name} holds its ground!`);
        damage(state, atkP, tDef - atkVal, 'battle');
      } else {
        log(state, 'Neither monster is destroyed.');
      }
    }

    // Classic timing: flip effects resolve after damage calculation,
    // even if the flipped monster was destroyed in battle.
    if (flipEffect && state.winner === null) {
      const eligible = [];
      state.players.forEach((pl, pi) => pl.monsters.forEach((m, mi) => { if (m) eligible.push({ p: pi, zone: mi }); }));
      if (eligible.length > 0) {
        state.pending = { player: 1 - atkP, kind: 'flip_target', data: { effect: flipEffect, name: tCard.name, eligible } };
        log(state, `${tCard.name}'s FLIP effect activates!`);
      }
    }
  }

  function applyFlipEffect(state, controller, effect, name, tp, tzone) {
    const t = state.players[tp].monsters[tzone];
    if (!t) return;
    const tName = CARDS[t.cardId].name;
    if (effect === 'flip_destroy') {
      destroyMonster(state, tp, tzone);
      log(state, `${name} destroys ${tName}.`);
    } else {
      bounceMonster(state, tp, tzone);
      log(state, `${name} returns ${tName} to its owner's hand.`);
    }
  }

  // ---------------------------------------------------------------- spells
  // handIdxRemoved: index the spell occupied in hand before being paid (null if
  // activated from a zone) — used to adjust other hand indices in the action.
  function resolveSpell(state, p, cardId, action, handIdxRemoved) {
    const me = state.players[p];
    const op = state.players[1 - p];
    const eff = CARDS[cardId].effect;
    const name = CARDS[cardId].name;

    switch (eff) {
      case 'dark_hole': {
        let n = 0;
        state.players.forEach((pl, pi) => pl.monsters.forEach((m, mi) => { if (m) { destroyMonster(state, pi, mi); n++; } }));
        log(state, `${name} destroys ${n} monster(s).`);
        return true;
      }
      case 'raigeki': {
        let n = 0;
        op.monsters.forEach((m, mi) => { if (m) { destroyMonster(state, 1 - p, mi); n++; } });
        log(state, `${name} destroys ${n} of ${op.name}'s monster(s).`);
        return true;
      }
      case 'pot_of_greed':
        drawCards(state, p, 2);
        log(state, `${me.name} draws 2 cards.`);
        return true;
      case 'graceful_charity':
        drawCards(state, p, 3);
        log(state, `${me.name} draws 3 cards.`);
        if (state.winner === null) state.pending = { player: p, kind: 'discard', data: { count: 2 } };
        return true;
      case 'dian_keto':
        me.lp += 1000;
        log(state, `${me.name} gains 1000 LP — ${me.lp} LP.`);
        return true;
      case 'ookazi':
        damage(state, 1 - p, 800, name);
        return true;
      case 'fissure': {
        let best = -1, bestAtk = Infinity;
        op.monsters.forEach((m, mi) => { if (m && m.faceUp && getAtk(m) < bestAtk) { bestAtk = getAtk(m); best = mi; } });
        if (best < 0) return 'Your opponent has no face-up monsters.';
        const victim = CARDS[op.monsters[best].cardId].name;
        destroyMonster(state, 1 - p, best);
        log(state, `${name} destroys ${victim}.`);
        return true;
      }
      case 'swords':
        op.swordsLock = 3;
        log(state, `${name}! ${op.name} cannot attack for their next 3 turns.`);
        return true;
      case 'monster_reborn': {
        const { gp, gi } = action.target || {};
        if (gp === undefined || !state.players[gp] || state.players[gp].grave[gi] === undefined) return 'Choose a monster in a graveyard.';
        const cid = state.players[gp].grave[gi];
        if (CARDS[cid].type !== 'monster') return 'That card is not a monster.';
        const slot = firstEmpty(me.monsters);
        if (slot < 0) return 'No free monster zone.';
        state.players[gp].grave.splice(gi, 1);
        me.monsters[slot] = newMonster(cid, gp, true, 'ATK', state.turn);
        log(state, `${name} revives ${CARDS[cid].name} to ${me.name}'s field!`);
        return true;
      }
      case 'change_of_heart': {
        const tz = action.target && action.target.zone;
        const t = op.monsters[tz];
        if (!t) return 'Choose an opponent’s monster.';
        const slot = firstEmpty(me.monsters);
        if (slot < 0) return 'No free monster zone.';
        op.monsters[tz] = null;
        t.stolenFrom = 1 - p;
        t.hasAttacked = false;
        me.monsters[slot] = t;
        log(state, `${name}! ${me.name} takes control of ${t.faceUp ? CARDS[t.cardId].name : 'a face-down monster'} until the End Phase.`);
        return true;
      }
      case 'tribute_doomed': {
        const { target } = action;
        let discardIdx = action.discardIdx;
        if (handIdxRemoved !== null && discardIdx !== undefined) {
          if (discardIdx === handIdxRemoved) return 'You cannot discard the activated card.';
          if (discardIdx > handIdxRemoved) discardIdx--;
        }
        if (discardIdx === undefined || me.hand[discardIdx] === undefined) return 'Choose a card to discard.';
        const t = target && state.players[target.tp] && state.players[target.tp].monsters[target.tzone];
        if (!t) return 'Choose a monster to destroy.';
        me.grave.push(me.hand.splice(discardIdx, 1)[0]);
        const victim = CARDS[t.cardId].name;
        destroyMonster(state, target.tp, target.tzone);
        log(state, `${name}: ${me.name} discards 1 card and destroys ${t.faceUp ? victim : 'a face-down monster (' + victim + ')'}.`);
        return true;
      }
      case 'equip': {
        const tz = action.target && action.target.zone;
        const t = me.monsters[tz];
        if (!t || !t.faceUp) return 'Choose a face-up monster you control.';
        if (cardId === 'book_of_secret_arts' && CARDS[t.cardId].race !== 'Spellcaster') return 'Book of Secret Arts can only equip a Spellcaster.';
        t.equips.push({ cardId, owner: p });
        log(state, `${CARDS[t.cardId].name} is equipped with ${name} (now ${getAtk(t)} ATK).`);
        return 'equipped'; // card stays attached, not sent to grave
      }
      default:
        return 'Unknown spell.';
    }
  }

  // ---------------------------------------------------------------- traps
  function resolveBattleTrap(state, defP, stZone, ctx) {
    const def = state.players[defP];
    const atkP = 1 - defP;
    const att = state.players[atkP];
    const st = def.spellTraps[stZone];
    const eff = CARDS[st.cardId].effect;
    const name = CARDS[st.cardId].name;
    def.spellTraps[stZone] = null;
    def.grave.push(st.cardId);
    log(state, `${def.name} activates ${name}!`);

    if (eff === 'mirror_force') {
      let n = 0;
      att.monsters.forEach((m, mi) => { if (m && m.faceUp && m.position === 'ATK') { destroyMonster(state, atkP, mi); n++; } });
      log(state, `${name} destroys ${n} of ${att.name}'s Attack Position monster(s). The attack is negated.`);
      return; // attack ends
    }
    if (eff === 'magic_cylinder') {
      const a = att.monsters[ctx.atkZone];
      if (a) {
        a.hasAttacked = true;
        damage(state, atkP, getAtk(a), name);
      }
      log(state, 'The attack is negated.');
      return; // attack ends
    }
    if (eff === 'waboku') {
      def.wabokuTurn = state.turn;
      resolveBattle(state, atkP, ctx.atkZone, ctx.targetZone);
      return;
    }
    if (eff === 'reinforcements') {
      const t = def.monsters[ctx.targetZone];
      if (t) { t.tempAtk = (t.tempAtk || 0) + 500; log(state, `${CARDS[t.cardId].name} gains 500 ATK (now ${getAtk(t)}).`); }
      resolveBattle(state, atkP, ctx.atkZone, ctx.targetZone);
    }
  }

  // ---------------------------------------------------------------- end turn
  function endTurn(state) {
    const p = state.active;
    const me = state.players[p];
    // return monsters taken by Change of Heart
    me.monsters.forEach((m, mi) => {
      if (m && m.stolenFrom !== null) {
        const home = state.players[m.stolenFrom];
        const slot = firstEmpty(home.monsters);
        me.monsters[mi] = null;
        if (slot >= 0) {
          home.monsters[slot] = m;
          log(state, `${CARDS[m.cardId].name} returns to ${home.name}'s control.`);
        } else {
          state.players[m.owner].grave.push(m.cardId);
          for (const eq of m.equips) state.players[eq.owner].grave.push(eq.cardId);
        }
        m.stolenFrom = null;
      }
    });
    state.players.forEach(pl => pl.monsters.forEach(m => { if (m) m.tempAtk = 0; }));
    if (me.swordsLock > 0) {
      me.swordsLock--;
      if (me.swordsLock === 0) log(state, 'Swords of Revealing Light wears off.');
    }
    state.active = 1 - p;
    state.turn++;
    state.phase = 'main1';
    const np = state.players[state.active];
    np.normalSummoned = false;
    np.monsters.forEach(m => { if (m) { m.hasAttacked = false; m.posChangedTurn = 0; } });
    log(state, `Turn ${state.turn} — ${np.name}'s turn.`);
    drawCards(state, state.active, 1);
  }

  // ---------------------------------------------------------------- apply
  // Applies an action from player p. Mutates state.
  // Returns { ok: true } or { ok: false, error }.
  function apply(state, p, action) {
    const fail = e => ({ ok: false, error: e });
    if (state.winner !== null) return fail('The duel is over.');

    if (action.type === 'surrender') {
      setWinner(state, 1 - p, `${state.players[p].name} surrendered`);
      return { ok: true };
    }

    // pending prompts take priority
    if (state.pending) {
      if (state.pending.player !== p) return fail('Waiting for your opponent.');
      return applyPendingResponse(state, p, action, fail);
    }

    if (p !== state.active) return fail('It is not your turn.');
    const me = state.players[p];
    const op = state.players[1 - p];
    const inMain = state.phase === 'main1' || state.phase === 'main2';

    switch (action.type) {
      case 'enter_battle': {
        if (state.phase !== 'main1') return fail('You can only enter the Battle Phase from Main Phase 1.');
        if (state.turn === 1) return fail('No Battle Phase on the first turn of the duel.');
        state.phase = 'battle';
        log(state, `${me.name} enters the Battle Phase.`);
        return { ok: true };
      }
      case 'enter_main2': {
        if (state.phase !== 'battle') return fail('Not in the Battle Phase.');
        state.phase = 'main2';
        log(state, `${me.name} enters Main Phase 2.`);
        return { ok: true };
      }
      case 'end_turn':
        endTurn(state);
        return { ok: true };

      case 'summon':
      case 'set_monster': {
        if (!inMain) return fail('You can only summon during a Main Phase.');
        if (me.normalSummoned) return fail('You already Normal Summoned or Set this turn.');
        const cid = me.hand[action.handIdx];
        if (cid === undefined || CARDS[cid].type !== 'monster') return fail('Choose a monster in your hand.');
        const need = tributesNeeded(CARDS[cid].level);
        const tribs = action.tributes || [];
        if (tribs.length !== need) return fail(`This monster requires ${need} tribute(s).`);
        const uniq = new Set(tribs);
        if (uniq.size !== tribs.length || tribs.some(z => !me.monsters[z])) return fail('Invalid tributes.');
        const freeAfter = me.monsters.filter(Boolean).length - need < 5;
        if (!freeAfter) return fail('No free monster zone.');
        tribs.slice().sort((a, b) => b - a).forEach(z => {
          const m = destroyMonster(state, p, z);
          log(state, `${me.name} tributes ${CARDS[m.cardId].name}.`);
        });
        const slot = firstEmpty(me.monsters);
        me.hand.splice(action.handIdx, 1);
        const faceUp = action.type === 'summon';
        me.monsters[slot] = newMonster(cid, p, faceUp, faceUp ? 'ATK' : 'DEF', state.turn);
        me.normalSummoned = true;
        if (faceUp) {
          log(state, `${me.name} summons ${CARDS[cid].name} (${CARDS[cid].atk}/${CARDS[cid].def}) in Attack Position!`);
          if (CARDS[cid].atk >= 1000) {
            const traps = eligibleTraps(state, 1 - p, { kind: 'summon' });
            if (traps.length) state.pending = { player: 1 - p, kind: 'summon_response', data: { zone: slot, traps } };
          }
        } else {
          log(state, `${me.name} sets a monster.`);
        }
        return { ok: true };
      }

      case 'flip_summon': {
        if (!inMain) return fail('You can only Flip Summon during a Main Phase.');
        const m = me.monsters[action.zone];
        if (!m || m.faceUp) return fail('Choose a face-down monster.');
        if (m.summonedTurn === state.turn) return fail('You cannot flip a monster the turn it was Set.');
        if (m.posChangedTurn === state.turn || m.hasAttacked) return fail('That monster already changed position this turn.');
        m.faceUp = true;
        m.position = 'ATK';
        m.posChangedTurn = state.turn;
        const card = CARDS[m.cardId];
        log(state, `${me.name} Flip Summons ${card.name} (${card.atk}/${card.def})!`);
        if (card.effect === 'flip_destroy' || card.effect === 'flip_bounce') {
          const eligible = [];
          state.players.forEach((pl, pi) => pl.monsters.forEach((mm, mi) => { if (mm) eligible.push({ p: pi, zone: mi }); }));
          if (eligible.length) {
            state.pending = { player: p, kind: 'flip_target', data: { effect: card.effect, name: card.name, eligible } };
            log(state, `${card.name}'s FLIP effect activates!`);
          }
        }
        return { ok: true };
      }

      case 'change_position': {
        if (!inMain) return fail('You can only change positions during a Main Phase.');
        const m = me.monsters[action.zone];
        if (!m || !m.faceUp) return fail('Choose a face-up monster.');
        if (m.summonedTurn === state.turn) return fail('You cannot change a monster’s position the turn it was summoned.');
        if (m.posChangedTurn === state.turn || m.hasAttacked) return fail('That monster cannot change position again this turn.');
        m.position = m.position === 'ATK' ? 'DEF' : 'ATK';
        m.posChangedTurn = state.turn;
        log(state, `${CARDS[m.cardId].name} switches to ${m.position === 'ATK' ? 'Attack' : 'Defense'} Position.`);
        return { ok: true };
      }

      case 'set_st': {
        if (!inMain) return fail('You can only set Spell/Trap cards during a Main Phase.');
        const cid = me.hand[action.handIdx];
        if (cid === undefined || CARDS[cid].type === 'monster') return fail('Choose a Spell or Trap card.');
        const slot = firstEmpty(me.spellTraps);
        if (slot < 0) return fail('No free Spell/Trap zone.');
        me.hand.splice(action.handIdx, 1);
        me.spellTraps[slot] = { cardId: cid, faceUp: false, setTurn: state.turn };
        log(state, `${me.name} sets a card.`);
        return { ok: true };
      }

      case 'activate_spell': {
        if (!inMain) return fail('You can only activate Spell cards during a Main Phase.');
        let cid, fromZone = null, zoneCard = null;
        if (action.from === 'zone') {
          const st = me.spellTraps[action.zone];
          if (!st || CARDS[st.cardId].type !== 'spell') return fail('Choose a set Spell card.');
          cid = st.cardId;
          fromZone = action.zone;
          zoneCard = st;
        } else {
          cid = me.hand[action.handIdx];
          if (cid === undefined || CARDS[cid].type !== 'spell') return fail('Choose a Spell card in your hand.');
        }
        // pay the card up front so effects that touch the hand see consistent
        // indices; restore it if the activation turns out to be illegal
        if (fromZone !== null) me.spellTraps[fromZone] = null;
        else me.hand.splice(action.handIdx, 1);
        log(state, `${me.name} activates ${CARDS[cid].name}!`);
        const res = resolveSpell(state, p, cid, action, fromZone !== null ? null : action.handIdx);
        if (typeof res === 'string' && res !== 'equipped') {
          state.log.pop(); // undo the activation log line
          if (fromZone !== null) me.spellTraps[fromZone] = zoneCard;
          else me.hand.splice(action.handIdx, 0, cid);
          return fail(res);
        }
        if (res !== 'equipped') me.grave.push(cid);
        return { ok: true };
      }

      case 'declare_attack': {
        if (state.phase !== 'battle') return fail('You can only attack during the Battle Phase.');
        if (me.swordsLock > 0) return fail('Swords of Revealing Light prevents your attacks.');
        const a = me.monsters[action.zone];
        if (!a || !a.faceUp || a.position !== 'ATK') return fail('Choose a face-up Attack Position monster.');
        if (a.hasAttacked) return fail('That monster already attacked this turn.');
        const oppHasMonsters = op.monsters.some(Boolean);
        let targetZone = null;
        if (action.target === null || action.target === undefined) {
          if (oppHasMonsters) return fail('You must attack a monster while your opponent controls one.');
        } else {
          if (!op.monsters[action.target]) return fail('Invalid attack target.');
          targetZone = action.target;
        }
        const traps = eligibleTraps(state, 1 - p, { kind: 'battle', targetZone });
        if (traps.length) {
          log(state, `${CARDS[a.cardId].name} declares an attack...`);
          state.pending = { player: 1 - p, kind: 'battle_response', data: { atkZone: action.zone, targetZone, traps } };
        } else {
          resolveBattle(state, p, action.zone, targetZone);
        }
        return { ok: true };
      }

      default:
        return fail('Unknown action.');
    }
  }

  function applyPendingResponse(state, p, action, fail) {
    const pend = state.pending;
    const me = state.players[p];

    if (pend.kind === 'battle_response') {
      if (action.type !== 'respond_battle') return fail('Respond to the attack first.');
      state.pending = null;
      if (action.use === null || action.use === undefined) {
        resolveBattle(state, 1 - p, pend.data.atkZone, pend.data.targetZone);
      } else {
        if (!pend.data.traps.includes(action.use)) return fail('That trap cannot respond now.');
        resolveBattleTrap(state, p, action.use, pend.data);
      }
      return { ok: true };
    }

    if (pend.kind === 'summon_response') {
      if (action.type !== 'respond_summon') return fail('Respond to the summon first.');
      state.pending = null;
      if (action.use !== null && action.use !== undefined) {
        if (!pend.data.traps.includes(action.use)) return fail('That trap cannot respond now.');
        const st = me.spellTraps[action.use];
        me.spellTraps[action.use] = null;
        me.grave.push(st.cardId);
        const victim = state.players[1 - p].monsters[pend.data.zone];
        log(state, `${me.name} activates ${CARDS[st.cardId].name}!`);
        if (victim) {
          destroyMonster(state, 1 - p, pend.data.zone);
          log(state, `${CARDS[victim.cardId].name} falls into the Trap Hole.`);
        }
      }
      return { ok: true };
    }

    if (pend.kind === 'discard') {
      if (action.type !== 'resolve_discard') return fail('Choose cards to discard first.');
      const idxs = action.handIdxs || [];
      const need = Math.min(pend.data.count, me.hand.length);
      if (idxs.length !== need || new Set(idxs).size !== idxs.length || idxs.some(i => me.hand[i] === undefined)) {
        return fail(`Choose ${need} card(s) to discard.`);
      }
      state.pending = null;
      idxs.slice().sort((a, b) => b - a).forEach(i => me.grave.push(me.hand.splice(i, 1)[0]));
      log(state, `${me.name} discards ${need} card(s).`);
      return { ok: true };
    }

    if (pend.kind === 'flip_target') {
      if (action.type !== 'resolve_flip_target') return fail('Choose a target first.');
      const ok = pend.data.eligible.some(e => e.p === action.tp && e.zone === action.tzone) &&
                 state.players[action.tp].monsters[action.tzone];
      if (!ok) return fail('Invalid target.');
      state.pending = null;
      applyFlipEffect(state, p, pend.data.effect, pend.data.name, action.tp, action.tzone);
      return { ok: true };
    }

    return fail('Unknown pending response.');
  }

  return { CARDS, DECKS, EQUIP_BONUS, newGame, apply, getAtk, getDef, tributesNeeded, eligibleTraps };
});
