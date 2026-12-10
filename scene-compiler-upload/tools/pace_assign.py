#!/usr/bin/env python3
"""PACE reveal assignment: which gate LANDS in each beat, driven by the words.

Extracted from tools/pace_retile.py so the algorithm is testable on its own.

Rules, in priority order
------------------------
1. FOCUS-SYNC (binding): the words spoken inside a beat's window decide which
   gate lands there. Score = share of the beat's spoken material tokens that
   the gate's staged text carries.
2. Coverage (plan_audit): every staged element must appear at least once.
   When the block has fewer beats than elements, the surplus elements PAIR
   onto a beat (`pair_at`) — a panel and its key line arrive on one motion,
   which is still one idea for a 3-4 s beat.
3. One reveal per beat, no gate repeated inside a block.

`assign()` returns (reveal_at, pair_at).
"""
from __future__ import annotations

from typing import Callable

Gate = tuple[str, str]


def assign(
    n: int,
    els: list[str],
    gates: list[Gate],
    score: Callable[[str, str, int], float],
    *,
    quiz_first: Gate | None = None,
    quiz_beat: int = 0,
) -> tuple[dict[int, Gate], dict[int, Gate]]:
    """Return {beat: (el, gate)} plus the paired extra reveals per beat."""
    reveal: dict[int, Gate] = {}
    pair: dict[int, Gate] = {}
    used: set[Gate] = set()

    if quiz_first:
        reveal[quiz_beat] = quiz_first
        used.add(quiz_first)

    free = [k for k in range(n) if k not in reveal]
    # how many elements must share a beat (over-staged block)
    pair_seats = max(0, len(els) - len(free))

    # full score table: beat -> [(score, el, gate)] highest first
    table: dict[int, list[tuple[float, str, str]]] = {}
    for k in free:
        rows = [(score(e, g, k), e, g) for (e, g) in gates]
        rows.sort(key=lambda r: (-r[0], els.index(r[1]) if r[1] in els else 99,
                                 gates.index((r[1], r[2]))))
        table[k] = rows

    def best_for(el: str, k: int) -> tuple[float, str] | None:
        for (s, e, g) in table[k]:
            if e == el and (e, g) not in used:
                return s, g
        return None

    # ---- 1. coverage: each element takes the beat where it is spoken best,
    #         strongest score first, so nothing is starved by a weak tie.
    want: list[tuple[float, str, int, str]] = []
    for el in els:
        opts = []
        for k in free:
            b = best_for(el, k)
            if b and b[0] > 0:
                opts.append((b[0], el, k, b[1]))
        if opts:
            opts.sort(key=lambda z: (-z[0], z[2]))
            want.append(opts[0])
    want.sort(key=lambda z: -z[0])
    for (_s, el, k, g) in want:
        if (el, g) in used:
            continue
        if k not in reveal:
            reveal[k] = (el, g)
        elif k not in pair and pair_seats > 0:
            pair[k] = (el, g)
        else:
            continue
        used.add((el, g))

    # elements the narration never names: give them a free beat (or pair seat)
    for el in els:
        if any(v[0] == el for v in reveal.values()) or any(v[0] == el for v in pair.values()):
            continue
        g = next(((e, gg) for (e, gg) in gates if e == el and (e, gg) not in used), None)
        if g is None:
            continue
        k = next((kk for kk in free if kk not in reveal), None)
        if k is None and pair_seats > 0:
            k = next((kk for kk in free if kk not in pair), None)
            if k is not None:
                pair[k] = g
                used.add(g)
                continue
        if k is None:
            continue
        reveal[k] = g
        used.add(g)

    # ---- 2. beats still open: their own best still-free gate (progressive
    #         reveals — the next line/row of an element already on stage).
    for k in free:
        if k in reveal:
            continue
        pick = next(((e, g) for (s, e, g) in table[k]
                     if (e, g) not in used and s > 0), None)
        if pick is None:
            pick = next(((e, g) for (e, g) in gates if (e, g) not in used), None)
        if pick is None:
            pick = table[k][0][1:] if table[k] else (els[0], gates[0][1])
        reveal[k] = pick
        used.add(pick)

    return reveal, pair
