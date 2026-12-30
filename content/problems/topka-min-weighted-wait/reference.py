from functools import cmp_to_key


class Solution:
    def minWeightedCompletion(self, jobs: list[list[int]]) -> int:
        def cmp(a: list[int], b: list[int]) -> int:
            lhs = a[0] * b[1]
            rhs = b[0] * a[1]
            if lhs < rhs:
                return -1
            if lhs > rhs:
                return 1
            return 0

        t = 0
        ans = 0
        for d, w in sorted(jobs, key=cmp_to_key(cmp)):
            t += d
            ans += w * t
        return ans


def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    jobs = args[0]
    Need(isinstance(jobs, (list, tuple)) and 1 <= len(jobs) <= 100_000)
    for pair in jobs:
        Need(isinstance(pair, (list, tuple)) and len(pair) == 2)
        Int(pair[0], 1, 10_000)
        Int(pair[1], 1, 10_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    cases = [
        [[[1, 1]]],
        [[[2, 1], [3, 100]]],
        [[[1, 2], [2, 4], [3, 6]]],
        [[[10_000, 10_000], [10_000, 9999]]],
        [[[Between(random, 1, 20), Between(random, 1, 20)] for _ in range(50)]],
        [[[Between(random, 1, 10_000), Between(random, 1, 10_000)] for _ in range(1000)]],
        [[[10_000, 1] for _ in range(500)] + [[1, 10_000] for _ in range(500)]],
        [[[10_000, 10_000] for _ in range(10_000)]],
        [[[Between(random, 9990, 10_000), Between(random, 9990, 10_000)] for _ in range(50_000)]],
        [[[Between(random, 1, 10_000), Between(random, 1, 10_000)] for _ in range(100_000)]],
        [[[1 + (i % 97), 1 + ((i * 37) % 97)] for i in range(50_000)]],
        [[[i % 100 + 1, 100 - (i % 100)] for i in range(20_000)]],
    ]
    return Calls(cases)
