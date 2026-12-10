// House palette — shared across bof1 / ret2libc / sqli / sha / idor / jwt / xss /
// dom / ssti / xxe / deserialization / business-logic / prototype-pollution /
// command-injection / path-traversal (see ../../README.md).
// Race-condition semantic aliases map the script's meanings onto house colors:
// concurrent request lanes + the overlapping (dangerous) gap = coral, the app's
// own guard/read path + correct atomic fix = mint, limits, limits-overrun
// counters and unlockable tokens = amber, HTTP/2 frames + byte-level transport
// detail = soft mint.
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
  // Race-condition semantic aliases (house palette values)
  reqA: "#B3D8C2", // soft mint — Request A lane
  reqB: "#D8BE73", // amber — Request B lane
  shared: "#8CCB9A", // mint — the shared state box / guard
  gap: "#F0786E", // coral — the interleaving / TOCTOU gap
  read: "#B3D8C2", // soft mint — read state
  write: "#D8BE73", // amber — write state
  bug: "#F0786E", // coral — the race itself
  fix: "#8CCB9A", // mint — atomic transition, locks, constraints
  atom: "#8CCB9A", // mint — fused check+write block
  gate: "#D8BE73", // amber — rejection gate / limit check
  net: "#B3D8C2", // soft mint — packets, streams, frames
  jitter: "#F0786E", // coral — network jitter misses the window
  token: "#D8BE73", // amber — confirmation / reset tokens
  ledger: "#B3D8C2", // soft mint — balances, rows, authoritative state
  danger: "#F0786E",
  safe: "#8CCB9A",
  warn: "#F0786E",
  valid: "#8CCB9A",
  silver: "#9EA8A0",
  // kit compatibility keys (kit.tsx uses these names)
  header: "#F0786E", // traffic dot 1
  sig: "#D8BE73",
  source: "#F0786E",
  sink: "#F0786E",
  data: "#B3D8C2",
  code: "#B3D8C2",
  shell: "#D8BE73",
  os: "#8CCB9A",
  oob: "#F0786E",
  obj: "#8CCB9A",
  proto: "#D8BE73",
  injected: "#F0786E",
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
