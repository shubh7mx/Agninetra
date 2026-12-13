#!/usr/bin/env python3
"""Regenerate apps/web/src/lib/facility-states.ts from the backend facility registry.

The web app resolves a facility's state from this generated map, so map labels are
exact instead of being guessed from a bounding box or a substring match. Re-run this
whenever packages/agents/src/facility_registry.py changes.

Usage:
    python scripts/generate_facility_states.py          # rewrite the file
    python scripts/generate_facility_states.py --check  # exit 1 if the file is stale
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT))

from packages.agents.src.facility_registry import _FACILITY_TUPLES  # noqa: E402

OUTPUT = REPO_ROOT / "apps" / "web" / "src" / "lib" / "facility-states.ts"

HEADER = """/**
 * AUTO-GENERATED from packages/agents/src/facility_registry.py
 * Exact facility -> state ground truth so the map never guesses a state
 * from a bounding box or a substring match.
 *
 * Regenerate with: python scripts/generate_facility_states.py
 */

export const FACILITY_STATE_MAP: Record<string, string> = {"""

FOOTER = """};

export const FACILITY_STATES: string[] = Array.from(new Set(Object.values(FACILITY_STATE_MAP))).sort();
"""


def normalize_name(value: str) -> str:
    """Mirror normalizeName() in apps/web/src/lib/location-resolver.ts.

    Lowercase, replace every run of non [a-z0-9] characters with a single space,
    then trim and collapse. Must stay byte-identical to the TypeScript version or
    facility lookups silently miss.
    """
    return " ".join(re.sub(r"[^a-z0-9]+", " ", value.lower()).split())


def build() -> str:
    lines = [HEADER]
    seen: set[str] = set()
    skipped = 0
    for tup in _FACILITY_TUPLES:
        name, state = tup[1], tup[5]
        key = normalize_name(name)
        if not key:
            skipped += 1
            continue
        if key in seen:
            skipped += 1
            continue
        seen.add(key)
        # JSON-style quoting keeps the output valid TypeScript for any name.
        lines.append(f'  "{key}": "{state}",')
    lines.append(FOOTER)
    return "\n".join(lines)


def main() -> int:
    content = build()
    stale = not OUTPUT.exists() or OUTPUT.read_text(encoding="utf-8") != content

    if "--check" in sys.argv:
        if stale:
            print(f"STALE: {OUTPUT.relative_to(REPO_ROOT)} is out of date.")
            print("Run: python scripts/generate_facility_states.py")
            return 1
        print(f"OK: {OUTPUT.relative_to(REPO_ROOT)} matches the registry.")
        return 0

    if not stale:
        print(f"Unchanged: {OUTPUT.relative_to(REPO_ROOT)} already matches the registry.")
        return 0

    OUTPUT.write_text(content, encoding="utf-8")
    count = content.count('": "')
    print(f"Wrote {OUTPUT.relative_to(REPO_ROOT)} ({count} facilities).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
