#!/usr/bin/env node
// RETIRED: this script used to rewrite src/project.ts (and the shared dist/)
// for every block, which is exactly what clobbered the project (a crash or a
// concurrent run left a one-block stub behind, and later blocks were served
// from whatever was on the fixed port). It is now a thin shim over
// tools/iso_precheck.mjs, which builds each block in its own /tmp tree and
// touches neither src/project.ts nor dist/.
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const bi = process.argv[2] || '1';
const r = spawnSync(process.execPath, [path.join(root, 'tools/iso_precheck.mjs'), '--block', bi],
  { cwd: root, stdio: 'inherit' });
process.exit(r.status ?? 1);
