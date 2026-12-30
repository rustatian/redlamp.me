class Solution:
    def minAdjacentFlips(self, bits: list[int]) -> int:
        a = bits[:]
        flips = 0
        for i in range(len(a) - 1):
            if a[i] == 1:
                a[i] ^= 1
                a[i + 1] ^= 1
                flips += 1
        return flips if a[-1] == 0 else -1


def validate(raw_input: str) -> None:
    from constraints import Ints, parse_call_args

    args = parse_call_args(raw_input, 1)
    Ints(args[0], 1, 200_000, 0, 1)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Calls, Mulberry32

    random = Mulberry32(seed)
    cases = [
        [[0]],
        [[1]],
        [[1, 1]],
        [[1, 0]],
        [[1, 0, 0, 1]],
        [[1, 1, 1, 1]],
        [[Between(random, 0, 1) for _ in range(50)]],
        [[Between(random, 0, 1) for _ in range(2000)]],
        [[1] + [0] * 199_998 + [1]],
        [[1] * 200_000],
        [[1] * 199_999],
        [[Between(random, 0, 1) for _ in range(100_000)]],
    ]
    return Calls(cases)
