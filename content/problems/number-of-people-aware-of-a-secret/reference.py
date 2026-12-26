class Solution:
    def peopleAwareOfSecret(self, n: int, delay: int, forget: int) -> int:
        mod = 10**9 + 7
        dp = [0] * (n + 1)
        dp[1] = 1
        share = 0
        for day in range(2, n + 1):
            if day - delay >= 1:
                share = (share + dp[day - delay]) % mod
            if day - forget >= 1:
                share = (share - dp[day - forget]) % mod
            dp[day] = share
        return sum(dp[n - forget + 1 :]) % mod


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args
    args = parse_call_args(raw_input, 3)
    n = Int(args[0], 2, 1_000)
    delay = Int(args[1], 1, n - 1)
    Int(args[2], delay + 1, n)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Calls, Mulberry32
    random = Mulberry32(seed)
    inputs = Calls([
        [2, 1, 2],
        [4, 1, 3],
        [6, 2, 4],
        [10, 2, 5],
        [50, 1, 50],
        [1000, 1, 1000],
        [1000, 2, 10],
    ])
    for n in (8, 25, 100, 400, 999):
        delay = Between(random, 1, max(1, n // 3))
        forget = Between(random, delay + 1, min(n, delay + n // 2 + 1))
        inputs.append(Call(n, delay, forget))
    return inputs
