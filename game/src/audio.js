// Tiny WebAudio synth: engine, skid, beeps and jingles. Never throws.
export function createAudio() {
  let ctx = null, engineOsc = null, engineGain = null, skidGain = null, muted = false, started = false;
  function ensure() {
    if (started) return;
    started = true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth';
      engineGain = ctx.createGain(); engineGain.gain.value = 0;
      const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 700;
      engineOsc.connect(filt); filt.connect(engineGain); engineGain.connect(ctx.destination);
      engineOsc.start();
      const buf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
      skidGain = ctx.createGain(); skidGain.gain.value = 0;
      const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 900;
      noise.connect(nf); nf.connect(skidGain); skidGain.connect(ctx.destination);
      noise.start();
    } catch { ctx = null; }
  }
  function beep(freq, dur = 0.14, type = 'square', vol = 0.12) {
    if (!ctx || muted) return;
    try {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
    } catch { /* ignore */ }
  }
  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    update(speedRatio, drifting) {
      if (!ctx) return;
      try {
        const t = ctx.currentTime;
        if (engineOsc) engineOsc.frequency.setTargetAtTime(55 + speedRatio * 165, t, 0.06);
        if (engineGain) engineGain.gain.setTargetAtTime(muted ? 0 : 0.028 + speedRatio * 0.03, t, 0.08);
        if (skidGain) skidGain.gain.setTargetAtTime(muted ? 0 : (drifting ? 0.07 : 0), t, 0.05);
      } catch { /* ignore */ }
    },
    beep(final) { beep(final ? 880 : 440, final ? 0.3 : 0.14); },
    lap() { beep(660, 0.1, 'sine', 0.1); setTimeout(() => beep(990, 0.14, 'sine', 0.1), 90); },
    finish() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.22, 'triangle', 0.12), i * 130)); },
  };
}
