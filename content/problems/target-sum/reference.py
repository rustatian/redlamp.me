class Solution:
    def findTargetSumWays(self, nums: list[int], target: int) -> int:
        total = sum(nums)
        if abs(target) > total or (total + target) % 2 != 0:
            return 0
        p = (total + target) // 2
        dp = [0] * (p + 1)
        dp[0] = 1
        for x in nums:
            for s in range(p, x - 1, -1):
                dp[s] += dp[s - x]
        return dp[p]


def validate(raw_input: str) -> None:
    from constraints import Int, Ints, Need, parse_call_args
    args = parse_call_args(raw_input, 2)
    nums = Ints(args[0], 1, 20, 0, 1_000)
    Int(args[1], -1_000, 1_000)
    Need(sum(nums) <= 1_000)
