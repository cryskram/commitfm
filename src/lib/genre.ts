import type { AlbumStats } from "./types";

export type Preset = "synthwave" | "lofi" | "techno" | "house" | "chiptune" | "jazz" | "dnb" | "ambient" | "dreampop";

const BY_LANGUAGE: Record<string, { preset: Preset; label: string }> = {
  TypeScript: { preset: "synthwave", label: "Typed synthwave" },
  JavaScript: { preset: "synthwave", label: "Untyped synthwave" },
  Python: { preset: "lofi", label: "Lo-fi beats to import antigravity to" },
  "Jupyter Notebook": { preset: "lofi", label: "Out-of-order lo-fi" },
  Rust: { preset: "techno", label: "Borrow-checked techno" },
  Zig: { preset: "techno", label: "Comptime industrial" },
  Go: { preset: "house", label: "Minimal house, if err != nil" },
  PHP: { preset: "house", label: "UK garage (the PHP kind)" },
  C: { preset: "chiptune", label: "Segfault chiptune" },
  "C++": { preset: "chiptune", label: "Template metal chiptune" },
  Assembly: { preset: "chiptune", label: "Bare-metal 8-bit" },
  Lua: { preset: "chiptune", label: "Game-jam chiptune" },
  Haskell: { preset: "jazz", label: "Pure functional jazz" },
  Elixir: { preset: "jazz", label: "Fault-tolerant jazz" },
  Ruby: { preset: "jazz", label: "Bossa nova on Rails" },
  Java: { preset: "jazz", label: "Enterprise elevator jazz" },
  "C#": { preset: "jazz", label: "Corporate smooth jazz" },
  Kotlin: { preset: "dreampop", label: "Null-safe dream pop" },
  Swift: { preset: "dreampop", label: "Cupertino dream pop" },
  Dart: { preset: "dreampop", label: "Hot-reload dream pop" },
  HTML: { preset: "dreampop", label: "Bedroom pop with semantic tags" },
  CSS: { preset: "dreampop", label: "Centered-div dream pop" },
  Vue: { preset: "dreampop", label: "Reactive dream pop" },
  Svelte: { preset: "dreampop", label: "Compiled dream pop" },
  Shell: { preset: "dnb", label: "Pipe-and-bass" },
  PowerShell: { preset: "dnb", label: "Verb-Noun drum and bass" },
  Nix: { preset: "ambient", label: "Reproducible ambient" },
  "Emacs Lisp": { preset: "ambient", label: "Parenthetical ambient" },
  "Vim Script": { preset: "ambient", label: "Modal ambient" },
};

export function genreFor(stats: Pick<AlbumStats, "languages">) {
  const top = stats.languages[0]?.name;
  return (top && BY_LANGUAGE[top]) || { preset: "ambient" as Preset, label: "Field recordings of a quiet year" };
}
