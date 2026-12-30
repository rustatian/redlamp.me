import math


class Solution:
    def reduceToBase(self, nums: list[int]) -> list[list[int]]:
        ans: list[list[int]] = []
        for x in nums:
            steps = 0
            while x > 1:
                r = math.isqrt(x)
                if r * r != x:
                    break
                x = r
                steps += 1
            ans.append([x, steps])
        return ans


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 10_000, 1, 10**18)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    big_base = 999_999_937
    big_sq = big_base * big_base
    near_16 = [
        10**16 - 1,
        10**16,
        10**16 + 1,
        (10**8 - 1) ** 2 - 1,
        (10**8 - 1) ** 2,
        (10**8 - 1) ** 2 + 1,
        (10**9 - 1) ** 2 - 1,
        (10**9 - 1) ** 2,
        (10**9 - 1) ** 2 + 1,
        big_sq - 1,
        big_sq,
        big_sq + 1,
    ]
    powers = [2**32, 3**32, 5**16, 7**16, 2**16, 10**18, 10**18 - 1]
    mixed = [Between(random, 1, 10**18) for _ in range(500)]
    stress_sq = [(Between(random, 1, 10**9)) ** 2 for _ in range(5000)]
    stress_q4 = [(Between(random, 2, 31_622)) ** 4 for _ in range(5000)]
    cases = [
        [[1]],
        [[2, 3, 4, 5, 9, 16, 81, 256]],
        [near_16],
        [powers],
        [[(10**9) ** 2, (10**9 - 2) ** 2, 10**12, 10**12 - 1]],
        [[(10**4 + 1) ** 4, (10**4 + 1) ** 4 - 1, (10**4 + 1) ** 4 + 1]],
        [mixed],
        [stress_sq],
        [stress_q4],
        [near_16 + powers + mixed[:200]],
    ]
    return Calls(cases)
