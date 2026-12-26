class Solution:
    def lastStoneWeightII(self, stones: list[int]) -> int:
        total = sum(stones)
        half = total // 2
        dp = [False] * (half + 1)
        dp[0] = True
        for weight in stones:
            for s in range(half, weight - 1, -1):
                if dp[s - weight]:
                    dp[s] = True
        for best in range(half, -1, -1):
            if dp[best]:
                return total - 2 * best
        return total


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args
    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 30, 1, 100)
