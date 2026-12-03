const RAMP = " .:-=+*#%@";

export function asciiDisc(weeks: number[], cols: number, rows: number, vocabulary: string, tilt = 0.5, aspect = 0.55) {
  const vocab = vocabulary.replace(/\s+/g, " ") || "commit ";
  const max = Math.max(1, ...weeks);
  const hole = 0.34;
  const outer = 0.985;
  const out: string[] = [];
  for (let row = 0; row < rows; row++) {
    let line = "";
    for (let col = 0; col < cols; col++) {
      const x = (col + 0.5 - cols / 2) / (cols / 2);
      const y = ((row + 0.5 - rows / 2) / (rows / 2)) * ((rows / cols) / aspect / tilt);
      const r = Math.sqrt(x * x + y * y);
      if (r > outer || r < hole) {
        line += " ";
        continue;
      }
      const theta = (Math.atan2(y, x) + Math.PI * 2) % (Math.PI * 2);
      const ring = Math.min(weeks.length - 1, Math.floor(((outer - r) / (outer - hole)) * weeks.length));
      const v = weeks[ring] ?? 0;
      const around = Math.floor((theta / (Math.PI * 2)) * Math.max(24, r * 120));
      if (v <= 0) {
        line += RAMP[1 + ((ring + around) % 2)];
        continue;
      }
      const intensity = 0.3 + 0.7 * Math.sqrt(v / max);
      const glyph = vocab[(ring * 37 + around) % vocab.length];
      line += intensity > 0.55 && glyph !== " " ? glyph : RAMP[Math.min(9, 3 + Math.floor(intensity * 6))];
    }
    out.push(line);
  }
  return out;
}

export function sparkline(weeks: number[]) {
  const blocks = " ▁▂▃▄▅▆▇█";
  const max = Math.max(1, ...weeks);
  return weeks.map((v) => blocks[Math.min(8, Math.round((Math.max(0, v) / max) * 8))]).join("");
}
