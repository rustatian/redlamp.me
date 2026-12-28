"""Custom zero-regex output checker for course-schedule-ii (any valid topological order)."""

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


def check(raw_input: str, expected: str, output: str) -> bool:
    """Verify that output is either [] (when impossible) or a valid topological course order."""
    parsed_in = _parse_literal(raw_input)
    parsed_want = _parse_literal(expected)
    parsed_got = _parse_literal(output)
    if not (
        isinstance(parsed_in, _ParseOk)
        and isinstance(parsed_want, _ParseOk)
        and isinstance(parsed_got, _ParseOk)
    ):
        return False

    args = parsed_in.value
    want = parsed_want.value
    got = parsed_got.value
    if not isinstance(args, (list, tuple)) or len(args) != 2:
        return False
    num_courses, prerequisites = args[0], args[1]
    if isinstance(num_courses, bool) or not isinstance(num_courses, int) or num_courses < 1:
        return False
    if not isinstance(prerequisites, (list, tuple)):
        return False
    if not isinstance(want, list) or not isinstance(got, list):
        return False

    if len(want) == 0:
        return len(got) == 0

    if len(got) != num_courses:
        return False

    pos: dict[int, int] = {}
    for idx, course in enumerate(got):
        if isinstance(course, bool) or not isinstance(course, int):
            return False
        if course < 0 or course >= num_courses or course in pos:
            return False
        pos[course] = idx

    for pair in prerequisites:
        if not isinstance(pair, (list, tuple)) or len(pair) != 2:
            return False
        course, prereq = pair[0], pair[1]
        if (
            isinstance(course, bool)
            or isinstance(prereq, bool)
            or not isinstance(course, int)
            or not isinstance(prereq, int)
        ):
            return False
        if course not in pos or prereq not in pos:
            return False
        if pos[prereq] >= pos[course]:
            return False

    return True
