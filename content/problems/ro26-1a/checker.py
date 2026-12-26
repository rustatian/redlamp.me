"""Custom output checker for ro26-1a (Садовник с Марса)."""

from __future__ import annotations

import re

_JS_SPACE_RE = re.compile(
    r"[\t\n\v\f\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]+"
)


class _TokenReader:
    def __init__(self, text: str) -> None:
        self._tokens = [tok for tok in _JS_SPACE_RE.split(text) if tok]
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
        digits = tok[1:] if tok.startswith("-") else tok
        if not digits or not all("0" <= ch <= "9" for ch in digits):
            return None
        try:
            val = int(tok)
        except ValueError:
            return None
        if val < -(1 << 63) or val > (1 << 63) - 1:
            return None
        return val

    def done(self) -> bool:
        return self._pos == len(self._tokens)


def _is_stable_grid(grid: list[list[int]]) -> bool:
    h = len(grid)
    w = len(grid[0])
    target = sum(grid[0])
    for r in range(1, h):
        if sum(grid[r]) != target:
            return False
    for c in range(w):
        if sum(grid[r][c] for r in range(h)) != target:
            return False
    return True


def check(raw_input: str, expected: str, output: str) -> bool:
    """Validate student output for ro26-1a against input and official expected output."""
    reader_in = _TokenReader(raw_input)
    reader_want = _TokenReader(expected)
    reader_got = _TokenReader(output)

    q = reader_in.next_int()
    if q is None or q <= 0:
        return False
    for _ in range(q):
        h = reader_in.next_int()
        if h is None or h <= 0:
            return False
        w = reader_in.next_int()
        if w is None or w <= 0:
            return False
        grid: list[list[int]] = []
        for _ in range(h):
            row: list[int] = []
            for _ in range(w):
                val = reader_in.next_int()
                if val is None:
                    return False
                row.append(val)
            grid.append(row)

        want_verdict = reader_want.next()
        got_verdict = reader_got.next()
        if want_verdict is None or got_verdict is None:
            return False

        if want_verdict == "NO":
            if got_verdict != "NO":
                return False
        elif want_verdict == "YES":
            for _ in range(4):
                if reader_want.next_int() is None:
                    return False
            if got_verdict != "YES":
                return False
            x1 = reader_got.next_int()
            y1 = reader_got.next_int()
            x2 = reader_got.next_int()
            y2 = reader_got.next_int()
            if x1 is None or y1 is None or x2 is None or y2 is None:
                return False
            if not (1 <= x1 <= h and 1 <= x2 <= h and 1 <= y1 <= w and 1 <= y2 <= w):
                return False
            grid[x1 - 1][y1 - 1], grid[x2 - 1][y2 - 1] = (
                grid[x2 - 1][y2 - 1],
                grid[x1 - 1][y1 - 1],
            )
            if not _is_stable_grid(grid):
                return False
        else:
            return False

    return reader_in.done() and reader_want.done() and reader_got.done()
