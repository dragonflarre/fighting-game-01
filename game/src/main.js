// Ember Duel — main: game loop, phases, demo AI and screenshot staging.
// One clear job: run the match from menu to winner and expose state for tests.

(function () {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const params = new URLSearchParams(window.location.search);
  const autoplay = params.get("autoplay") === "1" || params.get("demo") === "1";
  const scene = params.get("scene") || "";

  const fighters = [createFighter(DUEL_FIGHTERS[0], 0), createFighter(DUEL_FIGHTERS[1], 1)];
  const combat = createCombat();
  let time = 0;
  let frames = 0;
  let errors = 0;
  let lastWinner = null;

  window.addEventListener("error", function () { errors++; });

  function aiIntent(me, foe) {
    const gap = foe.x - me.x;
    const intent = { left: false, right: false, jump: false, block: false, jab: false, kick: false, burst: false };
    if (me.state !== "idle" && me.state !== "walk" && me.state !== "jump") return intent;
    const dist = Math.abs(gap);
    if (me.meter >= DUEL_CONFIG.maxMeter && dist > 200) { intent.burst = true; return intent; }
    if (dist > 92) { intent[gap > 0 ? "right" : "left"] = true; }
    else if (dist > 62) { intent.kick = true; }
    else { intent[Math.random() < 0.6 ? "jab" : "kick"] = true; }
    if (Math.random() < 0.04) intent.jump = true;
    if (foe.state === "attack" && Math.random() < 0.35) intent.block = true;
    return intent;
  }

  function stageScene(name) {
    combatStartMatch(combat, fighters);
    if (name === "menu") {
      combat.phase = "menu";
      return;
    }
    if (name === "fight" || name === "clash") {
      fighters[0].x = 380; fighters[1].x = 580;
      fighters[0].health = 62; fighters[1].health = 48;
      fighters[0].meter = 78; fighters[1].meter = 100;
      fighterStartMove(fighters[0], "kick");
      fighters[0].moveT = 8;
      combatSpawnSparks(combat, 540, 380, "#ffd23e", 14);
      return;
    }
    if (name === "ko") {
      fighters[0].health = 34; fighters[1].health = 0;
      fighters[1].state = "ko"; fighters[1].stateT = 30;
      fighters[1].wins = 1; fighters[0].wins = 1;
      combat.phase = "matchEnd";
      combat.message = "EMBER WINS THE MATCH!";
      combat.winner = fighters[0];
      return;
    }
    if (name === "burst") {
      fighters[0].x = 300; fighters[1].x = 640;
      fighters[0].meter = 100;
      combatFireBurst(combat, fighters[0]);
      DuelAudio.playBurst();
      return;
    }
  }

  function startMatch() {
    if (combat.phase === "menu" || combat.phase === "matchEnd") {
      DuelAudio.playStart();
      combatStartMatch(combat, fighters);
    }
  }

  DuelInput.install(canvas, {
    onStart: startMatch,
    onRematch: function () { if (combat.phase === "matchEnd" || combat.phase === "roundEnd") { combat.round = 1; combatStartMatch(combat, fighters); } },
    onMute: function () { DuelAudio.toggleMute(); },
  });

  function step() {
    frames++;
    time++;
    if (combat.hitstop > 0) { combat.hitstop--; DuelInput.endFrame(); return; }
    if (combat.shake > 0) combat.shake = Math.max(0, combat.shake - 1);
    combat.phaseT++;

    if (combat.phase === "fight") {
      combat.timerFrames--;
      const intents = autoplay
        ? [aiIntent(fighters[0], fighters[1]), aiIntent(fighters[1], fighters[0])]
        : [DuelInput.playerIntent(0), DuelInput.playerIntent(1)];
      fighterUpdate(fighters[0], fighters[1], intents[0]);
      fighterUpdate(fighters[1], fighters[0], intents[1]);
      fighters.forEach(function (f) {
        if (f.move === "burst" && f.moveT === DUEL_MOVES.burst.startup && !f.burstFired) {
          f.burstFired = true;
          combatFireBurst(combat, f);
          DuelAudio.playBurst();
        }
      });
      combatTryMeleeHit(combat, fighters[0], fighters[1]);
      combatTryMeleeHit(combat, fighters[1], fighters[0]);
      combatUpdateProjectiles(combat, fighters);
      combatCheckRoundEnd(combat, fighters);
    } else if (combat.phase === "roundEnd") {
      if (combat.phaseT > 130) {
        if (combat.winner && combat.winner.wins >= DUEL_CONFIG.roundsToWin) {
          combat.phase = "matchEnd";
        } else {
          combat.round++;
          combatStartRound(combat, fighters);
        }
      }
    } else if (combat.phase === "matchEnd") {
      lastWinner = combat.winner ? combat.winner.def.name : null;
    }
    combatUpdateSparks(combat);
    DuelInput.endFrame();
  }

  function frame() {
    step();
    DuelRender.render(ctx, combat, fighters, time);
    requestAnimationFrame(frame);
  }

  // Staged scenes render real game state for screenshots; autoplay plays a full match.
  if (scene) stageScene(scene);
  else if (autoplay) combatStartMatch(combat, fighters);

  window.__duel = {
    fighters: fighters,
    combat: combat,
    get frames() { return frames; },
    get errors() { return errors; },
    get winner() { return lastWinner || (combat.winner ? combat.winner.def.name : null); },
    get phase() { return combat.phase; },
  };

  requestAnimationFrame(frame);
})();
