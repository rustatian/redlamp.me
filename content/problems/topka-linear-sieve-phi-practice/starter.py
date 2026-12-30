def build_phi(limit: int) -> list[int]:
    # TODO: задай phi = [0] * (limit + 1), phi[1] = 1 и список primes.
    # TODO: для i от 2 до limit: если phi[i] == 0, запиши phi[i] = i - 1 и добавь i в primes.
    # TODO: перебирай p из primes; при i * p > limit делай break.
    # TODO: если i % p == 0, запиши phi[i * p] = phi[i] * p и сделай break; иначе phi[i] * (p - 1).
    pass


class Solution:
    def coprimePairsUpTo(self, queries: list[int]) -> list[int]:
        limit = max(queries)
        phi = build_phi(limit)
        pref = [0] * (limit + 1)
        for i in range(1, limit + 1):
            pref[i] = pref[i - 1] + phi[i]
        return [pref[q] for q in queries]
