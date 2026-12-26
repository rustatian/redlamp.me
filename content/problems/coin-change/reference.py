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


def generate_hidden(seed: int) -> list[str]:
    from gen import Call, Calls, Distinct, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        [[1], 0],
        [[2], 3],
        [[1, 3, 4], 6],
        [[2_147_483_647], 1],
        [[186, 419, 83, 408], 6249],
        [[2, 5, 10, 1], 27],
    ])
    for count, amount in ((3, 20), (5, 100), (8, 500), (10, 2000), (12, 10000), (4, 150)):
        coins = Distinct(random, count, 1, 300)
        inputs.append(Call(coins, amount))
    return inputs
