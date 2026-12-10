// House palette — shared across bof1 / ret2libc / sqli / sha / idor / jwt / xss /
// dom / ssti / xxe (see ../../README.md). Insecure-deserialization semantic
// aliases keep the script's meanings inside house colors:
// live objects & code = mint, flat blobs / wire data = soft mint, the
// serialize/deserialize pipeline + format prefixes = amber, attacker edits,
// code hooks, gadgets and sinks = coral.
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
  // Insecure-deserialization semantic aliases (house palette values)
  obj: "#8CCB9A", // mint — a live object in RAM, class methods
  blob: "#B3D8C2", // soft mint — the serialized flat blob / bytes
  ser: "#D8BE73", // amber — serialize / deserialize stages, format prefixes
  hook: "#F0786E", // coral — code hooks, gadget sinks, attacker edits
  fix: "#8CCB9A", // mint — the remediation path
  input: "#F0786E", // coral (kit compatibility: attacker-supplied data)
  payload: "#F0786E", // coral (kit compatibility)
  code: "#B3D8C2", // soft mint (kit compatibility: code text)
  token: "#D8BE73", // amber (kit compatibility: important tokens)
  file: "#B3D8C2", // soft mint (kit compatibility)
  danger: "#F0786E", // coral (kit compatibility)
  safe: "#8CCB9A", // mint (kit compatibility)
  warn: "#F0786E", // coral (kit compatibility)
  valid: "#8CCB9A", // mint (kit compatibility)
  silver: "#9EA8A0", // muted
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
