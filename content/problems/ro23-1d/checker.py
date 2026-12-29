"""Custom output checker for ro23-1d (Убедить начальника)."""

from __future__ import annotations

import math

from constraints import parse_int_token, split_tokens

_INT64_MIN = -(1 << 63)
_INT64_MAX = (1 << 63) - 1


class _TokenReader:
    def __init__(self, text: str) -> None:
        self._tokens = split_tokens(text)
        self._pos = 0

    def next(self) -> str | None:
        if self._pos >= len(self._tokens):
            return None
        tok = self._tokens[self._pos]
        self._pos += 1
        return tok

    def next_int(self) -> int | None:
        tok = self.next()
        if tok is None:
            return None
        val = parse_int_token(tok, signed=True)
        if val is None or val < _INT64_MIN or val > _INT64_MAX:
            return None
        return val

    def done(self) -> bool:
        return self._pos == len(self._tokens)


def _min_perimeter(n: int) -> int:
    h = math.isqrt(n)
    if h * h == n:
        return 4 * h
    if h * (h + 1) >= n:
        return 2 * (2 * h + 1)
    return 4 * (h + 1)


def _check_plan(n: int, h: int, w: int, rows: list[str]) -> bool:
    opt_p = _min_perimeter(n)
    if h <= 0 or w <= 0 or 2 * (h + w) != opt_p or h * w < n:
        return False
    if len(rows) != h:
        return False

    has_first_col = False
    has_last_col = False
    cells = 0
    for row in rows:
        if len(row) != w:
            return False
        if row[0] == "#":
            has_first_col = True
        if row[w - 1] == "#":
            has_last_col = True
        for ch in row:
            if ch == "#":
                cells += 1
            elif ch != ".":
                return False

    if cells != n:
        return False
    if "#" not in rows[0] or "#" not in rows[h - 1] or not has_first_col or not has_last_col:
        return False

    perim = 0
    for r in range(h):
        row = rows[r]
        for c in range(w):
            if row[c] != "#":
                continue
            if r == 0 or rows[r - 1][c] != "#":
                perim += 1
            if r == h - 1 or rows[r + 1][c] != "#":
                perim += 1
            if c == 0 or row[c - 1] != "#":
                perim += 1
            if c == w - 1 or row[c + 1] != "#":
                perim += 1
    return perim == opt_p


def check(raw_input: str, expected: str, output: str) -> bool:
    """Validate student output for ro23-1d against input and official expected output."""
    reader_in = _TokenReader(raw_input)
    reader_want = _TokenReader(expected)
    reader_got = _TokenReader(output)

    t = reader_in.next_int()
    u = reader_in.next_int()
    if t is None or t <= 0 or u not in (1, 2):
        return False

    if u == 2:
        mod = reader_in.next_int()
        if mod is None or mod <= 1:
            return False
        for _ in range(t):
            n = reader_in.next_int()
            if n is None or n <= 0:
                return False
            wp = reader_want.next_int()
            wc = reader_want.next_int()
            gp = reader_got.next_int()
            gc = reader_got.next_int()
            if wp is None or wc is None or gp is None or gc is None:
                return False
            if gp != wp or gc != wc:
                return False
        return reader_in.done() and reader_want.done() and reader_got.done()

    for _ in range(t):
        n = reader_in.next_int()
        if n is None or n <= 0:
            return False

        wh = reader_want.next_int()
        ww = reader_want.next_int()
        if wh is None or ww is None or wh <= 0 or ww <= 0:
            return False
        for _ in range(wh):
            if reader_want.next() is None:
                return False

        h = reader_got.next_int()
        w = reader_got.next_int()
        if h is None or w is None or h <= 0 or w <= 0:
            return False
        if 2 * (h + w) != _min_perimeter(n):
            return False
        rows: list[str] = []
        for _ in range(h):
            row = reader_got.next()
            if row is None:
                return False
            rows.append(row)
        if not _check_plan(n, h, w, rows):
            return False

    return reader_in.done() and reader_want.done() and reader_got.done()
