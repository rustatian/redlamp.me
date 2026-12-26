class Solution:
    def coinChange(self, coins: list[int], amount: int) -> int:
        inf = amount + 1
        dp = [inf] * (amount + 1)
        dp[0] = 0
        for s in range(1, amount + 1):
            for c in coins:
                if c <= s and dp[s - c] + 1 < dp[s]:
                    dp[s] = dp[s - c] + 1
        return dp[amount] if dp[amount] < inf else -1


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args
    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 12, 1, 2_147_483_647)
    Int(args[1], 0, 10_000)
