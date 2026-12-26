class Solution:
    def canJump(self, nums: list[int]) -> bool:
        reach = 0
        last = len(nums) - 1
        for i, step in enumerate(nums):
            if i > reach:
                return False
            if i + step > reach:
                reach = i + step
            if reach >= last:
                return True
        return True


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 10_000, 0, 100_000)
