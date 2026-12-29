"""Custom output checker for ro26-1a (Садовник с Марса)."""

from __future__ import annotations

from constraints import TokenReader


def _is_stable_grid(grid: list[list[int]]) -> bool:
    h = len(grid)
    w = len(grid[0])
    target = sum(grid[0])
    for r in range(1, h):
        if sum(grid[r]) != target:
            return False
    return all(sum(grid[r][c] for r in range(h)) == target for c in range(w))


def check(raw_input: str, expected: str, output: str) -> bool:
    """Validate student output for ro26-1a against input and official expected output."""
    reader_in = TokenReader(raw_input)
    reader_want = TokenReader(expected)
    reader_got = TokenReader(output)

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
