MOD = 1_000_000_007


class Solution:
    def convolveGroupWeights(self, groups: list[list[int]]) -> list[int]:
        dp = [1]
        for opts in groups:
            nxt = [0] * (len(dp) + len(opts) - 1)
            for s, v in enumerate(dp):
                if v == 0:
                    continue
                for x, w in enumerate(opts):
                    if w:
                        nxt[s + x] = (nxt[s + x] + v * w) % MOD
            dp = nxt
        return dp


def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    groups = args[0]
    Need(isinstance(groups, (list, tuple)) and 1 <= len(groups) <= 200)
    mod = 1_000_000_007
    deg = 0
    for opts in groups:
        Need(isinstance(opts, (list, tuple)) and len(opts) >= 1)
        deg += len(opts) - 1
        for w in opts:
            Int(w, 0, mod - 1)
    Need(deg <= 400)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    mod = 1_000_000_007
    return Calls([
        [[[0]]],
        [[[1, 1], [1, 1], [1, 1], [1, 1]]],
        [[[0, 5], [0, 3], [2, 0]]],
        [[[1, 0, 1], [1, 0, 1], [1, 1]]],
        [[[1, 1]] * 20],
        [[[Between(random, 0, 100) for _ in range(5)] for _ in range(15)]],
        [[[Between(random, 0, mod - 1) for _ in range(10)] for _ in range(20)]],
        [[[1, 2, 3]] * 100],
        [[[Between(random, 0, mod - 1) for _ in range(41)] for _ in range(10)]],
        [[[mod - 1, mod - 1]] * 50],
    ])
