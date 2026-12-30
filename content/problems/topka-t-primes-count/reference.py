import math


class Solution:
    def countThreeDivisors(self, nums: list[int]) -> int:
        limit = math.isqrt(max(nums))
        is_prime = bytearray([1]) * (limit + 1)
        if limit >= 0:
            is_prime[0] = 0
        if limit >= 1:
            is_prime[1] = 0
        p = 2
        while p * p <= limit:
            if is_prime[p]:
                start = p * p
                is_prime[start : limit + 1 : p] = b"\x00" * ((limit - start) // p + 1)
            p += 1

        ans = 0
        for x in nums:
            r = math.isqrt(x)
            if r * r == x and is_prime[r]:
                ans += 1
        return ans


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 20_000, 1, 10**12)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    small_sq = [i * i for i in range(1, 50)]
    big_p = 999_983
    near_max = [big_p * big_p - 1, big_p * big_p, big_p * big_p + 1, 10**12, 10**12 - 1]
    mixed_sq = [Between(random, 2, 1_000_000) ** 2 for _ in range(10_000)]
    return Calls([
        [[1]],
        [[4]],
        [[10**12]],
        [small_sq],
        [near_max],
        [[999_979**2, 999_961**2, 999_959**2, 999_982**2, 999_981**2]],
        [List(random, 5000, 1, 10_000)],
        [mixed_sq],
        [[big_p * big_p] * 20_000],
        [mixed_sq + List(random, 10_000, 1, 10**12)],
    ])
