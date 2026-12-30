def kadane_1d(vals: list[int]) -> int:
    cur = vals[0]
    best = vals[0]
    for x in vals[1:]:
        cur = x if x > cur + x else cur + x
        if cur > best:
            best = cur
    return best


class Solution:
    def maxSubmatrixSum(self, grid: list[list[int]]) -> int:
        h, w = len(grid), len(grid[0])
        ans = grid[0][0]
        for c1 in range(w):
            row_sum = [0] * h
            for c2 in range(c1, w):
                for r in range(h):
                    row_sum[r] += grid[r][c2]
                best = kadane_1d(row_sum)
                if best > ans:
                    ans = best
        return ans


def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    grid = args[0]
    Need(isinstance(grid, (list, tuple)) and 1 <= len(grid) <= 80)
    w = None
    for row in grid:
        Ints(row, 1, 80, -10_000, 10_000)
        if w is None:
            w = len(row)
        else:
            Need(len(row) == w)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    cases = [
        [[[-7]]],
        [[[-5, -2], [-3, -4]]],
        [[[10_000] * 10 for _ in range(10)]],
        [[[-10_000, 5, -10_000], [-10_000, 6, -10_000]]],
        [[[Between(random, -20, 20) for _ in range(15)] for _ in range(15)]],
        [[[Between(random, -10_000, -1) for _ in range(20)] for _ in range(20)]],
        [[[Between(random, -100, 100) for _ in range(80)]]],
        [[[Between(random, -100, 100)] for _ in range(80)]],
        [[[Between(random, -1000, 1000) for _ in range(40)] for _ in range(40)]],
        [[[Between(random, -10_000, 10_000) for _ in range(80)] for _ in range(80)]],
        [[[-10_000] * 80 for _ in range(80)]],
        [[[1 if (r + c) % 2 == 0 else -10 for c in range(30)] for r in range(30)]],
    ]
    return Calls(cases)
