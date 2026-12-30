MOD = 10**9 + 7


class Solution:
    def countDistributions(self, n: int, mins: list[int]) -> int:
        k = len(mins)
        rem = n - sum(mins)
        if rem < 0:
            return 0
        total = rem + k - 1
        r = min(rem, k - 1)
        num = 1
        den = 1
        for i in range(1, r + 1):
            num = num * (total - r + i) % MOD
            den = den * i % MOD
        return num * pow(den, MOD - 2, MOD) % MOD


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    Int(args[0], 0, 200_000)
    Ints(args[1], 1, 100_000, 0, 200_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases = [
        [0, [0]],
        [0, [0, 0, 0, 0]],
        [10, [0, 0, 0]],
        [200_000, [0] * 100_000],
        [200_000, [2] * 100_000],
        [199_999, [2] * 100_000],
        [200_000, [200_000]],
        [100_000, [0, 100_000, 0]],
        [Between(random, 50, 200), List(random, 10, 0, 10)],
        [Between(random, 1000, 5000), List(random, 50, 0, 20)],
        [Between(random, 50_000, 150_000), List(random, 1000, 0, 50)],
        [100_000, [1] * 50_000],
    ]
    return Calls(cases)
