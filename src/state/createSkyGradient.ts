import { createEffect, createMemo, createSignal, onCleanup, untrack } from "solid-js";
import { skyAt } from "../utils/skymath";

type SkyColors = {
  top: number[];
  bot: number[];
  ang: number;
};

const TWEEN_MS = 2000;

export function createSkyGradient(minuteHour: () => number): () => string {
  const skyTarget = createMemo<SkyColors>(() => {
    const sky = skyAt(minuteHour());
    const rgb = (color: string) => color.match(/\d+/g)!.map(Number);

    // Quantise the angle too: at rest the gradient string must be stable, not
    // jitter on sub-degree deltas.
    return { top: rgb(sky.top), bot: rgb(sky.bot), ang: Math.round(sky.ang) };
  });

  const reducedMotion =
    typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [displaySky, setDisplaySky] = createSignal<SkyColors>(skyTarget());

  let from = skyTarget();
  let to = from;
  let startMs = 0;
  let rafHandle: number | null = null;
  const frame = (now: number): void => {
    const progress = Math.min(1, (now - startMs) / TWEEN_MS);
    const ease = 1 - Math.pow(1 - progress, 3);
    const lerp = (fromChannels: number[], toChannels: number[]) =>
      fromChannels.map((channel, index) => channel + (toChannels[index] - channel) * ease);

    setDisplaySky({
      top: lerp(from.top, to.top),
      bot: lerp(from.bot, to.bot),
      ang: from.ang + (to.ang - from.ang) * ease,
    });
    rafHandle = progress < 1 ? requestAnimationFrame(frame) : null;
  };

  let first = true;

  createEffect(() => {
    const target = skyTarget();

    if (first) {
      first = false;
      setDisplaySky(target);
      
return;
    }

    if (reducedMotion) {
      setDisplaySky(target);
      
return;
    }

    from = untrack(displaySky);
    to = target;
    startMs = performance.now();
    if (rafHandle == null) rafHandle = requestAnimationFrame(frame);
  });
  onCleanup(() => {
    if (rafHandle != null) cancelAnimationFrame(rafHandle);
  });

  return createMemo(() => {
    const sky = displaySky();
    const rgb = (channels: number[]) =>
      `rgb(${Math.round(channels[0])}, ${Math.round(channels[1])}, ${Math.round(channels[2])})`;

    
return `linear-gradient(${sky.ang}deg, ${rgb(sky.top)} 0%, ${rgb(sky.bot)} 100%)`;
  });
}
