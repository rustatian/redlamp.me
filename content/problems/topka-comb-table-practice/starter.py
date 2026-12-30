MOD = 10**9 + 7


def build_fact_tables(limit: int, mod: int) -> tuple[list[int], list[int]]:
    # TODO: заполни fact[0..limit] прямым циклом, затем inv_fact[limit] и обратный цикл.
    pass


def ncr(n: int, k: int, fact: list[int], inv_fact: list[int], mod: int) -> int:
    # TODO: проверь k < 0 or k > n и верни C(n, k) % mod.
    pass


class Solution:
    def sumCombinations(self, queries: list[list[int]]) -> int:
        max_n = max(q[0] for q in queries)
        fact, inv_fact = build_fact_tables(max_n, MOD)
        total = 0
        for n, k in queries:
            total = (total + ncr(n, k, fact, inv_fact, MOD)) % MOD
        return total
