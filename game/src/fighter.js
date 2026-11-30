// Ember Duel — fighter: state machine, physics and move timing for one fighter.
// One clear job: how a fighter moves, attacks, blocks, takes hits and falls.

function createFighter(def, index) {
  return {
    index: index,
    def: def,
    x: def.startX,
    y: DUEL_CONFIG.groundY,
    vx: 0,
    vy: 0,
    facing: index === 0 ? 1 : -1,
    health: DUEL_CONFIG.maxHealth,
    meter: 0,
    wins: 0,
    state: "idle",
    stateT: 0,
    move: null,
    moveT: 0,
    moveHasHit: false,
    blocking: false,
    onGround: true,
    walkPhase: 0,
  };
}

function fighterResetRound(f) {
  f.x = DUEL_FIGHTERS[f.index].startX;
  f.y = DUEL_CONFIG.groundY;
  f.vx = 0;
  f.vy = 0;
  f.facing = f.index === 0 ? 1 : -1;
  f.health = DUEL_CONFIG.maxHealth;
  f.meter = 0;
  f.state = "idle";
  f.stateT = 0;
  f.move = null;
  f.moveT = 0;
  f.moveHasHit = false;
  f.blocking = false;
  f.onGround = true;
}

function fighterStartMove(f, moveName) {
  f.move = moveName;
  f.moveT = 0;
  f.moveHasHit = false;
  f.state = "attack";
  f.stateT = 0;
}

function fighterTakeHit(f, damage, knockback, fromX) {
  if (f.state === "ko") return;
  f.health = Math.max(0, f.health - damage);
  f.vx = (f.x < fromX ? -1 : 1) * knockback;
  if (f.health <= 0) {
    f.state = "ko";
    f.stateT = 0;
    f.vy = -9;
    f.onGround = false;
  } else {
    f.state = "hit";
    f.stateT = 0;
  }
}

function fighterUpdate(f, foe, intent) {
  f.stateT++;
  if (f.move) f.moveT++;
  f.facing = foe.x >= f.x ? 1 : -1;

  if (f.state === "ko") {
    f.vy += DUEL_CONFIG.gravity;
    f.y += f.vy;
    f.x += f.vx;
    f.vx *= 0.9;
    if (f.y >= DUEL_CONFIG.groundY) { f.y = DUEL_CONFIG.groundY; f.vy = 0; f.onGround = true; }
    return;
  }

  if (f.state === "hit") {
    f.x += f.vx;
    f.vx *= 0.82;
    if (f.stateT >= 12) { f.state = "idle"; f.stateT = 0; f.vx = 0; }
    return;
  }

  if (f.state === "attack") {
    const spec = DUEL_MOVES[f.move];
    const total = spec.startup + spec.active + spec.recover;
    if (f.move === "burst" && f.moveT === spec.startup) f.burstFired = false;
    if (f.moveT >= total) { f.move = null; f.state = "idle"; f.stateT = 0; }
    return;
  }

  // Neutral: walk, jump, block, start a move.
  f.blocking = false;
  if (intent.block && f.onGround) {
    f.state = "block";
    f.blocking = true;
    f.vx = 0;
  } else if (intent.jump && f.onGround) {
    f.vy = DUEL_CONFIG.jumpVelocity;
    f.onGround = false;
    f.state = "jump";
    f.stateT = 0;
  } else if (intent.jab) {
    fighterStartMove(f, "jab");
  } else if (intent.kick) {
    fighterStartMove(f, "kick");
  } else if (intent.burst && f.meter >= DUEL_CONFIG.maxMeter) {
    fighterStartMove(f, "burst");
  } else if (intent.left || intent.right) {
    const dir = intent.left ? -1 : 1;
    f.vx = dir * DUEL_CONFIG.walkSpeed;
    f.state = "walk";
    f.walkPhase += 0.25;
  } else {
    f.vx = 0;
    f.state = "idle";
  }

  if (!f.onGround) {
    f.vy += DUEL_CONFIG.gravity;
    f.y += f.vy;
    if (f.y >= DUEL_CONFIG.groundY) { f.y = DUEL_CONFIG.groundY; f.vy = 0; f.onGround = true; f.state = "idle"; f.stateT = 0; }
  }
  f.x += f.vx;
  f.x = duelClamp(f.x, 50, DUEL_CONFIG.width - 50);
}
