// @ts-check
// All sounds are made here in code. There is no sound before wake(), and the page calls wake() only from a click, a tap or a key.

/** @type {AudioContext | null} */
let audio = null;
/** @type {GainNode | null} */
let out = null;
/** @type {AudioBuffer | null} */
let hiss = null;
let muted = false;

/** Call it from a click, a tap or a key: a browser gives sound to a page only then. */
export function wake() {
  if (!audio) {
    try { audio = new AudioContext(); } catch { return; }
    out = audio.createGain(); out.gain.value = muted ? 0 : 0.8;
    const soft = audio.createDynamicsCompressor(); out.connect(soft).connect(audio.destination);
    hiss = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (audio.state === "suspended") audio.resume().catch(() => {});
}
/** @param {boolean} on */
export function mute(on) { muted = on; if (audio && out) out.gain.setTargetAtTime(on ? 0 : 0.8, audio.currentTime, 0.01); }

/** A volume that opens fast and closes softly. @param {number} at @param {number} long @param {number} vol */
function shape(at, long, vol) {
  const g = /** @type {AudioContext} */ (audio).createGain();
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + Math.min(0.03, long / 3)); g.gain.exponentialRampToValueAtTime(0.0001, at + long);
  return g;
}
/** One tone that glides through some pitches. @param {number[]} pitch @param {number} long @param {number} vol @param {OscillatorType} type @param {number} [wait] @param {number[]} [mouth] band that opens and closes, as a mouth does */
function tone(pitch, long, vol, type, wait = 0, mouth) {
  if (!audio || !out || muted) return;
  const at = audio.currentTime + wait, o = audio.createOscillator(), g = shape(at, long, vol);
  o.type = type; o.frequency.setValueAtTime(pitch[0], at); pitch.slice(1).forEach((f, i) => o.frequency.linearRampToValueAtTime(f, at + (long * (i + 1)) / (pitch.length - 1)));
  if (mouth) { const b = audio.createBiquadFilter(); b.type = "bandpass"; b.Q.value = 2.2; b.frequency.setValueAtTime(mouth[0], at); mouth.slice(1).forEach((f, i) => b.frequency.linearRampToValueAtTime(f, at + (long * (i + 1)) / (mouth.length - 1))); o.connect(b).connect(g); }
  else o.connect(g);
  g.connect(out); o.start(at); o.stop(at + long + 0.05);
}
/** Noise through a filter that moves from one pitch to another. @param {number} from @param {number} to @param {number} long @param {number} vol @param {number} [wait] @param {BiquadFilterType} [type] */
function rush(from, to, long, vol, wait = 0, type = "lowpass") {
  if (!audio || !out || !hiss || muted) return;
  const at = audio.currentTime + wait, s = audio.createBufferSource(), b = audio.createBiquadFilter(), g = shape(at, long, vol);
  s.buffer = hiss; s.loop = true; b.type = type; b.frequency.setValueAtTime(from, at); b.frequency.exponentialRampToValueAtTime(to, at + long);
  s.connect(b).connect(g).connect(out); s.start(at, Math.random() * 0.8); s.stop(at + long + 0.05);
}

/** Somebody pulls: a meow or a bark, and the rope that creaks. @param {"left" | "right"} side @param {boolean} mine */
export function pull(side, mine) {
  const vol = mine ? 1 : 0.38, k = mine ? 1 : 0.86 + Math.random() * 0.36;
  if (side === "left") tone([430 * k, 700 * k, 640 * k, 430 * k], 0.27, 0.42 * vol, "sawtooth", 0, [700, 1700, 1300, 600]);
  else { tone([300 * k, 330 * k, 130 * k], 0.13, 0.5 * vol, "sawtooth", 0, [500, 1000, 380]); rush(1400, 300, 0.1, 0.24 * vol); }
  rush(500, 900, 0.14, 0.14 * vol, 0.03, "bandpass");
}
/** Somebody lands in the puddle. @param {number} i */
export function splash(i) {
  rush(2600 - i * 240, 240, 0.42, 0.42); tone([190 - i * 12, 62], 0.18, 0.4, "sine");
  for (let b = 0; b < 3; b++) tone([240 + b * 90, 520 + b * 130], 0.07, 0.09, "sine", 0.2 + b * 0.09 + Math.random() * 0.05);
}
/** The frog starts the round. */
export function start() { for (const w of [0, 0.15]) tone([150, 240, 170], 0.11, 0.42, "square", w, [500, 1100, 600]); }
/** One of the last five seconds. @param {number} left */
export function tick(left) { tone([left <= 1 ? 880 : 660], 0.06, 0.12, "triangle"); }
/** @param {"left" | "right" | "none"} won @param {boolean} mine */
export function over(won, mine) {
  if (won === "none") { for (const [i, f] of [330, 294, 262].entries()) tone([f, f * 0.98], 0.2, 0.2, "triangle", 0.1 + i * 0.17); return; }
  const tune = mine ? [523, 659, 784, 659, 784, 1047] : [392, 494, 587];
  for (const [i, f] of tune.entries()) { tone([f], i === tune.length - 1 ? 0.5 : 0.17, 0.24, "triangle", 0.25 + i * 0.12); if (mine) tone([f / 2], 0.16, 0.12, "square", 0.25 + i * 0.12); }
}
