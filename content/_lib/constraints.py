"""Shared zero-regex Python 3.14 constraint helpers ported from backend/internal/sets/constraints.go."""

from __future__ import annotations

import ast
import functools
import json
import math
from collections import deque
from typing import Any

LOWER = "abcdefghijklmnopqrstuvwxyz"
UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
LETTERS = LOWER + UPPER
DIGITS = "0123456789"
ALNUM = LETTERS + DIGITS
ASCII_PRINTABLE = "".join(chr(code) for code in range(0x20, 0x7F))
INT64_MIN = -(1 << 63)
INT64_MAX = (1 << 63) - 1


class ConstraintError(Exception):
    """Raised when a problem input violates statement constraints."""


class InputError(Exception):
    """Raised when a call-mode input is not a valid Python argument list."""


def Need(ok: bool) -> None:
    """Raise ConstraintError when ok is false."""
    if not ok:
        raise ConstraintError("constraints")


# Exact 25-character JavaScript whitespace set matching backend/internal/answers.IsSpace.
_JS_SPACES: frozenset[str] = frozenset(
    "\t\n\v\f\r \u00a0\u1680\u2028\u2029\u202f\u205f\u3000\ufeff"
    + "".join(chr(code) for code in range(0x2000, 0x200B))
)


def split_tokens(text: str) -> list[str]:
    """Split text on the exact JavaScript whitespace set matching answers.IsSpace."""
    if (
        text.isascii()
        and "\x1c" not in text
        and "\x1d" not in text
        and "\x1e" not in text
        and "\x1f" not in text
    ):
        return text.split()
    tokens: list[str] = []
    start = -1
    for i, ch in enumerate(text):
        if ch in _JS_SPACES:
            if start >= 0:
                tokens.append(text[start:i])
                start = -1
        elif start < 0:
            start = i
    if start >= 0:
        tokens.append(text[start:])
    return tokens


def parse_int_token(tok: str, *, signed: bool = True) -> int | None:
    """Parse an ASCII integer token, returning None when malformed."""
    digits = tok[1:] if signed and tok.startswith("-") else tok
    if not digits or not all("0" <= ch <= "9" for ch in digits):
        return None
    try:
        return int(tok)
    except ValueError:
        return None


@functools.lru_cache(maxsize=64)
def _charset(allowed: str) -> frozenset[str]:
    return frozenset(allowed)


def _reject_json_constant(token: str) -> Any:
    raise ValueError(token)


def parse_python_literal(raw_input: str) -> Any:
    """Parse a Python literal with a C-accelerated JSON fast path that preserves ast.literal_eval semantics."""
    if (
        "true" not in raw_input
        and "false" not in raw_input
        and "null" not in raw_input
        and "\\u" not in raw_input
        and "\\/" not in raw_input
        and not raw_input.lstrip(" \t").startswith(("\n", "\r"))
    ):
        try:
            return json.loads(raw_input, parse_constant=_reject_json_constant)
        except (ValueError, RecursionError):
            pass
    return ast.literal_eval(raw_input)


def parse_call_args(raw_input: str, arity: int) -> list[Any]:
    """Parse a call-mode Python literal argument list and verify its arity."""
    try:
        value = parse_python_literal(raw_input)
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


def Str(
    value: Any,
    allowed: str,
    min_len: int = 1,
    max_len: int | None = None,
) -> str:
    """Check that value is a string of length min_len..max_len using only characters in allowed."""
    Need(isinstance(value, str))
    length = len(value)
    Need(length >= min_len and (max_len is None or length <= max_len))
    valid_chars = _charset(allowed)
    Need(all(ch in valid_chars for ch in value))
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
        self._tokens: list[str] = split_tokens(stdin)
        self._at: int = 0

    def Word(
        self,
        allowed: str,
        min_len: int = 1,
        max_len: int | None = None,
    ) -> str:
        """Read the next token and verify its length and allowed characters."""
        Need(self._at < len(self._tokens))
        tok = self._tokens[self._at]
        self._at += 1
        return Str(tok, allowed, min_len, max_len)

    def _number(self, lo: int, hi: int, signed: bool) -> int:
        Need(self._at < len(self._tokens))
        tok = self._tokens[self._at]
        self._at += 1
        value = parse_int_token(tok, signed=signed)
        Need(value is not None and lo <= value <= hi)
        assert value is not None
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


class TokenReader:
    """Non-raising token reader for custom output checkers."""

    def __init__(self, text: str) -> None:
        self._tokens: list[str] = split_tokens(text)
        self._pos: int = 0

    def next(self) -> str | None:
        """Return the next whitespace-delimited token, or None at end of input."""
        if self._pos >= len(self._tokens):
            return None
        tok = self._tokens[self._pos]
        self._pos += 1
        return tok

    def next_int(self, lo: int = INT64_MIN, hi: int = INT64_MAX) -> int | None:
        """Return the next signed integer token in [lo, hi], or None if invalid."""
        tok = self.next()
        if tok is None:
            return None
        val = parse_int_token(tok, signed=True)
        if val is None or val < lo or val > hi:
            return None
        return val

    def done(self) -> bool:
        """Return True when all tokens have been consumed."""
        return self._pos == len(self._tokens)
