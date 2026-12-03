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

export const ACCENTS: Record<Preset, { accent: string; accentName: string }> = {
  synthwave: { accent: "#ff5fa2", accentName: "hot pink" },
  lofi: { accent: "#c6f36b", accentName: "lime" },
  techno: { accent: "#6be3ff", accentName: "cyan" },
  house: { accent: "#b9a1ff", accentName: "violet" },
  chiptune: { accent: "#ffb86b", accentName: "amber" },
  jazz: { accent: "#ff8f5c", accentName: "tangerine" },
  dnb: { accent: "#ff7a7a", accentName: "coral" },
  ambient: { accent: "#7fe8c4", accentName: "mint" },
  dreampop: { accent: "#f7a8ff", accentName: "orchid" },
};
