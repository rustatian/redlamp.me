import math


def build_spf(limit: int) -> list[int]:
    spf = list(range(limit + 1))
    for p in range(2, math.isqrt(limit) + 1):
        if spf[p] == p:
            for m in range(p * p, limit + 1, p):
                if spf[m] == m:
                    spf[m] = p
    return spf


def distinct_primes(x: int, spf: list[int]) -> list[int]:
    primes: list[int] = []
    while x > 1:
        p = spf[x]
        primes.append(p)
        while x % p == 0:
            x //= p
    return primes


class Solution:
    def sumDistinctPrimes(self, nums: list[int]) -> list[int]:
        spf = build_spf(max(nums))
        return [sum(distinct_primes(x, spf)) for x in nums]


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 80_000, 1, 300_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Calls, List, Mulberry32

    random = Mulberry32(seed)
    return Calls([
        [[1]],
        [[2]],
        [[299_993]],
        [[1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 262_144]],
        [[2 * 3 * 5 * 7 * 11 * 13, 2 * 3 * 5 * 7 * 11 * 13 * 7, 299_999, 300_000]],
        [list(range(1, 500))],
        [List(random, 5000, 1, 10_000)],
        [List(random, 20_000, 1, 100_000)],
        [[300_000] * 80_000],
        [List(random, 80_000, 1, 300_000)],
    ])
