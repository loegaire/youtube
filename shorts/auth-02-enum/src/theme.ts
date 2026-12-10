// House palette — shared across bof1 / ret2libc / sqli / sha / idor / jwt /
// xss / dom / ssti / xxe (see ../../README.md). AUTHENTICATION semantic
// aliases keep the script's own colour language inside the house palette:
//   the Auth Journey flow  = mint (structure)
//   credentials / tokens   = amber (important technical tokens)
//   attacker action / flaws = coral (danger)
//   session + verified fix = mint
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
  // AUTHENTICATION semantic aliases (house palette values)
  stage: "#8CCB9A", // mint — Auth Journey nodes
  flow: "#8CCB9A", // mint — the main login arrow
  cred: "#D8BE73", // amber — username / password / hash
  session: "#B3D8C2", // soft mint — cookies, tokens, sessions
  token: "#D8BE73", // amber — reset tokens, PINs, codes
  attacker: "#F0786E", // coral — attacker request / bypass
  bypass: "#F0786E", // coral — the side door being taken
  leak: "#F0786E", // coral — leaked / poisoned value
  fix: "#8CCB9A", // mint — the hardened path
  code: "#B3D8C2", // soft mint — code text
  danger: "#F0786E", // coral — vulnerability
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

export const SERIES = "AUTHENTICATION EXPLAINED";
