import math


def build_spf(limit: int) -> list[int]:
    # TODO: создай spf = list(range(limit + 1)).
    # TODO: пройди по p от 2 до math.isqrt(limit); если spf[p] == p,
    #       обнови кратные m = p * p, p * p + p, ... (только если spf[m] == m).
    # TODO: верни spf.
    pass


def distinct_primes(x: int, spf: list[int]) -> list[int]:
    # TODO: пока x > 1, возьми p = spf[x], добавь p в ответ и раздели x на все вхождения p.
    # TODO: верни список уникальных простых.
    pass


class Solution:
    def sumDistinctPrimes(self, nums: list[int]) -> list[int]:
        spf = build_spf(max(nums))
        return [sum(distinct_primes(x, spf)) for x in nums]
