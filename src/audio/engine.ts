// Synthesized audio engine for DND Time (spec §4.5). There are no audio
// asset files — every sound is generated with the Web Audio API.
//
// Graph: musicGain + sfxGain → highpass (20 Hz normally, ~600 Hz while the
// world is "frozen", §4.5.4) → masterGain → destination.
//
// The AudioContext is created lazily on the first setSoundEnabled(true):
// sound is always OFF at app load (§4.5.1, browser autoplay rules), and the
// first enable happens inside a user gesture so resume() is allowed.

import { startMusicLoop } from "./music";

export interface AudioRefs {
  ctx: AudioContext;
  musicGain: GainNode;
  sfxGain: GainNode;
}

const MASTER_LEVEL = 0.8;
/** Enable/disable fade (§4.5.5): time constant ≈ 0.2 s → ~0.6 s to settle. */
const ENABLE_FADE_TC = 0.2;
/** Ramp into the frozen state (~0.4 s). */
const PAUSE_TC = 0.13;
/** Ramp back to normal — "quickly returns" (~0.25 s, §4.5.4). */
const RESUME_TC = 0.08;
const HIGHPASS_NORMAL_HZ = 20;
const HIGHPASS_PAUSED_HZ = 600;

let refs: AudioRefs | null = null;
let masterGain: GainNode | null = null;
let highpass: BiquadFilterNode | null = null;
let enabled = false;
let pausedEffect = false;

interface Voice {
  /** OscillatorNode.frequency or AudioBufferSourceNode.playbackRate. */
  param: AudioParam;
  /** Value the param would have at normal (rate = 1) speed. */
  base: number;
}

/** Currently sounding sources whose pitch the paused effect bends. */
const voices = new Map<AudioScheduledSourceNode, Voice>();

function ensureContext(): AudioRefs {
  if (refs) return refs;
  const ctx = new AudioContext();

  masterGain = ctx.createGain();
  masterGain.gain.value = 0;
  masterGain.connect(ctx.destination);

  highpass = ctx.createBiquadFilter();
  highpass.type = "highpass";
  highpass.frequency.value = pausedEffect ? HIGHPASS_PAUSED_HZ : HIGHPASS_NORMAL_HZ;
  highpass.Q.value = 0.7;
  highpass.connect(masterGain);

  const musicGain = ctx.createGain();
  musicGain.gain.value = 1;
  musicGain.connect(highpass);

  const sfxGain = ctx.createGain();
  sfxGain.gain.value = 1;
  sfxGain.connect(highpass);

  refs = { ctx, musicGain, sfxGain };
  return refs;
}

/** Internal: the audio nodes, or null before the first enable. */
export function getAudio(): AudioRefs | null {
  return refs;
}

export function isSoundEnabled(): boolean {
  return enabled;
}

/**
 * Master sound toggle (§4.5.5). Fades the master gain 0 → 0.8 / → 0 over
 * ~0.6 s. The first enable creates the AudioContext and starts the music
 * loop, which then runs for the rest of the session (§4.5.1).
 */
export function setSoundEnabled(on: boolean): void {
  if (on === enabled) return;
  enabled = on;
  if (on) {
    const { ctx } = ensureContext();
    if (ctx.state === "suspended") void ctx.resume();
    masterGain!.gain.setTargetAtTime(MASTER_LEVEL, ctx.currentTime, ENABLE_FADE_TC);
    startMusicLoop(); // idempotent
  } else if (refs && masterGain) {
    masterGain.gain.setTargetAtTime(0, refs.ctx.currentTime, ENABLE_FADE_TC);
  }
}

export function isPausedEffect(): boolean {
  return pausedEffect;
}

/** Current global rate target: 1 normally, 0.5 while the world is frozen. */
export function getRate(): number {
  return pausedEffect ? 0.5 : 1;
}

/**
 * The "world freezes" effect (§4.5.4). While paused, all sound is ~2× slower
 * (callers divide their scheduling by getRate()), one octave lower (every
 * active voice is bent to base × 0.5; new notes are scheduled there), and
 * thin (highpass 20 → ~600 Hz removes the lows). Resume restores quickly.
 * Safe no-op on the audio graph before the context exists — the flag is
 * still remembered so a later enable starts in the right state.
 */
export function setPausedEffect(paused: boolean): void {
  if (paused === pausedEffect) return;
  pausedEffect = paused;
  if (!refs || !highpass) return;
  const now = refs.ctx.currentTime;
  const tc = paused ? PAUSE_TC : RESUME_TC;
  highpass.frequency.setTargetAtTime(
    paused ? HIGHPASS_PAUSED_HZ : HIGHPASS_NORMAL_HZ,
    now,
    tc,
  );
  const rate = getRate();
  for (const v of voices.values()) {
    v.param.cancelScheduledValues(now);
    v.param.setTargetAtTime(v.base * rate, now, tc);
  }
}

/**
 * Internal: track a sounding source so the paused effect can bend its pitch.
 * `base` is the frequency (oscillators) or playback rate (buffer sources) at
 * normal speed; the caller is expected to have scheduled the node at
 * `base * getRate()` already. The voice unregisters itself when it ends.
 * Avoid registering nodes whose frequency carries scheduled glides — the
 * bend cancels scheduled values.
 */
export function registerSource(node: AudioScheduledSourceNode, base: number): void {
  const param =
    node instanceof OscillatorNode
      ? node.frequency
      : node instanceof AudioBufferSourceNode
        ? node.playbackRate
        : null;
  if (!param) return;
  voices.set(node, { param, base });
  node.addEventListener("ended", () => unregisterSource(node));
}

/** Internal: stop tracking a source (also called automatically on "ended"). */
export function unregisterSource(node: AudioScheduledSourceNode): void {
  voices.delete(node);
}
