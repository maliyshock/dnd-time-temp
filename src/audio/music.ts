// Generative looping background theme (spec §4.5.1) — a quiet, cozy
// fantasy-tavern ambience in C major pentatonic. Two layers:
//   - soft triangle pad chords, progression C–Am–F–G, ~7 s per chord;
//   - a sparse pluck melody on random pentatonic notes (octaves 4–5).
// A lookahead scheduler (setInterval ~100 ms, ~0.35 s horizon) keeps the loop
// running forever once sound is first enabled. The loop never stops on game
// pause — instead every timing is divided by getRate() and every note is
// registered with the engine, so the paused effect slows the tempo and bends
// the pitch an octave down (§4.5.4).

import { getAudio, getRate, registerSource } from "./engine";

const midiHz = (m: number): number => 440 * 2 ** ((m - 69) / 12);

/** Chord length at normal rate, seconds. */
const CHORD_SEC = 7;

/** Pad voicings (MIDI): C – Am – F – G, low and mellow. */
const CHORDS: number[][] = [
  [48, 52, 55, 60], // C:  C3 E3 G3 C4
  [45, 52, 57, 60], // Am: A2 E3 A3 C4
  [41, 48, 53, 57], // F:  F2 C3 F3 A3
  [43, 50, 55, 59], // G:  G2 D3 G3 B3
];

/** C major pentatonic across octaves 4–5 for the pluck melody. */
const PENTATONIC = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81];

const LOOKAHEAD_SEC = 0.35;
const TICK_MS = 100;
/** Pad peak level (≤ 0.10). */
const PAD_LEVEL = 0.085;
/** Pluck peak level (≤ 0.12). */
const PLUCK_LEVEL = 0.11;

let started = false;
let chordIndex = 0;
let nextChordAt = 0;
let nextPluckAt = 0;

function schedulePad(ctx: AudioContext, out: GainNode, at: number): void {
  const rate = getRate();
  const dur = CHORD_SEC / rate;
  const attack = 1.8 / rate;
  const release = 2.4 / rate;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(PAD_LEVEL, at + attack);
  env.gain.setValueAtTime(PAD_LEVEL, at + dur - release);
  env.gain.linearRampToValueAtTime(0.0001, at + dur + 0.2 / rate);
  env.connect(out);

  const notes = CHORDS[chordIndex];
  for (const m of notes) {
    const base = midiHz(m);
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = base * rate;
    const g = ctx.createGain();
    g.gain.value = 1 / notes.length;
    osc.connect(g);
    g.connect(env);
    registerSource(osc, base);
    osc.start(at);
    osc.stop(at + dur + 0.3 / rate);
  }
}

function schedulePluck(ctx: AudioContext, out: GainNode, at: number): void {
  const rate = getRate();
  const base = midiHz(PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)]);
  const decay = 1.2 / rate;

  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 1900;
  lp.Q.value = 0.5;
  lp.connect(out);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(PLUCK_LEVEL, at + 0.015);
  env.gain.setTargetAtTime(0, at + 0.02, decay / 4);
  env.connect(lp);

  const osc = ctx.createOscillator();
  osc.type = "triangle";
  osc.frequency.value = base * rate;
  osc.connect(env);
  registerSource(osc, base);
  osc.start(at);
  osc.stop(at + decay + 0.3 / rate);
}

/**
 * Start the background music loop. Idempotent; safe no-op before the audio
 * context exists (the engine calls this right after creating it). Scheduling
 * continues even while the sound toggle is off — the master gain is silent
 * then, and the progression stays in step for the next enable.
 */
export function startMusicLoop(): void {
  if (started) return;
  const audio = getAudio();
  if (!audio) return;
  started = true;

  const { ctx, musicGain } = audio;
  nextChordAt = ctx.currentTime + 0.05;
  nextPluckAt = ctx.currentTime + 1.2;

  const tick = (): void => {
    const horizon = ctx.currentTime + LOOKAHEAD_SEC;
    while (nextChordAt < horizon) {
      schedulePad(ctx, musicGain, nextChordAt);
      nextChordAt += CHORD_SEC / getRate();
      chordIndex = (chordIndex + 1) % CHORDS.length;
    }
    while (nextPluckAt < horizon) {
      if (Math.random() < 0.6) schedulePluck(ctx, musicGain, nextPluckAt);
      nextPluckAt += (1.5 + Math.random() * 1.5) / getRate();
    }
  };

  tick();
  window.setInterval(tick, TICK_MS);
}
