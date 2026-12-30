class Solution:
    def maxNonOverlapping(self, intervals: list[list[int]]) -> int:
        count = 0
        last_end = -1
        for l, r in sorted(intervals, key=lambda pair: pair[1]):
            if l >= last_end:
                count += 1
                last_end = r
        return count


def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    intervals = args[0]
    Need(isinstance(intervals, (list, tuple)) and 1 <= len(intervals) <= 100_000)
    for pair in intervals:
        Need(isinstance(pair, (list, tuple)) and len(pair) == 2)
        l = Int(pair[0], 0, 10**9 - 1)
        r = Int(pair[1], 1, 10**9)
        Need(l < r)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)

    def rand_int(n: int, hi: int) -> list[list[int]]:
        out: list[list[int]] = []
        for _ in range(n):
            l = Between(random, 0, hi - 1)
            r = Between(random, l + 1, hi)
            out.append([l, r])
        return out

    cases = [
        [[[0, 1]]],
        [[[0, 5], [5, 10], [10, 15]]],
        [[[0, 100], [1, 2], [2, 3], [3, 4]]],
        [[[1, 10], [1, 10], [1, 10]]],
        [[[i, i + 2] for i in range(10)]],
        [rand_int(50, 40)],
        [rand_int(1000, 10**9)],
        [[[i, i + 1] for i in range(50_000)]],
        [[[0, 10**9 - i] for i in range(50_000)]],
        [rand_int(100_000, 10**9)],
        [[[0, 100_000]] + [[i, i + 1] for i in range(50_000)]],
        [rand_int(20_000, 5000)],
    ]
    return Calls(cases)
