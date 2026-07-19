// CookieBanner — D&D-flavored privacy banner (design/project/final-ui.jsx:457-487).
// Fixed bottom-center floating card, NOT a Modal (no scrim).
// Title/copy/buttons are randomized at mount from 3 variant sets; after a
// choice a themed aftermath line shows, auto-dismissing in 4 s.

import { createSignal, onCleanup, Show, type JSX } from "solid-js";
import { FP } from "../../styles/tokens";
import { Button } from "../ui/Button";
import { ScrollIcon } from "../ui/icon/glyphs/scroll";
import styles from "./CookieBanner.module.scss";

type Variant = {
  title: string;
  copy: string;
  accept: string;
  decline: string;
};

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

type CookieBannerProps = {
  onChoice: (choice: "accepted" | "declined") => void;
  onDismiss: () => void;
};

export function CookieBanner(props: CookieBannerProps): JSX.Element {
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
    <div class={styles.banner}>
      <div class={styles.body}>
        <div class={styles.iconBox}>
          <ScrollIcon color={FP.primary} size="s24" />
        </div>
        <Show
          when={choice() === null}
          fallback={
            <div class={styles.aftermath}>
              <div class={styles.aftermathText}>{AFTERMATH[choice()!]}</div>
              <Button kind="ghost" small onClick={closeNow}>
                Close
              </Button>
            </div>
          }
        >
          <div class={styles.content}>
            <div class={styles.title}>{variant.title}</div>
            <div class={styles.copy}>{variant.copy}</div>
            <div class={styles.actions}>
              <Button kind="primary" onClick={() => choose("accepted")}>
                {variant.accept}
              </Button>
              <Button kind="secondary" onClick={() => choose("declined")}>
                {variant.decline}
              </Button>
              <div class={styles.spacer} />
              <span class={styles.hint}>Change later in Cookie settings</span>
            </div>
          </div>
        </Show>
      </div>
    </div>
  );
}
