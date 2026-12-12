// Tiny synthesized sound: no audio files, just oscillators shaped into
// footsteps, chimes, a wisp sting and a portal chord.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    ctx = new AudioCtor();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, seconds, type, volume, slideTo) {
  if (muted) return;
  const audio = ensureContext();
  if (!audio) return;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const now = audio.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(gain).connect(audio.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

export const sfx = {
  step() { tone(180 + Math.random() * 40, 0.05, "triangle", 0.015); },
  bump() { tone(90, 0.09, "square", 0.03, 60); },
  gem() { tone(1180, 0.14, "sine", 0.06, 1560); },
  key() { tone(740, 0.12, "triangle", 0.08); setTimeout(() => tone(1108, 0.2, "triangle", 0.08), 90); },
  hourglass() { tone(520, 0.25, "sine", 0.06, 880); },
  thorn() { tone(300, 0.16, "sawtooth", 0.045, 140); },
  wisp() { tone(920, 0.4, "sine", 0.09, 240); },
  dash() { tone(420, 0.18, "triangle", 0.04, 840); },
  unlock() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.28, "triangle", 0.08), i * 110)); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, 0.45, "triangle", 0.09), i * 130)); },
};
