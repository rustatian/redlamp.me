class Solution:
    def numSubarrayProductLessThanK(self, nums: list[int], k: int) -> int:
        if k <= 1:
            return 0
        l = 0
        prod = 1
        res = 0
        for r in range(len(nums)):
            prod *= nums[r]
            while prod >= k:
                prod //= nums[l]
                l += 1
            res += r - l + 1
        return res


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, parse_call_args

    args = parse_call_args(raw_input, 2)
    Ints(args[0], 1, 30_000, 1, 1_000)
    Int(args[1], 0, 1_000_000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, List, Mulberry32

    random = Mulberry32(seed)
    cases: list[list[object]] = [
        [[1], 0],
        [[1], 2],
        [[1000], 1_000_000],
        [[1000, 1000], 1_000_000],
    ]
    for _ in range(4):
        cases.append([List(random, Between(random, 100, 3000), 1, 10), Between(random, 0, 10_000)])
    choices = (1, 1, 1, 2)
    cases.extend([
        [[1] * 30_000, 1_000_000],
        [[choices[Between(random, 0, 3)] for _ in range(30_000)], 1_000_000],
        [List(random, 30_000, 1, 1000), 1_000_000],
        [List(random, 30_000, 1, 1000), 1],
    ])
    return Calls(cases)
