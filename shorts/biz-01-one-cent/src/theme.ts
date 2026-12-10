// House palette — shared across bof1 / ret2libc / sqli / sha / idor / jwt / xss /
// dom / ssti / xxe (see ../../README.md). Business-logic semantic aliases map the
// script's semantics onto house colors:
//   Trusted Flow stages / valid server state = mint
//   money + authoritative server values      = amber
//   tampered client input / the flaw         = coral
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
  // business-logic semantic aliases (house palette values)
  input: "#F0786E", // coral — tampered client-supplied data
  client: "#F0786E", // coral — the client side of the flow
  price: "#D8BE73", // amber — money, totals, counters
  flow: "#8CCB9A", // mint — Trusted Flow node that is live
  server: "#B3D8C2", // soft mint — server-side truth / DB
  commit: "#D8BE73", // amber — commit stage / state change
  danger: "#F0786E", // coral — the vulnerability
  safe: "#8CCB9A", // mint — fixed / verified
  note: "#9EA8A0", // muted — annotations
  // kit compatibility keys
  code: "#B3D8C2",
  token: "#D8BE73",
  valid: "#8CCB9A",
  warn: "#F0786E",
  silver: "#9EA8A0",
  header: "#F0786E",
  sig: "#D8BE73",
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
