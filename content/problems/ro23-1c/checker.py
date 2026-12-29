"""Custom output checker for ro23-1c (Паутина сплетней)."""

from __future__ import annotations

import math

from constraints import parse_int_token, split_tokens

_INT64_MIN = -(1 << 63)
_INT64_MAX = (1 << 63) - 1


class _TokenReader:
    def __init__(self, text: str) -> None:
        self._tokens = split_tokens(text)
        self._pos = 0

    def next_int(self) -> int | None:
        if self._pos >= len(self._tokens):
            return None
        tok = self._tokens[self._pos]
        self._pos += 1
        val = parse_int_token(tok, signed=True)
        if val is None or val < _INT64_MIN or val > _INT64_MAX:
            return None
        return val

    def done(self) -> bool:
        return self._pos == len(self._tokens)


def check(raw_input: str, expected: str, output: str) -> bool:
    """Validate student output for ro23-1c against input and official expected output."""
    reader_in = _TokenReader(raw_input)
    reader_want = _TokenReader(expected)
    reader_got = _TokenReader(output)

    n = reader_in.next_int()
    if n is None or n <= 0:
        return False
    a: list[int] = []
    for _ in range(n):
        val = reader_in.next_int()
        if val is None or val <= 0:
            return False
        a.append(val)
    s = reader_in.next_int()
    t = reader_in.next_int()
    if s is None or t is None or not (1 <= s <= n and 1 <= t <= n):
        return False
    if not reader_in.done():
        return False

    want_len = reader_want.next_int()
    if want_len is None:
        return False

    if want_len == -1:
        if not reader_want.done():
            return False
        got = reader_got.next_int()
        return got == -1 and reader_got.done()

    if want_len < 1 or want_len > n:
        return False
    for _ in range(want_len):
        if reader_want.next_int() is None:
            return False
    if not reader_want.done():
        return False

    got_len = reader_got.next_int()
    if got_len != want_len:
        return False

    path: list[int] = []
    seen: set[int] = set()
    for _ in range(got_len):
        v = reader_got.next_int()
        if v is None or not (1 <= v <= n) or v in seen:
            return False
        seen.add(v)
        path.append(v)

    if not reader_got.done():
        return False

    if path[0] != s or path[-1] != t:
        return False

    for i in range(got_len - 1):
        if math.gcd(a[path[i] - 1], a[path[i + 1] - 1]) < 2:
            return False

    return True
