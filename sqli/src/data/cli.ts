// Real captured sqlite3 CLI transcripts — the round-3 first-statement
// behavior proof. Captured via stdbuf against lab/gauntlet.db.

import round3Raw from "../../lab/sqlite-cli-round3.txt?raw";
import normalRaw from "../../lab/sqlite-cli-normal.txt?raw";
import round1Raw from "../../lab/sqlite-cli-round1.txt?raw";

function toLines(raw: string) {
  return raw.split("\n").filter((line) => line.trim().length > 0);
}

export const cliRound3Lines = toLines(round3Raw);
export const cliNormalLines = toLines(normalRaw);
export const cliRound1Lines = toLines(round1Raw);

export const cliProvenance = "LAB > sqlite3 gauntlet.db — captured local run";
