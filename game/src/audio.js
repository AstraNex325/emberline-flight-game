// audio: synthesized WebAudio only — radial engine drone tied to throttle,
// scoop rush, drop whoosh, radio squelch and a soft valley wind. No files.

export function createAudioEngine() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let windGain = null;

  function ensureStarted() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 62;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
    const noise = ctx.createBufferSource();
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = buf; noise.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass'; windFilter.frequency.value = 700;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    noise.connect(windFilter).connect(windGain).connect(ctx.destination);
    noise.start();
    return true;
  }

  function setFlightSound(throttle, airspeedKt, scooping) {
    if (!ctx) return;
    const t = ctx.currentTime;
    engineOsc.frequency.setTargetAtTime(52 + throttle * 74, t, 0.08);
    engineGain.gain.setTargetAtTime(0.015 + throttle * 0.05, t, 0.1);
    windGain.gain.setTargetAtTime(Math.min(0.09, airspeedKt / 1600) + (scooping ? 0.05 : 0), t, 0.12);
  }

  function blip(freq, seconds, gainValue, type = 'sine') {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + seconds);
  }

  return {
    ensureStarted,
    setFlightSound,
    radioSquelch() { blip(1320, 0.07, 0.03, 'square'); setTimeout(() => blip(990, 0.06, 0.025, 'square'), 80); },
    dropWhoosh() { blip(240, 0.7, 0.06, 'triangle'); },
    touchdownThump() { blip(68, 0.35, 0.12, 'sine'); },
    featChime() { blip(880, 0.25, 0.04); setTimeout(() => blip(1318, 0.35, 0.04), 140); },
    warningTone() { blip(620, 0.18, 0.05, 'square'); },
  };
}
