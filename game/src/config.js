// Ember Duel — Lantern Clash: tuning constants and fighter definitions.
// One clear job: every number the combat and render code share lives here.

const DUEL_CONFIG = {
  width: 960,
  height: 540,
  groundY: 462,
  gravity: 0.9,
  walkSpeed: 3.4,
  jumpVelocity: -14.5,
  roundTimeSec: 60,
  roundsToWin: 2,
  maxHealth: 100,
  maxMeter: 100,
  hitstopFrames: 5,
  blockChipDamage: 1,
};

const DUEL_MOVES = {
  jab:     { damage: 5,  reach: 62,  startup: 4,  active: 4,  recover: 10, knockback: 2.5, meterGain: 9 },
  kick:    { damage: 9,  reach: 92,  startup: 8,  active: 5,  recover: 18, knockback: 5.5, meterGain: 14 },
  burst:   { damage: 16, reach: 999, startup: 10, active: 6,  recover: 26, knockback: 8,   meterGain: 0 },
};

const DUEL_FIGHTERS = [
  {
    id: "ember",
    name: "EMBER",
    title: "Fox-Lantern Spirit",
    body: "#ff5a2a",
    trim: "#ffb347",
    dark: "#8f1d00",
    accent: "#ffd23e",
    startX: 300,
  },
  {
    id: "tide",
    name: "TIDE",
    title: "Crane-Lantern Spirit",
    body: "#1fb6c9",
    trim: "#7df0e2",
    dark: "#054a63",
    accent: "#aef7ff",
    startX: 660,
  },
];

function duelClamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}
