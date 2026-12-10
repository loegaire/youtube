// House palette — shared across every video (see ../../README.md). Web-cache
// semantic aliases keep the script's meanings inside house colors:
// cache/stored copies = amber, origin server + hits = mint, users = soft mint,
// attacker / poisoned copies / misses-with-danger = coral, keys = mint.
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
  // web-cache semantic aliases (house palette values)
  cache: "#D8BE73", // the cache / saved copies
  origin: "#8CCB9A", // origin server
  user: "#B3D8C2", // innocent users
  attacker: "#F0786E", // attacker actions
  key: "#8CCB9A", // cache key
  unkeyed: "#9EA8A0", // ignored request parts
  poison: "#F0786E", // poisoned response
  hit: "#8CCB9A", // cache hit
  miss: "#D8BE73", // cache miss
  safe: "#8CCB9A", // fixed / verified
  silver: "#9EA8A0", // secondary figures
  // kit compatibility
  warn: "#F0786E",
  valid: "#8CCB9A",
  header: "#F0786E",
  payload: "#8CCB9A",
  sig: "#D8BE73",
} as const;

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
