"""Custom zero-regex output checker for LC 1489 (order ignored within each group, groups cannot swap)."""

from __future__ import annotations

import ast
from typing import Any


class _ParseOk:
    __slots__ = ("value",)

    def __init__(self, value: Any) -> None:
        self.value = value


class _ParseError:
    __slots__ = ("message",)

    def __init__(self, message: str) -> None:
        self.message = message


def _parse_literal(text: str) -> _ParseOk | _ParseError:
    try:
        return _ParseOk(ast.literal_eval(text))
    except (SyntaxError, ValueError, TypeError, MemoryError, RecursionError) as exc:
        return _ParseError(str(exc))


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
    parsed_want = _parse_literal(expected)
    parsed_got = _parse_literal(output)
    if not (isinstance(parsed_want, _ParseOk) and isinstance(parsed_got, _ParseOk)):
        return False
    want = parsed_want.value
    got = parsed_got.value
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
