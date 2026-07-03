// Icon set — MiniIcon (design/project/mock-shared.jsx:116-178) and FIcon
// (design/project/final-ui.jsx:36-93) merged. Geometry ported verbatim;
// "sound-off" is the sound speaker polygon with a small × in place of the wave.

import type { JSX } from "solid-js";
import { FP } from "../../styles/tokens";

export type IconKind =
  | "globe"
  | "calendar"
  | "sound"
  | "sound-off"
  | "gear"
  | "compass"
  | "scroll"
  | "swords"
  | "cake"
  | "pencil"
  | "trash"
  | "close"
  | "check"
  | "dice"
  | "chev-l"
  | "chev-r"
  | "warn"
  | "eye-off"
  | "ellipsis-v"
  | "list"
  | "signpost"
  | "plus";

// lucide-sourced glyphs are authored on a 24×24 grid with 2px strokes.
const LUCIDE_KINDS = new Set<IconKind>(["eye-off", "ellipsis-v", "list", "signpost", "plus"]);

export function Icon(props: { kind: IconKind; color?: string; size?: number }) {
  const color = () => props.color ?? FP.sub;

  const shape = (): JSX.Element => {
    switch (props.kind) {
      // ---- MiniIcon set: 1.5px stroke, round caps ----
      case "globe":
        return (
          <g stroke={color()} stroke-width="1.5" fill="none" stroke-linecap="round">
            <circle cx="8" cy="8" r="6" />
            <ellipse cx="8" cy="8" rx="2.6" ry="6" />
            <line x1="2" y1="8" x2="14" y2="8" />
          </g>
        );
      case "calendar":
        return (
          <g stroke={color()} stroke-width="1.5" fill="none" stroke-linecap="round">
            <rect x="2.5" y="3.5" width="11" height="10" rx="2" />
            <line x1="2.5" y1="6.5" x2="13.5" y2="6.5" />
            <line x1="5.5" y1="2" x2="5.5" y2="4.5" />
            <line x1="10.5" y1="2" x2="10.5" y2="4.5" />
          </g>
        );
      case "sound":
        return (
          <g stroke={color()} stroke-width="1.5" fill="none" stroke-linecap="round">
            <polygon points="3,6 6,6 9,3.5 9,12.5 6,10 3,10" fill={color()} stroke="none" />
            <path d="M11 5.5 Q13 8 11 10.5" />
          </g>
        );
      case "sound-off":
        // Speaker + a small × in place of the wave (conventional mute glyph).
        return (
          <g stroke={color()} stroke-width="1.5" fill="none" stroke-linecap="round">
            <polygon points="3,6 6,6 9,3.5 9,12.5 6,10 3,10" fill={color()} stroke="none" />
            <line x1="10.5" y1="6.5" x2="13.5" y2="9.5" />
            <line x1="13.5" y1="6.5" x2="10.5" y2="9.5" />
          </g>
        );
      case "gear":
        return (
          <g stroke={color()} stroke-width="1.5" fill="none" stroke-linecap="round">
            <circle cx="8" cy="8" r="3.2" />
            <line x1="8" y1="1.5" x2="8" y2="4" />
            <line x1="8" y1="12" x2="8" y2="14.5" />
            <line x1="1.5" y1="8" x2="4" y2="8" />
            <line x1="12" y1="8" x2="14.5" y2="8" />
          </g>
        );
      case "compass":
        return (
          <g stroke={color()} stroke-width="1.5" fill="none" stroke-linecap="round">
            <circle cx="8" cy="8" r="6" />
            <polygon points="8,4.5 9.6,9.6 8,8.6 6.4,9.6" fill={color()} stroke="none" />
          </g>
        );
      case "scroll":
        return (
          <g stroke={color()} stroke-width="1.5" fill="none" stroke-linecap="round">
            <rect x="3.5" y="3" width="9" height="10" rx="1.5" />
            <line x1="6" y1="6" x2="10" y2="6" />
            <line x1="6" y1="8.5" x2="10" y2="8.5" />
          </g>
        );
      case "swords":
        return (
          <g stroke={color()} stroke-width="1.5" fill="none" stroke-linecap="round">
            <line x1="3.5" y1="3.5" x2="12.5" y2="12.5" />
            <line x1="12.5" y1="3.5" x2="3.5" y2="12.5" />
            <line x1="4.5" y1="11" x2="6" y2="12.5" />
            <line x1="10" y1="12.5" x2="11.5" y2="11" />
          </g>
        );
      case "cake":
        return (
          <g stroke={color()} stroke-width="1.5" fill="none" stroke-linecap="round">
            <rect x="3" y="7" width="10" height="6" rx="1.5" />
            <line x1="8" y1="7" x2="8" y2="4.5" />
            <circle cx="8" cy="3.2" r="1" fill={color()} stroke="none" />
          </g>
        );
      // ---- FIcon set: 1.6px stroke, round caps + joins ----
      case "pencil":
        return (
          <g stroke={color()} stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <line x1="3" y1="13" x2="5.5" y2="12.4" />
            <line x1="3.6" y1="10.5" x2="3" y2="13" />
            <line x1="3.6" y1="10.5" x2="11" y2="3" />
            <line x1="5.5" y1="12.4" x2="13" y2="5" />
            <line x1="11" y1="3" x2="13" y2="5" />
          </g>
        );
      case "trash":
        return (
          <g stroke={color()} stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <rect x="4" y="5" width="8" height="9" rx="1.5" />
            <line x1="2.5" y1="5" x2="13.5" y2="5" />
            <line x1="6.5" y1="2.5" x2="9.5" y2="2.5" />
            <line x1="6.5" y1="7.5" x2="6.5" y2="11.5" />
            <line x1="9.5" y1="7.5" x2="9.5" y2="11.5" />
          </g>
        );
      case "close":
        return (
          <g stroke={color()} stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <line x1="4" y1="4" x2="12" y2="12" />
            <line x1="12" y1="4" x2="4" y2="12" />
          </g>
        );
      case "check":
        return (
          <g stroke={color()} stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3.5,8.5 6.5,11.5 12.5,4.5" />
          </g>
        );
      case "dice":
        return (
          <g stroke={color()} stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <rect x="2.5" y="2.5" width="11" height="11" rx="3" />
            <circle cx="5.8" cy="5.8" r="1" fill={color()} stroke="none" />
            <circle cx="10.2" cy="10.2" r="1" fill={color()} stroke="none" />
            <circle cx="8" cy="8" r="1" fill={color()} stroke="none" />
          </g>
        );
      case "chev-l":
        return (
          <g stroke={color()} stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="10,3.5 5.5,8 10,12.5" />
          </g>
        );
      case "chev-r":
        return (
          <g stroke={color()} stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="6,3.5 10.5,8 6,12.5" />
          </g>
        );
      case "warn":
        return (
          <g stroke={color()} stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="8" cy="8" r="6.5" />
            <line x1="8" y1="4.8" x2="8" y2="8.8" />
            <circle cx="8" cy="11.2" r="0.9" fill={color()} stroke="none" />
          </g>
        );
      // ---- lucide set: 24×24 grid, 2px stroke, round caps + joins ----
      case "eye-off":
        return (
          <g stroke={color()} stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <path d="m15 18-.722-3.25" />
            <path d="M2 8a10.645 10.645 0 0 0 20 0" />
            <path d="m20 15-1.726-2.05" />
            <path d="m4 15 1.726-2.05" />
            <path d="m9 18 .722-3.25" />
          </g>
        );
      case "ellipsis-v":
        return (
          <g stroke={color()} stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="1" />
            <circle cx="12" cy="5" r="1" />
            <circle cx="12" cy="19" r="1" />
          </g>
        );
      case "list":
        return (
          <g stroke={color()} stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 5h.01" />
            <path d="M3 12h.01" />
            <path d="M3 19h.01" />
            <path d="M8 5h13" />
            <path d="M8 12h13" />
            <path d="M8 19h13" />
          </g>
        );
      case "signpost":
        return (
          <g stroke={color()} stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 13v8" />
            <path d="M12 3v3" />
            <path d="M18 6a2 2 0 0 1 1.387.56l2.307 2.22a1 1 0 0 1 0 1.44l-2.307 2.22A2 2 0 0 1 18 13H6a2 2 0 0 1-1.387-.56l-2.306-2.22a1 1 0 0 1 0-1.44l2.306-2.22A2 2 0 0 1 6 6z" />
          </g>
        );
      case "plus":
        return (
          <g stroke={color()} stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <path d="M5 12h14" />
            <path d="M12 5v14" />
          </g>
        );
    }
  };

  return (
    <svg
      width={props.size ?? 15}
      height={props.size ?? 15}
      viewBox={LUCIDE_KINDS.has(props.kind) ? "0 0 24 24" : "0 0 16 16"}
    >
      {shape()}
    </svg>
  );
}

export function PlayIcon(): JSX.Element {
  return (
    <svg fill="none" viewBox="0 0 75 65" xmlns="http://www.w3.org/2000/svg">
      <path
        clip-rule="evenodd"
        fill-rule="evenodd"
        fill="currentColor"
        d="M15.8568 59.3008C-8.19473 46.2411 -2.49605 5.89893 24.0554 1.26282C29.7579 0.267127 40.5345 1.01403 46.3624 2.80873C59.935 6.98901 67.5568 12.1666 71.5975 19.9518C79.1986 34.597 68.8548 56.1779 51.4147 62.0596C41.1056 65.5366 25.0462 64.2905 15.8568 59.3008ZM24.7638 27.5415C24.5634 23.2595 24.8518 22.4787 26.9677 21.5725C27.8949 21.1753 29.191 21.5111 31.748 22.811C33.0943 23.4954 34.323 24.0552 34.4786 24.0552C34.6343 24.0552 38.2414 25.7018 42.4946 27.7144C46.7475 29.7271 50.6787 31.5622 51.2306 31.7924C54.4116 33.1201 51.2131 35.7959 29.4562 50.0081C27.1963 51.4842 25.9095 51.3377 25.3635 49.5425C25.2693 49.232 25.138 45.0583 25.0719 40.2675C25.0058 35.4767 24.867 29.75 24.7638 27.5415ZM37.8964 30.5051C41.3511 31.925 44.2716 33.1801 44.3863 33.2939C44.5895 33.496 42.8933 34.7598 34.1075 40.9528C31.7764 42.5959 30.7187 43.3415 30.2387 43.0691C29.8399 42.8428 29.8397 41.9142 29.8393 40.2141C29.8388 38.1534 29.7577 34.3397 29.6591 31.7398C29.4794 27.012 29.4794 27.012 30.5474 27.4678C31.1346 27.7185 34.4418 29.0855 37.8964 30.5051Z"
      />
    </svg>
  );
}

export function StopIcon(): JSX.Element {
  return (
    <svg fill="none" viewBox="0 0 70 72" xmlns="http://www.w3.org/2000/svg">
      <path
        clip-rule="evenodd"
        fill-rule="evenodd"
        fill="white"
        d="M27.6716 1.21396C0.852493 6.2997 -9.31457 45.8781 11.709 63.3546C25.9417 75.1862 49.3319 74.2166 59.9676 61.3542C70.9101 48.1207 72.9585 32.7278 65.4274 20.3271C57.7018 7.60673 40.3317 -1.18672 27.6716 1.21396ZM36.1222 32.4608C35.6909 24.3416 35.8812 23.84 39.6399 23.1912C40.3766 23.0639 42.2117 22.9795 43.7174 23.0034C47.505 23.0634 47.5499 23.1292 47.8661 29.0731C47.9967 31.5223 48.3029 35.7531 48.5469 38.4749C49.3314 47.2238 49.0053 48.2586 45.2051 49.0743C38.1292 50.5932 36.9134 49.63 36.6039 42.2592C36.5232 40.3379 36.3066 35.9287 36.1222 32.4608ZM19.2711 39.8669C19.2746 25.5784 19.4436 24.9779 23.5588 24.6341C29.3158 24.153 30.1486 24.3212 31.0987 26.1563C31.7118 27.3407 32.1542 35.2903 32.0353 42.986C32.028 43.4569 32.0233 43.8974 32.0188 44.3096C31.9879 47.1803 31.9717 48.6803 31.2198 49.5265C30.3969 50.4524 28.6929 50.5953 25.124 50.8946C20.3875 51.2918 19.2682 51.22 19.2711 39.8669Z"
      />
    </svg>
  );
}

export function SunSpikeIcon(props: { class?: string }): JSX.Element {
  return (
    <svg class={props.class} viewBox="0 0 673 596" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M341.498 0.978516L366.463 205.504C370.934 242.133 400.167 270.788 436.879 274.526L672.233 298.489L436.879 322.453C400.167 326.191 370.934 354.845 366.463 391.475L341.498 596L316.559 391.685C312.077 354.96 282.706 326.265 245.887 322.638L0.763184 298.489L245.886 274.341C282.706 270.714 312.077 242.019 316.559 205.293L341.498 0.978516Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function SunCrownIcon(props: { class?: string }): JSX.Element {
  return (
    <svg class={props.class} viewBox="0 0 471 471" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M104.87 104.862L155.602 130.035C178.816 141.554 206.689 128.295 212.399 103.017L235.498 0.75392L258.598 103.017C264.308 128.295 292.18 141.554 315.394 130.035L366.127 104.862L340.953 155.594C329.434 178.808 342.693 206.681 367.971 212.391L470.235 235.49L367.971 258.59C342.693 264.3 329.434 292.172 340.953 315.386L366.127 366.119L315.394 340.945C292.18 329.426 264.308 342.685 258.598 367.963L235.498 470.227L212.399 367.963C206.689 342.685 178.816 329.426 155.602 340.945L104.87 366.119L130.043 315.386C141.562 292.172 128.303 264.3 103.025 258.59L0.762001 235.49L103.025 212.391C128.303 206.681 141.562 178.808 130.043 155.594L104.87 104.862Z"
        fill="currentColor"
      />
    </svg>
  );
}
