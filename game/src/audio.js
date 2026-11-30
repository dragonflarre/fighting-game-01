// Ember Duel — audio: tiny WebAudio bleeps for hits, blocks, bursts and KOs.
// One clear job: all sound, synthesized, no audio files.

const DuelAudio = (function () {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function blip(freq, dur, type, gain) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || "square";
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * 0.4), ac.currentTime + dur);
    g.gain.setValueAtTime(gain || 0.12, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  function playHit(blocked) {
    if (blocked) blip(220, 0.08, "triangle", 0.1);
    else { blip(180, 0.12, "square", 0.16); blip(90, 0.14, "sawtooth", 0.1); }
  }

  function playBurst() { blip(520, 0.25, "sawtooth", 0.14); blip(780, 0.2, "square", 0.08); }

  function playKo() {
    blip(140, 0.5, "sawtooth", 0.18);
    setTimeout(function () { blip(70, 0.6, "sawtooth", 0.16); }, 160);
  }

  function playStart() { blip(440, 0.1, "square", 0.1); setTimeout(function () { blip(660, 0.12, "square", 0.1); }, 100); }

  function toggleMute() { muted = !muted; return muted; }

  return { playHit, playBurst, playKo, playStart, toggleMute };
})();
