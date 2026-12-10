// House palette — shared across bof1 / ret2libc / sqli / sha / idor / jwt / xss /
// dom / ssti / xxe / deserialization / business-logic / prototype-pollution /
// command-injection (see ../../README.md).
// Path-traversal semantic aliases map the script's meanings onto house colors:
// user input + traversal payloads = coral, the app's own path join + the fixed
// pipeline = mint, filesystem structure + OS paths + gates = amber, file data /
// bytes / canonical text = soft mint.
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
  // Path-traversal semantic aliases (house palette values)
  input: "#F0786E", // coral — user-controlled text
  hop: "#F0786E", // coral — ../ parent hops (the bug)
  app: "#8CCB9A", // mint — the app joining a base folder + a name
  root: "#D8BE73", // amber — filesystem root / directory structure
  file: "#B3D8C2", // soft mint — the file that comes back
  gate: "#D8BE73", // amber — filters, decoders, allowlist gates
  fix: "#8CCB9A", // mint — canonicalize / jail / the remediation path
  danger: "#F0786E",
  safe: "#8CCB9A",
  warn: "#F0786E",
  valid: "#8CCB9A",
  silver: "#9EA8A0",
  // kit compatibility keys
  source: "#F0786E",
  sink: "#F0786E",
  data: "#B3D8C2",
  code: "#B3D8C2",
  token: "#D8BE73",
  shell: "#D8BE73",
  os: "#8CCB9A",
  oob: "#F0786E",
  obj: "#8CCB9A",
  proto: "#D8BE73",
  injected: "#F0786E",
  header: "#F0786E", // traffic dot 1
  sig: "#D8BE73",
  payload: "#F0786E",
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
