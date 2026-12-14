"use client";

import { useEffect, useRef } from "react";

type Props = {
  calendar: number[];
  accent: string;
  label: string;
  sublabel?: string;
  playing?: boolean;
  activeBar?: number;
  activeStep?: number;
  level?: number;
  onScrub?: (seconds: number) => void;
  onTap?: () => void;
  secondsPerTurn?: number;
  idle?: boolean;
  ariaLabel: string;
};

const HOLE = 0.3;
const OUTER = 0.86;
const BARS_IN = 0.885;
const BARS_OUT = 1;

export function Vinyl({
  calendar,
  accent,
  label,
  sublabel,
  playing = false,
  activeBar = -1,
  activeStep = -1,
  level = 0,
  onScrub,
  onTap,
  secondsPerTurn = 1.8,
  idle = false,
  ariaLabel,
}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ calendar, accent, label, sublabel, playing, activeBar, activeStep, level });
  const spin = useRef({ angle: 0, velocity: 0, dragging: false, last: 0, arm: 0, travel: 0, downAt: 0 });
  const wake = useRef<() => void>(() => {});

  useEffect(() => {
    live.current = { calendar, accent, label, sublabel, playing, activeBar, activeStep, level };
    wake.current();
  }, [calendar, accent, label, sublabel, playing, activeBar, activeStep, level]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const family = getComputedStyle(el).fontFamily || "ui-monospace, monospace";
    let frame = 0;
    let last = performance.now();
    let running = false;
    let visible = true;

    const start = () => {
      if (running || !visible || document.hidden) return;
      running = true;
      last = performance.now();
      frame = requestAnimationFrame(draw);
    };
    wake.current = start;

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      el.width = Math.floor(el.clientWidth * dpr);
      el.height = Math.floor(el.clientHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const observer = new ResizeObserver(() => {
      resize();
      start();
    });
    observer.observe(el);
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    seen.observe(el);
    const onVisibility = () => {
      if (!document.hidden) start();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = live.current;
      const st = spin.current;
      if (!st.dragging) {
        const target = s.playing ? (Math.PI * 2) / secondsPerTurn : idle && !reduced ? 0.22 : 0;
        st.velocity += (target - st.velocity) * Math.min(1, dt * (s.playing ? 2.5 : 1.2));
        if (!reduced || s.playing) st.angle += st.velocity * dt;
      }

      const w = el.clientWidth;
      const h = el.clientHeight;
      ctx.clearRect(0, 0, w, h);
      const R = Math.min(h / 2, w / 2.5) * 0.96;
      const cx = Math.min(w / 2, R + (w - 2 * R) * 0.3);
      const cy = h / 2;
      const weeks = Math.max(1, Math.floor(s.calendar.length / 7));
      const max = Math.max(1, ...s.calendar);
      const weekTotals = Array.from({ length: weeks }, (_, i) =>
        s.calendar.slice(i * 7, i * 7 + 7).reduce((a, v) => a + Math.max(0, v), 0),
      );
      const weekMax = Math.max(1, ...weekTotals);
      const gap = ((OUTER - HOLE - 0.04) * R) / weeks;

      ctx.save();
      ctx.translate(cx, cy);

      for (let i = 0; i < weeks; i++) {
        const a0 = -Math.PI / 2 + (i / weeks) * Math.PI * 2 + 0.012;
        const a1 = -Math.PI / 2 + ((i + 1) / weeks) * Math.PI * 2 - 0.012;
        const v = weekTotals[i] / weekMax;
        const boost = i === s.activeBar ? 1 : 0;
        const len = (BARS_OUT - BARS_IN) * R * (0.12 + 0.88 * v) * (1 + s.level * 0.35 * (0.5 + v));
        ctx.beginPath();
        ctx.arc(0, 0, BARS_IN * R + len, a0, a1);
        ctx.arc(0, 0, BARS_IN * R, a1, a0, true);
        ctx.closePath();
        ctx.fillStyle = boost ? "#ffffff" : s.accent;
        ctx.globalAlpha = boost ? 1 : v === 0 ? 0.12 : 0.35 + 0.55 * v;
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.beginPath();
      ctx.arc(0, 0, OUTER * R, 0, Math.PI * 2);
      ctx.fillStyle = "#08070d";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#2b2540";
      ctx.stroke();

      ctx.rotate(st.angle);
      ctx.lineCap = "butt";
      for (let wk = 0; wk < weeks; wk++) {
        const r = (OUTER - 0.02) * R - gap * (wk + 0.5);
        for (let d = 0; d < 7; d++) {
          const v = s.calendar[wk * 7 + d];
          const a0 = -Math.PI / 2 + (d / 7) * Math.PI * 2 + 0.02;
          const a1 = -Math.PI / 2 + ((d + 1) / 7) * Math.PI * 2 - 0.02;
          const isNow = wk === s.activeBar && d === s.activeStep;
          ctx.beginPath();
          ctx.arc(0, 0, r, a0, a1);
          ctx.lineWidth = Math.max(1, gap * (isNow ? 0.95 : 0.7));
          if (isNow) {
            ctx.strokeStyle = "#ffffff";
            ctx.shadowColor = s.accent;
            ctx.shadowBlur = 14;
            ctx.globalAlpha = 1;
          } else if (v === undefined || v < 0) {
            ctx.strokeStyle = "#1a1726";
            ctx.globalAlpha = 1;
          } else if (v === 0) {
            ctx.strokeStyle = "#221d33";
            ctx.globalAlpha = 1;
          } else {
            ctx.strokeStyle = s.accent;
            ctx.globalAlpha = (wk === s.activeBar ? 0.55 : 0.25) + 0.75 * Math.sqrt(v / max);
          }
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
      }
      ctx.globalAlpha = 1;

      ctx.beginPath();
      ctx.arc(0, 0, HOLE * R, 0, Math.PI * 2);
      ctx.fillStyle = s.accent;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, HOLE * R * 0.82, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(15,13,24,0.35)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -HOLE * R * 0.95);
      ctx.lineTo(0, -HOLE * R * 0.7);
      ctx.strokeStyle = "rgba(15,13,24,0.6)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.rotate(-st.angle);

      const sheen = ctx.createConicGradient(-0.6, 0, 0);
      sheen.addColorStop(0, "rgba(255,255,255,0)");
      sheen.addColorStop(0.08, "rgba(255,255,255,0.09)");
      sheen.addColorStop(0.16, "rgba(255,255,255,0)");
      sheen.addColorStop(0.5, "rgba(255,255,255,0)");
      sheen.addColorStop(0.58, "rgba(255,255,255,0.06)");
      sheen.addColorStop(0.66, "rgba(255,255,255,0)");
      sheen.addColorStop(1, "rgba(255,255,255,0)");
      ctx.beginPath();
      ctx.arc(0, 0, OUTER * R, 0, Math.PI * 2);
      ctx.arc(0, 0, HOLE * R, 0, Math.PI * 2, true);
      ctx.fillStyle = sheen;
      ctx.fill();

      ctx.fillStyle = "#0f0d18";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const size = Math.max(10, R * 0.075);
      ctx.font = `700 ${size}px ${family}`;
      ctx.fillText(s.label, 0, -size * 0.95, HOLE * R * 1.7);
      if (s.sublabel) {
        ctx.font = `500 ${size * 0.72}px ${family}`;
        ctx.fillText(s.sublabel, 0, size * 0.95, HOLE * R * 1.7);
      }
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(2.5, R * 0.018), 0, Math.PI * 2);
      ctx.fillStyle = "#0f0d18";
      ctx.fill();
      ctx.restore();

      const engaged = s.activeBar >= 0;
      const ringR = engaged ? (OUTER - 0.02) * R - gap * (s.activeBar + 0.5) : R * 1.04;
      const theta = engaged ? -0.42 : 0.38;
      st.arm += ((engaged ? 1 : 0) - st.arm) * Math.min(1, dt * 5);
      const tipTargetX = cx + Math.cos(theta) * ringR;
      const tipTargetY = cy + Math.sin(theta) * ringR;
      const restX = cx + Math.cos(0.38) * R * 1.04;
      const restY = cy + Math.sin(0.38) * R * 1.04;
      const tipX = restX + (tipTargetX - restX) * st.arm;
      const tipY = restY + (tipTargetY - restY) * st.arm;
      const pivotX = cx + R * 1.16;
      const pivotY = cy - R * 0.72;
      if (pivotX + R * 0.1 < w) {
        const angle = Math.atan2(tipY - pivotY, tipX - pivotX);
        ctx.lineCap = "round";
        ctx.strokeStyle = "#cfc8e6";
        ctx.lineWidth = Math.max(2, R * 0.022);
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();
        ctx.save();
        ctx.translate(tipX, tipY);
        ctx.rotate(angle);
        ctx.fillStyle = "#e4def5";
        ctx.fillRect(-R * 0.03, -R * 0.035, R * 0.08, R * 0.07);
        ctx.restore();
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, R * 0.07, 0, Math.PI * 2);
        ctx.fillStyle = "#2b2540";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, R * 0.035, 0, Math.PI * 2);
        ctx.fillStyle = "#948cb3";
        ctx.fill();
      }

      const settled =
        !s.playing &&
        !st.dragging &&
        Math.abs(st.velocity) < 0.002 &&
        Math.abs(st.arm - (s.activeBar >= 0 ? 1 : 0)) < 0.002 &&
        (reduced || !idle);
      if (!visible || document.hidden || settled) {
        running = false;
        return;
      }
      frame = requestAnimationFrame(draw);
    };
    resize();
    start();
    return () => {
      cancelAnimationFrame(frame);
      running = false;
      observer.disconnect();
      seen.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [secondsPerTurn, idle]);

  const angleAt = (e: React.PointerEvent) => {
    const el = canvas.current!;
    const rect = el.getBoundingClientRect();
    const R = Math.min(rect.height / 2, rect.width / 2.5) * 0.96;
    const cx = Math.min(rect.width / 2, R + (rect.width - 2 * R) * 0.3);
    return Math.atan2(e.clientY - rect.top - rect.height / 2, e.clientX - rect.left - cx);
  };

  return (
    <canvas
      ref={canvas}
      role={onTap ? "button" : "img"}
      tabIndex={onTap ? 0 : undefined}
      aria-label={ariaLabel}
      onKeyDown={(e) => {
        if (onTap && e.key === "Enter") onTap();
      }}
      className="font-code block h-full w-full cursor-grab touch-none select-none active:cursor-grabbing"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        spin.current.dragging = true;
        spin.current.last = angleAt(e);
        spin.current.velocity = 0;
        spin.current.travel = 0;
        spin.current.downAt = performance.now();
        wake.current();
      }}
      onPointerMove={(e) => {
        const st = spin.current;
        if (!st.dragging) return;
        const a = angleAt(e);
        let delta = a - st.last;
        if (delta > Math.PI) delta -= Math.PI * 2;
        if (delta < -Math.PI) delta += Math.PI * 2;
        st.angle += delta;
        st.last = a;
        st.travel += Math.abs(delta);
        if (onScrub) onScrub((delta / (Math.PI * 2)) * secondsPerTurn * 4);
      }}
      onPointerUp={(e) => {
        e.currentTarget.releasePointerCapture(e.pointerId);
        spin.current.dragging = false;
        if (onTap && spin.current.travel < 0.05 && performance.now() - spin.current.downAt < 350) onTap();
      }}
      onPointerCancel={() => {
        spin.current.dragging = false;
      }}
    />
  );
}
