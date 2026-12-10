// House palette — shared across bof1 / ret2libc / sqli / sha / idor / jwt / xss /
// dom / ssti (see ../../README.md). XXE semantic aliases keep the script's
// semantics inside house colors: XML structure = mint, data / code / output =
// soft mint, important tokens (SYSTEM, DOCTYPE, entities) = amber, attacker
// input / file leaks / danger = coral.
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
  // XXE semantic aliases (house palette values)
  input: "#F0786E", // coral — attacker-supplied request / payload
  payload: "#F0786E", // coral — the XXE payload
  xml: "#8CCB9A", // mint — XML structure (tags, tree)
  code: "#B3D8C2", // soft mint — code text, terminal output
  token: "#D8BE73", // amber — important technical tokens (SYSTEM, DOCTYPE, &xxe;)
  file: "#B3D8C2", // soft mint — file contents / leaked bytes
  danger: "#F0786E", // coral — vulnerability / leak
  safe: "#8CCB9A", // mint — verified / fixed
  warn: "#F0786E", // coral — danger (kit compatibility)
  valid: "#8CCB9A", // mint — OK (kit compatibility)
  silver: "#9EA8A0", // muted — secondary figures
  header: "#F0786E", // coral (kit compatibility: traffic dot 1)
  sig: "#D8BE73", // amber (kit compatibility)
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
