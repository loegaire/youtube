// House palette — shared across bof1 / ret2libc / sqli / sha / idor / jwt / xss / dom
// (see ../README.md). DOM semantic aliases keep the script's semantics inside
// house colors: untrusted source data = amber (technical tokens), dangerous
// sinks / attacker = coral, safe sinks + verified = mint, code + output = soft
// mint, structure = mint.
export const C = {
  canvas: "#0A0D0B",
  panel: "#111713",
  raised: "#17201A",
  rule: "#26332B",
  mint: "#8CCB9A",
  mintSoft: "#B3D8C2",
  amber: "#D8BE73",
  coral: "#F0786E",
  ink: "#F1F3EE",
  muted: "#9EA8A0",
  dim: "#738078",
  // DOM semantic aliases (house palette values)
  source: "#D8BE73", // amber — untrusted input a script reads
  sink: "#F0786E", // coral — dangerous API / attacker / danger
  safe: "#8CCB9A", // mint — verified / OK / safe sink
  attack: "#F0786E", // coral — payload / attacker
  data: "#B3D8C2", // soft mint — code, output, neutral glyphs
  code: "#B3D8C2", // soft mint — code text
  structure: "#8CCB9A", // mint — structure, arrows, normal lines
  warn: "#F0786E", // coral — danger
  valid: "#8CCB9A", // mint — OK
  gold: "#D8BE73", // amber — important lines
  silver: "#9EA8A0", // muted — secondary figures
  header: "#F0786E", // coral (kit compatibility)
  payload: "#8CCB9A", // mint (kit compatibility)
  sig: "#D8BE73", // amber (kit compatibility)
  seal: "#D8BE73", // amber (kit compatibility)
} as const;

// Semantic roles (house convention, see idor)
export const ROLE = {
  structure: C.mint,
  data: C.mintSoft,
  important: C.amber,
  danger: C.coral,
  note: C.muted,
  text: C.ink,
} as const;

export const MONO =
  "JetBrainsMono Nerd Font, JetBrains Mono, IBM Plex Mono, monospace";
