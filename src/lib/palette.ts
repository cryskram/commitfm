import type { Preset } from "./genre";

export type Inks = { ink: string; spot: string; inkName: string; spotName: string };

const PINK = { spot: "#ff48b0", spotName: "fluorescent pink" };
const YELLOW = { spot: "#ffe800", spotName: "yellow" };

export const INKS: Record<Preset, Inks> = {
  synthwave: { ink: "#3255a4", inkName: "medium blue", ...PINK },
  lofi: { ink: "#407060", inkName: "hunter green", ...PINK },
  techno: { ink: "#3d5588", inkName: "federal blue", ...YELLOW },
  house: { ink: "#765ba7", inkName: "purple", ...YELLOW },
  chiptune: { ink: "#00838a", inkName: "teal", ...PINK },
  jazz: { ink: "#a75154", inkName: "brick", ...YELLOW },
  dnb: { ink: "#914e72", inkName: "burgundy", ...YELLOW },
  ambient: { ink: "#5f8289", inkName: "smoky teal", ...PINK },
  dreampop: { ink: "#b8506e", inkName: "raspberry", ...YELLOW },
};
