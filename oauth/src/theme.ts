// House palette — shared across bof1 / ret2libc / sqli / sha / idor / jwt / xss /
// dom / ssti / xxe / deserialization / business-logic (see ../../README.md).
// Prototype-pollution semantic aliases map the script's meanings onto house
// colors: live objects + the fix = mint, prototypes / shared master book =
// amber, attacker input + the injected level + gadget sinks = coral, code text
// = soft mint.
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
  // Prototype-pollution semantic aliases (house palette values)
  obj: "#8CCB9A", // mint — a plain live object / own keys
  proto: "#D8BE73", // amber — Prototype + Object.prototype (shared master book)
  injected: "#F0786E", // coral — the injected level, attacker writes
  source: "#F0786E", // coral — untrusted input (_proto_, constructor, query, hash)
  sink: "#F0786E", // coral — gadget sinks (script src, innerHTML, child_process)
  fix: "#8CCB9A", // mint — the remediation path
  data: "#B3D8C2", // soft mint — wire data / JSON text
  // OS command injection semantic aliases (house palette values)
  shell: "#D8BE73", // amber — the shell that parses metacharacters
  os: "#8CCB9A", // mint — the OS that executes
  oob: "#F0786E", // coral — out-of-band DNS / Collaborator
  // OAuth semantic aliases (house palette values)
  provider: "#D8BE73",   // amber — the authorization server
  client: "#8CCB9A",     // mint — the relying app
  token: "#D8BE73",      // amber — access / id tokens, codes
  valet: "#B3D8C2",      // soft mint — the valet-key permission
  flaw: "#F0786E",       // coral — redirect_uri / state / audience flaws
  attacker: "#F0786E",   // coral — the attacker's app or probe
  // kit compatibility keys
  input: "#F0786E",
  payload: "#F0786E",
  code: "#B3D8C2",
  file: "#B3D8C2",
  danger: "#F0786E",
  safe: "#8CCB9A",
  warn: "#F0786E",
  valid: "#8CCB9A",
  silver: "#9EA8A0",
  header: "#F0786E", // traffic dot 1
  sig: "#D8BE73",
  // scene-compiler continuity accent (carried element from the previous beat)
  highlight: "#FFD98E",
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
