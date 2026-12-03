"use client";

import { useEffect, useRef } from "react";

type Props = {
  calendar: number[];
  accent: string;
  vocabulary: string;
  label: string;
  sublabel?: string;
  playing?: boolean;
  activeBar?: number;
  level?: number;
  onScrub?: (seconds: number) => void;
  secondsPerTurn?: number;
  className?: string;
  ariaLabel: string;
};

const TILT = 0.5;
const HOLE = 0.34;
const OUTER = 0.985;
const RAMP = " .:-=+*#%@";

function hexToRgb(hex: string) {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

function mix(a: number[], b: number[], t: number) {
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;
}

export function AsciiVinyl({
  calendar,
  accent,
  vocabulary,
  label,
  sublabel,
  playing = false,
  activeBar = -1,
  level = 0,
  onScrub,
  secondsPerTurn = 1.8,
  className,
  ariaLabel,
}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ playing, activeBar, level, calendar, accent, vocabulary, label, sublabel });
  const spin = useRef({ angle: 0, velocity: 0, dragging: false, lastX: 0, lastY: 0 });

  useEffect(() => {
    live.current = { playing, activeBar, level, calendar, accent, vocabulary, label, sublabel };
  }, [playing, activeBar, level, calendar, accent, vocabulary, label, sublabel]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let last = performance.now();
    let cols = 0;
    let rows = 0;
    let cw = 0;
    let ch = 0;
    const family = getComputedStyle(el).fontFamily || "ui-monospace, monospace";
    const fontPx = () => (el.clientWidth < 520 ? 9 : el.clientWidth < 820 ? 11 : 12);

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      el.width = Math.floor(el.clientWidth * dpr);
      el.height = Math.floor(el.clientHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const size = fontPx();
      ctx.font = `600 ${size}px ${family}`;
      cw = ctx.measureText("M").width;
      ch = size * 1.18;
      cols = Math.floor(el.clientWidth / cw);
      rows = Math.floor(el.clientHeight / ch);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = live.current;
      const st = spin.current;
      if (!st.dragging) {
        const target = s.playing ? (Math.PI * 2) / secondsPerTurn : reduced ? 0 : 0.18;
        st.velocity += (target - st.velocity) * Math.min(1, dt * 3);
        st.angle += st.velocity * dt;
      }

      const w = el.clientWidth;
      const h = el.clientHeight;
      ctx.clearRect(0, 0, w, h);
      ctx.textBaseline = "top";

      const accentRgb = hexToRgb(s.accent);
      const dim = [38, 44, 62];
      const hot = [255, 246, 232];
      const levels = 7;
      const palette = Array.from({ length: levels }, (_, i) => {
        const t = i / (levels - 1);
        return t < 0.7 ? mix(dim, accentRgb, t / 0.7) : mix(accentRgb, hot, (t - 0.7) / 0.3);
      });

      const weeks = Math.max(1, Math.floor(s.calendar.length / 7));
      const max = Math.max(1, ...s.calendar);
      const cx = w / 2;
      const cy = h / 2;
      const R = Math.min(w / 2, h / 2 / TILT) * 0.97;
      const pulse = 1 + s.level * 0.5;
      const vocab = s.vocabulary.replace(/\s+/g, " ") || "commit ";
      const buckets: string[][] = Array.from({ length: levels + 2 }, () => []);

      for (let row = 0; row < rows; row++) {
        const lines = buckets.map(() => new Array<string>(cols).fill(" "));
        const y = (row + 0.5) * ch - cy;
        for (let col = 0; col < cols; col++) {
          const x = (col + 0.5) * cw - cx;
          const dx = x / R;
          const dy = y / (R * TILT);
          const r = Math.sqrt(dx * dx + dy * dy);
          if (r > OUTER || r < 0.04) continue;
          const screenAngle = Math.atan2(dy, dx);
          if (r < HOLE) {
            if (r > HOLE - 0.025) lines[levels + 1][col] = "·";
            continue;
          }
          let theta = (screenAngle - st.angle) % (Math.PI * 2);
          if (theta < 0) theta += Math.PI * 2;
          const ring = Math.min(weeks - 1, Math.floor(((OUTER - r) / (OUTER - HOLE)) * weeks));
          const day = Math.min(6, Math.floor((theta / (Math.PI * 2)) * 7));
          const v = s.calendar[ring * 7 + day];
          const sheen = Math.max(0, Math.cos(screenAngle * 2 - 0.9)) ** 6 * 0.35;
          const around = Math.floor((theta / (Math.PI * 2)) * Math.max(24, r * 150));
          const glyph = vocab[(ring * 37 + around) % vocab.length];
          if (v === undefined || v < 0) {
            lines[0][col] = (ring + around) % 3 === 0 ? "." : " ";
            continue;
          }
          let intensity = v === 0 ? 0.05 : 0.25 + 0.75 * Math.sqrt(v / max);
          if (ring === s.activeBar) intensity = 1.15;
          intensity = Math.min(1, intensity * (v > 0 ? pulse : 1) + sheen);
          const bucket = Math.min(levels - 1, Math.floor(intensity * (levels - 1) + 0.0001));
          lines[bucket][col] = v === 0 ? RAMP[1 + ((ring + around) % 3)] : glyph === " " ? RAMP[Math.min(9, 3 + bucket)] : glyph;
        }
        lines.forEach((line, i) => buckets[i].push(line.join("")));
      }

      for (let i = 0; i < levels; i++) {
        ctx.fillStyle = palette[i];
        buckets[i].forEach((line, row) => {
          if (line.trim()) ctx.fillText(line, 0, row * ch);
        });
      }
      ctx.fillStyle = "rgb(120 132 168)";
      buckets[levels + 1].forEach((line, row) => {
        if (line.trim()) ctx.fillText(line, 0, row * ch);
      });

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, TILT);
      ctx.beginPath();
      ctx.arc(0, 0, R * (HOLE - 0.04), 0, Math.PI * 2);
      ctx.restore();
      ctx.fillStyle = s.accent;
      ctx.globalAlpha = 0.14 + s.level * 0.25;
      ctx.fill();
      ctx.globalAlpha = 1;

      const size = fontPx();
      ctx.textAlign = "center";
      ctx.fillStyle = "rgb(233 238 250)";
      ctx.font = `700 ${Math.round(size * 1.35)}px ${family}`;
      ctx.fillText(s.label, cx, cy - size * 1.1);
      if (s.sublabel) {
        ctx.font = `500 ${size}px ${family}`;
        ctx.fillStyle = s.accent;
        ctx.fillText(s.sublabel, cx, cy + size * 0.55);
      }
      ctx.textAlign = "left";
      ctx.font = `600 ${size}px ${family}`;

      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [secondsPerTurn]);

  const angleAt = (e: React.PointerEvent) => {
    const rect = canvas.current!.getBoundingClientRect();
    return Math.atan2((e.clientY - rect.top - rect.height / 2) / TILT, e.clientX - rect.left - rect.width / 2);
  };

  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label={ariaLabel}
      className={`font-code block h-full w-full cursor-grab touch-none select-none active:cursor-grabbing ${className ?? ""}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        spin.current.dragging = true;
        spin.current.lastX = angleAt(e);
        spin.current.velocity = 0;
      }}
      onPointerMove={(e) => {
        const st = spin.current;
        if (!st.dragging) return;
        const a = angleAt(e);
        let delta = a - st.lastX;
        if (delta > Math.PI) delta -= Math.PI * 2;
        if (delta < -Math.PI) delta += Math.PI * 2;
        st.angle += delta;
        st.lastX = a;
        if (onScrub) onScrub((delta / (Math.PI * 2)) * secondsPerTurn * 4);
      }}
      onPointerUp={(e) => {
        e.currentTarget.releasePointerCapture(e.pointerId);
        spin.current.dragging = false;
      }}
    />
  );
}
