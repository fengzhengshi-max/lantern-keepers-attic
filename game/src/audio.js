// All sound is synthesised live with WebAudio: no audio files, no network.
// The context is created lazily on the first pointer press, so the page never
// tries to play before the browser allows it.

let context = null;
let muted = false;

function ensureContext() {
  if (context) return context;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
  } catch {
    context = null;
  }
  return context;
}

export function unlockAudio() {
  const ctx = ensureContext();
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, seconds, type, gainValue, when = 0, slideTo = null) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  } catch {
    // Sound is garnish: a failed blip never breaks the game.
  }
}

function noiseBurst(seconds, gainValue, lowpass) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  try {
    const start = ctx.currentTime;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(start);
  } catch {
    // See above: sound never breaks the game.
  }
}

/** A soft click for hotspot taps. */
export function playClick() {
  tone(620, 0.07, 'triangle', 0.08);
}

/** A bright two-note chime for picking something up. */
export function playPickup() {
  tone(523.25, 0.12, 'sine', 0.1);
  tone(783.99, 0.22, 'sine', 0.1, 0.09);
}

/** A low wooden clunk for the sea chest. */
export function playClunk() {
  tone(140, 0.16, 'square', 0.07, 0, 90);
  noiseBurst(0.12, 0.06, 500);
}

/** The rush of the lantern catching light. */
export function playIgnite() {
  noiseBurst(0.7, 0.12, 2400);
  tone(220, 0.6, 'sine', 0.05, 0.05, 440);
}

/** A short warm chime when the game is won. */
export function playWin() {
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => tone(freq, 0.35, 'sine', 0.09, i * 0.13));
}

/** A soft footstep tick while Mira walks. */
export function playStep() {
  noiseBurst(0.05, 0.03, 900);
}
