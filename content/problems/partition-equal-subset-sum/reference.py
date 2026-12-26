class Solution:
    def canPartition(self, nums: list[int]) -> bool:
        total = sum(nums)
        if total % 2 != 0:
            return False
        target = total // 2
        dp = [False] * (target + 1)
        dp[0] = True
        for x in nums:
            for s in range(target, x - 1, -1):
                if dp[s - x]:
                    dp[s] = True
            if dp[target]:
                return True
        return dp[target]


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 200, 1, 100)
