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
