// Evidence data extracted from the local teaching-rebuild lab.
// Every terminal beat in the scenes is loaded from these captured artifacts,
// produced by `lab/run_lab.py` against `lab/gauntlet.db` (SQLite).

import evidenceJson from "../../lab/evidence.json?raw";

type Attempt = {
  round: number;
  attempt: string;
  username: string;
  password: string;
  filter: string[];
  verdict: string;
  blocked_words?: string[];
  final_query?: string;
  status?: string;
  driver_note?: string;
  rows?: string[][];
  login_success?: boolean;
  control?: string;
};

let parsed: Attempt[];
try {
  parsed = JSON.parse(evidenceJson) as Attempt[];
} catch (error) {
  // Fail fast at build time with regeneration guidance — the bundle is a
  // build artifact of lab/run_lab.py, so a malformed file must never render.
  throw new Error(
    `sqli evidence bundle is malformed — regenerate it with: python3 lab/run_lab.py (${error})`,
  );
}

export const attempts = parsed;

export function solutionOf(round: number): Attempt {
  const found = parsed.find(
    (a) => a.round === round && a.attempt === "solution",
  );
  if (!found) throw new Error(`No solution attempt for round ${round}`);
  return found;
}

export function normalOf(round: number): Attempt {
  const found = parsed.find((a) => a.round === round && a.attempt === "normal");
  if (!found) throw new Error(`No normal attempt for round ${round}`);
  return found;
}

export function controlAttempt(): Attempt {
  const found = parsed.find((a) => a.control);
  if (!found) throw new Error("No control attempt in evidence bundle");
  return found;
}

// Vulnerable source reconstruction used in the crime-scene scene.
export const vulnerablePhp = [
  "<?php",
  "// local teaching rebuild — the vulnerable pattern, verbatim",
  "$query = \"SELECT * FROM users WHERE username='$user' AND password='$pass'\";",
  "$rows  = $db->query($query);",
  "if (count($rows) > 0) {",
  "    $_SESSION['user'] = $rows[0]['username'];",
  "    header('Location: /welcome.php');",
  "}",
].join("\n");

export const vulnerablePhpLines = vulnerablePhp.split("\n");

// The one-line fix, shown in the fix scene with the control run.
export const fixedPhpLines = [
  "<?php",
  "// the fix: the recipe keeps its slots, input rides in a separate lane",
  '$query = "SELECT * FROM users WHERE username=? AND password=?";',
  "$stmt  = $db->prepare($query);",
  "$stmt->execute([$user, $pass]);",
  "$rows  = $stmt->fetchAll();",
];
