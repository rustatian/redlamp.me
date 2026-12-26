class Solution:
    def rob(self, nums: list[int]) -> int:
        prev2, prev1 = 0, 0
        for money in nums:
            prev2, prev1 = prev1, max(prev1, prev2 + money)
        return prev1


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 100, 0, 400)
