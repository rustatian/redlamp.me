MOD = 10**9 + 7


def build_fact_tables(limit: int, mod: int) -> tuple[list[int], list[int]]:
    fact = [1] * (limit + 1)
    for i in range(1, limit + 1):
        fact[i] = fact[i - 1] * i % mod
    inv_fact = [1] * (limit + 1)
    inv_fact[limit] = pow(fact[limit], mod - 2, mod)
    for i in range(limit, 0, -1):
        inv_fact[i - 1] = inv_fact[i] * i % mod
    return fact, inv_fact


def ncr(n: int, k: int, fact: list[int], inv_fact: list[int], mod: int) -> int:
    if k < 0 or k > n:
        return 0
    return fact[n] * inv_fact[k] % mod * inv_fact[n - k] % mod


class Solution:
    def sumCombinations(self, queries: list[list[int]]) -> int:
        max_n = max(q[0] for q in queries)
        fact, inv_fact = build_fact_tables(max_n, MOD)
        total = 0
        for n, k in queries:
            total = (total + ncr(n, k, fact, inv_fact, MOD)) % MOD
        return total


def validate(raw_input: str) -> None:
    from constraints import Int, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    queries = args[0]
    Need(isinstance(queries, (list, tuple)) and 1 <= len(queries) <= 5000)
    for pair in queries:
        Need(isinstance(pair, (list, tuple)) and len(pair) == 2)
        Int(pair[0], 0, 100_000)
        Int(pair[1], -5, 100_005)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    cases = [
        [[[0, 0]]],
        [[[1, 0], [1, 1], [1, -1], [1, 2]]],
        [[[10, k] for k in range(11)]],
        [[[100_000, 50_000], [100_000, 0], [100_000, 100_000], [100_000, 100_001], [100_000, -5]]],
        [[[100_000, 1], [100_000, 99_999], [99_999, 49_999]]],
        [[[Between(random, 0, 50), Between(random, -5, 55)] for _ in range(100)]],
        [[[Between(random, 0, 5000), Between(random, 0, 5000)] for _ in range(300)]],
        [[[1000, k] for k in range(0, 1001, 2)]],
        [[[Between(random, 50_000, 100_000), Between(random, 0, 100_000)] for _ in range(1000)]],
        [[[Between(random, 0, 100_000), Between(random, -5, 100_005)] for _ in range(2000)]],
        [[[100, 50] for _ in range(500)]],
        [[[Between(random, 1, 20), Between(random, 0, 20)] for _ in range(40)]],
    ]
    return Calls(cases)
