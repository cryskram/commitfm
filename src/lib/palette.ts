import type { Preset } from "./genre";

export type Stripe = { stripe: string; stripeName: string };

export const STRIPES: Record<Preset, Stripe> = {
  synthwave: { stripe: "#e8457c", stripeName: "hot pink" },
  lofi: { stripe: "#7fa37a", stripeName: "sage" },
  techno: { stripe: "#38b6d9", stripeName: "cyan" },
  house: { stripe: "#8c6bd6", stripeName: "violet" },
  chiptune: { stripe: "#f2c230", stripeName: "arcade yellow" },
  jazz: { stripe: "#c8553d", stripeName: "brick" },
  dnb: { stripe: "#f07f2e", stripeName: "orange" },
  ambient: { stripe: "#5fa8a0", stripeName: "sea green" },
  dreampop: { stripe: "#f29bb8", stripeName: "bubblegum" },
};
