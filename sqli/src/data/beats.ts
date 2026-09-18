export type BeatKind =
  | "hook"
  | "lanes"
  | "crime"
  | "quote"
  | "tautology"
  | "gauntlet"
  | "round1"
  | "round2"
  | "round3"
  | "round45"
  | "blocklists"
  | "fix"
  | "moral"
  | "checklist"
  | "outro";

export type Beat = {
  id: string;
  chapter: string;
  title: string;
  duration: number;
  kind: BeatKind;
  captions: string[];
};

export const beats: Beat[] = [
  {
    id: "00-hook",
    chapter: "cold open",
    title: "A name that is not a name",
    duration: 34.07,
    kind: "hook",
    captions: [
      "login form",
      "no password typed",
      "the database said yes",
      "text became recipe",
    ],
  },
  {
    id: "01-lanes",
    chapter: "mental model",
    title: "Two lanes, one machine",
    duration: 38.87,
    kind: "lanes",
    captions: [
      "recipe lane — code",
      "ingredients lane — data",
      "a blind chef reads the recipe",
      "the lanes never touch",
    ],
  },
  {
    id: "02-crime",
    chapter: "crime scene",
    title: "One concatenation",
    duration: 37.27,
    kind: "crime",
    captions: [
      "the program glues your input",
      "into the recipe text",
      "no separate ingredients",
      "after the glue: one ribbon",
    ],
  },
  {
    id: "03-quote",
    chapter: "grammar",
    title: "The character that crosses",
    duration: 35.99,
    kind: "quote",
    captions: [
      "a single quote '",
      "closes the literal early",
      "everything after: recipe text",
      "you became a co-author",
    ],
  },
  {
    id: "04-tautology",
    chapter: "the classic",
    title: "' or 1=1 --",
    duration: 50.71,
    kind: "tautology",
    captions: [
      "username is empty",
      "or one equals one",
      "comment amputates the check",
      "every row returns",
      "login granted",
    ],
  },
  {
    id: "05-gauntlet",
    chapter: "the gauntlet",
    title: "Five honest doors",
    duration: 44.31,
    kind: "gauntlet",
    captions: [
      "picoCTF web gauntlet",
      "five rounds",
      "the filter tells the truth",
      "round 1 bans or",
    ],
  },
  {
    id: "06-round1",
    chapter: "round 1",
    title: "admin' --",
    duration: 33.11,
    kind: "round1",
    captions: [
      "admin' --",
      "close the string honestly",
      "comment out the password check",
      "door 1 opens",
    ],
  },
  {
    id: "07-round2",
    chapter: "round 2",
    title: "union and the trailing quote",
    duration: 52.31,
    kind: "round2",
    captions: [
      "-- is now contraband",
      "union staples a second query",
      "payload ends with a lone quote",
      "the program's glue closes it",
      "door 2 opens",
    ],
  },
  {
    id: "08-round3",
    chapter: "round 3",
    title: "the semicolon",
    duration: 57.43,
    kind: "round3",
    captions: [
      "one quote and a semicolon",
      "statement 1 ends here",
      "trailing text never executes",
      "the CLI shows both",
      "door 3 opens",
    ],
  },
  {
    id: "09-round45",
    chapter: "rounds 4–5",
    title: "admin is contraband: ad'||'min",
    duration: 48.63,
    kind: "round45",
    captions: [
      "admin is banned",
      "ad || min",
      "the filter never sees the word",
      "the engine reassembles it",
      "union banned — same payload passes",
      "doors 4 and 5 open",
    ],
  },
  {
    id: "10-blocklists",
    chapter: "why blocklists lose",
    title: "The language is bigger than the wall",
    duration: 30.39,
    kind: "blocklists",
    captions: [
      "a wall of banned words",
      "the language grows around it",
      "the filter guards the door",
      "the bug is upstream",
    ],
  },
  {
    id: "11-fix",
    chapter: "the fix",
    title: "Separate the lanes again",
    duration: 53.43,
    kind: "fix",
    captions: [
      "parameterized queries",
      "recipe keeps its slots",
      "input rides its own lane",
      "same payload — zero rows",
      "login refused",
    ],
  },
  {
    id: "12-moral",
    chapter: "moral",
    title: "The database followed the recipe",
    duration: 44.31,
    kind: "moral",
    captions: [
      "tautology → comment → union → semicolon → concat",
      "the database was never hacked",
      "it followed the recipe it was given",
      "the bug was letting the user write the recipe",
    ],
  },
  {
    id: "13-checklist",
    chapter: "audit",
    title: "Boring checklist",
    duration: 37.75,
    kind: "checklist",
    captions: [
      "find the glue",
      "probe with one quote '",
      "read the filter",
      "pick the bypass verb",
      "close the lane",
    ],
  },
  {
    id: "14-outro",
    chapter: "final rule",
    title: "Lanes, all the way down",
    duration: 4.47,
    kind: "outro",
    captions: [
      "code lane and data lane",
      "separated, all the way down",
      "see you in the next one, hackers",
    ],
  },
];
