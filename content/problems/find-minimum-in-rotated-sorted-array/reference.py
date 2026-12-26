class Solution:
    def findMin(self, nums: list[int]) -> int:
        lo, hi = 0, len(nums) - 1
        while lo < hi:
            mid = (lo + hi) // 2
            if nums[mid] <= nums[-1]:
                hi = mid  # на mid «да»: первое «да» не правее mid
            else:
                lo = mid + 1  # на mid «нет»: индексы от lo до mid тоже «нет»
        return nums[lo]


def validate(raw_input: str) -> None:
    from constraints import Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 1)
    nums = Ints(args[0], 1, 5_000, -5_000, 5_000)
    descents = 0
    for i in range(len(nums) - 1):
        Need(nums[i] != nums[i + 1])
        if nums[i] > nums[i + 1]:
            descents += 1
    # A rotated strictly increasing array drops at most once and ends below nums[0].
    Need(descents == 0 or (descents == 1 and nums[-1] < nums[0]))
