class Solution:
    def rangeBitwiseAndQueries(self, queries: list[list[int]]) -> list[int]:
        ans: list[int] = []
        for l, r in queries:
            k = (l ^ r).bit_length()
            ans.append((l >> k) << k)
        return ans


def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    qs = args[0]
    Need(isinstance(qs, (list, tuple)) and 1 <= len(qs) <= 30_000)
    lim = 1 << 60
    for q in qs:
        Need(isinstance(q, (list, tuple)) and len(q) == 2)
        l = Int(q[0], 0, lim)
        Int(q[1], l, lim)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    hi = (1 << 60) - 1
    return Calls([
        [[[0, 0], [0, hi], [hi, hi]]],
        [[[5, 7], [1, 2], [8, 11], [16, 31]]],
        [[[1 << k, (1 << k) + 1] for k in range(60)]],
        [[[a, a + 100] for a in range(0, 10_000, 10)]],
        [[[l, l + Between(random, 0, 1000)] for l in [Between(random, 0, 10**9) for _ in range(5000)]]],
        [[[1 << 59, (1 << 60) - 1], [(1 << 59) - 1, 1 << 59]]],
        [[[l, (1 << 60)] for l in [0, 1, 1 << 59, 1 << 60]]],
        [[[Between(random, 0, 10**6), Between(random, 10**6, 10**9)] for _ in range(4000)]],
        [[[0, 1 << 60]] * 2000],
        [[[i, i + 1] for i in range(10_000)]],
    ])
