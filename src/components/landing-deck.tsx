"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LOGIN_PATTERN } from "@/lib/season";
import { Cassette } from "./deck/cassette";
import { Deck, Icons, Key } from "./deck/deck";
import { VuMeter } from "./deck/vu-meter";

export function LandingDeck() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [status, setStatus] = useState<"idle" | "bad" | "loading">("idle");
  const login = value.trim().replace(/^@/, "");

  const submit = () => {
    if (!LOGIN_PATTERN.test(login)) {
      setStatus("bad");
      return;
    }
    setStatus("loading");
    router.push(`/@${login.toLowerCase()}`);
  };

  const display =
    status === "bad"
      ? "Not a GitHub username"
      : status === "loading"
        ? `Loading @${login}`
        : login
          ? `Ready: @${login}`
          : "Insert tape";

  return (
    <form
      id="press"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <Deck
        cassette={
          <Cassette
            stripe="#e8457c"
            spinning={status === "loading"}
            progress={0.15}
            title="A blank cassette. Write a GitHub username on its label."
            label={
              <label className="flex w-full items-baseline gap-1 text-ink">
                <span className="hand text-[clamp(2rem,7.5vw,3.8rem)] leading-none" aria-hidden>
                  @
                </span>
                <span className="sr-only">GitHub username</span>
                <input
                  className="field hand text-[clamp(2rem,7.5vw,3.8rem)] leading-none"
                  value={value}
                  onChange={(e) => {
                    setValue(e.target.value);
                    setStatus("idle");
                  }}
                  placeholder="write a username"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  aria-invalid={status === "bad"}
                  aria-describedby="deck-display"
                />
              </label>
            }
          />
        }
        meters={
          <>
            <VuMeter level={status === "loading" ? 0.55 : 0.04} channel="L" />
            <VuMeter level={status === "loading" ? 0.5 : 0.04} channel="R" />
          </>
        }
        display={
          <div id="deck-display" role="status" className="led flex items-baseline justify-between gap-3 text-[1.05rem]">
            <span className="truncate">{display}</span>
            <span className="shrink-0 opacity-70">00:00</span>
          </div>
        }
        controls={
          <div className="flex gap-2">
            <Key label="Rewind" disabled>
              {Icons.rewind}
            </Key>
            <Key label="Play this tape" type="submit" form="press" wide pressed={status === "loading"}>
              {Icons.play}
              <span className="deck-type text-[0.8rem]">Play</span>
            </Key>
            <Key label="Fast forward" disabled>
              {Icons.forward}
            </Key>
          </div>
        }
      />
    </form>
  );
}
