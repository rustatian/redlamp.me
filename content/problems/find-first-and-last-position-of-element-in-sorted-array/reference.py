class Solution:
    def searchRange(self, nums: list[int], target: int) -> list[int]:
        def lower(x):
            lo, hi = 0, len(nums)
            while lo < hi:
                mid = (lo + hi) // 2
                if nums[mid] >= x:
                    hi = mid  # mid может быть первым «да»
                else:
                    lo = mid + 1  # mid и числа левее него меньше x
            return lo

        left = lower(target)
        right = lower(target + 1)  # индекс первого числа больше target
        if left == right:
            return [-1, -1]
        return [left, right - 1]


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 0, 100_000, -1_000_000_000, 1_000_000_000)
    Need(all(nums[i - 1] <= nums[i] for i in range(1, len(nums))))
    Int(args[1], -1_000_000_000, 1_000_000_000)
