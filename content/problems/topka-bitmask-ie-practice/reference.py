import math


def count_not_divisible(n: int, divs: list[int]) -> int:
    m = len(divs)
    bad = 0
    for mask in range(1, 1 << m):
        cur_lcm = 1
        for i in range(m):
            if mask & (1 << i):
                cur_lcm = math.lcm(cur_lcm, divs[i])
                if cur_lcm > n:
                    break
        if cur_lcm <= n:
            term = n // cur_lcm
            if mask.bit_count() & 1:
                bad += term
            else:
                bad -= term
    return n - bad


class Solution:
    def countNotDivisible(self, n: int, divs: list[int]) -> int:
        return count_not_divisible(n, divs)


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    Int(args[0], 1, 10**15)
    divs = Ints(args[1], 1, 15, 2, 10**6)
    Need(len(set(divs)) == len(divs))


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Distinct, Mulberry32

    random = Mulberry32(seed)
    first_15_primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47]
    cases = [
        [10**15, [2]],
        [10**15, [2, 4, 6, 8, 12, 16, 18, 24]],
        [10**15, first_15_primes],
        [10**15, [999_983, 999_979, 999_961, 999_959, 999_953, 999_931, 999_917, 999_907, 999_883, 999_863, 999_853, 999_809, 999_773, 999_769, 999_763]],
        [1, [10**6]],
        [1000, [6, 10, 15]],
        [Between(random, 10**6, 10**9), Distinct(random, 8, 2, 100)],
        [Between(random, 10**9, 10**12), Distinct(random, 10, 2, 50)],
        [Between(random, 10**12, 10**15), Distinct(random, 12, 2, 200)],
        [10**15, [3, 5, 7, 9, 11, 13, 15]],
        [500, [2, 3, 5, 7, 11]],
        [Between(random, 10**4, 10**6), Distinct(random, 6, 2, 30)],
    ]
    return Calls(cases)
