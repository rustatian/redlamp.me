class Solution:
    def findMaxConsecutiveOnes(self, nums: list[int]) -> int:
        l = 0
        best = 0
        for r in range(len(nums)):
            if nums[r] == 0:
                l = r + 1  # новая серия начинается правее нуля
            best = max(best, r - l + 1)
        return best


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100_000, 0, 1)
