// Ember Duel — input: keyboard for both players plus mouse to start/rematch.
// One clear job: turn raw key and click events into per-player intents.

const DuelInput = (function () {
  const keys = {};
  const pressed = {};

  const PLAYER_KEYS = [
    { left: "KeyA", right: "KeyD", jump: "KeyW", block: "KeyS", jab: "KeyF", kick: "KeyG", burst: "KeyH" },
    { left: "ArrowLeft", right: "ArrowRight", jump: "ArrowUp", block: "ArrowDown", jab: "KeyK", kick: "KeyL", burst: "Semicolon" },
  ];

  function install(canvas, callbacks) {
    window.addEventListener("keydown", function (e) {
      if (e.code === "ArrowUp" || e.code === "ArrowDown" || e.code === "Space") e.preventDefault();
      if (!keys[e.code]) pressed[e.code] = true;
      keys[e.code] = true;
      if (e.code === "Enter" && callbacks.onStart) callbacks.onStart();
      if (e.code === "KeyR" && callbacks.onRematch) callbacks.onRematch();
      if (e.code === "KeyM" && callbacks.onMute) callbacks.onMute();
    });
    window.addEventListener("keyup", function (e) { keys[e.code] = false; });
    canvas.addEventListener("mousedown", function () { if (callbacks.onStart) callbacks.onStart(); });
    canvas.addEventListener("click", function () { if (callbacks.onStart) callbacks.onStart(); });
    window.addEventListener("blur", function () { for (const k in keys) keys[k] = false; });
  }

  function playerIntent(index) {
    const map = PLAYER_KEYS[index];
    return {
      left: !!keys[map.left],
      right: !!keys[map.right],
      jump: !!pressed[map.jump],
      block: !!keys[map.block],
      jab: !!pressed[map.jab],
      kick: !!pressed[map.kick],
      burst: !!pressed[map.burst],
    };
  }

  function endFrame() {
    for (const k in pressed) pressed[k] = false;
  }

  return { install, playerIntent, endFrame };
})();
