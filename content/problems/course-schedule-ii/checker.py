"""Custom zero-regex output checker for course-schedule-ii (any valid topological order)."""

from __future__ import annotations

import ast
from typing import Any


def _parse_literal(text: str) -> tuple[bool, Any]:
    try:
        return True, ast.literal_eval(text)
    except Exception:
        return False, None


def check(raw_input: str, expected: str, output: str) -> bool:
    """Verify that output is either [] (when impossible) or a valid topological course order."""
    ok_in, args = _parse_literal(raw_input)
    ok_want, want = _parse_literal(expected)
    ok_got, got = _parse_literal(output)
    if not (ok_in and ok_want and ok_got):
        return False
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
