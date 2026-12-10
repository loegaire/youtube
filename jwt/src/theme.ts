// House palette — shared across bof1 / ret2libc / sqli / sha / idor / jwt
// (see ../README.md). JWT semantic aliases keep the script's token color-code
// (header / payload / signature / valid / attacker) inside house colors:
// header=coral, payload=mint, signature=amber, valid=mint, danger=coral.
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
  // JWT semantic aliases (house palette values)
  header: "#F0786E", // coral — token header / attack surface
  payload: "#8CCB9A", // mint — claims data
  sig: "#D8BE73", // amber — signature / crypto tokens
  valid: "#8CCB9A", // mint — verified / OK
  warn: "#F0786E", // coral — danger / attacker
  gold: "#D8BE73", // amber — important lines
  silver: "#9EA8A0", // muted — secondary figures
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
