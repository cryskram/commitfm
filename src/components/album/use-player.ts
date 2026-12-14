"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Score } from "@/lib/sound/score";
import type { Player } from "@/lib/sound/engine";

export type PlayerState = "idle" | "loading" | "playing" | "paused";

export function usePlayer(score: Score | null, onFirstPlay?: () => void) {
  const player = useRef<Player | null>(null);
  const engine = useRef<typeof import("@/lib/sound/engine") | null>(null);
  const loadedFor = useRef<Score | null>(null);
  const loading = useRef<{ score: Score; done: Promise<Player> } | null>(null);
  const ticket = useRef(0);
  const alive = useRef(true);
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
    alive.current = true;
    import("@/lib/sound/engine").then((m) => {
      if (alive.current) engine.current = m;
    });
    return () => {
      alive.current = false;
      player.current?.unload();
      loadedFor.current = null;
      loading.current = null;
    };
  }, []);

  useEffect(() => {
    ticket.current++;
    player.current?.pause();
  }, [score]);

  const [shownFor, setShownFor] = useState(score);
  if (shownFor !== score) {
    setShownFor(score);
    if (state === "playing" || state === "loading") setState("paused");
    setPosition({ bar: -1, step: -1 });
    setSeconds(0);
    setLevels([0, 0]);
  }

  const ensure = useCallback(async () => {
    if (!score) return null;
    if (loadedFor.current === score && player.current) return player.current;
    if (loading.current?.score === score) return loading.current.done;
    const done = (async () => {
      if (!player.current) {
        const { Player } = engine.current ?? (await import("@/lib/sound/engine"));
        player.current = new Player();
      }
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
      return player.current;
    })();
    loading.current = { score, done };
    try {
      return await done;
    } finally {
      if (loading.current?.done === done) loading.current = null;
    }
  }, [score]);

  const play = useCallback(
    async (from?: number) => {
      void engine.current?.unlockAudio();
      const mine = ++ticket.current;
      setState((s) => (s === "idle" ? "loading" : s));
      let p: Player | null = null;
      try {
        p = await ensure();
      } catch {
        if (mine === ticket.current) setState((s) => (s === "loading" ? "idle" : s));
        return;
      }
      if (!p || mine !== ticket.current || !alive.current) return;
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
    ticket.current++;
    player.current?.pause();
    setState("paused");
    setLevels([0, 0]);
  }, []);

  const stop = useCallback(() => {
    ticket.current++;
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

  const nudge = useCallback((delta: number) => {
    const p = player.current;
    if (!p) return;
    p.seek(Math.max(0, p.seconds + delta));
    setSeconds(p.seconds);
  }, []);

  return { state, position, seconds, levels, play, pause, stop, seek, nudge };
}
