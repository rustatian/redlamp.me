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
