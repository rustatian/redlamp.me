class Solution:
    def productExceptSelf(self, nums: list[int]) -> list[int]:
        n = len(nums)
        ans = [1] * n
        left = 1  # произведение чисел слева от места i
        for i in range(n):
            ans[i] = left
            left *= nums[i]
        right = 1  # произведение чисел справа от места i
        for i in range(n - 1, -1, -1):
            ans[i] *= right
            right *= nums[i]
        return ans


def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    nums = Ints(args[0], 2, 100_000, -30, 30)
    lo, hi = -2_147_483_648, 2_147_483_647
    ans = [0] * len(nums)
    left = 1
    for i, x in enumerate(nums):
        ans[i] = left
        left *= x
        Need(lo <= left <= hi)
    right = 1
    for i in range(len(nums) - 1, -1, -1):
        ans[i] *= right
        right *= nums[i]
        Need(lo <= ans[i] <= hi and lo <= right <= hi)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, From, List, Mulberry32

    random = Mulberry32(seed)

    # Return n values of 1 or -1 and place each element of big at a distinct random index.
    def signs(n: int, big: list[int]) -> list[int]:
        a = [2 * Between(random, 0, 1) - 1 for _ in range(n)]
        places = list(range(n))
        for i, x in enumerate(big):
            j = Between(random, i, n - 1)
            places[i], places[j] = places[j], places[i]
            a[places[i]] = x
        return a

    def make_medium(_: int) -> list[object]:
        n = Between(random, 2, 60)
        return [signs(n, List(random, Between(random, 0, min(n, 6)), -30, 30))]

    # Keep the product of absolute values of nonzero elements at most 2^31 - 1 so all prefixes, suffixes, and answers fit in 32 bits.
    cases: list[list[object]] = [
        [[0, 0]],
        [[2, 3]],
        [[30, -30]],
        [[0, 5]],
        [[1] * 100_000],
        [[-1] * 100_000],
        *From(4, make_medium),
        [signs(100_000, List(random, 3, 2, 21))],
        [signs(100_000, [0, *List(random, 6, 2, 30)])],
        [signs(100_000, [0, 0])],
    ]
    return Calls(cases)
