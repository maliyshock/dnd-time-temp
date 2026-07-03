// CookieBanner — D&D-flavored privacy banner (design/project/final-ui.jsx:457-487,
// spec §4.7.3). Fixed bottom-center floating card, NOT a Modal (no scrim).
// Title/copy/buttons are randomized at mount from 3 variant sets; after a
// choice a themed aftermath line shows, auto-dismissing in 4 s.

import { createSignal, onCleanup, Show, type JSX } from "solid-js";
import { FP } from "../../styles/tokens";
import { Button } from "../ui/Button";
import { Icon } from "../ui/icons";

interface Variant {
  title: string;
  copy: string;
  accept: string;
  decline: string;
}

const VARIANTS: Variant[] = [
  {
    title: "A wild cookie appears!",
    copy:
      "We use Google Analytics to learn how adventurers wander these halls — anonymous " +
      "page views, device & rough region only. Your worlds never leave your device; " +
      "no one is scrying on your campaigns.",
    accept: "Accept the pact",
    decline: "Banish it",
  },
  {
    title: "A scroll of cookies unfurls!",
    copy:
      "This scroll grants Google Analytics a humble divination: anonymous page views, " +
      "your device kind and a rough region — nothing more. Your worlds stay sealed in " +
      "your own vault and never leave your device.",
    accept: "Sign the scroll",
    decline: "Cast it out",
  },
  {
    title: "You meet a cookie mimic!",
    copy:
      "The mimic nibbles only anonymous crumbs for Google Analytics — page views, " +
      "device type and a rough region. Your worlds are bound to this device; " +
      "no campaign secrets ever travel beyond it.",
    accept: "Roll with it",
    decline: "Resist the charm",
  },
];

const AFTERMATH: Record<"accepted" | "declined", string> = {
  accepted: "The pact is sealed. May your rolls be ever nat 20.",
  declined: "The cookie is banished to the shadow realm.",
};

export function CookieBanner(props: {
  onChoice: (choice: "accepted" | "declined") => void;
  onDismiss: () => void;
}): JSX.Element {
  const variant = VARIANTS[Math.floor(Math.random() * VARIANTS.length)];
  const [choice, setChoice] = createSignal<"accepted" | "declined" | null>(null);

  let dismissTimer: number | undefined;
  const clearDismiss = () => {
    if (dismissTimer !== undefined) {
      clearTimeout(dismissTimer);
      dismissTimer = undefined;
    }
  };
  onCleanup(clearDismiss);

  const choose = (nextChoice: "accepted" | "declined") => {
    props.onChoice(nextChoice);
    setChoice(nextChoice);
    dismissTimer = window.setTimeout(() => props.onDismiss(), 4000);
  };
  const closeNow = () => {
    clearDismiss();
    props.onDismiss();
  };

  return (
    <div
      style={{
        position: "fixed",
        bottom: "24px",
        left: "50%",
        transform: "translateX(-50%)",
        "z-index": "900",
        width: "min(680px, calc(100vw - 32px))",
        background: FP.panel,
        "border-radius": "24px",
        "box-shadow": FP.shadowFloat,
        "font-family": FP.font,
        padding: "22px 26px",
        "box-sizing": "border-box",
        animation: "dialog-pop 0.18s ease",
      }}
    >
      <div style={{ display: "flex", gap: "16px" }}>
        <div
          style={{
            width: "48px",
            height: "48px",
            "border-radius": "16px",
            background: FP.chip,
            "flex-shrink": "0",
            display: "flex",
            "align-items": "center",
            "justify-content": "center",
          }}
        >
          <Icon kind="scroll" color={FP.primary} size={24} />
        </div>
        <Show
          when={choice() === null}
          fallback={
            <div style={{ flex: "1", display: "flex", "align-items": "center", gap: "10px" }}>
              <div style={{ flex: "1", "font-size": "14px", "font-weight": "600", color: FP.ink }}>
                {AFTERMATH[choice()!]}
              </div>
              <Button kind="ghost" small onClick={closeNow}>
                Close
              </Button>
            </div>
          }
        >
          <div style={{ flex: "1" }}>
            <div style={{ "font-size": "16.5px", "font-weight": "600", color: FP.ink }}>
              {variant.title}
            </div>
            <div style={{ "font-size": "13px", "line-height": "1.5", color: FP.sub, "margin-top": "6px" }}>
              {variant.copy}
            </div>
            <div style={{ display: "flex", gap: "10px", "margin-top": "14px", "align-items": "center" }}>
              <Button kind="primary" onClick={() => choose("accepted")}>
                {variant.accept}
              </Button>
              <Button kind="secondary" onClick={() => choose("declined")}>
                {variant.decline}
              </Button>
              <div style={{ flex: "1" }} />
              <span style={{ "font-size": "11.5px", color: FP.subSoft }}>
                Change later in Cookie settings
              </span>
            </div>
          </div>
        </Show>
      </div>
    </div>
  );
}
