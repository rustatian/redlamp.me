"""Custom output checker for ro26-1a (Садовник с Марса)."""

from __future__ import annotations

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
