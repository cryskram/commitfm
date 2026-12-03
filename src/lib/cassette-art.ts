export function cassetteSvg(stripe: string, progress = 0.35) {
  const left = 24 + 40 * (1 - progress);
  const right = 24 + 40 * progress;
  const hub = (cx: number, pack: number) =>
    `<circle cx="${cx}" cy="165" r="${pack.toFixed(1)}" fill="#3b2a22"/><circle cx="${cx}" cy="165" r="19" fill="#eceef0"/><circle cx="${cx}" cy="165" r="7" fill="#2a2f3c"/>` +
    [0, 60, 120, 180, 240, 300]
      .map((d) => `<rect x="${cx - 3}" y="146" width="6" height="9" fill="#2a2f3c" transform="rotate(${d} ${cx} 165)"/>`)
      .join("");
  const screws = [
    [26, 26],
    [614, 26],
    [26, 374],
    [614, 374],
    [320, 372],
  ]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#11141b"/>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" width="640" height="400">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#353b4a"/><stop offset="1" stop-color="#1d212b"/></linearGradient>
<clipPath id="w"><rect x="170" y="128" width="300" height="74" rx="37"/></clipPath></defs>
<rect x="4" y="4" width="632" height="392" rx="22" fill="url(#s)" stroke="#0b0d12" stroke-width="3"/>${screws}
<rect x="40" y="32" width="560" height="254" rx="10" fill="#faf8f2"/>
<path d="M 64 92 H 576 M 64 118 H 576" stroke="#a9bde6" stroke-width="1.5"/>
<rect x="40" y="214" width="560" height="30" fill="${stripe}"/><rect x="40" y="250" width="560" height="8" fill="${stripe}" opacity="0.6"/>
<rect x="166" y="124" width="308" height="82" rx="41" fill="#faf8f2" stroke="#1b2440" stroke-opacity="0.25" stroke-width="2"/>
<rect x="170" y="128" width="300" height="74" rx="37" fill="#0d1017"/>
<g clip-path="url(#w)">${hub(240, left)}${hub(400, right)}</g>
<path d="M 150 396 L 176 312 H 464 L 490 396 Z" fill="#2b303d" stroke="#0b0d12" stroke-width="2"/>
<circle cx="214" cy="356" r="10" fill="#0b0d12"/><circle cx="426" cy="356" r="10" fill="#0b0d12"/>
</svg>`;
}

export function svgDataUri(svg: string) {
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}
