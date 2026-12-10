// House palette — shared across bof1 / ret2libc / sqli / sha / idor / jwt / xss / dom
// (see ../../README.md). SSTI semantic aliases keep the script's semantics inside
// house colors: user input / payloads = coral, template engine + structure = mint,
// code + output = soft mint, important tokens ({{7*7}}, config chain, flag) =
// amber, sanitizer / filter / danger = coral.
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
  // SSTI semantic aliases (house palette values)
  input: "#F0786E", // coral — user input / payload being typed
  payload: "#F0786E", // coral — injection payload
  engine: "#8CCB9A", // mint — template engine / structure
  code: "#B3D8C2", // soft mint — code text, terminal output
  token: "#D8BE73", // amber — important technical tokens ({{7*7}}, config, flag)
  sanitize: "#F0786E", // coral — filter / sanitizer / stripped chars
  safe: "#8CCB9A", // mint — verified / OK
  warn: "#F0786E", // coral — danger
  valid: "#8CCB9A", // mint — OK
  silver: "#9EA8A0", // muted — secondary figures
  header: "#F0786E", // coral (kit compatibility)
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
