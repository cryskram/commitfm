import { rng } from "./sound/score";

export const DEMO_CALENDAR: number[] = (() => {
  const r = rng(20261204);
  const out: number[] = [];
  for (let w = 0; w < 53; w++) {
    const season = 0.5 + 0.5 * Math.sin((w / 53) * Math.PI * 2.4 + 0.6);
    const burst = w > 34 && w < 44 ? 1.6 : 1;
    const slump = w > 15 && w < 19 ? 0.1 : 1;
    for (let d = 0; d < 7; d++) {
      const weekend = d === 0 || d === 6 ? 0.35 : 1;
      const p = season * weekend * slump;
      out.push(r() < p * 0.9 ? Math.round(r() * 9 * p * burst) : 0);
    }
  }
  return out;
})();
