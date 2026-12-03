export function sparkline(weeks: number[]) {
  const blocks = " ▁▂▃▄▅▆▇█";
  const max = Math.max(1, ...weeks);
  return weeks.map((v) => blocks[Math.min(8, Math.round((Math.max(0, v) / max) * 8))]).join("");
}
