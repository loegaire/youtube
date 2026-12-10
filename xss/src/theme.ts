// House palette — shared across bof1 / ret2libc / sqli / sha / idor / jwt / xss
// (see ../README.md). XSS semantic aliases keep the script's color-code inside
// house colors: developer markup = mint, attacker payload = coral, crypto seal
// = amber, user data = soft mint.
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
  // XSS semantic aliases (house palette values)
  code: "#8CCB9A", // mint — developer markup / structure
  attack: "#F0786E", // coral — payload / attacker / danger
  seal: "#D8BE73", // amber — crypto, important tokens
  data: "#B3D8C2", // soft mint — user data / passive input
  safe: "#8CCB9A", // mint — verified / OK
  warn: "#F0786E", // coral — danger
  valid: "#8CCB9A", // mint — OK
  gold: "#D8BE73", // amber — important lines
  silver: "#9EA8A0", // muted — secondary figures
  header: "#F0786E", // coral (kit compatibility)
  payload: "#8CCB9A", // mint (kit compatibility)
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
