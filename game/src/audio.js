// Original sounds, synthesised with WebAudio: no audio files, no network, no copies.
// A cannon is a low thump with a noise burst; a coin is two bright pings; the sea is
// filtered noise that swells with the wind. Everything starts on a user gesture.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let windGain = null;

  function ensure() {
    if (!ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      ctx = new AudioContext();
      // A soft sea wash, always under the game once it has started.
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      windGain = ctx.createGain();
      windGain.gain.value = 0.035;
      noise.connect(filter).connect(windGain).connect(ctx.destination);
      noise.start();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function boom() {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(90, t);
    osc.frequency.exponentialRampToValueAtTime(32, t + 0.35);
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + 0.45);
  }

  function splash() {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    const buffer = c.createBuffer(1, c.sampleRate * 0.25, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    const gain = c.createGain();
    gain.gain.value = 0.18;
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(t);
  }

  function coin() {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    for (const [freq, when] of [[1320, 0], [1760, 0.09]]) {
      const osc = c.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.16, t + when);
      gain.gain.exponentialRampToValueAtTime(0.001, t + when + 0.22);
      osc.connect(gain).connect(c.destination);
      osc.start(t + when);
      osc.stop(t + when + 0.25);
    }
  }

  function toggleMute() {
    muted = !muted;
    if (windGain) windGain.gain.value = muted ? 0 : 0.035;
    return muted;
  }

  function setWind(strength) {
    if (windGain && !muted) windGain.gain.value = 0.02 + 0.04 * strength;
  }

  return { ensure, boom, splash, coin, toggleMute, setWind, get muted() { return muted; } };
}
