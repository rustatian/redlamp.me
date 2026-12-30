class Solution:
    def countPartitionsUpTo(self, dMax: int, mod: int) -> list[int]:
        dp = [0] * (dMax + 1)
        dp[0] = 1
        for k in range(1, dMax + 1):
            for s in range(k, dMax + 1):
                dp[s] = (dp[s] + dp[s - k]) % mod
        return dp


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 2)
    Int(args[0], 0, 1000)
    Int(args[1], 2, 1_000_000_009)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    return Calls([
        [1, 1_000_000_007],
        [6, 1_000_000_007],
        [10, 1_000_000_007],
        [20, 998_244_353],
        [30, 100],
        [50, 1_000_000_009],
        [100, Between(random, 1000, 1_000_000_007)],
        [200, 1_000_000_007],
        [500, 998_244_353],
        [700, 1_000_000_007],
    ])
