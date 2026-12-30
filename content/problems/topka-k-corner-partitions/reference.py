class Solution:
    def countKCornerCuts(self, dMax: int, k: int, mod: int) -> list[int]:
        dp = [0] * (dMax + 1)
        dp[0] = 1
        for _ in range(k):
            for part in range(1, dMax + 1):
                for s in range(part, dMax + 1):
                    dp[s] = (dp[s] + dp[s - part]) % mod
        return dp


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 3)
    Int(args[0], 0, 700)
    Int(args[1], 1, 10)
    Int(args[2], 2, 1_000_000_009)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    return Calls([
        [0, 4, 1_000_000_007],
        [4, 4, 1_000_000_007],
        [5, 2, 1_000_000_007],
        [10, 3, 998_244_353],
        [20, 4, 1000],
        [50, 6, 1_000_000_007],
        [100, 4, Between(random, 1000, 1_000_000_007)],
        [200, 4, 998_244_353],
        [300, 4, 1_000_000_007],
        [120, 10, 1_000_000_007],
    ])
