// Ember Duel — combat: hit resolution, Lantern Burst projectiles, meter, rounds.
// One clear job: decide when an attack lands and who wins the round.

function createCombat() {
  return {
    projectiles: [],
    sparks: [],
    hitstop: 0,
    shake: 0,
    round: 1,
    timerFrames: DUEL_CONFIG.roundTimeSec * 60,
    phase: "menu",
    phaseT: 0,
    winner: null,
    message: "",
  };
}

function combatSpawnSparks(combat, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    combat.sparks.push({
      x: x, y: y,
      vx: (Math.random() - 0.5) * 9,
      vy: (Math.random() - 0.7) * 8,
      life: 14 + Math.floor(Math.random() * 10),
      color: color,
    });
  }
}

function combatFireBurst(combat, attacker) {
  combat.projectiles.push({
    x: attacker.x + attacker.facing * 46,
    y: attacker.y - 78,
    vx: attacker.facing * 9,
    owner: attacker.index,
    color: attacker.def.accent,
    life: 90,
  });
  attacker.meter = 0;
}

function combatTryMeleeHit(combat, attacker, defender) {
  if (!attacker.move || attacker.moveHasHit) return false;
  const spec = DUEL_MOVES[attacker.move];
  if (attacker.moveT < spec.startup || attacker.moveT >= spec.startup + spec.active) return false;
  const gap = Math.abs(defender.x - attacker.x);
  const verticalGap = Math.abs(defender.y - attacker.y);
  if (gap > spec.reach || verticalGap > 90) return false;
  attacker.moveHasHit = true;
  combatApplyHit(combat, attacker, defender, spec);
  return true;
}

function combatApplyHit(combat, attacker, defender, spec) {
  const blocked = defender.blocking && defender.facing === -attacker.facing;
  const damage = blocked ? DUEL_CONFIG.blockChipDamage : spec.damage;
  fighterTakeHit(defender, damage, blocked ? spec.knockback * 0.3 : spec.knockback, attacker.x);
  attacker.meter = duelClamp(attacker.meter + spec.meterGain, 0, DUEL_CONFIG.maxMeter);
  defender.meter = duelClamp(defender.meter + spec.meterGain * 0.5, 0, DUEL_CONFIG.maxMeter);
  const hitX = defender.x - defender.facing * 20;
  combatSpawnSparks(combat, hitX, defender.y - 80, blocked ? "#9fd8ff" : attacker.def.accent, blocked ? 6 : 14);
  combat.hitstop = DUEL_CONFIG.hitstopFrames;
  combat.shake = blocked ? 3 : 7;
  DuelAudio.playHit(blocked);
}

function combatUpdateProjectiles(combat, fighters) {
  for (const p of combat.projectiles) {
    p.x += p.vx;
    p.life--;
    const target = fighters[1 - p.owner];
    if (Math.abs(target.x - p.x) < 42 && Math.abs((target.y - 78) - p.y) < 70) {
      combatApplyHit(combat, fighters[p.owner], target, DUEL_MOVES.burst);
      p.life = 0;
    }
  }
  combat.projectiles = combat.projectiles.filter(function (p) { return p.life > 0 && p.x > -40 && p.x < DUEL_CONFIG.width + 40; });
}

function combatUpdateSparks(combat) {
  for (const s of combat.sparks) {
    s.x += s.vx;
    s.y += s.vy;
    s.vy += 0.4;
    s.life--;
  }
  combat.sparks = combat.sparks.filter(function (s) { return s.life > 0; });
}

function combatCheckRoundEnd(combat, fighters) {
  if (combat.phase !== "fight") return;
  if (combat.timerFrames <= 0) return;
  const dead0 = fighters[0].health <= 0;
  const dead1 = fighters[1].health <= 0;
  if (dead0 && dead1) {
    // Double KO: nobody takes the round, replay it.
    combatEndRound(combat, fighters, null, "DOUBLE KO — ROUND DRAW");
    return;
  }
  const dead = fighters.find(function (f) { return f.health <= 0; });
  if (dead) {
    const winner = fighters[1 - dead.index];
    combatEndRound(combat, fighters, winner, dead.index === 0 ? "TIDE WINS THE ROUND" : "EMBER WINS THE ROUND");
    return;
  }
  if (combat.timerFrames <= 0) {
    if (fighters[0].health === fighters[1].health) {
      combatEndRound(combat, fighters, null, "TIME — DRAW ROUND");
    } else {
      const winner = fighters[0].health > fighters[1].health ? fighters[0] : fighters[1];
      combatEndRound(combat, fighters, winner, winner.def.name + " WINS THE ROUND");
    }
  }
}

function combatEndRound(combat, fighters, winner, message) {
  combat.phase = "roundEnd";
  combat.phaseT = 0;
  combat.message = message;
  combat.winner = winner;
  if (winner) {
    winner.wins++;
    DuelAudio.playKo();
  }
  if (winner && winner.wins >= DUEL_CONFIG.roundsToWin) {
    combat.phase = "matchEnd";
    combat.message = winner.def.name + " WINS THE MATCH!";
  }
}

function combatStartRound(combat, fighters) {
  fighters.forEach(fighterResetRound);
  combat.projectiles = [];
  combat.timerFrames = DUEL_CONFIG.roundTimeSec * 60;
  combat.phase = "fight";
  combat.phaseT = 0;
  combat.winner = null;
  combat.message = "ROUND " + combat.round + " — FIGHT!";
}

function combatStartMatch(combat, fighters) {
  combat.round = 1;
  fighters.forEach(function (f) { f.wins = 0; });
  combatStartRound(combat, fighters);
}
