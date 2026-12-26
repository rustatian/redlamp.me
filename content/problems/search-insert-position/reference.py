class Solution:
    def searchInsert(self, nums: list[int], target: int) -> int:
        lo, hi = 0, len(nums)
        while lo < hi:
            mid = (lo + hi) // 2
            if nums[mid] >= target:
                hi = mid  # mid может быть первым «да»
            else:
                lo = mid + 1  # mid и числа левее него меньше target
        return lo


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 1, 10_000, -10_000, 10_000)
    for i in range(1, len(nums)):
        Need(nums[i - 1] < nums[i])
    Int(args[1], -10_000, 10_000)
