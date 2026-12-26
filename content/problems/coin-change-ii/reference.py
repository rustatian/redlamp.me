class Solution:
    def change(self, amount: int, coins: list[int]) -> int:
        dp = [0] * (amount + 1)
        dp[0] = 1
        for c in coins:
            for s in range(c, amount + 1):
                dp[s] += dp[s - c]
        return dp[amount]


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 2)
    amount = Int(args[0], 0, 5_000)
    coins = Ints(args[1], 1, 300, 1, 5_000)
    Need(len(set(coins)) == len(coins))
    dp = [0] * (amount + 1)
    dp[0] = 1
    for c in coins:
        for s in range(c, amount + 1):
            dp[s] += dp[s - c]
            Need(dp[s] <= 2_147_483_647)
