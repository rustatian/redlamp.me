from math import isqrt


class Solution:
    def arrangeCoins(self, n: int) -> int:
        root = isqrt(8 * n + 1)
        return (root - 1) // 2


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 1)
    Int(args[0], 1, 2_147_483_647)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    max_int32 = 2_147_483_647

    def triangular(k: int) -> int:
        return k * (k + 1) // 2

    cases: list[list[object]] = [
        [1],
        [2],
        [3],
        [5],
        [6],
        [8],
        [max_int32],
        [2_147_450_880],
        [2_147_450_879],
        [Between(random, 1, 1_000_000)],
        [triangular(Between(random, 2, 1400)) - 1],
        [Between(random, 2_000_000_000, max_int32)],
        [triangular(65_000)],
    ]
    return Calls(cases)
