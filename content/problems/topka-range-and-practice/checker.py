"""Custom output checker for topka-range-and-practice (exact 60-bit integer lists)."""

from __future__ import annotations

import ast


def _parse_int_list(raw: str) -> list[int] | None:
    try:
        value = ast.literal_eval(raw.strip())
    except (ValueError, SyntaxError, TypeError, OverflowError, MemoryError, RecursionError):
        return None
    if not isinstance(value, list):
        return None
    if not all(type(item) is int for item in value):
        return None
    return value


def check(raw_input: str, expected: str, output: str) -> bool:
    """Compare expected and output as exact Python lists of ints without binary64 rounding."""
    _ = raw_input
    want = _parse_int_list(expected)
    got = _parse_int_list(output)
    if want is None or got is None:
        return False
    return want == got
