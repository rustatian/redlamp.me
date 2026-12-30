class Solution:
    def filterMaximalIntervals(self, segs: list[list[int]]) -> list[list[int]]:
        out: list[list[int]] = []
        max_r = -1
        for l, r in sorted(segs, key=lambda s: (s[0], -s[1])):
            if r > max_r:
                out.append([l, r])
                max_r = r
        return out


def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    segs = args[0]
    Need(isinstance(segs, (list, tuple)) and len(segs) <= 40_000)
    for s in segs:
        Need(isinstance(s, (list, tuple)) and len(s) == 2)
        l = Int(s[0], 1, 10**9)
        Int(s[1], l, 10**9)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)

    def rand_segs(m: int) -> list[list[int]]:
        out = []
        for _ in range(m):
            l = Between(random, 1, 10**6)
            out.append([l, Between(random, l, 10**6)])
        return out

    return Calls([
        [[]],
        [[[5, 5], [5, 5], [5, 5]]],
        [[[1, 10**9], [2, 999_999], [1, 100], [500, 10**9]]],
        [[[i, 100 - i] for i in range(1, 50)]],
        [[[i, i + 10] for i in range(1, 5000)]],
        [[[1, i] for i in range(1, 5000)]],
        [[[i, 10_000] for i in range(1, 5000)]],
        [rand_segs(1000)],
        [rand_segs(10_000)],
        [[[1, 10], [1, 10], [2, 9], [1, 11], [11, 12], [11, 11]]],
    ])
