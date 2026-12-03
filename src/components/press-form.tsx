"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LOGIN_PATTERN, SEASON } from "@/lib/season";

export function PressForm() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="flex w-[78%] flex-col items-center gap-[0.5em] text-[clamp(0.8rem,2.6vw,1.05rem)]"
      onSubmit={(e) => {
        e.preventDefault();
        const login = value.trim().replace(/^@/, "");
        if (!LOGIN_PATTERN.test(login)) {
          setError("That is not a GitHub username");
          return;
        }
        setPending(true);
        router.push(`/@${login.toLowerCase()}`);
      }}
    >
      <span className="condensed text-[0.85em] opacity-80">commitFM records, {SEASON}</span>
      <label className="flex w-full items-baseline border-b-2 border-ink pb-[0.15em]">
        <span className="display text-[1.3em]" aria-hidden>
          @
        </span>
        <span className="sr-only">GitHub username</span>
        <input
          className="field ml-[0.15em] font-display text-[1.3em] font-bold"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
          }}
          placeholder="username"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          inputMode="text"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "press-error" : undefined}
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="condensed mt-[0.2em] cursor-pointer rounded-full bg-ink px-[1.1em] py-[0.35em] text-[1em] text-paper disabled:opacity-60"
      >
        {pending ? "Pressing" : "Press record"}
      </button>
      <span id="press-error" role="status" className="min-h-[1.2em] text-[0.8em]">
        {error}
      </span>
    </form>
  );
}
