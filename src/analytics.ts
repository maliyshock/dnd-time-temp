// Consent-gated Google Analytics loader (spec §4.7.3). Without a measurement id
// configured at build time this is a complete no-op.

import type { Consent } from "./state/types";

const GA_ID = import.meta.env.VITE_GA_ID as string | undefined;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let loaded = false;

function ensureGtag(): void {
  if (loaded || !GA_ID) return;
  loaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer!.push(args);
  };
  window.gtag("js", new Date());
  window.gtag("consent", "default", { analytics_storage: "denied" });
  window.gtag("config", GA_ID, { anonymize_ip: true });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(script);
}

export function applyConsent(consent: Consent): void {
  if (!GA_ID || consent === null) return;
  ensureGtag();
  window.gtag?.("consent", "update", {
    analytics_storage: consent === "accepted" ? "granted" : "denied",
  });
}
