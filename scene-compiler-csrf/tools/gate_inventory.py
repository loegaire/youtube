#!/usr/bin/env python3
"""Static gate inventory: gate()/reg()/counter()/typer() names per component class."""
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
src = HERE / "src/components"
classes = {}
cur = None
for f in sorted(src.glob("*.tsx")):
    for line in f.read_text().splitlines():
        m = re.match(r"export class (\w+) extends StageElement", line)
        if m:
            cur = m.group(1)
            classes[cur] = {"file": f.name, "gates": []}
            continue
        if cur:
            for m in re.finditer(r'(?:gate|counter|typer|reg)\(\s*[`"\']([^`"\']+)[`"\']', line):
                g = m.group(1)
                if g not in classes[cur]["gates"]:
                    classes[cur]["gates"].append(g)
for k in sorted(classes):
    print(f"{k:22s} {classes[k]['file']:14s} {', '.join(classes[k]['gates'])}")
