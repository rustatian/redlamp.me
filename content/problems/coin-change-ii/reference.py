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


def generate_hidden(seed: int) -> list[str]:
    from gen import Call, Calls, Distinct, Mulberry32
    random = Mulberry32(seed)

    def max_ok(amount: int, coins: list[int]) -> bool:
        dp = [0] * (amount + 1)
        dp[0] = 1
        for c in coins:
            for s in range(c, amount + 1):
                dp[s] += dp[s - c]
                if dp[s] > 2_147_483_647:
                    return False
        return True

    inputs = Calls([
        [0, [7]],
        [3, [2]],
        [5, [1, 2, 5]],
        [10, [10]],
        [500, [3, 5, 7, 8, 9, 10, 11]],
        [5000, [5000, 2500, 1000]],
    ])
    for amount, k, lo in (
        (15, 3, 10),
        (40, 4, 25),
        (120, 5, 60),
        (400, 6, 150),
        (1000, 8, 400),
        (2500, 60, 1800),
    ):
        coins = Distinct(random, k, max(1, lo // 3), min(5000, lo * 2))
        while not max_ok(amount, coins):
            amount //= 2
        inputs.append(Call(amount, coins))
    return inputs
