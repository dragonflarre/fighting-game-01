// Ember Duel — render: stage, fighters, HUD, sparks and banners on one canvas.
// One clear job: everything the player sees, drawn from game state alone.

const DuelRender = (function () {
  function drawStage(ctx, combat, fighters) {
    const W = DUEL_CONFIG.width, H = DUEL_CONFIG.height;
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#1b0f3a");
    sky.addColorStop(0.6, "#3d1a52");
    sky.addColorStop(1, "#12081f");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Moon and stars.
    ctx.fillStyle = "#ffe9a8";
    ctx.beginPath(); ctx.arc(820, 84, 44, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f7d774";
    ctx.beginPath(); ctx.arc(806, 72, 36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff6cf";
    for (let i = 0; i < 40; i++) {
      const sx = (i * 173) % W, sy = (i * 61) % 200;
      ctx.fillRect(sx, sy, 2, 2);
    }

    // Rooftop skyline.
    ctx.fillStyle = "#241133";
    const roofs = [0, 90, 210, 330, 470, 600, 740, 870];
    roofs.forEach(function (x, i) {
      const h = 90 + ((i * 37) % 70);
      ctx.fillRect(x, 300 - h + 60, 110, h);
      ctx.fillStyle = "#ffd23e";
      for (let wy = 0; wy < 3; wy++) for (let wx = 0; wx < 3; wx++) {
        if ((i + wx + wy) % 3 === 0) ctx.fillRect(x + 14 + wx * 30, 300 - h + 76 + wy * 26, 10, 12);
      }
      ctx.fillStyle = "#241133";
    });

    // Paper lanterns strung across the stage; won rounds light extra lanterns.
    const lit = fighters[0].wins + fighters[1].wins;
    for (let i = 0; i < 9; i++) {
      const lx = 60 + i * 105;
      const ly = 150 + Math.sin(i * 1.2) * 14;
      const glowing = i < 3 + lit;
      ctx.strokeStyle = "#6b4a8f";
      ctx.beginPath(); ctx.moveTo(lx, 96); ctx.lineTo(lx, ly - 16); ctx.stroke();
      ctx.fillStyle = glowing ? "#ffb347" : "#7a4a6b";
      ctx.beginPath(); ctx.ellipse(lx, ly, 20, 24, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = glowing ? "#ffe9a8" : "#b98a9b";
      ctx.fillRect(lx - 8, ly - 26, 16, 6);
      ctx.fillRect(lx - 8, ly + 20, 16, 6);
      if (glowing) {
        ctx.fillStyle = "rgba(255,179,71,0.18)";
        ctx.beginPath(); ctx.arc(lx, ly, 42, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Rooftop floor.
    ctx.fillStyle = "#4a2b52";
    ctx.fillRect(0, DUEL_CONFIG.groundY, W, H - DUEL_CONFIG.groundY);
    ctx.fillStyle = "#5d3766";
    ctx.fillRect(0, DUEL_CONFIG.groundY, W, 8);
    ctx.fillStyle = "#3a213f";
    for (let x = 20; x < W; x += 90) ctx.fillRect(x, DUEL_CONFIG.groundY + 22, 54, 6);
  }

  function drawFighter(ctx, f, time) {
    const def = f.def;
    const bob = f.state === "idle" ? Math.sin(time / 22 + f.index * 2) * 2 : 0;
    const x = f.x, y = f.y + bob;
    const dir = f.facing;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);

    // Shadow.
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath(); ctx.ellipse(0, 4, 34, 7, 0, 0, Math.PI * 2); ctx.fill();

    const flash = f.state === "hit" ? "#ffffff" : def.body;
    const crouch = f.state === "block" ? 10 : 0;
    const bodyTop = -118 + crouch;

    // Tail (Ember fox tail / Tide crane wing).
    ctx.fillStyle = def.dark;
    if (f.index === 0) {
      ctx.beginPath(); ctx.moveTo(-16, -58); ctx.quadraticCurveTo(-52, -84, -46, -44); ctx.quadraticCurveTo(-30, -40, -16, -48); ctx.fill();
      ctx.fillStyle = def.accent;
      ctx.beginPath(); ctx.arc(-46, -58, 10, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.moveTo(-14, -96); ctx.quadraticCurveTo(-48, -110, -40, -62); ctx.quadraticCurveTo(-24, -66, -14, -76); ctx.fill();
    }

    // Legs.
    const stepping = f.state === "walk" ? Math.sin(f.walkPhase) * 8 : 0;
    ctx.fillStyle = def.dark;
    ctx.fillRect(-14, -52 + crouch, 11, 52 - crouch);
    ctx.fillRect(4 + stepping, -52 + crouch, 11, 52 - crouch);

    // Body robe.
    ctx.fillStyle = flash;
    ctx.beginPath();
    ctx.moveTo(-20, -56 + crouch);
    ctx.lineTo(20, -56 + crouch);
    ctx.lineTo(14, bodyTop + 52);
    ctx.lineTo(-14, bodyTop + 52);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = def.trim;
    ctx.fillRect(-20, -62 + crouch, 40, 6);

    // Arms: extended when attacking, raised when blocking.
    ctx.fillStyle = def.body;
    if (f.state === "attack") {
      const spec = DUEL_MOVES[f.move] || DUEL_MOVES.jab;
      const reach = f.move === "kick" ? 62 : 46;
      const extend = f.moveT >= spec.startup ? reach : 20;
      ctx.fillRect(12, bodyTop + 22, extend, 12);
      ctx.fillStyle = def.accent;
      ctx.beginPath(); ctx.arc(12 + extend, bodyTop + 28, 8, 0, Math.PI * 2); ctx.fill();
      if (f.move === "kick") {
        ctx.fillStyle = def.dark;
        ctx.fillRect(8, -52 + crouch, 52, 11);
      }
    } else if (f.state === "block") {
      ctx.fillRect(14, bodyTop + 8, 10, 34);
      ctx.fillStyle = "#9fd8ff";
      ctx.fillRect(22, bodyTop + 4, 4, 44);
    } else {
      ctx.fillRect(14, bodyTop + 26, 22, 10);
      ctx.fillRect(-24, bodyTop + 26, 18, 10);
    }

    // Head with distinct silhouette: fox ears vs crane crest.
    ctx.fillStyle = flash;
    ctx.beginPath(); ctx.arc(2, bodyTop - 6, 20, 0, Math.PI * 2); ctx.fill();
    if (f.index === 0) {
      ctx.fillStyle = def.body;
      ctx.beginPath(); ctx.moveTo(-14, bodyTop - 18); ctx.lineTo(-20, bodyTop - 40); ctx.lineTo(-2, bodyTop - 24); ctx.fill();
      ctx.beginPath(); ctx.moveTo(10, bodyTop - 20); ctx.lineTo(18, bodyTop - 40); ctx.lineTo(24, bodyTop - 18); ctx.fill();
      ctx.fillStyle = def.accent;
      ctx.beginPath(); ctx.moveTo(-14, bodyTop - 20); ctx.lineTo(-18, bodyTop - 33); ctx.lineTo(-6, bodyTop - 24); ctx.fill();
    } else {
      ctx.fillStyle = def.accent;
      ctx.beginPath(); ctx.moveTo(-6, bodyTop - 22); ctx.quadraticCurveTo(2, bodyTop - 46, 12, bodyTop - 22); ctx.fill();
      ctx.fillStyle = def.trim;
      ctx.beginPath(); ctx.moveTo(18, bodyTop - 10); ctx.lineTo(32, bodyTop - 4); ctx.lineTo(18, bodyTop - 2); ctx.fill();
    }
    // Eyes.
    ctx.fillStyle = "#14092b";
    ctx.beginPath(); ctx.arc(10, bodyTop - 8, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // KO: fallen marker.
    if (f.state === "ko") {
      ctx.fillStyle = "#ffd23e";
      ctx.font = "bold 20px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("✕ ✕", f.x, f.y - 130);
    }
  }

  function drawHealthBar(ctx, f, x, alignRight) {
    const w = 380, h = 22;
    ctx.fillStyle = "#14092b";
    ctx.fillRect(x, 18, w, h);
    ctx.fillStyle = "#3a213f";
    ctx.fillRect(x + 2, 20, w - 4, h - 4);
    const frac = f.health / DUEL_CONFIG.maxHealth;
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, "#ffd23e");
    grad.addColorStop(1, f.health > 30 ? "#ff5a2a" : "#ff2a2a");
    ctx.fillStyle = grad;
    if (alignRight) ctx.fillRect(x + 2 + (w - 4) * (1 - frac), 20, (w - 4) * frac, h - 4);
    else ctx.fillRect(x + 2, 20, (w - 4) * frac, h - 4);
    ctx.strokeStyle = "#f5e9d0";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, 18, w, h);
    // Lantern meter under the bar.
    ctx.fillStyle = "#14092b";
    ctx.fillRect(x, 44, w, 10);
    ctx.fillStyle = f.meter >= DUEL_CONFIG.maxMeter ? f.def.accent : "#8f6fb0";
    ctx.fillRect(x + 2, 46, (w - 4) * (f.meter / DUEL_CONFIG.maxMeter), 6);
    if (f.meter >= DUEL_CONFIG.maxMeter) {
      ctx.fillStyle = "#14092b";
      ctx.font = "bold 9px Trebuchet MS, sans-serif";
      ctx.textAlign = alignRight ? "right" : "left";
      ctx.fillText("BURST READY — " + (f.index === 0 ? "H" : ";"), alignRight ? x + w - 4 : x + 4, 53);
    }
  }

  function drawHud(ctx, combat, fighters, time) {
    drawHealthBar(ctx, fighters[0], 20, false);
    drawHealthBar(ctx, fighters[1], 560, true);
    ctx.fillStyle = "#f5e9d0";
    ctx.font = "bold 18px Trebuchet MS, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(fighters[0].def.name + "  ·  " + fighters[0].def.title, 20, 76);
    ctx.textAlign = "right";
    ctx.fillText(fighters[1].def.title + "  ·  " + fighters[1].def.name, 940, 76);

    // Timer.
    const secs = Math.max(0, Math.ceil(combat.timerFrames / 60));
    ctx.fillStyle = "#14092b";
    ctx.beginPath(); ctx.arc(480, 34, 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ffb347";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#ffe9a8";
    ctx.font = "bold 22px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(secs), 480, 42);

    // Round pips.
    for (let i = 0; i < DUEL_CONFIG.roundsToWin; i++) {
      ctx.fillStyle = i < fighters[0].wins ? "#ffd23e" : "#4a2b52";
      ctx.beginPath(); ctx.arc(420 - i * 26, 34, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i < fighters[1].wins ? "#ffd23e" : "#4a2b52";
      ctx.beginPath(); ctx.arc(540 + i * 26, 34, 9, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawParticles(ctx, combat) {
    for (const p of combat.projectiles) {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.fill();
    }
    for (const s of combat.sparks) {
      ctx.globalAlpha = Math.max(0, s.life / 20);
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - 3, s.y - 3, 6, 6);
    }
    ctx.globalAlpha = 1;
  }

  function drawBanner(ctx, text, sub, color) {
    ctx.fillStyle = "rgba(20,9,43,0.72)";
    ctx.fillRect(0, 210, DUEL_CONFIG.width, 110);
    ctx.fillStyle = color || "#ffd23e";
    ctx.font = "bold 52px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(text, 480, 262);
    if (sub) {
      ctx.fillStyle = "#f5e9d0";
      ctx.font = "20px Trebuchet MS, sans-serif";
      ctx.fillText(sub, 480, 296);
    }
  }

  function drawMenu(ctx, time) {
    ctx.fillStyle = "rgba(20,9,43,0.55)";
    ctx.fillRect(0, 0, DUEL_CONFIG.width, DUEL_CONFIG.height);
    ctx.fillStyle = "#ffb347";
    ctx.font = "bold 64px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("EMBER DUEL", 480, 150);
    ctx.fillStyle = "#7df0e2";
    ctx.font = "bold 30px Trebuchet MS, sans-serif";
    ctx.fillText("— LANTERN CLASH —", 480, 196);
    ctx.fillStyle = "#f5e9d0";
    ctx.font = "20px Trebuchet MS, sans-serif";
    ctx.fillText("Two lantern spirits. One rooftop. First to 2 rounds.", 480, 240);
    ctx.fillText("Hits charge your lantern — at full, unleash a Lantern Burst.", 480, 270);
    ctx.fillStyle = "#ff5a2a";
    ctx.fillText("EMBER  ·  A/D move, W jump, S block, F jab, G kick, H burst", 480, 320);
    ctx.fillStyle = "#1fb6c9";
    ctx.fillText("TIDE  ·  ←/→ move, ↑ jump, ↓ block, K jab, L kick, ; burst", 480, 350);
    if (Math.floor(time / 30) % 2 === 0) {
      ctx.fillStyle = "#ffd23e";
      ctx.font = "bold 24px Trebuchet MS, sans-serif";
      ctx.fillText("Click or press Enter to fight", 480, 420);
    }
  }

  function render(ctx, combat, fighters, time) {
    ctx.save();
    if (combat.shake > 0) {
      ctx.translate((Math.random() - 0.5) * combat.shake, (Math.random() - 0.5) * combat.shake);
    }
    drawStage(ctx, combat, fighters);
    fighters.forEach(function (f) { drawFighter(ctx, f, time); });
    drawParticles(ctx, combat);
    ctx.restore();
    drawHud(ctx, combat, fighters, time);
    if (combat.phase === "menu") drawMenu(ctx, time);
    if (combat.phase === "roundEnd" || combat.phase === "matchEnd") {
      drawBanner(ctx, combat.message, combat.phase === "matchEnd" ? "Press R or click for a rematch" : "Next round…", combat.phase === "matchEnd" ? "#ffd23e" : "#f5e9d0");
    }
    if (combat.phase === "fight" && combat.phaseT < 50) {
      drawBanner(ctx, "ROUND " + combat.round, "FIGHT!", "#ffd23e");
    }
  }

  return { render };
})();
