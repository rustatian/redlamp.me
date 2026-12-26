from math import isqrt


class Solution:
    def arrangeCoins(self, n: int) -> int:
        root = isqrt(8 * n + 1)
        return (root - 1) // 2


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 1)
    Int(args[0], 1, 2_147_483_647)
