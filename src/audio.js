// Small synthesised sounds, so there are no audio files to load.

let ctx = null;
let master = null;
let muted = localStorage.getItem('room-muted') === '1';

export function unlockAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.6;
  master.connect(ctx.destination);
}

export function isMuted() {
  return muted;
}

export function setMuted(value) {
  muted = value;
  localStorage.setItem('room-muted', value ? '1' : '0');
  if (master) master.gain.setTargetAtTime(value ? 0 : 0.6, ctx.currentTime, 0.02);
}

function ready() {
  return ctx && ctx.state === 'running' && !muted;
}

function noiseBuffer(seconds) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

// A soft wooden knock: a pitched body plus a short filtered tap.
export function woodThud(weight = 1) {
  if (!ready()) return;
  const t = ctx.currentTime;
  const pitch = 150 + Math.random() * 40;

  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(pitch * 1.6, t);
  osc.frequency.exponentialRampToValueAtTime(pitch * 0.7, t + 0.12);
  const og = ctx.createGain();
  og.gain.setValueAtTime(0.0001, t);
  og.gain.exponentialRampToValueAtTime(0.5 * weight, t + 0.004);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
  osc.connect(og).connect(master);
  osc.start(t);
  osc.stop(t + 0.2);

  const n = ctx.createBufferSource();
  n.buffer = noiseBuffer(0.06);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 900 + Math.random() * 300;
  bp.Q.value = 2.5;
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.35 * weight, t);
  ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  n.connect(bp).connect(ng).connect(master);
  n.start(t);
}

// A short switch click, used for the PC power button.
export function click(on = true) {
  if (!ready()) return;
  const t = ctx.currentTime;
  const n = ctx.createBufferSource();
  n.buffer = noiseBuffer(0.03);
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 2500;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.4, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
  n.connect(hp).connect(g).connect(master);
  n.start(t);

  // A faint hum that rises on power-up and falls on power-down.
  const o = ctx.createOscillator();
  o.type = 'triangle';
  const og = ctx.createGain();
  o.frequency.setValueAtTime(on ? 180 : 320, t);
  o.frequency.exponentialRampToValueAtTime(on ? 320 : 120, t + 0.35);
  og.gain.setValueAtTime(0.0001, t);
  og.gain.exponentialRampToValueAtTime(0.06, t + 0.05);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
  o.connect(og).connect(master);
  o.start(t);
  o.stop(t + 0.45);
}

// A gentle air sweep for camera moves.
export function whoosh() {
  if (!ready()) return;
  const t = ctx.currentTime;
  const n = ctx.createBufferSource();
  n.buffer = noiseBuffer(0.9);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 0.8;
  bp.frequency.setValueAtTime(300, t);
  bp.frequency.exponentialRampToValueAtTime(1400, t + 0.45);
  bp.frequency.exponentialRampToValueAtTime(400, t + 0.9);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.12, t + 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
  n.connect(bp).connect(g).connect(master);
  n.start(t);
}
