class Solution:
    def pruneParetoFrontier(self, pairs: list[list[int]], ub: int) -> list[list[int]]:
        out: list[list[int]] = []
        best_e = ub
        for c, e in sorted(pairs):
            if e < best_e:
                out.append([c, e])
                best_e = e
        return out


def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    pairs = args[0]
    Need(isinstance(pairs, (list, tuple)) and len(pairs) <= 40_000)
    for item in pairs:
        Need(isinstance(item, (list, tuple)) and len(item) == 2)
        Int(item[0], 0, 10**9)
        Int(item[1], 0, 10**9)
    Int(args[1], 0, 10**9 + 1)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    return Calls([
        [[], 10],
        [[[1, 5], [2, 5], [3, 5]], 5],
        [[[1, 1], [1, 1], [2, 1]], 10],
        [[[i, 100 - i] for i in range(100)], 50],
        [[[10, 10 - i] for i in range(11)], 10],
        [[[Between(random, 0, 100), Between(random, 0, 100)] for _ in range(500)], 80],
        [[[Between(random, 0, 10**9), Between(random, 0, 10**9)] for _ in range(10_000)], 500_000_000],
        [[[i, i] for i in range(10_000)], 10_000],
        [[[i, 10_000 - i] for i in range(10_000)], 10_001],
        [[[5, i] for i in range(5000)], 0],
    ])
