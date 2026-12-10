// House palette — shared across bof1 / ret2libc / sqli / sha / idor / jwt / xss /
// dom / ssti / xxe (see ../../README.md). HTTP request smuggling semantic aliases
// keep the script's semantics inside house colors: front-end = mint, back-end =
// amber, Content-Length = amber, Transfer-Encoding = mint, smuggled/leftover
// bytes + attacker actions = coral, innocent-user traffic = soft mint.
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
  // smuggling semantic aliases (house palette values)
  fe: "#8CCB9A", // front-end parser
  be: "#D8BE73", // back-end parser
  cl: "#D8BE73", // Content-Length tokens
  te: "#8CCB9A", // Transfer-Encoding tokens
  smuggle: "#F0786E", // smuggled / leftover bytes, desync
  attacker: "#F0786E", // attacker actions
  user: "#B3D8C2", // innocent user traffic
  pipe: "#9EA8A0", // shared connection
  bytes: "#B3D8C2", // raw byte strips
  safe: "#8CCB9A", // verified / fixed
  warn: "#F0786E", // danger (kit compatibility)
  valid: "#8CCB9A", // OK (kit compatibility)
  silver: "#9EA8A0", // secondary figures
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
