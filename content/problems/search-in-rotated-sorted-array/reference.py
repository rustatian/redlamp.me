class Solution:
    def search(self, nums: list[int], target: int) -> int:
        lo, hi = 0, len(nums) - 1
        while lo <= hi:
            mid = (lo + hi) // 2
            if nums[mid] == target:
                return mid
            if nums[lo] <= nums[mid]:  # отрезок [lo, mid] упорядочен
                if nums[lo] <= target < nums[mid]:
                    hi = mid - 1
                else:
                    lo = mid + 1
            else:  # отрезок [mid, hi] упорядочен
                if nums[mid] < target <= nums[hi]:
                    lo = mid + 1
                else:
                    hi = mid - 1
        return -1


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 1, 5_000, -10_000, 10_000)
    Int(args[1], -10_000, 10_000)
    descents = 0
    for i in range(len(nums) - 1):
        Need(nums[i] != nums[i + 1])
        if nums[i] > nums[i + 1]:
            descents += 1
    # A rotated strictly increasing array drops at most once and ends below nums[0].
    Need(descents == 0 or (descents == 1 and nums[-1] < nums[0]))
