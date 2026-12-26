class Solution:
    def isPowerOfTwo(self, n: int) -> bool:
        return n > 0 and (n & (n - 1)) == 0


def validate(raw_input: str) -> None:
    from constraints import Int, parse_call_args

    args = parse_call_args(raw_input, 1)
    Int(args[0], -2_147_483_648, 2_147_483_647)


def generate_hidden(seed: int) -> list[str]:
    from gen import Between, Call, Mulberry32

    random = Mulberry32(seed)
    min_int32 = -2_147_483_648
    max_int32 = 2_147_483_647
    edges = [
        min_int32,
        -8,
        -1,
        0,
        1,
        2,
        3,
        1 << 15,
        1 << 30,
        (1 << 30) + 1,
        max_int32,
    ]
    tests = [Call(value) for value in edges]
    for _ in range(5):
        tests.append(Call(Between(random, min_int32, max_int32)))
    return tests
