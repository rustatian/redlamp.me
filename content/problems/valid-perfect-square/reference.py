class Solution:
    def isPerfectSquare(self, num: int) -> bool:
        lo, hi = 1, num  # x не больше x * x = num
        while lo <= hi:
            mid = (lo + hi) // 2
            if mid * mid == num:
                return True
            if mid * mid < num:
                lo = mid + 1
            else:
                hi = mid - 1
        return False


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 1)
    Int(args[0], 1, 2_147_483_647)
