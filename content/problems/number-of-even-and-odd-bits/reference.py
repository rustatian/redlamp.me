class Solution:
    def evenOddBit(self, n: int) -> list[int]:
        counts = [0, 0]
        side = 0
        while n:
            digit = n & 1
            counts[side] += digit
            side ^= 1
            n >>= 1
        return counts


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 1)
    Int(args[0], 1, 1000)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32

    random = Mulberry32(seed)
    edges = [1, 2, 3, 16, 341, 512, 682, 1000]
    tests = [Call(value) for value in edges]
    for _ in range(5):
        tests.append(Call(Between(random, 1, 1000)))
    return tests
