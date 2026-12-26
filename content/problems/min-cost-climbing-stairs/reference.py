class Solution:
    def minCostClimbingStairs(self, cost: list[int]) -> int:
        prev2, prev1 = 0, 0
        for i in range(2, len(cost) + 1):
            cur = min(prev1 + cost[i - 1], prev2 + cost[i - 2])
            prev2, prev1 = prev1, cur
        return prev1


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 1)
    Ints(args[0], 2, 1_000, 0, 999)
