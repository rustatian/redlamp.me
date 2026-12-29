"""Custom zero-regex output checker for LC 1489 (order ignored within each group, groups cannot swap)."""

from __future__ import annotations

import ast
from typing import Any


def _parse_literal(text: str) -> tuple[bool, Any]:
    try:
        return True, ast.literal_eval(text)
    except (SyntaxError, ValueError, TypeError, MemoryError, RecursionError):
        return False, None


def _valid_index_list(value: Any) -> list[int] | None:
    if not isinstance(value, list):
        return None
    seen: set[int] = set()
    out: list[int] = []
    for item in value:
        if isinstance(item, bool) or not isinstance(item, int) or item < 0 or item in seen:
            return None
        seen.add(item)
        out.append(item)
    out.sort()
    return out


def check(_raw_input: str, expected: str, output: str) -> bool:
    """Verify output is [critical, pseudo_critical] matching expected sets ignoring inner order."""
    ok_want, want = _parse_literal(expected)
    ok_got, got = _parse_literal(output)
    if not (ok_want and ok_got):
        return False
    if not isinstance(want, list) or len(want) != 2:
        return False
    if not isinstance(got, list) or len(got) != 2:
        return False
    want_crit = _valid_index_list(want[0])
    want_pseudo = _valid_index_list(want[1])
    got_crit = _valid_index_list(got[0])
    got_pseudo = _valid_index_list(got[1])
    if want_crit is None or want_pseudo is None or got_crit is None or got_pseudo is None:
        return False
    return got_crit == want_crit and got_pseudo == want_pseudo
