"""Shared Python 3.14 constraint helpers ported from backend/internal/sets/constraints.go."""

from __future__ import annotations

import ast
import functools
import math
import re
from collections import deque
from typing import Any

# Matches the exact JavaScript whitespace set used by backend/internal/answers.IsSpace.
_JS_SPACE_RE = re.compile(
    r"[\t\n\v\f\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]+"
)


class ConstraintError(Exception):
    """Raised when a problem input violates statement constraints."""


class InputError(Exception):
    """Raised when a call-mode input is not a valid Python argument list."""


def Need(ok: bool) -> None:
    """Raise ConstraintError when ok is false."""
    if not ok:
        raise ConstraintError("constraints")


@functools.lru_cache(maxsize=256)
def _compile_pattern(pattern: str) -> re.Pattern[str]:
    return re.compile(pattern)


def parse_call_args(raw_input: str, arity: int) -> list[Any]:
    """Parse a call-mode Python literal argument list and verify its arity."""
    try:
        value = ast.literal_eval(raw_input)
    except (SyntaxError, ValueError, TypeError, MemoryError, RecursionError) as exc:
        raise InputError("the input is not a list of the arguments") from exc
    if not isinstance(value, (list, tuple)) or len(value) != arity:
        raise InputError("the input is not a list of the arguments")
    return list(value)


def Int(value: Any, lo: int, hi: int) -> int:
    """Check that value is a whole number in [lo, hi]."""
    if isinstance(value, bool):
        raise ConstraintError("constraints")
    if isinstance(value, int):
        number = value
    elif isinstance(value, float):
        Need(math.isfinite(value) and value.is_integer())
        number = int(value)
    else:
        raise ConstraintError("constraints")
    Need(lo <= number <= hi)
    return number


def Ints(value: Any, min_len: int, max_len: int, lo: int, hi: int) -> list[int]:
    """Check that value is a list of min_len..max_len whole numbers in [lo, hi]."""
    Need(isinstance(value, (list, tuple)) and min_len <= len(value) <= max_len)
    return [Int(item, lo, hi) for item in value]


def Str(value: Any, pattern: str | re.Pattern[str]) -> str:
    """Check that value is a string that fully matches pattern."""
    Need(isinstance(value, str))
    compiled = _compile_pattern(pattern) if isinstance(pattern, str) else pattern
    Need(compiled.fullmatch(value) is not None)
    return value


def Pairs(value: Any, min_len: int, max_len: int, lo: int, hi: int) -> list[tuple[int, int]]:
    """Check a list of [a, b] integer pairs with values in [lo, hi]."""
    Need(isinstance(value, (list, tuple)) and min_len <= len(value) <= max_len)
    result: list[tuple[int, int]] = []
    for item in value:
        Need(isinstance(item, (list, tuple)) and len(item) == 2)
        result.append((Int(item[0], lo, hi), Int(item[1], lo, hi)))
    return result


def Grid(value: Any, max_rows: int, max_cols: int, lo: int, hi: int) -> list[list[int]]:
    """Check a rectangular grid of 1..max_rows rows and 1..max_cols columns in [lo, hi]."""
    Need(isinstance(value, (list, tuple)) and 1 <= len(value) <= max_rows)
    rows: list[list[int]] = []
    width = -1
    for item in value:
        row = Ints(item, 1, max_cols, lo, hi)
        if width < 0:
            width = len(row)
        else:
            Need(len(row) == width)
        rows.append(row)
    return rows


def EdgePairs(value: Any, count: int, lo: int, hi: int) -> list[tuple[int, int]]:
    """Check a list of count distinct-endpoint edges with vertices in [lo, hi]."""
    Need(isinstance(value, (list, tuple)) and len(value) == count)
    edges: list[tuple[int, int]] = []
    for item in value:
        pair = Ints(item, 2, 2, lo, hi)
        Need(pair[0] != pair[1])
        edges.append((pair[0], pair[1]))
    return edges


def CheckTree(n: int, edges: list[tuple[int, int]], base: int = 0) -> list[list[int]]:
    """Verify that n - 1 edges form a connected acyclic tree and return adjacency lists."""
    Need(n >= 1 and len(edges) == n - 1)
    adj: list[list[int]] = [[] for _ in range(n)]
    for u, v in edges:
        a, b = u - base, v - base
        Need(0 <= a < n and 0 <= b < n and a != b)
        adj[a].append(b)
        adj[b].append(a)
    parent = [-1] * n
    seen = [False] * n
    seen[0] = True
    queue = deque([0])
    visited = 0
    while queue:
        v = queue.popleft()
        visited += 1
        for u in adj[v]:
            if u != parent[v]:
                Need(not seen[u])
                seen[u] = True
                parent[u] = v
                queue.append(u)
    Need(visited == n)
    return adj


def CheckParentTree(parent: list[int], root: int = 0) -> None:
    """Verify that parent array defines a single rooted tree with parent[root] == -1."""
    n = len(parent)
    Need(0 <= root < n)
    children: list[list[int]] = [[] for _ in range(n)]
    for v, p in enumerate(parent):
        Need((v == root) == (p == -1))
        if p != -1:
            Need(0 <= p < n)
            children[p].append(v)
    stack = [root]
    visited = 0
    while stack:
        v = stack.pop()
        visited += 1
        stack.extend(children[v])
    Need(visited == n)


class Reader:
    """Reads stdin text as tokens separated by JavaScript whitespace."""

    def __init__(self, stdin: str) -> None:
        parts = _JS_SPACE_RE.split(stdin)
        self._tokens: list[str] = [part for part in parts if part]
        self._at: int = 0

    def Word(self, pattern: str | re.Pattern[str]) -> str:
        """Read the next token and verify it matches pattern."""
        Need(self._at < len(self._tokens))
        tok = self._tokens[self._at]
        self._at += 1
        return Str(tok, pattern)

    def _number(self, lo: int, hi: int, signed: bool) -> int:
        Need(self._at < len(self._tokens))
        tok = self._tokens[self._at]
        self._at += 1
        digits = tok[1:] if signed and tok.startswith("-") else tok
        Need(digits != "" and all("0" <= ch <= "9" for ch in digits))
        try:
            value = int(tok)
        except ValueError as exc:
            raise ConstraintError("constraints") from exc
        Need(lo <= value <= hi)
        return value

    def Int(self, lo: int, hi: int) -> int:
        """Read the next unsigned integer token in [lo, hi]."""
        return self._number(lo, hi, False)

    def Signed(self, lo: int, hi: int) -> int:
        """Read the next signed integer token in [lo, hi]."""
        return self._number(lo, hi, True)

    def End(self) -> None:
        """Verify that no unread tokens remain."""
        Need(self._at == len(self._tokens))
