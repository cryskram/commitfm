"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Score } from "@/lib/sound/score";
import type { Player } from "@/lib/sound/engine";

export type PlayerState = "idle" | "loading" | "playing" | "paused";

export function usePlayer(score: Score | null, onFirstPlay?: () => void) {
  const player = useRef<Player | null>(null);
  const engine = useRef<typeof import("@/lib/sound/engine") | null>(null);
  const loadedFor = useRef<Score | null>(null);
  const firstPlay = useRef(true);
  const [state, setState] = useState<PlayerState>("idle");
  const [position, setPosition] = useState({ bar: -1, step: -1 });
  const [seconds, setSeconds] = useState(0);
  const [levels, setLevels] = useState<[number, number]>([0, 0]);

  useEffect(() => {
    if (state !== "playing") return;
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      if (player.current && now - last > 80) {
        last = now;
        setSeconds(player.current.seconds);
        setLevels(player.current.levels());
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [state]);

  useEffect(() => {
    let alive = true;
    import("@/lib/sound/engine").then((m) => {
      if (alive) engine.current = m;
    });
    return () => {
      alive = false;
      player.current?.unload();
    };
  }, []);

  const ensure = useCallback(async () => {
    if (!score) return null;
    if (!player.current) {
      const { Player } = engine.current ?? (await import("@/lib/sound/engine"));
      player.current = new Player();
    }
    if (loadedFor.current !== score) {
      await player.current.load(score, {
        onStep: (bar, step) => setPosition({ bar, step }),
        onEnd: () => {
          player.current?.pause();
          player.current?.seek(0);
          setState("paused");
          setPosition({ bar: -1, step: -1 });
          setSeconds(0);
        },
      });
      loadedFor.current = score;
    }
    return player.current;
  }, [score]);

  const play = useCallback(
    async (from?: number) => {
      void engine.current?.unlockAudio();
      setState((s) => (s === "idle" ? "loading" : s));
      const p = await ensure();
      if (!p) return;
      p.play(from);
      setState("playing");
      if (firstPlay.current) {
        firstPlay.current = false;
        onFirstPlay?.();
      }
    },
    [ensure, onFirstPlay],
  );

  const pause = useCallback(() => {
    player.current?.pause();
    setState("paused");
    setLevels([0, 0]);
  }, []);

  const stop = useCallback(() => {
    player.current?.pause();
    player.current?.seek(0);
    setState((s) => (s === "idle" ? s : "paused"));
    setSeconds(0);
    setLevels([0, 0]);
    setPosition({ bar: -1, step: -1 });
  }, []);

  const seek = useCallback(
    async (to: number) => {
      if (state === "playing") {
        player.current?.seek(to);
        setSeconds(to);
      } else {
        await play(to);
      }
    },
    [play, state],
  );

  return { state, position, seconds, levels, play, pause, stop, seek };
}
