// Short synthesized one-shot sounds (spec §4.5.2, §4.5.3), routed through the
// engine's sfx gain. Every function is a safe no-op while sound is off or
// before the audio context exists. All frequencies are multiplied by
// getRate() at trigger time and the longer voices are registered with the
// engine, so the paused "frozen world" effect lowers them an octave and the
// pause-bend reaches notes already sounding (§4.5.4).

import { getAudio, getRate, isSoundEnabled, registerSource, type AudioRefs } from "./engine";

export type StarTypeKey = "white" | "blue" | "green" | "orange" | "yellow" | "broken";

const midiHz = (m: number): number => 440 * 2 ** ((m - 69) / 12);
const cents = (c: number): number => 2 ** (c / 1200);

function audio(): AudioRefs | null {
  if (!isSoundEnabled()) return null;
  return getAudio();
}

let noiseBuf: AudioBuffer | null = null;

function noiseSource(ctx: AudioContext): AudioBufferSourceNode {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  src.playbackRate.value = getRate();
  return src;
}

/** Sound toggle / opening settings — a short click (8 ms noise tick). */
export function uiClick(): void {
  const a = audio();
  if (!a) return;
  const { ctx, sfxGain } = a;
  const t = ctx.currentTime;
  const rate = getRate();
  const dur = 0.008 / rate;

  const src = noiseSource(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 2600 * rate;
  bp.Q.value = 4;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.5, t);
  env.gain.linearRampToValueAtTime(0.0001, t + dur);
  src.connect(bp);
  bp.connect(env);
  env.connect(sfxGain);
  src.start(t);
  src.stop(t + dur + 0.01);
}

/**
 * Time step changed — short sine beep ~880 Hz, ~60 ms, with a random pitch
 * offset within ±50 cents so repeated steps never sound monotonous (§4.5.2).
 */
export function timeBeep(): void {
  const a = audio();
  if (!a) return;
  const { ctx, sfxGain } = a;
  const t = ctx.currentTime;
  const rate = getRate();
  const base = 880 * cents(Math.random() * 100 - 50);
  const dur = 0.06 / rate;

  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.value = base * rate;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(0.22, t + 0.005);
  env.gain.linearRampToValueAtTime(0.0001, t + dur);
  osc.connect(env);
  env.connect(sfxGain);
  registerSource(osc, base);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** Play/pause toggled — a "drop": sine gliding ~600 → 200 Hz over ~150 ms. */
export function playPauseDrop(): void {
  const a = audio();
  if (!a) return;
  const { ctx, sfxGain } = a;
  const t = ctx.currentTime;
  const rate = getRate();
  const dur = 0.15 / rate;

  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(600 * rate, t);
  osc.frequency.exponentialRampToValueAtTime(200 * rate, t + dur);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(0.3, t + 0.008);
  env.gain.linearRampToValueAtTime(0.0001, t + dur);
  osc.connect(env);
  env.connect(sfxGain);
  // Not registered: the frequency carries a scheduled glide the pause bend
  // would cancel, and the sound is far shorter than the bend ramp anyway.
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** Cloud clicked — a soft "wet" click: low sine blip plus a whisper of noise. */
export function cloudClick(): void {
  const a = audio();
  if (!a) return;
  const { ctx, sfxGain } = a;
  const t = ctx.currentTime;
  const rate = getRate();
  const dur = 0.12 / rate;

  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(300 * rate, t);
  osc.frequency.exponentialRampToValueAtTime(150 * rate, t + dur);
  const oscEnv = ctx.createGain();
  oscEnv.gain.setValueAtTime(0, t);
  oscEnv.gain.linearRampToValueAtTime(0.28, t + 0.006);
  oscEnv.gain.linearRampToValueAtTime(0.0001, t + dur);
  osc.connect(oscEnv);
  oscEnv.connect(sfxGain);
  osc.start(t);
  osc.stop(t + dur + 0.02);

  const src = noiseSource(ctx);
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 700 * rate;
  const noiseEnv = ctx.createGain();
  noiseEnv.gain.setValueAtTime(0.1, t);
  noiseEnv.gain.linearRampToValueAtTime(0.0001, t + dur * 0.6);
  src.connect(lp);
  lp.connect(noiseEnv);
  noiseEnv.connect(sfxGain);
  src.start(t);
  src.stop(t + dur);
}

/** Sun clicked — a "fire" sound: filtered noise whoosh with crackle, ~400 ms. */
export function sunFire(): void {
  const a = audio();
  if (!a) return;
  const { ctx, sfxGain } = a;
  const t = ctx.currentTime;
  const rate = getRate();
  const dur = 0.4 / rate;

  // Whoosh: looped noise through a downward-sweeping bandpass.
  const src = noiseSource(ctx);
  registerSource(src, 1);
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.value = 0.9;
  bp.frequency.setValueAtTime(2800 * rate, t);
  bp.frequency.exponentialRampToValueAtTime(420 * rate, t + dur);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(0.3, t + 0.08 / rate);
  env.gain.linearRampToValueAtTime(0.0001, t + dur);
  src.connect(bp);
  bp.connect(env);
  env.connect(sfxGain);
  src.start(t);
  src.stop(t + dur + 0.05);

  // Crackle: highpassed noise gated into a few quick pops.
  const crackle = noiseSource(ctx);
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 3000 * rate;
  const gate = ctx.createGain();
  gate.gain.setValueAtTime(0, t);
  for (const at of [0.05, 0.14, 0.24]) {
    const pop = t + at / rate;
    gate.gain.setValueAtTime(0.12, pop);
    gate.gain.setValueAtTime(0, pop + 0.02 / rate);
  }
  crackle.connect(hp);
  hp.connect(gate);
  gate.connect(sfxGain);
  crackle.start(t);
  crackle.stop(t + dur);
}

/** Sun easter egg — a harsh detuned-saw "scream" gliding downward, ~1.2 s. */
export function scream(): void {
  const a = audio();
  if (!a) return;
  const { ctx, sfxGain } = a;
  const t = ctx.currentTime;
  const rate = getRate();
  const dur = 1.2 / rate;

  // Vibrato shared by the saw cluster.
  const vibrato = ctx.createOscillator();
  vibrato.type = "sine";
  vibrato.frequency.value = 7 * rate;
  const vibratoDepth = ctx.createGain();
  vibratoDepth.gain.value = 18 * rate;
  vibrato.connect(vibratoDepth);

  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 1400 * rate;
  bp.Q.value = 3;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(0.32, t + 0.06 / rate);
  env.gain.setValueAtTime(0.3, t + dur * 0.7);
  env.gain.linearRampToValueAtTime(0.0001, t + dur);
  bp.connect(env);
  env.connect(sfxGain);

  for (const detune of [-25, 0, 30]) {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    const base = 900 * cents(detune);
    osc.frequency.setValueAtTime(base * rate, t);
    osc.frequency.exponentialRampToValueAtTime(320 * rate, t + dur);
    vibratoDepth.connect(osc.frequency);
    osc.connect(bp);
    registerSource(osc, base);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }
  vibrato.start(t);
  vibrato.stop(t + dur + 0.05);
}

/** Star pitches (§4.5.3) — in C major pentatonic, the key of the theme. */
const STAR_MIDI: Record<Exclude<StarTypeKey, "broken">, number> = {
  white: 72, // C5
  blue: 76, // E5
  green: 79, // G5
  orange: 69, // A4
  yellow: 74, // D5
};

/**
 * Star clicked — a plucky note in the music key so star clicks harmonize
 * with the theme (§4.5.3). "broken" plays one of two glitchy variants.
 */
export function starSound(type: StarTypeKey): void {
  const a = audio();
  if (!a) return;
  if (type === "broken") {
    if (Math.random() < 0.5) brokenBuzz(a);
    else brokenGlitch(a);
    return;
  }
  pluckNote(a, midiHz(STAR_MIDI[type]));
}

/** Fast attack, ~1.2 s decay, with a quiet detuned shimmer layer. */
function pluckNote(a: AudioRefs, base: number): void {
  const { ctx, sfxGain } = a;
  const t = ctx.currentTime;
  const rate = getRate();
  const decay = 1.2 / rate;

  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 3200;
  lp.Q.value = 0.6;
  lp.connect(sfxGain);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(0.3, t + 0.008);
  env.gain.setTargetAtTime(0, t + 0.02, decay / 4);
  env.connect(lp);

  const layers: Array<[number, number]> = [
    [base, 1],
    [base * cents(8), 0.3], // shimmer
  ];
  for (const [freq, level] of layers) {
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = freq * rate;
    const g = ctx.createGain();
    g.gain.value = level;
    osc.connect(g);
    g.connect(env);
    registerSource(osc, freq);
    osc.start(t);
    osc.stop(t + decay + 0.3 / rate);
  }
}

/** Broken star, variant 1: a detuned buzz on E4 (stays in the C key). */
function brokenBuzz(a: AudioRefs): void {
  const { ctx, sfxGain } = a;
  const t = ctx.currentTime;
  const rate = getRate();
  const base = midiHz(64); // E4
  const decay = 0.6 / rate;

  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 1400;
  lp.connect(sfxGain);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(0.16, t + 0.01);
  env.gain.setTargetAtTime(0, t + 0.03, decay / 4);
  env.connect(lp);

  for (const detune of [-18, 18]) {
    const freq = base * cents(detune);
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = freq * rate;
    osc.connect(env);
    registerSource(osc, freq);
    osc.start(t);
    osc.stop(t + decay + 0.3 / rate);
  }
}

/** Broken star, variant 2: a bit-crushed glitch blip (stepped square wave). */
function brokenGlitch(a: AudioRefs): void {
  const { ctx, sfxGain } = a;
  const t = ctx.currentTime;
  const rate = getRate();
  const base = midiHz(64) * 2; // around E5
  const steps = 6;
  const stepDur = 0.03 / rate;
  const mults = [1, 0.75, 1.5, 0.5, 2];

  const osc = ctx.createOscillator();
  osc.type = "square";
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, t);
  for (let i = 0; i < steps; i++) {
    const at = t + i * stepDur;
    osc.frequency.setValueAtTime(base * mults[Math.floor(Math.random() * mults.length)] * rate, at);
    env.gain.setValueAtTime(i % 2 === 0 ? 0.16 : 0.05, at); // chopped gating
  }
  env.gain.setTargetAtTime(0, t + steps * stepDur, 0.04 / rate);

  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 1500;
  bp.Q.value = 1.2;
  osc.connect(bp);
  bp.connect(env);
  env.connect(sfxGain);
  // Not registered: the frequency carries scheduled glitch steps.
  osc.start(t);
  osc.stop(t + steps * stepDur + 0.3 / rate);
}
