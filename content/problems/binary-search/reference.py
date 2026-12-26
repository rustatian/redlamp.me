class Solution:
    def search(self, nums: list[int], target: int) -> int:
        lo, hi = 0, len(nums) - 1
        while lo <= hi:
            mid = (lo + hi) // 2
            if nums[mid] == target:
                return mid
            if nums[mid] < target:
                lo = mid + 1  # слева от mid числа не больше nums[mid]: target там нет
            else:
                hi = mid - 1  # справа от mid числа не меньше nums[mid]: target там нет
        return -1


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args

    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 1, 10_000, -9999, 9999)
    for i in range(1, len(nums)):
        Need(nums[i - 1] < nums[i])
    Int(args[1], -9999, 9999)
