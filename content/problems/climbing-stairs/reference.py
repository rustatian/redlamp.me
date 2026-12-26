class Solution:
    def climbStairs(self, n: int) -> int:
        prev2, prev1 = 1, 1
        for _ in range(n - 1):
            prev2, prev1 = prev1, prev2 + prev1
        return prev1


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args
    args = parse_call_args(raw_input, 1)
    Int(args[0], 1, 45)
