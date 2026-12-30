MOD = 10**9 + 7


class Solution:
    def countBoundedWays(self, n: int, k: int, limit: int) -> int:
        if n > k * limit:
            return 0
        max_n = max(n + k - 1, k)
        fact = [1] * (max_n + 1)
        for i in range(1, max_n + 1):
            fact[i] = fact[i - 1] * i % MOD
        inv_fact = [1] * (max_n + 1)
        inv_fact[max_n] = pow(fact[max_n], MOD - 2, MOD)
        for i in range(max_n, 0, -1):
            inv_fact[i - 1] = inv_fact[i] * i % MOD

        def ncr(a: int, b: int) -> int:
            if b < 0 or b > a:
                return 0
            return fact[a] * inv_fact[b] % MOD * inv_fact[a - b] % MOD

        ans = 0
        step = limit + 1
        j = 0
        while j <= k and j * step <= n:
            rem = n - j * step
            ways = ncr(k, j) * ncr(rem + k - 1, k - 1) % MOD
            if j & 1:
                ans = (ans - ways) % MOD
            else:
                ans = (ans + ways) % MOD
            j += 1
        return ans


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 3)
    Int(args[0], 0, 200_000)
    Int(args[1], 1, 100_000)
    Int(args[2], 0, 200_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    cases = [
        [0, 1, 0],
        [0, 100_000, 200_000],
        [200_000, 1, 200_000],
        [200_000, 1, 199_999],
        [200_000, 100_000, 2],
        [200_000, 100_000, 3],
        [100_000, 100_000, 1],
        [50_000, 10_000, 10],
        [Between(random, 10, 50), Between(random, 3, 15), Between(random, 1, 10)],
        [Between(random, 100, 1000), Between(random, 10, 100), Between(random, 5, 50)],
        [Between(random, 10_000, 50_000), Between(random, 500, 5000), Between(random, 2, 20)],
        [1000, 200, 5],
    ]
    return Calls(cases)
