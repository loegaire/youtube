#!/usr/bin/env python3
"""Write a slice of src/project.ts (scenes start..end, 1-based, inclusive)."""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
full = (ROOT / "out/project.full.ts").read_text().splitlines()
imports = [l for l in full if l.startswith("import s")]
names = [re.match(r"import (s\d+)", l).group(1) for l in imports]
start, end = int(sys.argv[1]), int(sys.argv[2])
sl = imports[start - 1:end]
sel = names[start - 1:end]
out = ("// TEMP slice project written by tools/slice_project.py\n"
       'import { makeProject } from "@motion-canvas/core";\n'
       + "\n".join(sl) + "\n\n"
       "export default makeProject({\n"
       f"  scenes: [{', '.join(sel)}],\n"
       '  audio: "narration-real.wav",\n'
       "});\n")
(ROOT / "src/project.ts").write_text(out)
print(f"slice {start}-{end}: {len(sel)} scenes")
